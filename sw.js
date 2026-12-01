/* 拍照搜题 PWA Service Worker：缓存本应用 + CDN 库 + OCR 模型，之后离线可用 */
const CACHE = "qa-pwa-v1";
const CORE = ["index.html", "manifest.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(()=>{})).then(()=>self.skipWaiting());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))).then(()=>self.clients.claim());
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // 只缓存 GET；OCR 模型、CDN 库、本站文件走 cache-first，其余走网络
  if (e.request.method !== "GET") return;
  const cacheable = url.origin === self.location.origin
    || url.hostname.includes("jsdelivr.net")
    || url.hostname.includes("unpkg.com");
  if (!cacheable) return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
