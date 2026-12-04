// worker/index.js answers byte-range requests for the lesson videos.
// Workers Static Assets ignores the Range header (200 and the whole file),
// and Safari on iPhone and iPad won't play a <video> without 206 answers, so
// a wrong answer here fails silently: the video just never starts on an iPad.
// These run the Worker against a fake ASSETS binding that serves the file in
// uneven chunks, the way a stream from asset storage arrives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { parseRange } from '../worker/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZE = 1000;
const FILE = Uint8Array.from({ length: SIZE }, (_, i) => i % 251);
const ETAG = '"e3f987750faeeb95a855a95ee8c371b0"';
const URL_ = 'https://studydetectiveagency.com/assets/dottie-bake-sale-D6j6yDwC.mp4';

// A fake env.ASSETS: the whole file as a 200, like Static Assets sends it,
// streamed in chunks of 1, 7, 64, 300... bytes so slices cross boundaries.
// `pulled` counts the bytes the Worker actually read from it.
function assets({ status = 200, headers = {} } = {}) {
  const env = { pulled: 0, cancelled: false, seen: null };
  env.ASSETS = {
    async fetch(request) {
      env.seen = request;
      if (status !== 200) return new Response('Not Found', { status });
      const sizes = [1, 7, 64, 300, 128, 500];
      let at = 0, k = 0;
      const body = new ReadableStream({
        pull(c) {
          if (at >= SIZE) return c.close();
          const n = Math.min(sizes[k++ % sizes.length], SIZE - at);
          c.enqueue(FILE.slice(at, at + n)); at += n; env.pulled = at;
        },
        cancel() { env.cancelled = true; }
      });
      return new Response(body, { status: 200, headers: {
        'Content-Type': 'video/mp4', 'Content-Length': String(SIZE), 'ETag': ETAG, ...headers } });
    }
  };
  return env;
}
const get = (headers = {}, method = 'GET') => new Request(URL_, { method, headers });
const bytes = async (res) => new Uint8Array(await res.arrayBuffer());

test('without a Range header: 200, the whole file, and Accept-Ranges says ranges work', async () => {
  const res = await worker.fetch(get(), assets());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Accept-Ranges'), 'bytes');
  assert.deepEqual(await bytes(res), FILE);
});

test("Safari's first probe, bytes=0-1, gets a 206 with exactly two bytes", async () => {
  const res = await worker.fetch(get({ Range: 'bytes=0-1' }), assets());
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), `bytes 0-1/${SIZE}`);
  assert.equal(res.headers.get('Content-Length'), '2');
  assert.equal(res.headers.get('Content-Type'), 'video/mp4');
  assert.deepEqual(await bytes(res), FILE.slice(0, 2));
});

test('a range in the middle comes back byte for byte, across chunk boundaries', async () => {
  for (const [a, b] of [[5, 10], [7, 71], [72, 371], [371, 372], [999, 999], [0, 999]]) {
    const res = await worker.fetch(get({ Range: `bytes=${a}-${b}` }), assets());
    assert.equal(res.status, 206, `bytes=${a}-${b}`);
    assert.equal(res.headers.get('Content-Range'), `bytes ${a}-${b}/${SIZE}`);
    assert.equal(res.headers.get('Content-Length'), String(b - a + 1));
    assert.deepEqual(await bytes(res), FILE.slice(a, b + 1), `bytes=${a}-${b}`);
  }
});

test('an open-ended range runs to the end; a suffix range is the last n bytes', async () => {
  let res = await worker.fetch(get({ Range: 'bytes=900-' }), assets());
  assert.equal(res.headers.get('Content-Range'), `bytes 900-999/${SIZE}`);
  assert.deepEqual(await bytes(res), FILE.slice(900));
  res = await worker.fetch(get({ Range: 'bytes=-50' }), assets());
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), `bytes 950-999/${SIZE}`);
  assert.deepEqual(await bytes(res), FILE.slice(950));
});

test('an end past the file is clamped to the last byte', async () => {
  const res = await worker.fetch(get({ Range: 'bytes=990-5000' }), assets());
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), `bytes 990-999/${SIZE}`);
  assert.deepEqual(await bytes(res), FILE.slice(990));
});

test('a range that starts past the end is a 416 that says how big the file is', async () => {
  const res = await worker.fetch(get({ Range: `bytes=${SIZE}-` }), assets());
  assert.equal(res.status, 416);
  assert.equal(res.headers.get('Content-Range'), `bytes */${SIZE}`);
  assert.equal((await bytes(res)).length, 0);
});

test('it stops reading the file once the range is sent', async () => {
  const env = assets();
  const res = await worker.fetch(get({ Range: 'bytes=0-1' }), env);
  await bytes(res);
  assert.ok(env.pulled < SIZE, `read ${env.pulled} of ${SIZE} bytes for a 2-byte range`);
});

test('ranges it does not handle get the whole file as a 200, which HTTP allows', async () => {
  for (const r of ['bytes=0-1,5-6', 'bytes=5-2', 'items=0-1', 'bytes=', 'bytes=-']) {
    const res = await worker.fetch(get({ Range: r }), assets());
    assert.equal(res.status, 200, r);
    assert.deepEqual(await bytes(res), FILE, r);
  }
});

test('If-Range: a matching ETag gets the range, a changed file gets all of it', async () => {
  let res = await worker.fetch(get({ Range: 'bytes=0-1', 'If-Range': ETAG }), assets());
  assert.equal(res.status, 206);
  res = await worker.fetch(get({ Range: 'bytes=0-1', 'If-Range': '"something-else"' }), assets());
  assert.equal(res.status, 200);
  assert.deepEqual(await bytes(res), FILE);
});

test('HEAD with a Range gets the 206 headers and no body', async () => {
  const res = await worker.fetch(get({ Range: 'bytes=0-1' }, 'HEAD'), assets());
  assert.equal(res.status, 206);
  assert.equal(res.headers.get('Content-Range'), `bytes 0-1/${SIZE}`);
  assert.equal(res.body, null);
});

test('a missing asset passes through untouched', async () => {
  const res = await worker.fetch(get({ Range: 'bytes=0-1' }), assets({ status: 404 }));
  assert.equal(res.status, 404);
});

// _headers rules don't apply to a Response the Worker builds, so the Worker
// sets the /assets/* policy itself. Without it a 19 MB video would be
// re-downloaded on every visit.
test('video responses keep the year-long immutable cache and nosniff', async () => {
  for (const h of [{}, { Range: 'bytes=0-1' }]) {
    const res = await worker.fetch(get(h), assets({ headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' } }));
    assert.equal(res.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
    assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(res.headers.get('ETag'), ETAG);
  }
});

test('parseRange follows RFC 9110 for a single range', () => {
  assert.deepEqual(parseRange('bytes=0-1', 10), { start: 0, end: 1 });
  assert.deepEqual(parseRange('Bytes=3-', 10), { start: 3, end: 9 });
  assert.deepEqual(parseRange('bytes=-3', 10), { start: 7, end: 9 });
  assert.deepEqual(parseRange('bytes=-30', 10), { start: 0, end: 9 });
  assert.deepEqual(parseRange('bytes=8-30', 10), { start: 8, end: 9 });
  assert.equal(parseRange('bytes=10-', 10), 'unsatisfiable');
  assert.equal(parseRange('bytes=-0', 10), 'unsatisfiable');
  assert.equal(parseRange('bytes=0-1,4-5', 10), null);
  assert.equal(parseRange('bytes=5-2', 10), null);
  assert.equal(parseRange('bytes=0-1', 0), null);
});

// The routing lives in wrangler.jsonc. If the videos stop going through the
// Worker, every test above still passes and iPads break again.
test('wrangler.jsonc sends the videos, and only the videos, through the Worker', () => {
  const src = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const cfg = JSON.parse(src);
  assert.equal(cfg.main, 'worker/index.js');
  assert.ok(fs.existsSync(path.join(ROOT, cfg.main)), `${cfg.main} is missing`);
  assert.equal(cfg.assets.binding, 'ASSETS');
  assert.deepEqual(cfg.assets.run_worker_first, ['/assets/*.mp4']);
});
