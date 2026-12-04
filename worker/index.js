/*
  The site's Worker script. Almost every request never reaches it: Cloudflare
  serves dist/ straight from Workers Static Assets. Only the paths listed in
  wrangler.jsonc's assets.run_worker_first come here, and that is the lesson
  videos (/assets/*.mp4).

  Why the videos: Static Assets ignores the Range header. Asked for
  `Range: bytes=0-1`, it answers 200 with the whole 19 MB file and no
  Content-Range or Accept-Ranges. Safari on iPhone and iPad starts a <video>
  with exactly that probe and won't play unless the answer is a 206, and
  seeking (the chapter links under each video) needs ranges in every browser.
  Cloudflare documents the gap and this workaround: route the paths to the
  Worker and build the 206 from env.ASSETS.fetch().
  https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/

  It handles one range per request (bytes=a-b, bytes=a-, bytes=-n), which is
  all video players ask for. Anything else (a list of ranges, a malformed
  header, an If-Range for a different file) gets the whole file as a 200,
  which HTTP allows. test/range-worker.test.js covers each case.

  A 206 states the file's total size, and the ASSETS response has no
  Content-Length header in the Workers runtime, so the sizes come from
  /video-sizes.json, which the build writes (scripts/video-sizes.mjs).
*/
import { VIDEO_SIZES } from '../scripts/video-sizes.mjs';

export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    if (res.status !== 200) return res;
    return withByteRanges(request, res, await sizeOf(env, res, new URL(request.url).pathname));
  }
};

// video-sizes.json, read once per isolate. Keyed by the binding so a fresh
// one (a new deploy, or each test) reads its own copy.
const manifests = new WeakMap();

/* The file's size in bytes, or NaN when it can't be known. */
async function sizeOf(env, res, pathname) {
  const declared = res.headers.get('Content-Length');   // local dev tools send it
  if (declared !== null && declared !== '') return Number(declared);
  let sizes = manifests.get(env.ASSETS);
  if (!sizes) {
    sizes = await readManifest(env.ASSETS);
    if (!sizes) return NaN;                              // not cached: try again next time
    manifests.set(env.ASSETS, sizes);
  }
  return Object.hasOwn(sizes, pathname) ? sizes[pathname] : NaN;
}

/*
  video-sizes.json as an object, or null when it is missing or unreadable.
  A broken manifest must not break the videos: without sizes they still play
  as whole-file 200s.
*/
async function readManifest(assets) {
  try {
    // Any origin will do: the binding only looks at the path.
    const r = await assets.fetch(new URL(VIDEO_SIZES, 'https://assets.local'));
    if (!r.ok) {
      r.body?.cancel();
      return null;
    }
    const sizes = await r.json();
    return sizes !== null && typeof sizes === 'object' ? sizes : null;
  } catch {
    return null;
  }
}

/*
  The asset response, answered as the Range header asks: 206, 416, or 200.
  `size` is the file's length in bytes; without it, the whole file goes out.

  The 200 and 206 keep the ASSETS response's headers, which already carry the
  /assets/* policy from public/_headers (year-long immutable cache, nosniff;
  a 304 the Worker passes through untouched arrives with both). That file
  stays the one place the policy is written.
*/
export function withByteRanges(request, res, size) {
  if (!Number.isSafeInteger(size) || size < 0) return res;
  const headers = new Headers(res.headers);
  headers.set('Accept-Ranges', 'bytes');

  const header = request.headers.get('Range');
  const ifRange = request.headers.get('If-Range');
  // If-Range names the copy the client already has part of. Only a strong
  // ETag match counts (RFC 9110 §13.1.5); anything else gets the whole file.
  const etag = res.headers.get('ETag');
  const range = header && (!ifRange || (etag && !etag.startsWith('W/') && ifRange === etag))
    ? parseRange(header, size) : null;
  if (!range) return new Response(res.body, { status: 200, headers });

  if (range === 'unsatisfiable') {
    res.body?.cancel();
    // Not the video's year-long cache: a cache keys on the URL, not the
    // Range header, so a stored 416 could answer later requests for the video.
    return new Response(null, { status: 416, headers: {
      'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' } });
  }

  const { start, end } = range, length = end - start + 1;
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(length));
  if (request.method === 'HEAD' || !res.body) {
    res.body?.cancel();
    return new Response(null, { status: 206, headers });
  }
  let body = start === 0 && end === size - 1 ? res.body : sliceBody(res.body, start, end);
  // In the Workers runtime a streamed body is sent chunked unless its length
  // is declared this way; Node (the tests) has no FixedLengthStream.
  if (typeof FixedLengthStream === 'function') {
    const fixed = new FixedLengthStream(length);
    body.pipeTo(fixed.writable).catch(() => {});
    body = fixed.readable;
  }
  return new Response(body, { status: 206, headers });
}

/*
  One byte range from a Range header, for a file of `size` bytes:
  { start, end } (inclusive), 'unsatisfiable' (answer 416), or null (ignore
  the header and send the whole file).
*/
export function parseRange(header, size) {
  if (!size) return null;
  const m = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  if (m[1] === '') {                                   // bytes=-n: the last n bytes
    const n = Number(m[2]);
    return n === 0 ? 'unsatisfiable' : { start: Math.max(0, size - n), end: size - 1 };
  }
  const start = Number(m[1]);
  if (m[2] !== '' && Number(m[2]) < start) return null; // bytes=5-2 is invalid
  if (start >= size) return 'unsatisfiable';
  return { start, end: m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1) };
}

/*
  Bytes start..end (inclusive) of a stream, passed through as views on the
  chunks that arrive (no copying). Once `end` is sent it stops, which cancels
  the rest of the file instead of reading all 19 MB for a two-byte probe.
*/
export function sliceBody(body, start, end) {
  let at = 0;                                          // file offset of the next chunk
  return body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      const from = Math.max(start - at, 0), to = Math.min(end + 1 - at, chunk.byteLength);
      at += chunk.byteLength;
      if (from < to) controller.enqueue(chunk.subarray(from, to));
      if (at > end) controller.terminate();
    }
  }));
}
