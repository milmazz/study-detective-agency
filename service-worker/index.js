/*
  The service worker the home-screen app installs (served at /sw.js). The
  build bundles this file into one plain script and writes the build's file
  list in place of __SDA_BUILD__ (scripts/home-screen-app.mjs). What it does
  with that list is in offline.js.

  Updates: skipWaiting() lets a new version take over as soon as it has saved
  its files, instead of waiting for every open page to close (an app on the
  home screen may never close). Nothing reloads: the page on screen carries on
  with what it already loaded, and the next page she opens comes from the new
  version.
*/
import { install, activate, respond } from './offline.js';

const BUILD = __SDA_BUILD__;
const env = { caches: self.caches, fetch: (r) => self.fetch(r), origin: self.location.origin };

self.addEventListener('install', (event) => {
  event.waitUntil(install(BUILD, env).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activate(BUILD, env).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const response = respond(event.request, BUILD, env, (p) => event.waitUntil(p));
  if (response) event.respondWith(response);
});
