/* 찰칵교과서는 찰칵 앱으로 합쳐졌어요. 예전 서비스 워커는 저장본을 지우고 스스로 꺼져요. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('ck-')).map(k => caches.delete(k))))
    .then(() => self.registration.unregister()));
});
