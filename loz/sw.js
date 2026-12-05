// Service worker — פתיחה מהירה, עבודה בקליטה חלשה, והתראות (Firebase Cloud Messaging)
importScripts('config.js');
const FBV = '10.12.2';
try {
  importScripts(`https://www.gstatic.com/firebasejs/${FBV}/firebase-app-compat.js`, `https://www.gstatic.com/firebasejs/${FBV}/firebase-messaging-compat.js`);
  firebase.initializeApp(self.APP_CONFIG.firebase);
  firebase.messaging(); // הודעות עם notification מוצגות אוטומטית
} catch (e) {}
const C = 'loz-v4';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('loz-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.notification && e.notification.data.FCM_MSG.notification.click_action) || './#today';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.includes('/loz/')) return w.focus();
    return clients.openWindow(url);
  }));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin && u.pathname.includes('/loz/');
  const lib = u.hostname === 'www.gstatic.com' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!same && !lib) return;
  if (u.pathname.includes('/seed/')) return;
  const put = res => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; };
  if (same) e.respondWith(fetch(r).then(put).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
  else e.respondWith(caches.match(r).then(m => m || fetch(r).then(put)));
});
