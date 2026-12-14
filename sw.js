/* 찰칵 서비스 워커: 한 번 연 화면은 인터넷 없이도 열려요.
   - 앱 화면(index.html): 인터넷이 되면 새 버전, 안 되면 저장해 둔 버전
   - 아이콘·글꼴 같은 파일: 저장해 둔 것을 바로 쓰고 뒤에서 새로 받아 둠
   - AI 서버(사진 읽기·채점)는 저장하지 않아요. 인터넷이 있어야 해요. */
const CACHE = 'vq-v13';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('vq-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const FONT_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !FONT_HOSTS.includes(url.hostname)) return;
  // 찰칵교과서(/textbook/)는 자기 서비스 워커가 맡아요
  if (same && url.pathname.includes('/textbook/')) return;

  // 앱 화면: 인터넷 먼저, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // 나머지: 저장본 먼저, 뒤에서 새로 받아 두기
  e.respondWith(
    caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }))
  );
});
