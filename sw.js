/* 줄넘기 자동 계수기 — Service Worker (앱 셸 오프라인 캐시)
 * 같은 출처(앱 폴더)의 정적 파일만 캐시합니다. 사용자 영상·음성·음악은 캐시하거나 전송하지 않습니다. */
const CACHE = 'jump-rope-counter-v3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 외부 요청은 관여하지 않음
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        }).catch(function (err) {
          if (req.mode === 'navigate') {
            return cache.match('./index.html').then(function (fb) { if (fb) return fb; throw err; });
          }
          throw err;
        });
      });
    })
  );
});
