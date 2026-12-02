import { randomUUID } from 'node:crypto';
import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertEpisodeIdentity, episodeBundle, isEpisodeCode, readEpisode } from './lib/episode.mjs';
import { withEpisodeLock } from './lib/lock.mjs';
import { REPO_ROOT } from './lib/policy.mjs';
import { isSha256 } from './lib/schema.mjs';

export const TIKTOK_DRAFT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const SLOT_STEP_MS = 5 * 60 * 1000;
const MIN_LEAD_MS = 15 * 60 * 1000;
const MAX_SCHEDULE_DAYS = 30;
const SCHEDULE_START_MINUTES = 19 * 60 + 30;
const SCHEDULED_AT_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):00\+07:00$/;
const TIKTOK_REASONS = new Set(['no_candidate', 'invalid_bundle', 'browser_unavailable', 'foreground_required', 'login_required', 'verification_required', 'photo_unavailable', 'upload_failed', 'saved_sound_unavailable', 'draft_unavailable', 'draft_unconfirmed', 'existing_draft', 'unknown_ui', 'existing_post', 'privacy_unconfirmed', 'post_unconfirmed', 'schedule_unavailable', 'schedule_unconfirmed']);
const NO_CLICK_REASONS = new Set(['browser_unavailable', 'foreground_required', 'login_required', 'verification_required', 'privacy_unconfirmed', 'schedule_unavailable', 'unknown_ui']);
const blockedStatus = status => status === 'blocked' || status === 'private_blocked' || status === 'schedule_blocked';
const isPostStatus = status => status === 'scheduled' || status.startsWith('private_') || status.startsWith('schedule_');
const oneLine = title => title.replace(/\s+/g, ' ').trim();
const validPostTitle = title => typeof title === 'string' && title.length > 0 && title.length <= 90 && title === oneLine(title);
const pad2 = n => String(n).padStart(2, '0');

export function parseTimestampMs(value) {
  if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function parseScheduledAt(value) {
  const match = SCHEDULED_AT_RE.exec(value ?? '');
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  if (minute % 5 !== 0 || hour * 60 + minute < SCHEDULE_START_MINUTES) return null;
  const vnDate = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  if (vnDate.getUTCFullYear() !== year || vnDate.getUTCMonth() !== month - 1 ||
    vnDate.getUTCDate() !== day || vnDate.getUTCHours() !== hour || vnDate.getUTCMinutes() !== minute) {
    return null;
  }
  return vnDate.getTime() - VN_OFFSET_MS;
}

export function formatVnTimestamp(utcMs) {
  const d = new Date(utcMs + VN_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:00+07:00`;
}

function scheduleDaysAhead(nowMs, targetMs) {
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const vnTarget = new Date(targetMs + VN_OFFSET_MS);
  const nowDay = Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate());
  const targetDay = Date.UTC(vnTarget.getUTCFullYear(), vnTarget.getUTCMonth(), vnTarget.getUTCDate());
  return (targetDay - nowDay) / 86_400_000;
}

export function computeScheduleSlot({ now = new Date(), after = null } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : parseTimestampMs(now);
  if (!Number.isFinite(nowMs)) throw new Error('Invalid current timestamp');
  const ceil5Vn = utcMs => Math.ceil((utcMs + VN_OFFSET_MS) / SLOT_STEP_MS) * SLOT_STEP_MS - VN_OFFSET_MS;
  const earliestMs = ceil5Vn(nowMs + MIN_LEAD_MS);
  let targetMs = earliestMs;
  if (after !== null && after !== undefined) {
    const afterMs = after instanceof Date ? after.getTime() : parseTimestampMs(after);
    if (!Number.isFinite(afterMs)) throw new Error('Invalid reference timestamp');
    targetMs = Math.max(earliestMs, ceil5Vn(afterMs + SLOT_STEP_MS));
  }
  const vnTarget = new Date(targetMs + VN_OFFSET_MS);
  if (vnTarget.getUTCHours() * 60 + vnTarget.getUTCMinutes() < SCHEDULE_START_MINUTES) {
    targetMs = Date.UTC(vnTarget.getUTCFullYear(), vnTarget.getUTCMonth(), vnTarget.getUTCDate(), 19, 30, 0) - VN_OFFSET_MS;
  }
  const vnFinal = new Date(targetMs + VN_OFFSET_MS);
  const daysAhead = scheduleDaysAhead(nowMs, targetMs);
  return {
    scheduledAt: formatVnTimestamp(targetMs),
    date: `${vnFinal.getUTCFullYear()}-${pad2(vnFinal.getUTCMonth() + 1)}-${pad2(vnFinal.getUTCDate())}`,
    time: `${pad2(vnFinal.getUTCHours())}:${pad2(vnFinal.getUTCMinutes())}`,
    daysAhead,
    available: daysAhead >= 0 && daysAhead <= MAX_SCHEDULE_DAYS,
  };
}

function validOutcome({ code, status, reason }) {
  if (blockedStatus(status)) return (code === null || isEpisodeCode(code)) && TIKTOK_REASONS.has(reason);
  if (!isEpisodeCode(code)) return false;
  if (status === 'saved' || status === 'private_posted' || status === 'scheduled') return reason === null;
  if (status === 'private_not_clicked' || status === 'schedule_not_clicked') return NO_CLICK_REASONS.has(reason);
  return (status === 'uncertain' || status === 'private_uncertain' || status === 'schedule_uncertain') && TIKTOK_REASONS.has(reason);
}

export function validTikTokDraftResult(event) {
  if (!event || !validOutcome(event)) return false;
  const keys = Object.keys(event).sort().join(',');
  if (event.status === 'scheduled') {
    return isSha256(event.bundle) && validPostTitle(event.title) && parseScheduledAt(event.scheduledAt) !== null &&
      keys === 'bundle,code,reason,scheduledAt,status,title';
  }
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
const previousPostPath = (spool, code, id) => join(spool, `previous-post-${code}-${id}`);
function keepMarker(path, archive) {
  const saved = readSpoolFile(archive);
  if (saved === undefined) linkSync(path, archive);
  else if (saved !== readSpoolFile(path)) throw new Error('Archived post marker does not match');
}
function writeReservation(path, id, data, archive) {
  const options = { flag: 'wx', mode: 0o600, flush: true };
  if (!archive) return writeFileSync(path, data, options);
  // Keep the old marker active until its replacement is fully written.
  keepMarker(path, archive);
  const pending = join(dirname(path), `pending-post-${id}`);
  writeFileSync(pending, data, options);
  try { renameSync(pending, path); }
  catch (error) { unlinkSync(pending); throw error; }
}
function blocked(code, reason, attemptId) {
  const result = { code, status: 'blocked', reason };
  if (TIKTOK_DRAFT_ID.test(attemptId)) result.attemptId = attemptId;
  return result;
}
const lockOptions = { timeoutMs: 500 };

function maxTimestampIso(...values) {
  let best = null;
  let bestMs = -Infinity;
  for (const value of values) {
    if (!value) continue;
    const ms = parseTimestampMs(value);
    if (ms !== null && ms > bestMs) { bestMs = ms; best = value; }
  }
  return best;
}

function latestScheduledReceipt(spool, codes) {
  let latest = null;
  const attempts = codes.map(code => [code, readAttempt(spool, code, true)?.[0]]);
  const files = lstatSync(spool, { throwIfNoEntry: false }) ? readdirSync(spool) : [];
  for (const name of files) {
    const match = /^previous-post-(T\d+)-(.+)$/.exec(name);
    if (match) attempts.push([match[1], match[2], name]);
  }
  for (const [code, id, archive] of attempts) {
    if (!TIKTOK_DRAFT_ID.test(id)) continue;
    const receipt = readReceipt(spool, id);
    if (!validTikTokDraftResult(receipt) || receipt.code !== code) continue;
    if (receipt.status === 'scheduled') latest = maxTimestampIso(latest, receipt.scheduledAt);
    if (archive && receipt.status === 'schedule_uncertain') {
      const slot = readSpoolFile(join(spool, archive))?.split('\n')[3];
      if (parseScheduledAt(slot) !== null) latest = maxTimestampIso(latest, slot);
    }
  }
  return latest;
}

async function candidate(root, spool, mode, reservation, { after = null, now = new Date(), explicitCode } = {}) {
  const dir = join(root, 'episodes');
  const post = mode === 'private' || mode === 'schedule';
  const codes = readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory() && isEpisodeCode(entry.name))
    .map(entry => entry.name).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  let lastScheduledAt = latestScheduledReceipt(spool, codes);
  if (explicitCode && !codes.includes(explicitCode)) return blocked(explicitCode, 'no_candidate');
  for (const code of explicitCode ? [explicitCode] : codes) {
    const episodeDir = join(dir, code);
    try {
      const ep = await readEpisode(episodeDir);
      assertEpisodeIdentity(episodeDir, ep);
      if (!explicitCode && ep.status === 'published') continue;
      const result = await withEpisodeLock(episodeDir, async () => {
        const current = await readEpisode(episodeDir);
        assertEpisodeIdentity(episodeDir, current);
        if (!explicitCode && current.status === 'published') return null;
        const postAttempt = readAttempt(spool, code, true);
        const priorPost = postAttempt?.[0] ?? '-';
        const draft = explicitCode ? null : readAttempt(spool, code, false);
        if (explicitCode) {
          if (reservation && reservation.priorPost !== priorPost) return blocked(code, 'existing_post', priorPost);
          if (postAttempt) {
            const receipt = TIKTOK_DRAFT_ID.test(priorPost) && readReceipt(spool, priorPost);
            if (!validTikTokDraftResult(receipt) || receipt.code !== code || !isPostStatus(receipt.status) || blockedStatus(receipt.status)) {
              return blocked(code, 'existing_post', priorPost);
            }
            if (receipt.status === 'schedule_uncertain') lastScheduledAt = maxTimestampIso(lastScheduledAt, postAttempt[3]);
          }
        } else if (postAttempt) {
          const [postId, postBundle] = postAttempt;
          if ((mode === 'schedule' || mode === 'draft') && TIKTOK_DRAFT_ID.test(postId)) {
            const bundle = await episodeBundle(episodeDir).catch(() => null);
            const receipt = readReceipt(spool, postId);
            if (bundle && postBundle === bundle.key && validTikTokDraftResult(receipt) &&
              receipt.code === code && receipt.status === 'scheduled') {
              lastScheduledAt = maxTimestampIso(lastScheduledAt, receipt.scheduledAt);
              return null;
            }
          }
          return blocked(code, 'existing_post', postId);
        }
        if (!post && draft) return blocked(code, 'existing_draft', draft[0]);
        const { episode, files, key } = await episodeBundle(episodeDir);
        if (episode.title.length > 90 || !files.length || files.length > 35) {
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
          if (reservation.scheduledAt !== undefined) {
            const scheduledMs = parseScheduledAt(reservation.scheduledAt);
            const nowMs = now instanceof Date ? now.getTime() : parseTimestampMs(now);
            const daysAhead = scheduledMs !== null && Number.isFinite(nowMs) ? scheduleDaysAhead(nowMs, scheduledMs) : -1;
            if (scheduledMs === null || !Number.isFinite(nowMs) || scheduledMs <= nowMs ||
              daysAhead < 0 || daysAhead > MAX_SCHEDULE_DAYS) {
              return blocked(code, 'schedule_unavailable');
            }
            if (lastScheduledAt && scheduledMs < parseTimestampMs(lastScheduledAt) + SLOT_STEP_MS) {
              return blocked(code, 'schedule_unavailable');
            }
          }
          const id = randomUUID();
          const lines = [id, key];
          if (post) lines.push(oneLine(episode.title));
          if (reservation.scheduledAt !== undefined) lines.push(reservation.scheduledAt);
          const archive = explicitCode && postAttempt ? previousPostPath(spool, code, priorPost) : null;
          if (archive) lines.push(priorPost);
          writeReservation(attemptPath(spool, code, post), id, `${lines.join('\n')}\n`, archive);
          return reservation.scheduledAt !== undefined ? { id, scheduledAt: reservation.scheduledAt } : { id };
        }
        const ready = { code, status: 'ready', title: episode.title, bundle: key, priorDraft, files: files.map(item => join(episodeDir, item.file)) };
        if (explicitCode) ready.priorPost = priorPost;
        if (mode === 'schedule') {
          const ref = maxTimestampIso(lastScheduledAt, after);
          const slot = computeScheduleSlot({ now, after: ref });
          if (!slot.available) return blocked(code, 'schedule_unavailable');
          ready.lastScheduledAt = lastScheduledAt;
          ready.scheduledAt = slot.scheduledAt;
        }
        return ready;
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
  const [id, bundle, title, scheduledAt] = blockedStatus(status) ? [randomUUID()] :
    readAttempt(spool, code, isPostStatus(status)) ?? [];
  if (!blockedStatus(status) && (!TIKTOK_DRAFT_ID.test(id) || id !== attemptId)) {
    throw new Error('TikTok attempt ID does not match the active reservation');
  }
  if (status === 'private_posted' || status === 'scheduled') {
    if (!isSha256(bundle)) throw new Error('Post attempt has no verified bundle');
    event.bundle = bundle;
    if (title !== undefined) {
      if (!validPostTitle(title)) throw new Error('Invalid post title');
      event.title = title;
    } else if (status === 'scheduled') {
      throw new Error('Scheduled post attempt has no verified title');
    }
    if (status === 'scheduled') {
      if (parseScheduledAt(scheduledAt) === null) throw new Error('Scheduled post attempt has no verified scheduled time');
      event.scheduledAt = scheduledAt;
    }
  }
  const tmp = join(spool, `.${randomUUID()}.tmp`);
  writeFileSync(tmp, JSON.stringify(event), { flag: 'wx', mode: 0o600, flush: true });
  try { linkSync(tmp, join(spool, `${id}.json`)); }
  finally { unlinkSync(tmp); }
  return id;
}

export async function runTikTokWorkflow(args, root = REPO_ROOT, { now = new Date() } = {}) {
  const [action, code, arg, fourth, fifth, sixth, seventh] = args;
  const state = join(root, '.telegram');
  const spool = join(state, 'tiktok-draft');
  if (action === 'select') {
    if (args.length === 1 || (args.length === 2 && (code === 'private' || code === 'schedule'))) {
      privateDir(state, true);
      privateDir(spool, true);
      return candidate(root, spool, code ?? 'draft', undefined, { now });
    }
    if (args.length === 4 && code === 'schedule' && arg === '--episode' && isEpisodeCode(fourth)) {
      privateDir(state, true);
      privateDir(spool, true);
      return candidate(root, spool, 'schedule', undefined, { explicitCode: fourth, now });
    }
    if (args.length === 4 && code === 'schedule' && arg === '--after' && parseTimestampMs(fourth) !== null) {
      privateDir(state, true);
      privateDir(spool, true);
      return candidate(root, spool, 'schedule', undefined, { after: fourth, now });
    }
  }
  if (action === 'slot' && (args.length === 1 || (args.length === 2 && parseTimestampMs(code) !== null))) {
    privateDir(state, true);
    privateDir(spool, true);
    const dir = join(root, 'episodes');
    const codes = readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory() && isEpisodeCode(entry.name))
      .map(entry => entry.name);
    const lastScheduledAt = latestScheduledReceipt(spool, codes);
    return { lastScheduledAt, ...computeScheduleSlot({ now, after: maxTimestampIso(lastScheduledAt, code) }) };
  }
  const post = action === 'reserve-post';
  const explicit = args.length === 7 && post && sixth === '--explicit' && (seventh === '-' || TIKTOK_DRAFT_ID.test(seventh));
  const reserve = isEpisodeCode(code) && isSha256(arg) && (post
    ? ((args.length === 4 || ((args.length === 5 || explicit) && parseScheduledAt(fifth) !== null)) && (fourth === '-' || TIKTOK_DRAFT_ID.test(fourth)))
    : action === 'reserve' && args.length === 3);
  const cancel = action === 'cancel-post' && args.length === 3 && isEpisodeCode(code) && TIKTOK_DRAFT_ID.test(arg);
  const record = action === 'record' && (blockedStatus(arg)
    ? args.length === 4 && (code === '-' || isEpisodeCode(code))
    : args.length === 5 && isEpisodeCode(code) && TIKTOK_DRAFT_ID.test(fifth));
  if (!reserve && !record && !cancel) {
    throw new Error('Usage: tiktok-draft.mjs select [private|schedule [--after ISO|--episode CODE]] | slot [AFTER_ISO] | reserve CODE BUNDLE | reserve-post CODE BUNDLE DRAFT_ID|- [SCHEDULED_AT [--explicit PRIOR_POST_ID|-]] | record CODE|- STATUS REASON|- [ATTEMPT_ID] | cancel-post CODE ATTEMPT_ID');
  }
  privateDir(state);
  mkdirSync(spool, { mode: 0o700, recursive: true });
  privateDir(spool);
  if (reserve) {
    const mode = post ? (fifth !== undefined ? 'schedule' : 'private') : 'draft';
    const selected = await candidate(root, spool, mode, {
      code, bundle: arg, priorDraft: fourth === '-' ? null : fourth, scheduledAt: fifth, priorPost: seventh,
    }, { now, explicitCode: explicit ? code : undefined });
    if (!selected.id) throw new Error(`Do not ${post ? 'post' : 'save'}: ${selected.reason ?? 'bundle changed'}`);
    return selected;
  }
  const saveReceipt = () => ({ id: recordTikTokDraft(spool, {
    code: code === '-' ? null : code, status: arg, reason: fourth === '-' ? null : fourth, attemptId: fifth,
  }) });
  if (record && blockedStatus(arg)) return saveReceipt();
  return withEpisodeLock(join(root, 'episodes', code), () => {
    if (record) return saveReceipt();
    const attempt = readAttempt(spool, code, true);
    if (!attempt || attempt[0] !== arg) throw new Error('TikTok attempt ID does not match the active reservation');
    const receipt = readReceipt(spool, arg);
    if (!validTikTokDraftResult(receipt) || receipt.code !== code ||
      (receipt.status !== 'private_not_clicked' && receipt.status !== 'schedule_not_clicked')) {
      throw new Error('Cannot cancel a post reservation without a confirmed no-click receipt');
    }
    const path = attemptPath(spool, code, true);
    const cancelled = join(spool, `cancelled-post-${code}-${arg}`);
    const priorPost = attempt[4];
    if (priorPost === undefined) renameSync(path, cancelled);
    else {
      if (!TIKTOK_DRAFT_ID.test(priorPost)) throw new Error('Invalid previous post marker ID');
      const archive = previousPostPath(spool, code, priorPost);
      if (readSpoolFile(archive)?.split('\n', 1)[0] !== priorPost) throw new Error('Previous post marker missing');
      keepMarker(path, cancelled);
      renameSync(archive, path);
    }
    return { id: arg };
  }, lockOptions);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await runTikTokWorkflow(process.argv.slice(2)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
