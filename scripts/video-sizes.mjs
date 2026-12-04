/*
  /video-sizes.json: the byte size of every lesson video the build emits,
  keyed by the path it is served at ({"/assets/dottie-bake-sale-D6j6yDwC.mp4":
  19082812}).

  worker/index.js needs it to answer Range requests. A 206 must give the
  file's total size in Content-Range before the first byte goes out, and the
  Worker reads each video through the ASSETS binding, whose response has no
  Content-Length header in the Workers runtime (the runtime knows the length
  and sends it to the browser, but doesn't expose it to the script). The build
  knows every size when it emits the file, so it writes them down here.

  No Node imports: the Worker imports VIDEO_SIZES from this file.
*/
export const VIDEO_SIZES = '/video-sizes.json';

/* { "/assets/<file>.mp4": bytes } for every video in a Rollup bundle. */
export function videoSizes(bundle) {
  const sizes = {};
  for (const f of Object.values(bundle)) {
    if (f.type !== 'asset' || !f.fileName.endsWith('.mp4')) continue;
    sizes['/' + f.fileName] = typeof f.source === 'string' ? new TextEncoder().encode(f.source).length : f.source.length;
  }
  return sizes;
}

/* The Vite plugin: emits /video-sizes.json into dist/ on every build. */
export function videoSizesPlugin() {
  return {
    name: 'video-sizes',
    generateBundle(_, bundle) {
      this.emitFile({ type: 'asset', fileName: VIDEO_SIZES.slice(1), source: JSON.stringify(videoSizes(bundle), null, 2) + '\n' });
    },
  };
}
