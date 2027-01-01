// Rekenen op Niveau © 2026 Op Niveau · service worker voor offline gebruik.
// De app zelf (index.html) gaat eerst via het netwerk, zodat een nieuwe versie direct doorkomt. Antwoordt het netwerk niet binnen
// 2 seconden (traag schoolnetwerk), dan start de bewaarde versie meteen en wordt de nieuwe op de achtergrond opgehaald.
// index.html is klein: de app-code zelf staat in app.<bouwcode>.js. Die naam verandert bij elke nieuwe versie, dus dat
// bestand komt altijd direct uit de cache (snel starten op een oude Chromebook, ook met slecht wifi).
// Zonder internet wordt altijd de laatst bewaarde versie gebruikt. Verzenden naar de server (POST) gaat er nooit doorheen.
const APP = 'ron-app-v7', EXTRA = 'ron-extra-v1';
const KERN = ['./', './index.html', './actie.js', './manifest.webmanifest', './manifest-ku.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './icon-maskable-192.png', './icon-maskable-512.png', './huisstijl/fonts/lexend-latin.woff2', './huisstijl/fonts/montserrat-latin.woff2', './huisstijl/logo/icoon.svg', './huisstijl/logo/vak/rekenen.svg', './huisstijl/logo/vak/taal.svg', './huisstijl/logo/vak/topo.svg', './huisstijl/logo/vak/typen.svg', './huisstijl/logo/woordmerk-rekenen-licht.svg', './huisstijl/logo/golfpijl.svg', './huisstijl/logo/draad.svg', './fonts/slackey-latin.woff2', './dekerkuil/logo.webp'];
const WACHT_MS = 2000;
const APPJS = /\/app\.[0-9a-f]{10}\.js$/;

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(APP).then(async c => {
  await c.addAll(KERN);
  // ook de app-code van deze versie meteen bewaren (de naam staat in index.html)
  const h = await (await c.match('./index.html')).text(); const m = h.match(/src="(app\.[0-9a-f]{10}\.js)"/);
  if (m) await c.add('./' + m[1]);
}).catch(() => {})); });
self.addEventListener('activate', e => {
  // alleen eigen, oude caches opruimen: andere apps op groefsema1984.github.io (zoals Taal op Niveau, caches ton-…) delen dit domein
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^ron-/.test(k) && k !== APP && k !== EXTRA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  // losse pagina's, zoals de zoekpagina's (/tafels-oefenen/), gewoon van het netwerk: alleen de app zelf hoort als ./index.html in de cache
  if (r.mode === 'navigate' && url.origin === location.origin && !/^\/(index\.html)?$/.test(url.pathname) && !url.pathname.startsWith('/dekerkuil')) return;
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  // filmpjes niet via de service worker: Safari vraagt video in stukjes op (Range) en dat moet rechtstreeks naar het netwerk
  if (/\.(mp4|webm|vtt)$/.test(url.pathname)) return;
  if (r.mode === 'navigate' || (url.origin === location.origin)) {
    const sleutel = r.mode === 'navigate' ? './index.html' : r;
    // app-code met de bouwcode in de naam verandert nooit: uit de cache; een nieuwe versie ruimt de oude op
    if (APPJS.test(url.pathname)) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(APP).then(async c => { await c.put(r, k); for (const oud of await c.keys()) if (APPJS.test(new URL(oud.url).pathname) && oud.url !== r.url) c.delete(oud); }); } return res; }))); return; }
    // lettertype en iconen veranderen niet: uit de cache
    if (/\.(woff2|png|webp)$/.test(url.pathname)) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(APP).then(c => c.put(r, k)); } return res; }))); return; }
    const net = fetch(r, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(APP).then(async c => {
        // een nieuwe index.html pas bewaren als zijn app-code ook bewaard is: zo start de app offline altijd
        if (sleutel === './index.html') { const m = (await k.clone().text()).match(/src="(app\.[0-9a-f]{10}\.js)"/);
          if (m && !(await c.match('./' + m[1]))) { try { await c.add('./' + m[1]); } catch (x) { return; } } }
        await c.put(sleutel, k);
      }); }
      return res;
    });
    e.waitUntil(net.then(() => {}, () => {}));
    e.respondWith(new Promise(klaar => {
      let gedaan = false; const geef = x => { if (!gedaan && x) { gedaan = true; klaar(x); } };
      const tijd = setTimeout(() => caches.match(sleutel).then(geef), WACHT_MS);   // traag netwerk: bewaarde versie
      net.then(res => { clearTimeout(tijd); if (!res.ok && r.mode === 'navigate') return caches.match(sleutel).then(x => geef(x || res));   // storing bij de host (503): de bewaarde app
        geef(res); }, () => {
        clearTimeout(tijd);
        caches.match(sleutel).then(x => x || caches.match('./index.html')).then(x => { if (!gedaan) { gedaan = true; klaar(x || Response.error()); } });
      });
    }));
    return;
  }
  // foto's: uit de cache als ze er zijn, op de achtergrond verversen
  if (/images\.unsplash\.com$|fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(EXTRA).then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
