// Taal op Niveau © 2026 S. Groefsema · service worker voor offline gebruik.
// De app zelf (index.html) gaat eerst via het netwerk, zodat een nieuwe versie direct doorkomt. Antwoordt het netwerk niet binnen
// 4 seconden (traag schoolnetwerk), dan start de bewaarde versie meteen en wordt de nieuwe op de achtergrond opgehaald.
// Zonder internet wordt altijd de laatst bewaarde versie gebruikt. Verzenden naar de server (POST) gaat er nooit doorheen.
const APP = 'ton-app-v1', EXTRA = 'ton-extra-v1';
const KERN = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', '../fonts/raleway-latin.woff2'];
const WACHT_MS = 4000;

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(APP).then(c => c.addAll(KERN)).catch(() => {})); });
self.addEventListener('activate', e => {
  // alleen eigen, oude caches opruimen: Rekenen op Niveau staat op hetzelfde domein en heeft eigen caches (ron-…)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^ton-/.test(k) && k !== APP && k !== EXTRA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin === location.origin && !url.pathname.includes('/taal/') && !/\/fonts\//.test(url.pathname)) return;   // de rekenapp heeft een eigen service worker
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  if (r.mode === 'navigate' || (url.origin === location.origin)) {
    const sleutel = r.mode === 'navigate' ? './index.html' : r;
    // lettertype en iconen veranderen niet: uit de cache
    if (/\.(woff2|png)$/.test(url.pathname)) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(APP).then(c => c.put(r, k)); } return res; }))); return; }
    const net = fetch(r, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(APP).then(c => c.put(sleutel, k)); }
      return res;
    });
    e.waitUntil(net.then(() => {}, () => {}));
    e.respondWith(new Promise(klaar => {
      let gedaan = false; const geef = x => { if (!gedaan && x) { gedaan = true; klaar(x); } };
      const tijd = setTimeout(() => caches.match(sleutel).then(geef), WACHT_MS);   // traag netwerk: bewaarde versie
      net.then(res => { clearTimeout(tijd); geef(res); }, () => {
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
