import { randomUUID } from 'node:crypto';
import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertEpisodeIdentity, episodeBundle, isEpisodeCode, readEpisode } from './lib/episode.mjs';
import { withEpisodeLock } from './lib/lock.mjs';
import { REPO_ROOT } from './lib/policy.mjs';
import { isSha256 } from './lib/schema.mjs';

export const TIKTOK_DRAFT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const TIKTOK_REASONS = new Set(['no_candidate', 'invalid_bundle', 'browser_unavailable', 'foreground_required', 'login_required', 'verification_required', 'photo_unavailable', 'upload_failed', 'saved_sound_unavailable', 'draft_unavailable', 'draft_unconfirmed', 'existing_draft', 'unknown_ui', 'existing_post', 'privacy_unconfirmed', 'post_unconfirmed']);
const NO_CLICK_REASONS = new Set(['browser_unavailable', 'foreground_required', 'login_required', 'verification_required', 'privacy_unconfirmed', 'unknown_ui']);
const blockedStatus = status => status === 'blocked' || status === 'private_blocked';
const oneLine = title => title.replace(/\s+/g, ' ').trim();
const validPostTitle = title => typeof title === 'string' && title.length > 0 && title.length <= 90 && title === oneLine(title);
function validOutcome({ code, status, reason }) {
  if (blockedStatus(status)) return (code === null || isEpisodeCode(code)) && TIKTOK_REASONS.has(reason);
  if (!isEpisodeCode(code)) return false;
  if (status === 'saved' || status === 'private_posted') return reason === null;
  if (status === 'private_not_clicked') return NO_CLICK_REASONS.has(reason);
  return (status === 'uncertain' || status === 'private_uncertain') && TIKTOK_REASONS.has(reason);
}

export function validTikTokDraftResult(event) {
  if (!event || !validOutcome(event)) return false;
  const keys = Object.keys(event).sort().join(',');
  if (event.status !== 'private_posted') return keys === 'code,reason,status';
  return isSha256(event.bundle) && (keys === 'bundle,code,reason,status' ||
    (keys === 'bundle,code,reason,status,title' && validPostTitle(event.title)));
}

function privateDir(path, optional = false) {
  const stat = lstatSync(path, { throwIfNoEntry: !optional });
  if (stat && (!stat.isDirectory() || (stat.mode & 0o077))) throw new Error(`Expected a private directory: ${path}`);
}

function readSpoolFile(path) {
  let fd;
  try { fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error; }
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > 768) throw new Error('Invalid TikTok spool file');
    return readFileSync(fd, 'utf8');
  } finally { closeSync(fd); }
}

const attemptPath = (spool, code, post) => join(spool, `${post ? 'post' : 'attempt'}-${code}`);
const readAttempt = (spool, code, post) => readSpoolFile(attemptPath(spool, code, post))?.trim().split('\n');
const readReceipt = (spool, id) => JSON.parse(readSpoolFile(join(spool, `${id}.json`)) ?? 'null');
function blocked(code, reason, attemptId) {
  const result = { code, status: 'blocked', reason };
  if (TIKTOK_DRAFT_ID.test(attemptId)) result.attemptId = attemptId;
  return result;
}
const lockOptions = { timeoutMs: 500 };

async function candidate(root, spool, post, reservation) {
  const dir = join(root, 'episodes');
  const codes = readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory() && isEpisodeCode(entry.name))
    .map(entry => entry.name).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  for (const code of codes) {
    const episodeDir = join(dir, code);
    try {
      const ep = await readEpisode(episodeDir);
      assertEpisodeIdentity(episodeDir, ep);
      if (ep.status === 'published') continue;
      const result = await withEpisodeLock(episodeDir, async () => {
        const current = await readEpisode(episodeDir);
        assertEpisodeIdentity(episodeDir, current);
        if (current.status === 'published') return null;
        const postAttempt = readAttempt(spool, code, true);
        if (postAttempt) return blocked(code, 'existing_post', postAttempt[0]);
        const draft = readAttempt(spool, code, false);
        if (!post && draft) return blocked(code, 'existing_draft', draft[0]);
        const { episode, files, key } = await episodeBundle(episodeDir);
        if (episode.status !== 'ready_for_review' || episode.title.length > 90 || !files.length || files.length > 35) {
          return blocked(code, 'invalid_bundle');
        }
        let priorDraft = null;
        if (draft) {
          const [id, bundle] = draft;
          if (!TIKTOK_DRAFT_ID.test(id) || bundle !== key) return blocked(code, 'existing_draft', id);
          const receipt = readReceipt(spool, id);
          if (!validTikTokDraftResult(receipt) || receipt.code !== code || receipt.status !== 'saved') {
            return blocked(code, 'existing_draft', id);
          }
          priorDraft = id;
        }
        if (reservation?.code === code && reservation.bundle === key) {
          if (post && reservation.priorDraft !== priorDraft) return blocked(code, 'existing_draft');
          const id = randomUUID();
          const attempt = `${id}\n${key}\n${post ? `${oneLine(episode.title)}\n` : ''}`;
          writeFileSync(attemptPath(spool, code, post), attempt, { flag: 'wx', mode: 0o600, flush: true });
          return { id };
        }
        return { code, status: 'ready', title: episode.title, bundle: key, priorDraft, files: files.map(item => join(episodeDir, item.file)) };
      }, lockOptions);
      if (result) return result;
    } catch { return blocked(code, 'invalid_bundle'); }
  }
  return blocked(null, 'no_candidate');
}

export function recordTikTokDraft(spool, { code, status, reason, attemptId }) {
  const event = { code, status, reason };
  if (!validOutcome(event)) throw new Error('Invalid TikTok draft result');
  privateDir(spool);
  const [id, bundle, title] = blockedStatus(status) ? [randomUUID()] :
    readAttempt(spool, code, status.startsWith('private_')) ?? [];
  if (!blockedStatus(status) && (!TIKTOK_DRAFT_ID.test(id) || id !== attemptId)) {
    throw new Error('TikTok attempt ID does not match the active reservation');
  }
  if (status === 'private_posted') {
    if (!isSha256(bundle)) throw new Error('Private post attempt has no verified bundle');
    event.bundle = bundle;
    if (title !== undefined) {
      if (!validPostTitle(title)) throw new Error('Invalid private post title');
      event.title = title;
    }
  }
  const tmp = join(spool, `.${randomUUID()}.tmp`);
  writeFileSync(tmp, JSON.stringify(event), { flag: 'wx', mode: 0o600, flush: true });
  try { linkSync(tmp, join(spool, `${id}.json`)); }
  finally { unlinkSync(tmp); }
  return id;
}

export async function runTikTokWorkflow(args, root = REPO_ROOT) {
  const [action, code, arg, fourth, attemptId] = args;
  const state = join(root, '.telegram');
  const spool = join(state, 'tiktok-draft');
  if (action === 'select' && (args.length === 1 || (args.length === 2 && code === 'private'))) {
    privateDir(state, true);
    privateDir(spool, true);
    return candidate(root, spool, code === 'private');
  }
  const post = action === 'reserve-post';
  const reserve = isEpisodeCode(code) && isSha256(arg) && (post
    ? args.length === 4 && (fourth === '-' || TIKTOK_DRAFT_ID.test(fourth))
    : action === 'reserve' && args.length === 3);
  const cancel = action === 'cancel-post' && args.length === 3 && isEpisodeCode(code) && TIKTOK_DRAFT_ID.test(arg);
  const record = action === 'record' && (blockedStatus(arg)
    ? args.length === 4 && (code === '-' || isEpisodeCode(code))
    : args.length === 5 && isEpisodeCode(code) && TIKTOK_DRAFT_ID.test(attemptId));
  if (!reserve && !record && !cancel) {
    throw new Error('Usage: tiktok-draft.mjs select [private] | reserve CODE BUNDLE | reserve-post CODE BUNDLE DRAFT_ID|- | record CODE|- STATUS REASON|- [ATTEMPT_ID] | cancel-post CODE ATTEMPT_ID');
  }
  privateDir(state);
  mkdirSync(spool, { mode: 0o700, recursive: true });
  privateDir(spool);
  if (reserve) {
    const selected = await candidate(root, spool, post, { code, bundle: arg, priorDraft: fourth === '-' ? null : fourth });
    if (!selected.id) throw new Error(`Do not ${post ? 'post' : 'save'}: ${selected.reason ?? 'bundle changed'}`);
    return selected;
  }
  const saveReceipt = () => ({ id: recordTikTokDraft(spool, {
    code: code === '-' ? null : code, status: arg, reason: fourth === '-' ? null : fourth, attemptId,
  }) });
  if (record && blockedStatus(arg)) return saveReceipt();
  return withEpisodeLock(join(root, 'episodes', code), () => {
    if (record) return saveReceipt();
    const attempt = readAttempt(spool, code, true);
    if (!attempt || attempt[0] !== arg) throw new Error('TikTok attempt ID does not match the active reservation');
    const receipt = readReceipt(spool, arg);
    if (!validTikTokDraftResult(receipt) || receipt.code !== code || receipt.status !== 'private_not_clicked') {
      throw new Error('Cannot cancel a post reservation without a confirmed no-click receipt');
    }
    renameSync(attemptPath(spool, code, true), join(spool, `cancelled-post-${code}-${arg}`));
    return { id: arg };
  }, lockOptions);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await runTikTokWorkflow(process.argv.slice(2)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
