/* よつばアプリ service worker
   - ホーム画面に置いたときにアプリとして開けるようにするためのもの
   - よつばアプリ自身のファイルだけを、つながらないとき用に控える（新しいものを先に読む）
   - 日報・社用車・週間予定の画面（別の住所のフォルダ）には、さわらない */
const CACHE = "yapp-v2";  // ファイルを直したら数字を上げる
const FILES = ["./", "./index.html", "./style.css", "./app.js", "./calc.js", "./config.js", "./data-live.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/logo-256.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("yapp-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // 新しいものを先に読み、つながらないときだけ控えを使う
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
  );
});
