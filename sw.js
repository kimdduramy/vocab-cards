// 서비스 워커 (설계 §6.6)
// 배포할 때마다 CACHE_VERSION을 올린다. 안 올리면 설치된 앱이 옛 버전에 머문다.
const CACHE_VERSION = 'v1';
const APP_CACHE = `app-${CACHE_VERSION}`;
const DATA_CACHE = 'data';

// 앱 파일 (캐시 우선). 파일을 추가하면 여기에도 넣는다. tests/sw.test.js가 빠진 파일을 잡는다.
const APP_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/grade.js',
  'js/sets.js',
  'js/store.js',
  'js/util.js',
  'js/views/flashcard.js',
  'js/views/home.js',
  'js/views/list.js',
  'js/views/settings.js',
  'js/views/typing.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((c) => c.addAll(APP_FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== APP_CACHE && k !== DATA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Gist API 등 바깥 요청은 건드리지 않는다

  const scope = new URL(self.registration.scope);
  if (url.pathname.startsWith(`${scope.pathname}data/`)) {
    event.respondWith(networkFirst(req));
  } else {
    event.respondWith(cacheFirst(req));
  }
});

// data/ 아래 JSON: 새 단어가 바로 보이게 네트워크 우선, 실패하면 캐시
async function networkFirst(req) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
}

// 앱 파일: 캐시 우선
async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  if (req.mode === 'navigate') {
    const shell = await caches.match('./');
    if (shell) {
      try {
        return await fetch(req);
      } catch {
        return shell;
      }
    }
  }
  return fetch(req);
}
