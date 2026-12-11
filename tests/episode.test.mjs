import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rename, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { createEpisode, createEpisodeFromSourceFile, changeEpisode, episodeHandoff, episodePrompt, rejectImage } from '../scripts/episode-tools.mjs';
import { draw, importExternal, prepareExternal, recoverAttempt } from '../scripts/draw-image.mjs';
import { exportSlide } from '../scripts/export-slide.mjs';
import { checkPath, EPISODE_JSON, episodeBundle, loadValidated, readEpisode, writeEpisode } from '../scripts/lib/episode.mjs';
import { sha256Bytes } from '../scripts/lib/fingerprint.mjs';
import { LOOKAHEAD_LOCK, withEpisodeLock } from '../scripts/lib/lock.mjs';
import { LOOKAHEAD_GUARD } from '../scripts/lib/resume.mjs';
import { MAX_EPISODE_JSON_BYTES } from '../scripts/lib/policy.mjs';
import { slidePrompt } from '../scripts/lib/prompt.mjs';

const page = text => ({ text, scene: 'A simple scene', scene_type: 'concept', characters: [] });
const png = color => execFileSync('magick', ['-size', '20x30', `xc:${color}`, 'png:-']);
async function temp(t) {
  const root = await mkdtemp(join(tmpdir(), 'buddhism-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function locked(t, pages = [page('Giữ nguyên chữ và dấu.'), page('Trang hai.')]) {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  await writeEpisode(dir, { ...await readEpisode(dir), slides: pages });
  await changeEpisode(dir, 'lock');
  return dir;
}

test('allocator is concurrent-safe and ignores the historical fixture', async t => {
  const root = await temp(t);
  await writeFile(join(root, 'local-api-e2e-20261111-v1'), 'fixture');
  const result = await Promise.all(Array.from({ length: 4 }, () => createEpisode(root, 'Title', 'Request')));
  assert.deepEqual(result.map(r => r.code).sort(), ['T1', 'T2', 'T3', 'T4']);
});

test('slide prompt guides grave accents only for words in the printable text and preserves it verbatim', () => {
  for (const [value, guided] of [
    ['“Này các Tỳ kheo, Tỳ kheo!”', 'Tỳ'],
    ['Vị tỳ kheo.', 'tỳ'],
    ['Vị TỲ kheo.', 'TỲ'],
    ['Vị tỳ kheo.'.normalize('NFD'), 'tỳ'],
    ['Tỳ kheo và Tỷ kheo.', 'Tỳ'],
    ['Tỷ kheo.', null],
    ['Tiếng Việt có chữ átỳ.', null],
  ]) {
    const slide = { ...page(value), scene: 'Vị Tỳ kheo ôm bình bát.' };
    const { prompt } = slidePrompt('.', { slides: [slide] }, { resolvedCharsBySlide: [[]] }, 1);
    const [instructions, printable] = prompt.split('--- BẮT ĐẦU VĂN BẢN ---\n');
    assert.equal(printable.split('\n--- KẾT THÚC VĂN BẢN ---')[0], value);
    assert.equal(instructions.includes('Lưu ý dấu huyền'), guided !== null, value);
    if (guided) assert.ok(instructions.includes(`có chữ ${guided}, dấu huyền nằm trên y`));
  }
});

test('sequential draws reuse bytes, require an immediate visual check, and reopen only changed pages', async t => {
  const dir = await locked(t);
  const colors = [png('green'), png('orange'), png('blue')];
  let calls = 0;
  const call = slide => draw({ episodeDir: dir, slide, request: async (url, { method, body }) => {
    assert.equal(method, 'POST');
    assert.equal(url, 'http://localhost:20128/v1/images/generations?response_format=binary');
    const data = JSON.parse(body);
    assert.equal(data.model, 'cx/gpt-image-2.6-flare');
    assert.match(data.prompt, /Giữ nguyên chữ và dấu\.|Trang hai\./);
    assert.match(data.images[0], /^data:image\/png;base64,/);
    assert.equal(data.output_format, 'jpeg');
    assert.equal(data.size, '1024x1536');
    const attempt = `${String(slide).padStart(3, '0')}-a${calls > 0 && slide === 1 ? 2 : 1}`;
    assert.equal(JSON.parse(await readFile(join(dir, 'drafts', attempt, 'status.json'))).state, 'in_flight');
    return new Response(colors[calls++]);
  } });
  await assert.rejects(call(2), /first unfinished/);
  const a = await call(1);
  assert.equal(await call(1), a);
  assert.equal((await episodeHandoff(dir)).next, 'review');
  await assert.rejects(call(2), /first unfinished/);
  assert.deepEqual(await readFile(join(a, '..', 'response.bin')), colors[0]);
  assert.equal(execFileSync('magick', ['identify', '-format', '%m %w %h %Q %[jpeg:sampling-factor]', a], { encoding: 'utf8' }), 'JPEG 1080 1440 95 1x1,1x1,1x1');
  await assert.rejects(rejectImage(dir, `./drafts/../${relative(dir, a)}`, 'Wrong diacritic'), /escaping/);
  await rejectImage(dir, `./${relative(dir, a)}`, 'Wrong diacritic');
  assert.equal((await episodeHandoff(dir)).next, 'repair');
  await assert.rejects(exportSlide(dir, relative(dir, a), 'checked'), /rejected/);
  const b = await call(1);
  const first = await exportSlide(dir, `./${relative(dir, b)}`, 'Read pixels and checked all accents');
  assert.notEqual((await stat(b)).ino, (await stat(join(dir, first.file))).ino);
  assert.deepEqual(await readFile(b), await readFile(join(dir, first.file)));
  assert.equal((await exportSlide(dir, relative(dir, b), 'checked')).action, 'reused');
  assert.equal(await call(1), join(dir, first.file));
  await assert.rejects(changeEpisode(dir, 'finalize'), /Missing verified/);
  const c = await call(2);
  await exportSlide(dir, relative(dir, c), 'checked');
  const finalized = await changeEpisode(dir, 'finalize');
  assert.deepEqual(await changeEpisode(dir, 'finalize'), finalized);
  await assert.rejects(changeEpisode(dir, 'approve'), /Unknown state transition/);
  const bundle = await episodeBundle(dir);
  assert.equal(bundle.files.length, 2);
  await writeEpisode(dir, { ...await readEpisode(dir), status: 'approved' });
  await assert.rejects(episodeBundle(dir), /Invalid episode/);
  await writeEpisode(dir, { ...await readEpisode(dir), status: 'ready_for_review' });
  assert.equal((await changeEpisode(dir, 'publish')).status, 'published');
  assert.equal((await changeEpisode(dir, 'publish')).status, 'published');
  await changeEpisode(dir, 'reopen');
  await assert.rejects(episodeBundle(dir));
  const ep = await readEpisode(dir);
  ep.slides[1].text = 'Sửa trang hai.';
  await writeEpisode(dir, ep);
  await changeEpisode(dir, 'lock');
  assert.deepEqual((await episodeHandoff(dir)).kept, [1]);
  assert.equal((await episodeHandoff(dir)).page.slide, 2);
  await changeEpisode(dir, 'reopen');
  ep.slides.pop();
  await writeEpisode(dir, { ...await readEpisode(dir), slides: ep.slides });
  await changeEpisode(dir, 'lock');
  assert.deepEqual(await changeEpisode(dir, 'finalize'), finalized);
  await assert.rejects(stat(join(dir, checkPath(2))), { code: 'ENOENT' });
  await assert.rejects(stat(join(dir, 'artifact/images/002.jpg')), { code: 'ENOENT' });
  assert.equal(calls, 3);
});

test('lookahead overlaps review only one slide ahead, and keeps its draft through a repair', async t => {
  const dir = await locked(t, [page('First.'), page('Second.'), page('Third.')]);
  const job = { episodeDir: dir };
  const image = png('white');
  const drawSlide = async (slide, raw = image) => relative(dir, await draw({ ...job, slide, request: () => new Response(raw) }));
  const noPost = () => assert.fail('unexpected POST');
  await assert.rejects(draw({ ...job, slide: 2, lookahead: true, request: noPost }), /current review draft/);
  const first = await drawSlide(1);
  assert.equal((await episodeHandoff(dir)).lookahead, 2);
  await assert.rejects(draw({ ...job, slide: 3, lookahead: true, request: noPost }), /next unfinished slide/);

  const started = Promise.withResolvers();
  const response = Promise.withResolvers();
  const pending = draw({ ...job, slide: 2, lookahead: true, request: () => {
    started.resolve();
    return response.promise;
  } });
  try {
    await Promise.race([started.promise, pending]);
    let handoff = await episodeHandoff(dir);
    assert.equal(handoff.next, 'review');
    assert.equal(handoff.page.file, first);
    assert.equal(handoff.in_progress.slide, 2);
    assert.equal(handoff.lookahead, undefined);
    await assert.rejects(draw({ ...job, slide: 3, lookahead: true, request: noPost }), /Episode blocked/);
    await assert.rejects(changeEpisode(dir, 'reopen'), /Episode blocked/);
    await assert.rejects(recoverAttempt(dir, handoff.in_progress.path, { note: 'Cannot reconcile a live request' }), /Wait for the lookahead/);
    await rejectImage(dir, first, 'Independently checked; wrong diacritic');
    handoff = await episodeHandoff(dir);
    assert.equal(handoff.next, 'wait_for_image');
    await assert.rejects(draw({ ...job, slide: 1, request: noPost }), /Episode blocked/);
  } finally {
    response.resolve(new Response(image));
    await pending;
  }

  const second = relative(dir, await pending);
  assert.equal((await episodeHandoff(dir)).next, 'repair');
  await assert.rejects(exportSlide(dir, second, 'Out of order'), /current review draft/);
  await assert.rejects(rejectImage(dir, second, 'Out of order'), /current review draft/);
  const repaired = await drawSlide(1, png('blue'));
  await exportSlide(dir, repaired, 'Checked repair');
  assert.equal((await episodeHandoff(dir)).page.file, second);
  assert.equal(await draw({ ...job, slide: 2, request: noPost }), join(dir, second));
  await exportSlide(dir, second, 'Checked reused lookahead JPEG');
});

test('handoff reports lock contention as busy, not an image failure', async t => {
  const dir = await locked(t);
  await withEpisodeLock(dir, async () => {
    assert.deepEqual(await episodeHandoff(dir), { next: 'busy' });
  });
  assert.equal((await episodeHandoff(dir)).next, 'draw');
});

for (const checkpoint of ['draft', 'guard']) {
  test(`a lookahead killed just after publishing its ${checkpoint} can be reconciled as unsent`, { timeout: 12_000 }, async t => {
    const dir = await locked(t);
    const image = png('white');
    await draw({ episodeDir: dir, slide: 1, request: () => new Response(image) });
    const destination = join(dir, checkpoint === 'draft' ? 'drafts/002-a1' : LOOKAHEAD_GUARD);
    const child = spawn(process.execPath, ['--input-type=module', '-e', `
      import { promises as fs } from 'node:fs';
      import { once } from 'node:events';
      import { syncBuiltinESMExports } from 'node:module';
      const rename = fs.rename;
      fs.rename = async (from, to) => {
        await rename(from, to);
        if (to === process.argv[2]) {
          process.send('checkpoint');
          await once(process, 'message');
        }
      };
      syncBuiltinESMExports();
      const { draw } = await import(${JSON.stringify(new URL('../scripts/draw-image.mjs', import.meta.url).href)});
      await draw({ episodeDir: process.argv[1], slide: 2, lookahead: true, request: () => {
        throw new Error('Unexpected POST before the test checkpoint');
      } });
    `, dir, destination], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    const exited = once(child, 'exit');
    try {
      assert.equal(await Promise.race([once(child, 'message').then(([message]) => message), exited]), 'checkpoint');
    } finally {
      child.kill('SIGKILL');
      await exited;
    }
    const handoff = await episodeHandoff(dir);
    assert.equal(handoff.next, 'resolve_attempt');
    assert.equal(handoff.blocked.path, 'drafts/002-a1');
    assert.equal(handoff.blocked.code, 'IMG_NOT_SENT');
    await recoverAttempt(dir, handoff.blocked.path, { note: 'Stopped before POST' });
    await assert.rejects(stat(join(dir, LOOKAHEAD_GUARD)), { code: 'ENOENT' });
    assert.equal((await episodeHandoff(dir)).lookahead, 2);
    assert.equal(await draw({ episodeDir: dir, slide: 2, lookahead: true, request: () => new Response(image) }), join(dir, 'drafts/002-a2/image.jpg'));
  });
}

test('a killed lookahead leaves recoverable raw while the episode lock is busy', { timeout: 12_000 }, async t => {
  const dir = await locked(t);
  const image = png('white');
  await draw({ episodeDir: dir, slide: 1, request: () => new Response(image) });
  const child = spawn(process.execPath, ['--input-type=module', '-e', `
    import { once } from 'node:events';
    import { draw } from ${JSON.stringify(new URL('../scripts/draw-image.mjs', import.meta.url).href)};
    await draw({ episodeDir: process.argv[1], slide: 2, lookahead: true, request: async () => {
      process.send('post');
      const [base64] = await once(process, 'message');
      return new Response(Buffer.from(base64, 'base64'));
    } });
  `, dir], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  const exit = once(child, 'exit');
  t.after(async () => { child.kill('SIGKILL'); await exit; });
  assert.equal(await Promise.race([once(child, 'message').then(([message]) => message), exit]), 'post');
  assert.equal((await episodeHandoff(dir)).in_progress.slide, 2);

  const work = join(dir, 'drafts/002-a1');
  await withEpisodeLock(dir, async () => {
    child.send(image.toString('base64'));
    const deadline = Date.now() + 5_000;
    while (true) {
      const raw = await readFile(join(work, 'response.bin')).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      if (raw?.equals(image)) break;
      assert.ok(Date.now() < deadline, 'raw checkpoint should not need the episode lock');
      await sleep(25);
    }
    assert.equal(JSON.parse(await readFile(join(work, 'status.json'))).response_sha256, sha256Bytes(image));
    child.kill('SIGKILL');
    assert.deepEqual(await exit, [null, 'SIGKILL']);
  });
  const handoff = await episodeHandoff(dir);
  assert.equal(handoff.next, 'resolve_attempt');
  assert.equal(handoff.blocked.raw_recoverable, true);
  assert.equal(await recoverAttempt(dir, handoff.blocked.path), join(work, 'image.jpg'));
  await assert.rejects(stat(join(dir, LOOKAHEAD_GUARD)), { code: 'ENOENT' });
  await exportSlide(dir, 'drafts/001-a1/image.jpg', 'Checked first slide');
  assert.equal((await episodeHandoff(dir)).page.file, 'drafts/002-a1/image.jpg');
});

for (const missing of ['drafts/002-a1', LOOKAHEAD_LOCK]) {
  test(`a live lookahead blocks drawing and recovery after losing ${missing}`, async t => {
    const dir = await locked(t);
    const image = png('white');
    const first = relative(dir, await draw({ episodeDir: dir, slide: 1, request: () => new Response(image) }));
    const started = Promise.withResolvers();
    const response = Promise.withResolvers();
    const pending = draw({ episodeDir: dir, slide: 2, lookahead: true, request: () => {
      started.resolve();
      return response.promise;
    } });
    await Promise.race([started.promise, pending]);
    const file = join(dir, missing);
    const backup = join(dir, '.test-backup');
    await rename(file, backup);
    try {
      const mismatch = /Lookahead lock and attempt records do not match/;
      const assertBlocked = async () => {
        assert.equal((await episodeHandoff(dir)).next, 'inspect_attempt');
        await assert.rejects(draw({ episodeDir: dir, slide: 2, request: () => assert.fail('unexpected POST') }), mismatch);
        await assert.rejects(recoverAttempt(dir, '002-a1', { note: 'Must not reconcile a live request' }), mismatch);
        await assert.rejects(exportSlide(dir, first, 'Must not write during inconsistent state'), mismatch);
      };
      await assertBlocked();
      await assert.rejects(stat(file), { code: 'ENOENT' });
      if (missing === LOOKAHEAD_LOCK) {
        await writeFile(file, '');
        await assertBlocked();
      }
    } finally {
      await rename(backup, file);
      response.resolve(new Response(image));
      await pending;
    }
  });
}

test('an interrupted legacy lookahead can be recovered after its worker exits', async t => {
  const dir = await locked(t);
  const image = png('white');
  const request = () => new Response(image);
  const first = relative(dir, await draw({ episodeDir: dir, slide: 1, request }));
  const second = await draw({ episodeDir: dir, slide: 2, lookahead: true, request });
  await rm(second);
  await rm(join(second, '..', 'response.bin'));
  await writeFile(join(second, '..', 'status.json'), JSON.stringify({ state: 'in_flight' }));
  const handoff = await episodeHandoff(dir);
  assert.equal(handoff.next, 'resolve_attempt');
  assert.equal(handoff.blocked.slide, 2);
  assert.equal(handoff.in_progress, undefined);
  await assert.rejects(exportSlide(dir, first, 'Checked'), /unblocked episode/);
  await recoverAttempt(dir, handoff.blocked.path, { note: 'Confirmed request did not complete' });
  assert.equal((await episodeHandoff(dir)).next, 'review');
});

for (const [label, response, code] of [
  ['HTTP 429', () => new Response('private diagnostic', { status: 429 }), 'IMG_HTTP_429'],
  ['timeout', () => { throw new DOMException('private diagnostic', 'TimeoutError'); }, 'IMG_TIMEOUT'],
]) {
  test(`${label} blocks the episode, including requests for another page`, async t => {
    const dir = await locked(t);
    let calls = 0;
    const request = () => { calls++; return response(); };
    await assert.rejects(draw({ episodeDir: dir, slide: 1, request }), /Do not retry/);
    for (const slide of [1, 2]) await assert.rejects(draw({ episodeDir: dir, slide, request }), /Episode blocked/);
    await assert.rejects(changeEpisode(dir, 'reopen'), /Episode blocked/);
    const { blocked } = await episodeHandoff(dir);
    assert.equal(blocked.code, code);
    assert.equal(blocked.slide, 1);
    assert.equal(calls, 1);
    await recoverAttempt(dir, blocked.path, { note: 'Verified no usable result and resolved the cause' });
    assert.equal((await episodeHandoff(dir)).page.attempt, '001-a2');
  });
}

test('normalization recovers the recorded response without sending another POST', async t => {
  const dir = await locked(t);
  const raw = png('white');
  let calls = 0;
  const work = await draw({ episodeDir: dir, slide: 1, request: () => { calls++; return new Response(raw); } });
  const saved = await readFile(work);
  await rm(work);
  let handoff = await episodeHandoff(dir);
  assert.equal(handoff.next, 'resolve_attempt');
  assert.equal(handoff.blocked.code, 'IMG_DRAFT_DAMAGED');
  assert.equal(handoff.blocked.raw_recoverable, true);
  const receipt = join(dir, handoff.blocked.path, 'status.json');
  const before = await readFile(receipt);
  await assert.rejects(recoverAttempt(dir, handoff.blocked.path, { note: 'Discard' }), /use --normalize/);
  assert.deepEqual(await readFile(receipt), before);
  await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => assert.fail('unexpected POST') }), /run handoff/);
  const output = execFileSync(process.execPath, ['scripts/draw-image.mjs', '--normalize', dir, `./${handoff.blocked.path}`], { encoding: 'utf8' });
  assert.equal(output.trim(), work);
  assert.deepEqual(await readFile(work), saved);
  assert.equal((await episodeHandoff(dir)).next, 'review');

  const status = join(work, '..', 'status.json');
  const response = join(work, '..', 'response.bin');
  await writeFile(status, JSON.stringify({ ...JSON.parse(await readFile(status)), state: 'received', output: undefined }));
  await rm(response);
  assert.equal((await episodeHandoff(dir)).blocked.raw_recoverable, false);
  await writeFile(response, raw.subarray(0, 20));
  assert.equal((await episodeHandoff(dir)).blocked.raw_recoverable, false);
  await assert.rejects(recoverAttempt(dir, '001-a1'), /No verified response/);
  await writeFile(response, raw);
  handoff = await episodeHandoff(dir);
  assert.equal(handoff.blocked.raw_recoverable, true);
  assert.equal(await recoverAttempt(dir, handoff.blocked.name), work);
  assert.equal((await episodeHandoff(dir)).next, 'review');
  assert.equal(calls, 1);
});

test('a missing or failing decoder cannot discard a saved image', async t => {
  const dir = await locked(t, [page('Page one.')]);
  const raw = png('white');
  const draft = await draw({ episodeDir: dir, slide: 1, request: () => new Response(raw) });
  await rm(draft);
  const { blocked } = await episodeHandoff(dir);
  const status = join(dir, blocked.path, 'status.json');
  const saved = await readFile(status);
  const bin = await temp(t);
  const run = (script, ...args) => spawnSync(process.execPath, [`scripts/${script}.mjs`, ...args], {
    encoding: 'utf8', env: { PATH: bin },
  });
  for (const unavailable of [true, false]) {
    if (!unavailable) await writeFile(join(bin, 'magick'), `#!/bin/sh
printf "identify: memory allocation failed \\140%s' @ error/png.c/ReadPNGImage/1.\\n" "$5" >&2
exit 1
`, { mode: 0o700 });
    const result = run('draw-image', '--reconcile', dir, blocked.path, '--note', 'Discard');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ImageMagick.*before reconciling/);
    assert.deepEqual(await readFile(status), saved);
    const handoff = run('episode-tools', 'handoff', dir);
    assert.equal(handoff.status, 0);
    const resultState = JSON.parse(handoff.stdout);
    assert.equal(resultState.next, 'resolve_attempt');
    assert.equal(resultState.blocked.raw_recoverable, null);
    assert.match(resultState.blocked.raw_issue, /ImageMagick/);
  }
  assert.equal(await recoverAttempt(dir, blocked.path), draft);
});

test('a hash-valid HTTP 200 JSON response is not a recoverable image', async t => {
  const dir = await locked(t, [page('Page one.')]);
  const response = '{"message":"no image"}';
  await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => new Response(response) }), /Do not retry/);
  const { blocked } = await episodeHandoff(dir);
  assert.equal(blocked.state, 'normalize_failed');
  assert.equal(blocked.raw_recoverable, false);
  assert.equal(await readFile(join(dir, blocked.path, 'response.bin'), 'utf8'), response);
  await assert.rejects(recoverAttempt(dir, blocked.path), /No verified response image/);
  await recoverAttempt(dir, blocked.path, { note: 'Confirmed no image and resolved the cause' });
  assert.equal((await episodeHandoff(dir)).next, 'draw');
});

test('a confirmed corrupt image stays on disk and requires reconciliation before another draw', async t => {
  const pngBytes = png('white');
  const jpegBytes = execFileSync('magick', ['-size', '20x30', 'xc:white', 'jpeg:-']);
  const badCrc = Buffer.from(pngBytes);
  badCrc[29] ^= 1; // First byte of the IHDR checksum.
  for (const [label, raw] of [
    ['truncated PNG header', pngBytes.subarray(0, 20)],
    ['truncated PNG data', pngBytes.subarray(0, -2)],
    ['bad PNG header checksum', badCrc],
    ['truncated JPEG data', jpegBytes.subarray(0, -2)],
  ]) await t.test(label, async t => {
    const dir = await locked(t, [page('Page one.')]);
    await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => new Response(raw) }), /Do not retry/);
    const { blocked, next } = await episodeHandoff(dir);
    assert.equal(next, 'resolve_attempt');
    assert.equal(blocked.state, 'normalize_failed');
    assert.equal(blocked.raw_recoverable, false);
    await assert.rejects(recoverAttempt(dir, blocked.path), /No verified response image/);
    await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => assert.fail('unexpected POST') }), /Episode blocked/);
    const note = `Confirmed the saved image is corrupt: ${label}`;
    await recoverAttempt(dir, blocked.path, { note });
    const dirAttempt = join(dir, blocked.path);
    assert.equal(JSON.parse(await readFile(join(dirAttempt, 'status.json'))).reconcile_note, note);
    assert.deepEqual(await readFile(join(dirAttempt, 'response.bin')), raw);
    assert.equal((await episodeHandoff(dir)).page.attempt, '001-a2');
  });
});

test('malformed slide receipts leave the intact draft available for review and export', async t => {
  const dir = await locked(t, [page('Page one.')]);
  const draft = relative(dir, await draw({ episodeDir: dir, slide: 1, request: () => new Response(png('white')) }));
  await exportSlide(dir, draft, 'Original check');
  for (const invalid of ['{', 'null']) {
    await writeFile(join(dir, checkPath(1)), invalid);
    assert.equal((await episodeHandoff(dir)).next, 'review');
    assert.equal((await exportSlide(dir, draft, 'Checked the same draft again')).action, 'exported');
  }
  assert.equal((await episodeHandoff(dir)).next, 'finalize');
});

test('export cannot replace the final JPEG when the receipt is a directory', async t => {
  const dir = await locked(t, [page('Page one.')]);
  const draft = relative(dir, await draw({ episodeDir: dir, slide: 1, request: () => new Response(png('white')) }));
  const { file } = await exportSlide(dir, draft, 'Original check');
  const receipt = join(dir, checkPath(1));
  await rm(receipt);
  await mkdir(receipt);
  const previous = execFileSync('magick', ['-size', '1080x1440', 'xc:green', 'jpg:-']);
  await writeFile(join(dir, file), previous);
  await assert.rejects(exportSlide(dir, draft, 'Checked draft'), /receipt destination is not a regular file/);
  assert.deepEqual(await readFile(join(dir, file)), previous);
});

test('locking cannot replace a readable episode with JSON over the size limit', async t => {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  const ep = { ...await readEpisode(dir), slides: [page('Page one.')], padding: '' };
  const size = Buffer.byteLength(`${JSON.stringify(ep, null, 2)}\n`);
  ep.padding = 'x'.repeat(MAX_EPISODE_JSON_BYTES - size);
  await writeEpisode(dir, ep);
  const file = join(dir, EPISODE_JSON);
  const old = await readFile(file);
  assert.equal(old.length, MAX_EPISODE_JSON_BYTES);
  await assert.rejects(changeEpisode(dir, 'lock'), /Episode JSON too large/);
  assert.deepEqual(await readFile(file), old);
  assert.equal((await episodeHandoff(dir)).next, 'prepare_script');
});

test('locking reserves space for the final status at the JSON size limit', async t => {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  const ep = { ...await readEpisode(dir), slides: [page('Page one.')], padding: '' };
  const size = Buffer.byteLength(`${JSON.stringify({ ...ep, locked_sha256: '0'.repeat(64), status: 'ready_for_review' }, null, 2)}\n`);
  ep.padding = 'x'.repeat(MAX_EPISODE_JSON_BYTES - size + 1);
  await writeEpisode(dir, ep);
  await assert.rejects(changeEpisode(dir, 'lock'), /Episode JSON too large/);
  assert.equal((await readEpisode(dir)).status, 'draft');

  ep.padding = ep.padding.slice(1);
  await writeEpisode(dir, ep);
  await changeEpisode(dir, 'lock');
  const draft = await draw({ episodeDir: dir, slide: 1, request: () => new Response(png('white')) });
  await exportSlide(dir, relative(dir, draft), 'Checked');
  assert.equal((await changeEpisode(dir, 'finalize')).status, 'ready_for_review');
  assert.equal((await stat(join(dir, EPISODE_JSON))).size, MAX_EPISODE_JSON_BYTES);
});

test('a rejected migrated artifact supplies the repair note without a draft', async t => {
  const dir = await locked(t, [page('Imported page.')]);
  const file = 'artifact/images/001.png';
  const bytes = png('white');
  const { episode, validation } = await loadValidated(dir);
  await mkdir(join(dir, 'artifact/images'));
  await mkdir(join(dir, 'artifact/checks'));
  await writeFile(join(dir, file), bytes);
  await writeFile(join(dir, checkPath(1)), JSON.stringify({ image: file, image_sha256: sha256Bytes(bytes),
    slide_content_sha256: validation.slideFingerprints[0], legacy: true, visual_check: { passed: true, note: 'Imported original' } }));
  await writeEpisode(dir, { ...episode, status: 'published', legacy: { bundle: 'verified' } });
  await changeEpisode(dir, 'reopen');
  await rejectImage(dir, `./${file}`, 'Repair the left border');
  await changeEpisode(dir, 'lock');
  assert.equal((await episodeHandoff(dir)).next, 'repair');
  await draw({ episodeDir: dir, slide: 1, request: (_url, { body }) => {
    assert.match(JSON.parse(body).prompt, /Repair the left border/);
    return new Response(png('green'));
  } });
});

test('only visual drafts count toward the attempt limit', async t => {
  const dir = await locked(t, [page('Page one.')]);
  const job = { episodeDir: dir, slide: 1 };
  await assert.rejects(draw({ ...job, request: () => new Response('', { status: 503 }) }), /Do not retry/);
  const { blocked } = await episodeHandoff(dir);
  const resolved = execFileSync(process.execPath, ['scripts/draw-image.mjs', '--reconcile', dir, blocked.path,
    '--note', 'Verified no usable response'], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(resolved), { reconciled: 'drafts/001-a1' });
  for (const [index, color] of ['blue', 'red', 'yellow'].entries()) {
    const draft = await draw({ ...job, request: () => new Response(png(color)) });
    assert.equal(relative(dir, draft), `drafts/001-a${index + 2}/image.jpg`);
    await rejectImage(dir, relative(dir, draft), 'Not usable');
  }
  assert.equal((await episodeHandoff(dir)).next, 'attempt_limit');
  await assert.rejects(draw({ ...job, request: () => assert.fail('unexpected POST') }), /Attempt limit/);
});

test('approved style overrides are confined, sent first and pinned at lock', async t => {
  const dir = await locked(t, [page('A styled page.')]);
  const art = png('pink');
  await changeEpisode(dir, 'reopen');
  const ep = await readEpisode(dir);
  await writeEpisode(dir, { ...ep, style_ref: '../style.png' });
  await assert.rejects(changeEpisode(dir, 'lock'), /Invalid style_ref/);
  await writeFile(join(dir, 'style.png'), art);
  await writeEpisode(dir, { ...ep, style_ref: './style.png' });
  await changeEpisode(dir, 'lock');
  const job = { episodeDir: dir, slide: 1 };
  await draw({ ...job, request: (_url, { body }) => {
    assert.equal(JSON.parse(body).images[0], `data:image/png;base64,${art.toString('base64')}`);
    return new Response(art);
  } });
  await writeFile(join(dir, 'style.png'), png('orange'));
  await assert.rejects(draw({ ...job, request: () => assert.fail('unexpected POST') }), /changed since lock/);
});

test('a tampered locked script cannot send a request, and invalid verbatim cannot lock', async t => {
  const dir = await locked(t);
  const ep = await readEpisode(dir);
  ep.slides[0].text = 'Changed without reopening';
  await writeEpisode(dir, ep);
  await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => assert.fail('unexpected POST') }), /changed since lock/);
  await changeEpisode(dir, 'reopen');
  await writeEpisode(dir, { ...await readEpisode(dir), mode: 'verbatim' });
  await assert.rejects(changeEpisode(dir, 'lock'), /source.txt/);
});

test('historical quote exceptions do not apply when an episode is reopened', async t => {
  const dir = await locked(t, [page('Historical text.')]);
  await writeFile(join(dir, 'source.txt'), 'Different original source.');
  const ep = await readEpisode(dir);
  ep.status = 'published';
  ep.mode = 'verbatim';
  ep.legacy = { bundle: 'verified', verbatim_issue: 'Verbatim check failed: joined slides[].text does not match source (annotate cover/commentary with role or exact_join_first_slide) (source.txt)' };
  await writeEpisode(dir, ep);
  assert.equal((await loadValidated(dir, { requireLock: false })).validation.ok, true);
  await changeEpisode(dir, 'reopen');
  await assert.rejects(changeEpisode(dir, 'lock'), /Verbatim check failed/);
});

test('an unused successful character draft does not block handoff but unresolved attempts do', async t => {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  const ep = await readEpisode(dir);
  const id = 'TEST_CHARACTER';
  const version = 'v1';
  const slides = [{ ...page('A person.'), characters: [{ id, version }] }];
  await writeEpisode(dir, { ...ep, slides });
  const promptFile = join(dir, 'character-prompt.txt');
  await writeFile(promptFile, 'One character, no text.');
  const draft = await draw({ episodeDir: dir, target: `${id}/${version}`, promptFile, request: () => new Response(png('white')) });
  await rm(draft);
  assert.equal((await episodeHandoff(dir)).blocked.code, 'IMG_DRAFT_DAMAGED');
  await writeEpisode(dir, { ...ep, slides: [page('No characters.')] });
  assert.equal((await episodeHandoff(dir)).next, 'prepare_script');
  const status = join(draft, '..', 'status.json');
  await writeFile(status, JSON.stringify({ ...JSON.parse(await readFile(status)), state: 'in_flight' }));
  assert.equal((await episodeHandoff(dir)).next, 'resolve_attempt');
});

test('missing character is generated once and its pinned image is sent with the slide', async t => {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  const id = 'TEST_CHARACTER';
  const version = 'v1';
  const ep = await readEpisode(dir);
  await writeEpisode(dir, { ...ep, slides: [{ ...page('A person.'), characters: [{ id, version }] }] });
  await assert.rejects(changeEpisode(dir, 'lock'), /Missing or unsafe character snapshot/);
  const promptFile = join(dir, 'character-prompt.txt');
  await writeFile(promptFile, 'One character, no text.');
  const job = { episodeDir: dir, target: `${id}/${version}`, promptFile };
  let calls = 0;
  const art = png('purple');
  const draft = await draw({ ...job, request: () => { calls++; return new Response(art); } });
  assert.equal(await draw({ ...job, request: () => assert.fail('unexpected character POST') }), draft);
  const reference = join(dir, 'references', id, version);
  await mkdir(reference, { recursive: true });
  const bytes = await readFile(draft);
  await writeFile(join(reference, 'reference.jpg'), bytes);
  await writeFile(join(reference, 'character.json'), JSON.stringify({ references: ['reference.jpg'], identity: { face: 'Round face' } }));
  await changeEpisode(dir, 'lock');
  await draw({ episodeDir: dir, slide: 1, request: (_url, { body }) => {
    calls++;
    const { images, prompt } = JSON.parse(body);
    assert.match(prompt, /Round face/);
    assert.equal(images.length, 2);
    assert.equal(images[1], `data:image/jpeg;base64,${bytes.toString('base64')}`);
    return new Response(art);
  } });
  assert.equal(calls, 2);
});

test('AGY prepare enforces eligibility, blocking attempts, and lock state while prompt stays read-only', async t => {
  const dir = await locked(t);
  // Read-only prompt works for any slide of a locked script, including slide 2 before slide 1 is drawn.
  assert.match((await episodePrompt(dir, 2)).prompt, /Trang hai\./);
  // AGY --prepare-* enforces strict drawing order.
  await assert.rejects(prepareExternal({ episodeDir: dir, slide: 2 }), /first unfinished/);

  // Simulate an API 503 failure blocking the episode: prepare is blocked, while read-only prompt still inspects.
  await assert.rejects(draw({ episodeDir: dir, slide: 1, request: () => new Response('down', { status: 503 }) }), /Do not retry/);
  const promptBlocked = spawnSync(process.execPath, ['scripts/episode-tools.mjs', 'prompt', dir, '2'], { encoding: 'utf8' });
  assert.equal(promptBlocked.status, 0, promptBlocked.stderr);
  assert.match(JSON.parse(promptBlocked.stdout).prompt, /Trang hai\./);
  await assert.rejects(prepareExternal({ episodeDir: dir, slide: 1 }), /Episode blocked/);

  // Reconcile the 503, then prepare slide 1 via AGY: must register external_pending and block concurrent edits/draws.
  await recoverAttempt(dir, 'drafts/001-a1', { note: 'Verified 503 had no image' });
  const prep = await prepareExternal({ episodeDir: dir, slide: 1 });
  assert.equal(prep.attempt, 'drafts/001-a2');
  assert.equal(JSON.parse(await readFile(join(dir, prep.attempt, 'status.json'), 'utf8')).state, 'external_pending');
  assert.equal((await episodeHandoff(dir)).next, 'wait_for_image');
  assert.equal((await episodeHandoff(dir)).in_progress.external, true);
  await assert.rejects(prepareExternal({ episodeDir: dir, slide: 1 }), /Episode blocked/);
  await assert.rejects(changeEpisode(dir, 'reopen'), /Episode blocked/);

  // Reconciling a cancelled external_pending attempt unblocks without consuming a visual draft slot,
  // and preparing again with identical inputs produces a distinct import_token while preserving request_sha256.
  await recoverAttempt(dir, prep.attempt, { note: 'AGY run cancelled' });
  assert.equal((await episodeHandoff(dir)).next, 'draw');
  const prepAgain = await prepareExternal({ episodeDir: dir, slide: 1 });
  assert.equal(prepAgain.attempt, 'drafts/001-a3');
  assert.equal(prepAgain.request_sha256, prep.request_sha256);
  assert.notEqual(prepAgain.import_token, prep.import_token);
  const ext = await temp(t);
  const raw = join(ext, 'raw.png');
  await writeFile(raw, png('green'));
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepAgain.attempt, importFile: raw, importToken: prep.import_token }), /does not match/);
  const imported = await importExternal({ episodeDir: dir, attempt: prepAgain.attempt, importFile: raw, importToken: prepAgain.import_token });
  assert.equal(imported, join(dir, prepAgain.attempt, 'image.jpg'));
});

test('AGY image-generator prepare + import flow produces identical normalized drafts, lookahead, checks, and bundle', async t => {
  const dir = await locked(t);
  const ext = await temp(t);
  const raw1 = join(ext, 'slide1.png');
  const raw1Repair = join(ext, 'slide1-repair.png');
  const raw2 = join(ext, 'slide2.png');
  const corrupt = join(ext, 'corrupt.png');
  const link = join(ext, 'link.png');
  await writeFile(raw1, png('green'));
  await writeFile(raw1Repair, png('orange'));
  await writeFile(raw2, png('blue'));
  await writeFile(corrupt, Buffer.from('not an image'));
  await symlink(raw1, link);

  // Prepare slide 1 via CLI (--prepare-slide).
  const cliPrep1 = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--prepare-slide', dir, '1'], { encoding: 'utf8' });
  assert.equal(cliPrep1.status, 0, cliPrep1.stderr);
  const prep1 = JSON.parse(cliPrep1.stdout);
  assert.equal(prep1.attempt, 'drafts/001-a1');

  // Invalid / symlink / wrong-token imports fail cleanly without losing external_pending.
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prep1.attempt, importFile: corrupt, importToken: prep1.import_token }), /PNG or JPEG/);
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prep1.attempt, importFile: link, importToken: prep1.import_token }), /Symlink/);
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prep1.attempt, importFile: raw1, importToken: '0'.repeat(64) }), /does not match/);
  assert.equal((await episodeHandoff(dir)).next, 'wait_for_image');

  // Import slide 1 via CLI (--import ... --import-token ...).
  const cliImp1 = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--import', dir, prep1.attempt, raw1, '--import-token', prep1.import_token], { encoding: 'utf8' });
  assert.equal(cliImp1.status, 0, cliImp1.stderr);
  const draft1 = cliImp1.stdout.trim();
  assert.deepEqual(await prepareExternal({ episodeDir: dir, slide: 1 }), { reused: true, file: draft1 });
  assert.deepEqual(await readFile(join(draft1, '..', 'response.bin')), await readFile(raw1));
  assert.equal(JSON.parse(await readFile(join(draft1, '..', 'request.json'), 'utf8')).model, 'agy/image-generator');
  assert.equal(execFileSync('magick', ['identify', '-format', '%m %w %h %Q %[jpeg:sampling-factor]', draft1], { encoding: 'utf8' }), 'JPEG 1080 1440 95 1x1,1x1,1x1');

  // Handoff offers lookahead 2 while slide 1 is in review.
  const h1 = await episodeHandoff(dir);
  assert.equal(h1.next, 'review');
  assert.equal(h1.lookahead, 2);

  // Prepare lookahead slide 2 via CLI (--prepare-lookahead) and reject slide 1 while lookahead 2 is pending!
  const cliPrep2 = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--prepare-lookahead', dir, '2'], { encoding: 'utf8' });
  assert.equal(cliPrep2.status, 0, cliPrep2.stderr);
  const prep2 = JSON.parse(cliPrep2.stdout);
  assert.equal(prep2.attempt, 'drafts/002-a1');
  const hDuring = await episodeHandoff(dir);
  assert.equal(hDuring.next, 'review');
  assert.equal(hDuring.in_progress.slide, 2);
  assert.equal(hDuring.in_progress.external, true);
  assert.equal(hDuring.lookahead, undefined);
  await assert.rejects(changeEpisode(dir, 'reopen'), /Episode blocked/);

  // Reject slide 1 while lookahead 2 is still pending; handoff waits for lookahead 2 to finish importing.
  await rejectImage(dir, relative(dir, draft1), 'Sửa dấu chữ giữ');
  assert.equal((await episodeHandoff(dir)).next, 'wait_for_image');

  // Import lookahead slide 2; handoff then prioritizes repairing slide 1 while keeping slide 2 draft.
  const cliImp2 = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--import', dir, prep2.attempt, raw2, '--import-token', prep2.import_token], { encoding: 'utf8' });
  assert.equal(cliImp2.status, 0, cliImp2.stderr);
  const draft2 = cliImp2.stdout.trim();
  assert.equal(JSON.parse(await readFile(join(draft2, '..', 'request.json'), 'utf8')).plan.lookahead, true);
  assert.equal((await episodeHandoff(dir)).next, 'repair');

  // Cannot reject lookahead draft before reviewing slide 1.
  await assert.rejects(rejectImage(dir, relative(dir, draft2), 'Too early'), /Only the current review draft/);

  // Prepare repair for slide 1: prompt includes the rejection note.
  const prep1b = await prepareExternal({ episodeDir: dir, slide: 1 });
  assert.match(prep1b.prompt, /Sửa lỗi ở lượt trước: Sửa dấu chữ giữ/);
  const draft1b = await importExternal({ episodeDir: dir, attempt: prep1b.attempt, importFile: raw1Repair, importToken: prep1b.import_token });
  assert.notEqual(draft1b, draft1);
  await exportSlide(dir, relative(dir, draft1b), 'Checked slide 1');

  // Now slide 2 is ready for review using the prefetched lookahead draft.
  const h2 = await episodeHandoff(dir);
  assert.equal(h2.next, 'review');
  assert.equal(h2.page.slide, 2);
  assert.equal(h2.page.file, relative(dir, draft2));
  await exportSlide(dir, relative(dir, draft2), 'Checked slide 2');

  assert.equal((await episodeHandoff(dir)).next, 'finalize');
  const finalized = await changeEpisode(dir, 'finalize');
  assert.equal(finalized.status, 'ready_for_review');
  assert.match((await episodePrompt(dir, 1)).prompt, /Giữ nguyên chữ và dấu\./);
  const bundle = await episodeBundle(dir);
  assert.equal(bundle.files.length, 2);
  assert.equal((await changeEpisode(dir, 'publish')).status, 'published');
  assert.match((await episodePrompt(dir, 2)).prompt, /Trang hai\./);
});

test('AGY import rejects stale/tampered requests and recovers from interrupted imports and ImageMagick failures', async t => {
  const dir = await locked(t, [page('Bản cũ.')]);
  const ext = await temp(t);
  const rawOld = join(ext, 'old.png');
  const rawNew = join(ext, 'new.png');
  await writeFile(rawOld, png('green'));
  await writeFile(rawNew, png('blue'));

  // Prepare for old script, reconcile, edit script, re-lock: old attempt and old import_token cannot be imported.
  const prepOld = await prepareExternal({ episodeDir: dir, slide: 1 });
  await recoverAttempt(dir, prepOld.attempt, { note: 'Script revised before import' });
  await changeEpisode(dir, 'reopen');
  const ep = await readEpisode(dir);
  ep.slides[0].text = 'Bản mới đã sửa.';
  await writeEpisode(dir, ep);
  await changeEpisode(dir, 'lock');
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepOld.attempt, importFile: rawOld, importToken: prepOld.import_token }), /pending AGY attempt/);

  const prepNew = await prepareExternal({ episodeDir: dir, slide: 1 });
  assert.notEqual(prepNew.import_token, prepOld.import_token);
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepNew.attempt, importFile: rawOld, importToken: prepOld.import_token }), /does not match/);

  // Tampering with episode.json on disk after prepare must fail import without writing response.bin.
  const epPath = join(dir, EPISODE_JSON);
  const lockedJson = await readFile(epPath);
  const tampered = JSON.parse(lockedJson);
  tampered.slides[0].text = 'Sửa lén.';
  await writeFile(epPath, `${JSON.stringify(tampered, null, 2)}\n`);
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepNew.attempt, importFile: rawNew, importToken: prepNew.import_token }), /changed since lock|not locked/);
  await writeFile(epPath, lockedJson);

  // Crash recovery 1: mismatched response.bin on disk must be rejected without overwriting.
  const rawSaved = join(dir, prepNew.attempt, 'response.bin');
  const statusFile = join(dir, prepNew.attempt, 'status.json');
  await writeFile(rawSaved, await readFile(rawOld));
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepNew.attempt, importFile: rawNew, importToken: prepNew.import_token }), /Existing response\.bin does not match/);
  await rm(rawSaved);

  // Crash recovery 2: interrupted after checkpointing status=received:
  // (a) existing mismatched response.bin -> handoff reports IMG_RAW_MISMATCH (import_resumable: false), not IMG_IMPORT_INCOMPLETE.
  const newBytes = await readFile(rawNew);
  const newHash = sha256Bytes(newBytes);
  await writeFile(statusFile, JSON.stringify({ state: 'received', response_sha256: newHash }));
  await writeFile(rawSaved, await readFile(rawOld));
  const hMismatch = await episodeHandoff(dir);
  assert.equal(hMismatch.next, 'resolve_attempt');
  assert.equal(hMismatch.blocked.code, 'IMG_RAW_MISMATCH');
  assert.equal(hMismatch.blocked.raw_recoverable, false);
  assert.equal(hMismatch.blocked.import_resumable, false);
  assert.equal(hMismatch.blocked.raw_present, true);
  assert.equal(hMismatch.blocked.expected_response_sha256, newHash);
  await assert.rejects(importExternal({ episodeDir: dir, attempt: prepNew.attempt, importFile: rawNew, importToken: prepNew.import_token }), /Existing response\.bin does not match/);
  // Moving mismatched response.bin aside restores IMG_IMPORT_INCOMPLETE (import_resumable: true).
  await rename(rawSaved, join(dir, prepNew.attempt, 'response.bin.mismatch'));
  const hIncomplete = await episodeHandoff(dir);
  assert.equal(hIncomplete.next, 'resolve_attempt');
  assert.equal(hIncomplete.blocked.code, 'IMG_IMPORT_INCOMPLETE');
  assert.equal(hIncomplete.blocked.raw_recoverable, false);
  assert.equal(hIncomplete.blocked.import_resumable, true);
  assert.equal(hIncomplete.blocked.expected_response_sha256, newHash);
  // Simulate ImageMagick failing during resumed --import: response.bin must be written and stay recoverable via --normalize.
  const fakeBin = await temp(t);
  await writeFile(join(fakeBin, 'magick'), '#!/bin/sh\necho "magick failed" >&2\nexit 1\n', { mode: 0o700 });
  const failedImport = spawnSync(process.execPath, [
    'scripts/draw-image.mjs', '--import', dir, prepNew.attempt, rawNew, '--import-token', prepNew.import_token,
  ], { encoding: 'utf8', env: { PATH: fakeBin } });
  assert.equal(failedImport.status, 1);
  assert.match(failedImport.stderr, /raw image preserved in response\.bin/);

  assert.deepEqual(await readFile(rawSaved), newBytes);
  assert.equal(JSON.parse(await readFile(statusFile, 'utf8')).state, 'normalize_failed');
  const hBlocked = await episodeHandoff(dir);
  assert.equal(hBlocked.next, 'resolve_attempt');
  assert.equal(hBlocked.blocked.code, 'IMG_NORMALIZE');
  assert.equal(hBlocked.blocked.raw_recoverable, true);

  // Crash recovery 3: even if interrupted with matching response.bin while status was still external_pending, --import resumes without EEXIST.
  await writeFile(statusFile, JSON.stringify({ state: 'external_pending' }));
  const resumed = await importExternal({ episodeDir: dir, attempt: prepNew.attempt, importFile: rawNew, importToken: prepNew.import_token });
  assert.equal(execFileSync('magick', ['identify', '-format', '%m %w %h %Q %[jpeg:sampling-factor]', resumed], { encoding: 'utf8' }), 'JPEG 1080 1440 95 1x1,1x1,1x1');
  assert.equal((await episodeHandoff(dir)).next, 'review');

  // Verify --normalize also recovers when image.jpg is removed after normalize_failed.
  await rm(resumed);
  await writeFile(statusFile, JSON.stringify({ state: 'normalize_failed', response_sha256: sha256Bytes(newBytes) }));
  const recovered = await recoverAttempt(dir, prepNew.attempt);
  assert.equal(execFileSync('magick', ['identify', '-format', '%m %w %h %Q %[jpeg:sampling-factor]', recovered], { encoding: 'utf8' }), 'JPEG 1080 1440 95 1x1,1x1,1x1');
  assert.equal((await episodeHandoff(dir)).next, 'review');
});

test('AGY image-generator --prepare-character + --import creates normalized character draft and integrates with lock/slide', async t => {
  const { dir } = await createEpisode(await temp(t), 'Test', 'Original request');
  const ext = await temp(t);
  const id = 'AGY_CHAR';
  const version = 'v1';
  const ep = await readEpisode(dir);
  await writeEpisode(dir, { ...ep, slides: [{ ...page('Nhân vật mới.'), characters: [{ id, version }] }] });
  const promptFile = join(dir, 'character-prompt.txt');
  await writeFile(promptFile, 'One character, no text.');
  const rawChar = join(ext, 'char.png');
  const rawSlide = join(ext, 'slide1.png');
  await writeFile(rawChar, png('purple'));
  await writeFile(rawSlide, png('teal'));

  const cliPrepChar = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--prepare-character', dir, `${id}/${version}`, promptFile], { encoding: 'utf8' });
  assert.equal(cliPrepChar.status, 0, cliPrepChar.stderr);
  const prepChar = JSON.parse(cliPrepChar.stdout);
  assert.equal((await episodeHandoff(dir)).next, 'wait_for_image');
  assert.equal((await episodeHandoff(dir)).in_progress.character, `${id}/${version}`);

  const cliImpChar = spawnSync(process.execPath, ['scripts/draw-image.mjs', '--import', dir, prepChar.attempt, rawChar, '--import-token', prepChar.import_token], { encoding: 'utf8' });
  assert.equal(cliImpChar.status, 0, cliImpChar.stderr);
  const charDraft = cliImpChar.stdout.trim();
  assert.equal(JSON.parse(await readFile(join(charDraft, '..', 'request.json'), 'utf8')).model, 'agy/image-generator');
  assert.equal(execFileSync('magick', ['identify', '-format', '%m %w %h %Q %[jpeg:sampling-factor]', charDraft], { encoding: 'utf8' }), 'JPEG 1080 1440 95 1x1,1x1,1x1');

  const hDraft = await episodeHandoff(dir);
  assert.equal(hDraft.next, 'prepare_script');
  assert.deepEqual(hDraft.character_drafts, [{ target: `${id}/${version}`, file: relative(dir, charDraft) }]);

  const reference = join(dir, 'references', id, version);
  await mkdir(reference, { recursive: true });
  await writeFile(join(reference, 'reference.jpg'), await readFile(charDraft));
  await writeFile(join(reference, 'character.json'), JSON.stringify({ references: ['reference.jpg'], identity: { face: 'Calm face' } }));
  await changeEpisode(dir, 'lock');

  const prepSlide = await prepareExternal({ episodeDir: dir, slide: 1 });
  const slideDraft = await importExternal({ episodeDir: dir, attempt: prepSlide.attempt, importFile: rawSlide, importToken: prepSlide.import_token });
  const slideReq = JSON.parse(await readFile(join(slideDraft, '..', 'request.json'), 'utf8'));
  assert.equal(slideReq.model, 'agy/image-generator');
  assert.equal(slideReq.references.length, 2);
  await exportSlide(dir, relative(dir, slideDraft), 'Checked slide with character');
  assert.equal((await changeEpisode(dir, 'finalize')).status, 'ready_for_review');
});

test('createEpisodeFromSourceFile reads confined .txt sources, preserves repo_source with verbatim validation, and blocks escapes', async t => {
  const repoRoot = await temp(t);
  const episodesRoot = join(repoRoot, 'episodes');
  const sourceDir = join(repoRoot, 'sources', 'kinh-tri-an');
  await mkdir(sourceDir, { recursive: true });
  const sourceFile = join(sourceDir, '01-test.txt');
  const content = 'HAI HẠNG NGƯỜI\r\nTrích Kinh Tăng Chi Bộ\r\n#tutap\r\nCó hai hạng người.\r\n';
  await writeFile(sourceFile, content);
  await writeFile(join(sourceDir, 'README.md'), '# Readme\n');
  const outsideFile = join(repoRoot, 'outside.txt');
  await writeFile(outsideFile, 'Outside\nBody\n');
  const linkFile = join(sourceDir, 'link.txt');
  await symlink(outsideFile, linkFile);

  const created = await createEpisodeFromSourceFile(episodesRoot, sourceFile, { repoRoot });
  assert.equal(created.code, 'T1');
  assert.equal(created.title, 'HAI HẠNG NGƯỜI');
  assert.equal(created.repo_source, 'sources/kinh-tri-an/01-test.txt');
  const ep = await readEpisode(created.dir);
  assert.equal(ep.title, 'HAI HẠNG NGƯỜI');
  assert.equal(ep.request, 'HAI HẠNG NGƯỜI\nTrích Kinh Tăng Chi Bộ\n#tutap\nCó hai hạng người.');
  assert.deepEqual(ep.source, { repo_source: 'sources/kinh-tri-an/01-test.txt' });

  await writeFile(join(created.dir, 'source.txt'), 'Có hai hạng người.');
  await writeEpisode(created.dir, {
    ...ep,
    mode: 'verbatim',
    source: { ...ep.source, file: 'source.txt' },
    slides: [
      { ...page('HAI HẠNG NGƯỜI\nTrích Kinh Tăng Chi Bộ'), role: 'cover' },
      { ...page('Có hai hạng người.'), role: 'quote' },
    ],
  });
  const lockedRes = await changeEpisode(created.dir, 'lock');
  assert.equal(lockedRes.status, 'locked');

  const custom = await createEpisodeFromSourceFile(episodesRoot, sourceFile, { repoRoot, title: 'Tiêu đề tùy chỉnh' });
  assert.equal(custom.code, 'T2');
  assert.equal(custom.title, 'Tiêu đề tùy chỉnh');
  assert.equal((await readEpisode(custom.dir)).title, 'Tiêu đề tùy chỉnh');

  await assert.rejects(() => createEpisodeFromSourceFile(episodesRoot, join(sourceDir, 'README.md'), { repoRoot }), /must be a \.txt file/);
  await assert.rejects(() => createEpisodeFromSourceFile(episodesRoot, outsideFile, { repoRoot }), /escapes allowed directory/);
  await assert.rejects(() => createEpisodeFromSourceFile(episodesRoot, linkFile, { repoRoot }), /Symlink is not allowed/);
});

test('pinned static_image closing slide validates, skips draw/lookahead, exports cleanly, and binds lock hash', async t => {
  const root = await temp(t);
  const { dir } = await createEpisode(root, 'Tiêu đề câu hỏi', 'TÊN GỐC\nTrích sách\nCó một câu kinh.\n\nLỜI BÀN\nGiải thích.');
  await mkdir(join(dir, 'references'), { recursive: true });
  const closingRel = 'references/closing-commentary.jpg';
  const closingPath = join(dir, closingRel);
  execFileSync('magick', ['-size', '1080x1440', 'xc:#fbfbf9', '-colorspace', 'sRGB', '-strip', '-sampling-factor', '4:4:4', '-quality', '95', closingPath]);
  await writeFile(join(dir, 'source.txt'), 'Có một câu kinh.');

  // Reject wrong dimensions, non-JPEG, or artifact/draft paths
  const wrongSize = join(dir, 'references', 'small.jpg');
  execFileSync('magick', ['-size', '100x100', 'xc:white', wrongSize]);
  await writeEpisode(dir, {
    ...await readEpisode(dir),
    mode: 'verbatim',
    source: { file: 'source.txt' },
    slides: [
      { ...page('Có một câu kinh.'), role: 'quote' },
      { ...page('Xem thêm lời bàn bên dưới'), role: 'closing', static_image: 'references/small.jpg' },
    ],
  });
  await assert.rejects(() => changeEpisode(dir, 'lock'), /Expected 1080x1440 image/);

  await writeEpisode(dir, {
    ...await readEpisode(dir),
    slides: [
      { ...page('Có một câu kinh.'), role: 'quote' },
      { ...page('Xem thêm lời bàn bên dưới'), role: 'closing', static_image: 'artifact/images/002.jpg' },
    ],
  });
  await assert.rejects(() => changeEpisode(dir, 'lock'), /must point to a pinned asset/);

  // Valid static_image closing slide
  await writeEpisode(dir, {
    ...await readEpisode(dir),
    slides: [
      { ...page('Có một câu kinh.'), role: 'quote' },
      { ...page('Xem thêm lời bàn bên dưới'), role: 'closing', static_image: closingRel },
    ],
  });
  await changeEpisode(dir, 'lock');

  let calls = 0;
  const draft1 = await draw({
    episodeDir: dir,
    slide: 1,
    request: async () => new Response(png('white'), { status: (calls++, 200) }),
  });
  assert.equal(calls, 1);

  // Slide 1 is in review; slide 2 is static_image so lookahead must NOT trigger.
  const h1 = await episodeHandoff(dir);
  assert.equal(h1.next, 'review');
  assert.equal(h1.page.slide, 1);
  assert.equal(h1.lookahead, undefined);
  await assert.rejects(() => exportSlide(dir, closingRel, 'Too early'), /Only the current review draft/);

  await exportSlide(dir, relative(dir, draft1), 'Slide 1 verified');
  const h2 = await episodeHandoff(dir);
  assert.equal(h2.next, 'review');
  assert.equal(h2.page.slide, 2);
  assert.equal(h2.page.file, closingRel);
  assert.equal(h2.page.static_image, true);

  // Calling draw on the static slide reuses it without any API call.
  const reused = await draw({ episodeDir: dir, slide: 2, request: async () => { throw new Error('must not call API'); } });
  assert.equal(reused, closingPath);
  assert.equal(calls, 1);

  const exp = await exportSlide(dir, closingRel, 'Static closing slide verified');
  assert.deepEqual(exp, { action: 'exported', file: 'artifact/images/002.jpg' });
  const expAgain = await exportSlide(dir, closingRel, 'Static closing slide verified');
  assert.deepEqual(expAgain, { action: 'reused', file: 'artifact/images/002.jpg' });

  assert.equal((await episodeHandoff(dir)).next, 'finalize');
  assert.equal((await changeEpisode(dir, 'finalize')).status, 'ready_for_review');
  const bundle = await episodeBundle(dir);
  assert.equal(bundle.files.length, 2);

  // Tampering with pinned static_image invalidates the lock hash.
  execFileSync('magick', ['-size', '1080x1440', 'xc:#f0ece4', '-colorspace', 'sRGB', '-strip', '-sampling-factor', '4:4:4', '-quality', '95', closingPath]);
  await assert.rejects(() => loadValidated(dir), /changed since lock/);
});
