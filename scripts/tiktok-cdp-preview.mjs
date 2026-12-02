import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { join } from 'node:path';
import { assertEpisodeIdentity, isEpisodeCode, readEpisode } from './lib/episode.mjs';
import { verifyScheduledRow } from './lib/tiktok-schedule-proof.mjs';
import { preferredFavorite, selectFavoriteSound } from './lib/tiktok-favorites.mjs';

const args = process.argv.slice(2);
const explicit = args.at(-1) === '--explicit';
if (explicit) args.pop();
const [session, code, mode, account, ...extra] = args;
const schedulePost = mode === '--schedule';
const editorTab = schedulePost ? undefined : mode;
assert(/^tiktok-cdp-test-[A-Za-z0-9]+$/.test(session) && isEpisodeCode(code) && !extra.length &&
  (schedulePost ? /^[\w.]+$/.test(account ?? '') : !account && (!editorTab || /^t\d+$/.test(editorTab))),
  'Usage: node scripts/tiktok-cdp-preview.mjs TEST_SESSION CODE [EDITOR_TAB | --schedule ACCOUNT_WITHOUT_AT] [--explicit]');
const studio = 'https://www.tiktok.com/tiktokstudio';
const cmd = (bin, args, options = {}) => execFileSync(bin, args, { encoding: 'utf8', timeout: 35_000, maxBuffer: 2 * 1024 * 1024, ...options }).trim();
const browser = (...args) => cmd('agent-browser', ['--session', session, ...args]);
function page(fn, ...args) {
  try {
    return JSON.parse(cmd('agent-browser', ['--session', session, '--json', 'eval', '--stdin'], {
      input: `(${fn})(...${JSON.stringify(args)})`,
    })).data.result;
  } catch (error) {
    if (!error.stdout) throw error;
    throw Error(JSON.parse(error.stdout).error || 'Unexpected Studio UI');
  }
}
const draft = (...args) => JSON.parse(cmd(process.execPath, ['scripts/tiktok-draft.mjs', ...args]));
const start = performance.now();
const elapsed = () => Math.round(performance.now() - start);
const ep = await readEpisode(join('episodes', code));
assertEpisodeIdentity(join('episodes', code), ep);
const { title, request } = ep;
assert(typeof request === 'string' && request.trim(), 'Missing original request');
const description = request.split(/\r?\n/, 1)[0] === title ? request : `${title}\n\n${request}`;
assert(title.length <= 90 && description.length <= 4000, 'Text exceeds Studio limits');
const selected = draft('select', 'schedule', ...(explicit ? ['--episode', code] : []));
assert(selected.status === 'ready' && selected.code === code && selected.priorDraft === null, 'Local spool does not permit a new post for this episode');

assert(/\+07:00$/.test(selected.scheduledAt), 'No valid GMT+7 slot');
console.log(JSON.stringify({ phase: 'local_selection', code, scheduledAt: selected.scheduledAt, priorPost: selected.priorPost, ms: elapsed() }));

function readPosts() {
  return page((account) => {
    if (location.origin !== 'https://www.tiktok.com' || location.pathname !== '/tiktokstudio/content' || new Date().getTimezoneOffset() !== -420) throw Error('Unexpected Studio page or timezone');
    const posts = [...document.querySelectorAll('a[data-tt="components_PostInfoCell_a"]')];
    if (!posts.length || posts.some(a => a.origin !== location.origin || !a.pathname.startsWith(`/@${account}/`))) throw Error('Requested TikTok account not verified');
    return posts.map(a => {
      const row = a.closest('[data-tt="components_RowLayout_FlexRow"]');
      if (!row) throw Error('Unknown Studio post row');
      const label = row.querySelector('[data-tt="components_PublishStageLabel_FlexCenter"]');
      return { path: a.pathname, caption: a.innerText, date: label?.innerText ?? '', scheduled: Boolean(label?.querySelector('[data-icon="Alarm"]')), visibility: [...row.querySelectorAll('button')].find(b => b.innerText.trim() === 'Everyone')?.innerText.trim() ?? '' };
    });
  }, account);
}
function waitPosts() {
  browser('wait', '--fn', `location.pathname === '/tiktokstudio/content' && Boolean(document.querySelector('a[data-tt="components_PostInfoCell_a"]'))`, '--timeout', '8000');
}
let existing;
if (schedulePost) {
  // Read the visible list once to verify the account and distinguish a new row; the repo selects the episode and time.
  browser('tab', 'new', `${studio}/content`);
  waitPosts();
  existing = readPosts().map(row => row.path);
}
if (editorTab) {
  browser('tab', editorTab);
} else {
  if (schedulePost) browser('open', `${studio}/upload?tab=photo`);
  else browser('tab', 'new', `${studio}/upload?tab=photo`);
  const input = 'input[type=file][multiple][accept*="image/jpeg"]';
  browser('wait', '--fn', `location.pathname === '/tiktokstudio/upload' && Boolean(document.querySelector(${JSON.stringify(input)}))`, '--timeout', '8000');
  assert(page(selector => location.origin === 'https://www.tiktok.com' && new URL(location.href).searchParams.get('tab') === 'photo' && document.querySelectorAll('input[type=file]').length === 1 && [...document.querySelectorAll('button')].some(e => e.offsetWidth && e.innerText === 'Select photos') && !document.querySelector(selector).files.length, input), 'Unexpected photo uploader');
  browser('upload', input, ...selected.files);
}
const uploaded = `${selected.files.length} photos uploaded`;
browser('wait', '--fn', `location.origin === 'https://www.tiktok.com' && location.pathname === '/tiktokstudio/upload/post/photo' && document.body.innerText.includes(${JSON.stringify(uploaded)}) && document.querySelectorAll('[aria-label="Delete photo"]').length === ${selected.files.length}`, '--timeout', '25000');
const editorToken = randomUUID();
const previews = page(async (count, token) => {
  if (location.origin !== 'https://www.tiktok.com' || location.pathname !== '/tiktokstudio/upload/post/photo') throw Error('Unexpected editor');
  if (!document.body.innerText.includes(`${count} photos uploaded`)) throw Error('Upload count not confirmed');
  const readUrls = () => [...document.querySelectorAll('[aria-label="Delete photo"]')].map(el => {
    for (let p = el.parentElement, depth = 0; p && depth < 5; p = p.parentElement, depth++) {
      const sources = new Set();
      for (const node of [p, ...p.querySelectorAll('img,[style]')]) {
        const url = node instanceof HTMLImageElement ? node.currentSrc : getComputedStyle(node).backgroundImage.match(/^url\(["']?(blob:[^"')]+)["']?\)$/)?.[1];
        if (url?.startsWith(`blob:${location.origin}/`)) sources.add(url);
      }
      if (sources.size === 1) return [...sources][0];
      if (sources.size > 1) break;
    }
    return null;
  });
  const urls = readUrls();
  if (urls.length !== count || urls.some(url => !url) || new Set(urls).size !== count) throw Error('Cannot identify every image preview');
  window.__tiktokPreview = { token, urls, readUrls }; // Bind submission to this verified editor and image order.
  return Promise.all(urls.map(async url => {
    const image = await createImageBitmap(await (await fetch(url)).blob());
    const ctx = new OffscreenCanvas(32, 32).getContext('2d', { alpha: false });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, 32, 32);
    return [...ctx.getImageData(0, 0, 32, 32).data].filter((_, i) => i % 4 !== 3);
  }));
}, selected.files.length, editorToken);
const originals = selected.files.map(path => execFileSync('magick', [path, '-resize', '32x32!', '-colorspace', 'sRGB', '-depth', '8', 'rgb:-'], { timeout: 5000 }));
for (const [i, preview] of previews.entries()) {
  const distances = originals.map(image => preview.reduce((sum, value, j) => sum + Math.abs(value - image[j]), 0) / preview.length);
  assert(preview.length === 3072 && distances[i] < 10 && distances.every((d, j) => j === i || d > distances[i] + 1), `Photo ${i + 1} does not uniquely match the original sequence`);
}
console.log(JSON.stringify({ phase: 'photos_verified', count: previews.length, ms: elapsed() }));

const titleField = 'input[placeholder="Add a catchy title"]';
const descField = '[contenteditable=true][role=combobox]';
const currentDescription = page(selector => document.querySelector(selector).innerText, descField);
assert(!currentDescription.trim() || currentDescription === description, 'Photo editor already contains a different description; open a fresh preview');
browser('fill', titleField, title);
if (currentDescription !== description) browser('fill', descField, description);
const audio = page(selectFavoriteSound, preferredFavorite(code));
console.log(JSON.stringify({ phase: 'favorite_verified', audio, ms: elapsed() }));

const setSchedule = async (iso, title, description, titleField, descField, audio, count, token, submitNow) => {
  if (location.origin !== 'https://www.tiktok.com' || location.pathname !== '/tiktokstudio/upload/post/photo') throw new Error('Not the photo editor');
  const [year, month, day, hour, minute] = iso.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/).slice(1);
  const date = new Date(Date.UTC(+year, +month - 1, +day));
  const formatted = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
  const exact = (selector) => {
    const els = [...document.querySelectorAll(selector)].filter(e => e.offsetWidth);
    if (els.length !== 1 || els[0].disabled || els[0].getAttribute('aria-disabled') === 'true') throw Error(`Unexpected control: ${selector}`);
    return els[0];
  };
  const wait = async get => {
    const deadline = performance.now() + 3500;
    do {
      try { return get(); } catch (error) { if (performance.now() >= deadline) throw error; }
      await new Promise(resolve => setTimeout(resolve, 60));
    } while (true);
  };
  const select = label => exact(`[role="combobox"][aria-label="${label}"]`);
  const schedule = exact('input[name="postSchedule"][value="schedule"]');
  if (!submitNow) {
    if (!schedule.checked) schedule.click();
    const datePicker = await wait(() => select('Select date'));
    if (datePicker.innerText !== formatted) {
      if (datePicker.getAttribute('aria-expanded') !== 'true') datePicker.click();
      const suffix = [11, 12, 13].includes(+day) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[+day % 10] || 'th');
      const label = `${new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(date)}, ${new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(date)} ${+day}${suffix}, ${year}`;
      // shortcut: choose dates visible in the current month grid, add month navigation when needed.
      (await wait(() => exact(`button[aria-label="${label}"]`))).click();
    } else if (datePicker.getAttribute('aria-expanded') === 'true') datePicker.click();
    for (const [kind, value] of [['Hours', hour], ['Minutes', minute]]) {
      const picker = select('Select time');
      if (picker.getAttribute('aria-expanded') !== 'true') picker.click();
      (await wait(() => exact(`[role="option"][aria-label="${kind} ${value}"]`))).click();
    }
    const timePicker = select('Select time');
    if (timePicker.getAttribute('aria-expanded') === 'true') timePicker.click();
  }
  const verify = () => {
    const combos = [...document.querySelectorAll('[role="combobox"]')].filter(e => e.offsetWidth);
    const timezone = combos.some(e => [...e.querySelectorAll('input')].some(input => input.value === '(GMT+7) Local Time'));
    const publicAccess = combos.some(e => e.innerText.trim() === 'Everyone' && e.parentElement?.parentElement?.innerText.trim() === 'Who can see this post\nEveryone');
    const submit = [...document.querySelectorAll('button')].filter(e => e.offsetWidth && e.innerText.trim() === 'Schedule');
    if (!schedule.checked || select('Select date').innerText !== formatted || select('Select time').innerText !== `${hour}:${minute}` || !timezone || !publicAccess || submit.length !== 1 || submit[0].disabled || submit[0].getAttribute('aria-disabled') === 'true') throw Error('Schedule, zone or visibility did not match');
    const desc = exact(descField);
    if (exact(titleField).value !== title || desc.innerText !== description || !document.body.innerText.replace(/\s/g, '').includes(`${description.length}/4000`)) throw Error('Description did not survive the editor unchanged');
    const preview = window.__tiktokPreview;
    if (preview?.token !== token) throw new Error('Photo editor changed');
    const urls = preview.readUrls();
    if (urls.length !== count || urls.some((url, i) => url !== preview.urls[i])) throw new Error('Photo order changed');
    if (document.querySelector('[role="dialog"]') || !document.body.innerText.split('\n').includes(audio)) throw new Error('Selected sound could not be verified');
    return submit[0];
  };
  if (submitNow) {
    let button;
    try { button = verify(); } catch { return { clicked: false }; }
    button.click();
    return { clicked: true };
  }
  await wait(verify);
  return { date: formatted, time: `${hour}:${minute}`, zone: 'GMT+7', visibility: 'Everyone', descriptionLength: description.length };
};
const scheduleArgs = [selected.scheduledAt, title, description, titleField, descField, audio, selected.files.length, editorToken];
const result = page(setSchedule, ...scheduleArgs, false);
console.log(JSON.stringify({ phase: 'preview_ready_not_submitted', code, ...result, ms: elapsed() }));

if (schedulePost) {
  const attempt = draft('reserve-post', code, selected.bundle, '-', selected.scheduledAt,
    ...(explicit ? ['--explicit', selected.priorPost] : []));
  assert(attempt.id, 'Missing schedule reservation');
  console.log(JSON.stringify({ phase: 'reservation_acquired', code, attemptId: attempt.id, ms: elapsed() }));
  let status = 'schedule_uncertain';
  let reason = 'post_unconfirmed';
  try {
    const { clicked } = page(setSchedule, ...scheduleArgs, true);
    if (clicked === false) {
      status = 'schedule_not_clicked';
      reason = 'unknown_ui';
    } else if (clicked === true) {
      waitPosts();
      const date = new Date(selected.scheduledAt);
      const format = options => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', ...options }).format(date).replace(/\s+/g, ' ');
      const day = format({ month: 'short', day: 'numeric' });
      const year = format({ year: 'numeric' });
      const time = format({ hour: 'numeric', minute: '2-digit', hour12: true });
      const expected = { account, existing, description, dates: [`${day}, ${time}`, `${day}, ${year}, ${time}`] };
      const startCheck = performance.now();
      let checked;
      let refreshed = false;
      do {
        checked = verifyScheduledRow(readPosts(), expected);
        if (checked === 'scheduled') break;
        if (!refreshed && performance.now() - startCheck >= 5000) {
          // Studio can first render a cached Content list after Schedule redirects here.
          refreshed = true;
          browser('reload');
          waitPosts();
        }
        await delay(350);
      } while (performance.now() - startCheck < 20000);
      if (checked === 'scheduled') {
        status = 'scheduled';
        reason = '-';
      } else reason = checked;
    }
  } catch (error) {
    console.error(`TikTok outcome not verified: ${error.message}`);
  }
  const receipt = draft('record', code, status, reason, attempt.id);
  console.log(JSON.stringify({ phase: status, code, scheduledAt: selected.scheduledAt, receiptId: receipt.id, ms: elapsed() }));
  if (status !== 'scheduled') process.exitCode = 1;
}
