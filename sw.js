/* よつばアプリ service worker
   - ホーム画面に置いたときにアプリとして開けるようにするためのもの
   - よつばアプリ自身のファイルだけを、つながらないとき用に控える（新しいものを先に読む）
   - 日報・社用車・週間予定の画面（別の住所のフォルダ）には、さわらない
   - 社内連絡の通知（yotsuba-nippo の Cloud Functions から届く）を出し、押したらそのトークを開く
     このアプリの通知は社内連絡だけ */
const CACHE = "yapp-v4";  // ファイルを直したら数字を上げる
const FILES = ["./", "./index.html", "./style.css", "./app.js", "./calc.js", "./config.js", "./data-live.js", "./manifest.webmanifest",
  "./icons/icon-192.png?v=2", "./icons/logo-256.png?v=2", "./icons/apple-touch-icon.png?v=2",
  "./icons/app-nippo.webp", "./icons/app-sharyo.webp", "./icons/app-jobs.webp", "./icons/app-talk.webp", "./icons/app-talk.png"];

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
  // 新しいものを先に読み（端末の中の古い控えを使わず、サーバーに確かめる）、つながらないときだけ控えを使う
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./index.html")))
  );
});

/* 社内連絡の通知：届いたら出す（中身は data の title / body / tag / url / room）
   同じトークの通知は1つにまとめる（tag）。アプリを見ているときは音を鳴らさない */
self.addEventListener("push", e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (err) { p = { data: { body: e.data ? e.data.text() : "" } }; }
  const d = Object.assign({}, p.notification || {}, p.data || {});
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const looking = list.some(c => c.visibilityState === "visible");
    return self.registration.showNotification(d.title || "社内連絡", {
      body: d.body || "",
      tag: d.tag || undefined,
      renotify: !!d.tag && !looking,
      silent: looking,
      icon: "./icons/app-talk.png",
      data: { url: d.url || "./", room: d.room || "" }
    });
  }));
});
/* 通知を押したら：よつばアプリが開いていれば前に出してそのトークを開く。閉じていれば、そのトークの住所で開く */
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const data = e.notification.data || {};
  const url = new URL(data.url || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const c = list.find(x => x.url.indexOf(self.registration.scope) === 0);
    if (c) {
      if (data.room) c.postMessage({ type: "openRoom", room: data.room });
      return c.focus ? c.focus() : c;
    }
    return self.clients.openWindow(url);
  }));
});
