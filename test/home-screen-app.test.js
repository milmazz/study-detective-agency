// The home-screen app: the build's file list (scripts/home-screen-app.mjs)
// and the service worker's offline logic (service-worker/offline.js), run
// against a fake CacheStorage and a fake network. What can go wrong here is
// quiet: an app that opens to Safari's "you're offline" page, a page served
// next to the wrong version's scripts, or a lesson video that never starts
// on the iPad because a saved copy ignored the Range header.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildList, headTags, pageUrl } from '../scripts/home-screen-app.mjs';
import { install, activate, respond, pageKey, filesCache, VIDEOS } from '../service-worker/offline.js';

const ORIGIN = 'https://studydetectiveagency.com';
const abs = (u) => new URL(typeof u === 'string' ? u : u.url, ORIGIN).href;

/* CacheStorage, enough of it: open, match across caches, keys, delete. */
function fakeCaches() {
  const stores = new Map();
  const open = async (name) => {
    if (!stores.has(name)) {
      const entries = new Map();             // href -> { bytes, init }
      stores.set(name, {
        entries,
        async put(req, res) {
          entries.set(abs(req), { bytes: new Uint8Array(await res.arrayBuffer()),
            init: { status: res.status, headers: [...res.headers] } });
        },
        async match(req) {
          const e = entries.get(abs(req));
          return e && new Response(e.bytes, e.init);
        },
        async keys() { return [...entries.keys()].map((u) => new Request(u)); },
        async delete(req) { return entries.delete(abs(req)); },
      });
    }
    return stores.get(name);
  };
  return {
    stores, open,
    async match(req) {
      for (const name of stores.keys()) {
        const hit = await (await open(name)).match(req);
        if (hit) return hit;
      }
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
  };
}

/* The network: serves `files` (path -> string or bytes), logs each request. */
function fakeNetwork(files) {
  const log = [];
  const fetch = async (req) => {
    const path = new URL(req.url).pathname;
    log.push({ path, cache: req.cache, range: req.headers.get('Range') });
    if (!(path in files)) return new Response('Not Found', { status: 404 });
    return new Response(files[path], { headers: { 'Content-Type': path.endsWith('.mp4') ? 'video/mp4' : 'text/html' } });
  };
  return { fetch, log };
}

// A fetch event's request. Not a real Request: Node refuses mode "navigate".
const req = (path, { mode = 'no-cors', method = 'GET', range } = {}) =>
  ({ url: ORIGIN + path, mode, method, headers: new Headers(range ? { Range: range } : {}) });

const VIDEO = '/assets/sky-watch-CzE2o8Up.mp4';
const VIDEO_BYTES = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
const BUILD = {
  version: 'v2',
  refresh: ['/', '/games/math/ledger-files', '/app/manifest.webmanifest'],
  immutable: ['/assets/game-engine-B1nZDpge.js'],
  videos: [VIDEO],
};
const SITE = {
  '/': 'home v2', '/games/math/ledger-files': 'ledger v2', '/app/manifest.webmanifest': '{}',
  '/assets/game-engine-B1nZDpge.js': 'engine', [VIDEO]: VIDEO_BYTES,
};

async function installed(files = SITE) {
  const net = fakeNetwork(files);
  const env = { caches: fakeCaches(), fetch: net.fetch, origin: ORIGIN };
  await install(BUILD, env);
  net.log.length = 0;
  return { env, net };
}

test('pages are listed and looked up by their clean URL', () => {
  assert.equal(pageUrl('index.html'), '/');
  assert.equal(pageUrl('games/math/ledger-files.html'), '/games/math/ledger-files');
  for (const [from, to] of [['/', '/'], ['/index.html', '/'], ['/index', '/'],
    ['/games/math/ledger-files', '/games/math/ledger-files'],
    ['/games/math/ledger-files.html', '/games/math/ledger-files'],
    ['/games/math/ledger-files/', '/games/math/ledger-files']]) {
    assert.equal(pageKey(from), to, from);
  }
});

test('the build list: pages refresh, hashed assets are reused, videos wait, the rest stays out', () => {
  const bundle = {
    'index.html': { fileName: 'index.html', source: '<p>home</p>' },
    'games/math/ledger-files.html': { fileName: 'games/math/ledger-files.html', source: '<p>ledger</p>' },
    'assets/game-engine-B1nZDpge.js': { fileName: 'assets/game-engine-B1nZDpge.js' },
    'assets/sky-watch-CzE2o8Up.mp4': { fileName: 'assets/sky-watch-CzE2o8Up.mp4' },
    'sw.js': { fileName: 'sw.js' }, 'feed.xml': { fileName: 'feed.xml' },
    'video-sizes.json': { fileName: 'video-sizes.json' },
  };
  const list = buildList(bundle, ['manifest.webmanifest', 'icon-180.png']);
  assert.deepEqual(list.refresh, ['/games/math/ledger-files', '/', '/app/icon-180.png', '/app/manifest.webmanifest']);
  assert.deepEqual(list.immutable, ['/assets/game-engine-B1nZDpge.js']);
  assert.deepEqual(list.videos, ['/assets/sky-watch-CzE2o8Up.mp4']);
  assert.match(list.version, /^[0-9a-f]{12}$/);

  // A copy edit changes no URL, but must still make a new service worker.
  const edited = { ...bundle, 'index.html': { fileName: 'index.html', source: '<p>home!</p>' } };
  assert.notEqual(buildList(edited, ['manifest.webmanifest', 'icon-180.png']).version, list.version);
  assert.equal(buildList(bundle, ['manifest.webmanifest', 'icon-180.png']).version, list.version);
  assert.notEqual(buildList(bundle, ['manifest.webmanifest', 'icon-180.png'], ['new icon bytes']).version, list.version);
});

test('every page links the manifest; the worker is registered only in the built home-screen app', () => {
  const dev = headTags(false);
  assert.ok(dev.some((t) => t.attrs?.rel === 'manifest'));
  assert.ok(dev.some((t) => t.attrs?.rel === 'apple-touch-icon'));
  assert.ok(!dev.some((t) => t.tag === 'script'));
  const script = headTags(true).find((t) => t.tag === 'script').children;
  assert.match(script, /display-mode: standalone/);
  assert.match(script, /navigator\.standalone/);
  assert.match(script, /register\('\/sw\.js'\)/);
});

test('install saves every page and asset, fetching pages past the HTTP cache', async () => {
  const net = fakeNetwork(SITE);
  const env = { caches: fakeCaches(), fetch: net.fetch, origin: ORIGIN };
  await install(BUILD, env);
  const files = env.caches.stores.get(filesCache(BUILD));
  assert.deepEqual([...files.entries.keys()].sort(), [...BUILD.refresh, ...BUILD.immutable].map(abs).sort());
  assert.ok(net.log.every((r) => r.cache === 'no-cache'));
  assert.ok(!net.log.some((r) => r.path === VIDEO), 'videos are not saved up front');
});

test('install reuses an earlier version\'s copy of a hashed asset, but fetches pages again', async () => {
  const net = fakeNetwork(SITE);
  const env = { caches: fakeCaches(), fetch: net.fetch, origin: ORIGIN };
  await install({ ...BUILD, version: 'v1' }, env);
  net.log.length = 0;
  await install(BUILD, env);
  assert.deepEqual(net.log.map((r) => r.path).sort(), [...BUILD.refresh].sort());
});

test('install fails when a file is missing, so a half-saved version never goes live', async () => {
  const { [BUILD.immutable[0]]: _, ...broken } = SITE;
  const env = { caches: fakeCaches(), fetch: fakeNetwork(broken).fetch, origin: ORIGIN };
  await assert.rejects(install(BUILD, env), /game-engine-B1nZDpge\.js: 404/);
});

test('activate drops older versions and videos the build no longer has', async () => {
  const { env } = await installed();
  await install({ ...BUILD, version: 'v1' }, env);
  const videos = await env.caches.open(VIDEOS);
  await videos.put(VIDEO, new Response(VIDEO_BYTES));
  await videos.put('/assets/old-lesson-Aaaaaaaa.mp4', new Response('old'));
  await activate(BUILD, env);
  assert.deepEqual(await env.caches.keys(), [filesCache(BUILD), VIDEOS]);
  assert.deepEqual([...videos.entries.keys()], [abs(VIDEO)]);
});

test('offline, every page and asset comes from the saved copy, under any spelling of its URL', async () => {
  const { env, net } = await installed();
  env.fetch = async () => { throw new TypeError('offline'); };
  for (const [path, body] of [['/', 'home v2'], ['/index.html', 'home v2'], ['/?utm=x', 'home v2'],
    ['/games/math/ledger-files', 'ledger v2'], ['/games/math/ledger-files.html', 'ledger v2'],
    ['/games/math/ledger-files/', 'ledger v2'], ['/assets/game-engine-B1nZDpge.js', 'engine']]) {
    assert.equal(await (await respond(req(path, { mode: 'navigate' }), BUILD, env, () => {})).text(), body, path);
  }
  assert.equal(net.log.length, 0);
});

test('a page the build doesn\'t know: the network if it answers, else a redirect home', async () => {
  const { env } = await installed({ ...SITE, '/games/math/new-game': 'new' });
  assert.equal(await (await respond(req('/games/math/new-game', { mode: 'navigate' }), BUILD, env, () => {})).text(), 'new');
  env.fetch = async () => { throw new TypeError('offline'); };
  const res = await respond(req('/games/math/new-game', { mode: 'navigate' }), BUILD, env, () => {});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('Location'), ORIGIN + '/');
});

test('the worker leaves other origins, POSTs and unknown files to the browser', async () => {
  const { env } = await installed();
  assert.equal(respond({ ...req('/'), url: 'https://fonts.example/x.css' }, BUILD, env, () => {}), null);
  assert.equal(respond(req('/', { method: 'POST' }), BUILD, env, () => {}), null);
  assert.equal(respond(req('/feed.xml'), BUILD, env, () => {}), null);
});

test('a video plays from the network the first time and is saved whole for next time', async () => {
  const { env, net } = await installed();
  const pending = [];
  const res = await respond(req(VIDEO, { range: 'bytes=0-1' }), BUILD, env, (p) => pending.push(p));
  assert.ok(net.log.some((r) => r.range === 'bytes=0-1'), 'the first play is passed through as asked');
  // The player's next range request arrives while the download is running.
  await respond(req(VIDEO, { range: 'bytes=0-' }), BUILD, env, (p) => pending.push(p));
  await Promise.all(pending);
  assert.equal(res.status, 200);
  assert.equal(net.log.filter((r) => r.path === VIDEO && !r.range).length, 1, 'one whole-file download');
  const saved = await (await env.caches.open(VIDEOS)).match(VIDEO);
  assert.deepEqual(new Uint8Array(await saved.arrayBuffer()), VIDEO_BYTES);
});

test('a saved video answers ranges the way Safari needs', async () => {
  const { env, net } = await installed();
  await (await env.caches.open(VIDEOS)).put(VIDEO, new Response(VIDEO_BYTES, { headers: { 'Content-Type': 'video/mp4' } }));
  const ask = (opts) => respond(req(VIDEO, opts), BUILD, env, () => {});

  const probe = await ask({ range: 'bytes=0-1' });            // Safari's first request
  assert.equal(probe.status, 206);
  assert.equal(probe.headers.get('Content-Range'), 'bytes 0-1/1000');
  assert.equal(probe.headers.get('Content-Length'), '2');
  assert.equal(probe.headers.get('Content-Type'), 'video/mp4');
  assert.deepEqual(new Uint8Array(await probe.arrayBuffer()), VIDEO_BYTES.slice(0, 2));

  const seek = await ask({ range: 'bytes=600-' });            // a chapter link
  assert.equal(seek.headers.get('Content-Range'), 'bytes 600-999/1000');
  assert.deepEqual(new Uint8Array(await seek.arrayBuffer()), VIDEO_BYTES.slice(600));

  const whole = await ask();
  assert.equal(whole.status, 200);
  assert.equal(whole.headers.get('Accept-Ranges'), 'bytes');
  assert.equal((await whole.arrayBuffer()).byteLength, 1000);

  const past = await ask({ range: 'bytes=5000-' });
  assert.equal(past.status, 416);
  assert.equal(past.headers.get('Content-Range'), 'bytes */1000');

  const head = await ask({ method: 'HEAD', range: 'bytes=0-1' });
  assert.equal(head.status, 206);
  assert.equal(head.body, null);
  assert.equal(net.log.length, 0, 'a saved video never touches the network');
});

test('a redirected answer is saved as a plain one (Safari won\'t show a redirected page from a worker)', async () => {
  const net = fakeNetwork(SITE);
  const fetch = async (r) => {
    const res = await net.fetch(r);
    Object.defineProperty(res, 'redirected', { value: true });
    return res;
  };
  const env = { caches: fakeCaches(), fetch, origin: ORIGIN };
  let put;
  const real = env.caches.open;
  env.caches.open = async (name) => {
    const c = await real(name);
    return { ...c, put: async (k, r) => { put ??= r; return c.put(k, r); } };
  };
  await install(BUILD, env);
  assert.equal(put.redirected, false);
});
