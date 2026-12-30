/* CCDS Khagaul app: keeps the sign-in page on the phone so it opens fast; data always comes fresh from the school. */
var C = 'ccds-app-v2', FILES = ['/app/', '/erp/pub.css', '/erp/pub.js', '/erp/config.js', '/erp/logo.png', '/app/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('ccds-app-') === 0 && x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url); if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); caches.open(C).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request); }));
});

/* Pop-up notifications (iPhone with the app on the Home Screen, and computer browsers). Sent by the school through Firebase. */
self.addEventListener('push', function (e) {
  var j = {}; try { j = e.data ? e.data.json() : {}; } catch (x) { j = { notification: { body: e.data ? e.data.text() : '' } }; }
  var n = j.notification || {}, d = j.data || {}, link = (j.fcmOptions && j.fcmOptions.link) || d.url || '/app/';
  e.waitUntil(self.registration.showNotification(n.title || 'CCDS Khagaul', { body: n.body || '', icon: n.icon || '/app/icon-192.png', badge: '/app/icon-192.png', tag: n.tag || undefined, data: { link: link } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.link) || '/app/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { var c = list[i]; if ('navigate' in c && 'focus' in c) { return c.focus().then(function () { return c.navigate(link); }).catch(function () { return self.clients.openWindow(link); }); } }
    return self.clients.openWindow(link);
  }));
});
