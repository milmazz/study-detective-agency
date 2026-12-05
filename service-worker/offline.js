/*
  The home-screen app's offline logic, kept apart from the service worker's
  event wiring (service-worker/index.js) so node --test can drive it with a
  fake CacheStorage (test/home-screen-app.test.js).

  `build` is what scripts/home-screen-app.mjs writes into /sw.js for each
  build:
    version    a hash of the build: a new one means a new service worker
    refresh    URLs fetched again on every install: the pages (by their clean
               URL, /games/math/ledger-files) and the unhashed files in
               public/app/ (the manifest and icons)
    immutable  Vite's content-hashed files under /assets/: the same URL is the
               same bytes, so a copy saved by an earlier version is reused
    videos     the lesson videos, saved the first time each one plays rather
               than up front (they are 86 MB of the site's 89)

  `env` is { caches, fetch, origin }: the service worker's own, or fakes.

  There are two caches. sda-files-<version> holds one build's pages and assets,
  so a version only ever serves its own matched set, and the old one goes when
  the new one activates. sda-videos outlives versions; each activation drops
  the videos the new build no longer has.
*/
import { parseRange } from '../worker/index.js';

const FILES_PREFIX = 'sda-files-';
export const VIDEOS = 'sda-videos';
export const filesCache = (build) => FILES_PREFIX + build.version;

/*
  Saves every page and asset of the build. Throws if any of them fails, which
  fails the install: the browser keeps the old version and tries again on a
  later visit, so a half-saved build never goes live.
*/
export async function install(build, env) {
  const cache = await env.caches.open(filesCache(build));
  const save = async (url, reuse) => {
    const kept = reuse && await env.caches.match(url);
    await cache.put(url, kept || await fetchWhole(env, url));
  };
  await Promise.all([
    ...build.refresh.map((url) => save(url, false)),
    ...build.immutable.map((url) => save(url, true)),
  ]);
}

/* Drops older versions' files, and saved videos this build no longer has. */
export async function activate(build, env) {
  const current = filesCache(build);
  for (const name of await env.caches.keys()) {
    if (name.startsWith(FILES_PREFIX) && name !== current) await env.caches.delete(name);
  }
  const videos = await env.caches.open(VIDEOS);
  for (const request of await videos.keys()) {
    if (!build.videos.includes(new URL(request.url).pathname)) await videos.delete(request);
  }
}

/*
  The response for a fetch event, or null to leave the request to the browser.
  It has to decide synchronously (respondWith must be called before the event
  handler returns), so it only looks at the URL here and does the cache work
  in the promise it returns. `waitUntil` keeps the worker alive for a video
  that is still downloading after the response has gone out.
*/
export function respond(request, build, env, waitUntil) {
  const url = new URL(request.url);
  if (url.origin !== env.origin || (request.method !== 'GET' && request.method !== 'HEAD')) return null;

  if (build.videos.includes(url.pathname)) return video(request, url.pathname, env, waitUntil);

  const key = pageKey(url.pathname);
  if (build.refresh.includes(key) || build.immutable.includes(key)) {
    return fromCache(build, env, key).then((hit) => hit || env.fetch(request));
  }
  // A page this build doesn't know (a stale link, a typo): the network if it
  // answers, else a redirect to the homepage rather than the browser's
  // offline error. A redirect, not the homepage served in place: its links
  // are relative (games/math/...), so at /games/math/typo they would lead to
  // /games/math/games/math/...
  if (request.mode === 'navigate') {
    return env.fetch(request).catch(() => Response.redirect(new URL('/', env.origin).href, 302));
  }
  return null;
}

/*
  The clean URL a page is saved under. Production redirects /foo.html,
  /foo/ and /index.html to the clean form (html_handling in wrangler.jsonc);
  offline there is no server to do that, so the worker does it.
*/
export function pageKey(pathname) {
  let p = pathname;
  if (p.endsWith('.html')) p = p.slice(0, -'.html'.length);
  if (p === '/index' || p.endsWith('/index')) p = p.slice(0, -'index'.length);
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p;
}

async function fromCache(build, env, key) {
  const cache = await env.caches.open(filesCache(build));
  return cache.match(key);
}

/*
  A lesson video: from the saved copy if there is one, answering the Range
  header (Safari won't play a video whose server ignores it, see
  worker/index.js). Otherwise straight from the network, while the whole file
  downloads in the background for next time. waitUntil gets its promise
  before the handler returns, which is the only time every browser accepts it.
*/
function video(request, path, env, waitUntil) {
  const saved = env.caches.open(VIDEOS).then((cache) => cache.match(path));
  waitUntil(saved.then((hit) => hit || saveVideo(env, path)));
  return saved.then((hit) => (hit ? byteRange(request, hit) : env.fetch(request)));
}

// One download per video at a time: the player sends several range requests
// before the first save finishes.
const downloading = new Map();

function saveVideo(env, path) {
  if (!downloading.has(path)) {
    const done = fetchWhole(env, path)
      .then(async (res) => (await env.caches.open(VIDEOS)).put(path, res))
      .catch(() => {})                       // no network, or cut off: next play tries again
      .finally(() => downloading.delete(path));
    downloading.set(path, done);
  }
  return downloading.get(path);
}

/*
  A saved video answered as the Range header asks: 206, 416, or the whole
  file as a 200. The ranges are parsed by the same parseRange the Worker uses;
  the bytes come from Blob.slice, which reads only the part asked for.
*/
export async function byteRange(request, saved) {
  const blob = await saved.blob();
  const size = blob.size;
  const headers = new Headers(saved.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.delete('Content-Range');
  const header = request.headers.get('Range');
  const range = header ? parseRange(header, size) : null;
  const body = (b) => (request.method === 'HEAD' ? null : b);

  if (!range) {
    headers.set('Content-Length', String(size));
    return new Response(body(blob), { status: 200, headers });
  }
  if (range === 'unsatisfiable') {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } });
  }
  const { start, end } = range;
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(body(blob.slice(start, end + 1)), { status: 206, headers });
}

/*
  A whole file from the network, past the browser's HTTP cache (a page cached
  for five minutes could pair an old page with new assets). Throws unless the
  answer is a 200. A redirected response is copied into a fresh one: Safari
  refuses to show a page the service worker answers with a response that was
  redirected.
*/
async function fetchWhole(env, path) {
  const res = await env.fetch(new Request(new URL(path, env.origin), { cache: 'no-cache' }));
  if (res.status !== 200) throw new Error(`${path}: ${res.status}`);
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}
