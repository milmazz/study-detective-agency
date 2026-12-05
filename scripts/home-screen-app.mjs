/*
  The home-screen app: the build half. On an iPad, Safari's Share -> Add to
  Home Screen turns the site into an app with its own icon that opens
  full-screen and plays offline. Three pieces make that work:

  1. public/app/: the web app manifest (name, colours, start page) and the
     icons. They keep stable, unhashed URLs because the manifest names the
     icons and every page names the manifest.

  2. Tags in every page's <head>, added here so no page has to carry them by
     hand (a new game gets them without anyone remembering): the manifest
     link, the apple-touch-icon iOS uses for the home screen, and a short
     script that registers the service worker.

     The script registers it only when the page is running as the home-screen
     app (display-mode: standalone). The website in a browser tab is left
     exactly as it was: no files saved, no second download of each video it
     plays. On iOS the home-screen app keeps its own storage, apart from
     Safari's, so the worker it registers is the app's alone.

  3. /sw.js: service-worker/index.js bundled into one plain script (no
     imports, so it loads as a classic worker), with __SDA_BUILD__ replaced by
     this build's file list. That list is the whole difference between two
     versions of sw.js, so a deploy that changes anything changes sw.js, and
     the browser installs it the next time the app opens a page.
*/
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const APP_DIR = path.join(ROOT, 'public', 'app');
const SW_ENTRY = 'service-worker';
const PLACEHOLDER = '__SDA_BUILD__';

export const MANIFEST = '/app/manifest.webmanifest';
export const TOUCH_ICON = '/app/icon-180.png';

/* The URL a built page is served at: games/math/foo.html -> /games/math/foo. */
export function pageUrl(fileName) {
  const clean = '/' + fileName.slice(0, -'.html'.length);
  return clean === '/index' ? '/' : clean.replace(/\/index$/, '');
}

/*
  The file list sw.js carries (see service-worker/offline.js for what each
  part means). `bundle` is Rollup's output bundle, `appFiles` the names of the
  files in public/app/, `extra` more bytes to fold into the version (the
  worker's code and the app files' contents).
*/
export function buildList(bundle, appFiles, extra = []) {
  const refresh = [], immutable = [], videos = [];
  const hash = crypto.createHash('sha256');
  for (const f of Object.values(bundle).sort((a, b) => a.fileName.localeCompare(b.fileName))) {
    const name = f.fileName;
    if (name === 'sw.js' || name.endsWith('.map')) continue;
    if (name.endsWith('.mp4')) videos.push('/' + name);
    else if (name.endsWith('.html')) {
      refresh.push(pageUrl(name));
      hash.update(f.source);                 // a page's URL never changes, its bytes do
    } else if (name.startsWith('assets/')) immutable.push('/' + name);
    // anything else (feed.xml, video-sizes.json) isn't part of the app
    hash.update(name);
  }
  for (const name of [...appFiles].sort()) refresh.push('/app/' + name);
  for (const bytes of extra) hash.update(bytes);
  return { version: hash.digest('hex').slice(0, 12), refresh, immutable, videos };
}

/* The tags every page gets. `register` is false in dev, where there is no sw.js. */
export function headTags(register) {
  const tags = [
    { tag: 'link', attrs: { rel: 'manifest', href: MANIFEST }, injectTo: 'head' },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: TOUCH_ICON }, injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Detective HQ' }, injectTo: 'head' },
  ];
  if (register) {
    tags.push({ tag: 'script', injectTo: 'head', children:
      "if('serviceWorker'in navigator&&(navigator.standalone||matchMedia('(display-mode: standalone)').matches)){" +
      "addEventListener('load',function(){navigator.serviceWorker.register('/sw.js');" +
      "if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();});}" });
  }
  return tags;
}

/* The Vite plugin. */
export function homeScreenApp() {
  let isBuild = false;
  return {
    name: 'home-screen-app',
    enforce: 'post',                         // after Vite has put the pages into the bundle
    config(_, { command }) {
      isBuild = command === 'build';
      if (!isBuild) return;
      return { build: { rollupOptions: {
        input: { [SW_ENTRY]: path.join(ROOT, 'service-worker', 'index.js') },
        output: { entryFileNames: (chunk) => (chunk.name === SW_ENTRY ? 'sw.js' : 'assets/[name]-[hash].js') },
      } } };
    },
    transformIndexHtml() {
      return headTags(isBuild);
    },
    generateBundle(_, bundle) {
      const sw = bundle['sw.js'];
      if (!sw || sw.type !== 'chunk') this.error('home-screen-app: sw.js was not built');
      if (sw.imports.length) this.error(`home-screen-app: sw.js must not import other chunks (${sw.imports.join(', ')})`);
      if (sw.code.split(PLACEHOLDER).length !== 2) this.error(`home-screen-app: ${PLACEHOLDER} must appear once in sw.js`);
      const appFiles = fs.readdirSync(APP_DIR).filter((f) => !f.startsWith('.'));
      // The version covers the worker's own code too, so a change to it alone
      // still installs into a fresh cache.
      const list = buildList(bundle, appFiles, [sw.code, ...appFiles.map((f) => fs.readFileSync(path.join(APP_DIR, f)))]);
      sw.code = sw.code.replace(PLACEHOLDER, JSON.stringify(list));
    },
  };
}
