/* =====================================================================
   よつばアプリ（スマホの従業員用）
   - 名前は最初に1回だけ選ぶ。日報・社用車・週間予定を開いたときも、その名前が入った状態で開く
   - 日報入力・車両予約・現場予定 … 今のアプリを、そのまま中に開く（データも中身も変えない）
   - 工事一覧・勤怠管理 … 日報のデータを読んで表示するだけ
   - 社内連絡・お知らせ … 日報のデータベースの yapp/ に読み書き
   ===================================================================== */
import * as C from "./calc.js";
import { APP_VERSION, LIVE_HOSTS, LINKS, SLOT1, SLOT2, NAME_KEYS, BRAND, OSHIRASE_PIN, MSG_LIMIT, MSG_MAX, PUSH_VAPID } from "./config.js";

/* 中に開くアプリ。ホームの「あき」に新しいアプリを入れたら slot1・slot2 として足す（config.js の SLOT1・SLOT2） */
const APPS = Object.assign({}, LINKS, SLOT1 ? { slot1: SLOT1 } : {}, SLOT2 ? { slot2: SLOT2 } : {});
const slotTile = (S2, k) => S2 ? { ic: S2.icon || "cal", t: S2.title, s: S2.sub || "", act: "open", k } : { slot: true };

/* ---------- 小道具 ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 保存できなくても動く */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
};
const ME_KEY = "yapp.me", OSEEN_KEY = "yapp.oshiraseSeen";

const P = {
  clip: '<path d="M9 3.5h6v3H9z"/><path d="M15 5h2.2A1.8 1.8 0 0 1 19 6.8V11"/><path d="M9 5H6.8A1.8 1.8 0 0 0 5 6.8v12.4A1.8 1.8 0 0 0 6.8 21H11"/><path d="M8.5 11h6M8.5 14.5h3.5"/><path d="M18.6 13.4a1.5 1.5 0 0 1 2.1 2.1l-5.3 5.3-2.8.7.7-2.8z"/>',
  truck: '<path d="M3 16.5V7.2A1.2 1.2 0 0 1 4.2 6h9.3v10.5"/><path d="M13.5 9.5h4.1l3.4 3.8v3.2h-1.6"/><path d="M8.6 16.5h6.3"/><path d="M3 16.5h1.4"/><circle cx="6.5" cy="17" r="2.1"/><circle cx="17" cy="17" r="2.1"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/><path d="M8 13.6h.01M12 13.6h.01M16 13.6h.01M8 17h.01M12 17h.01M16 17h.01" stroke-width="2.7"/>',
  helmet: '<path d="M3.5 17.5h17"/><path d="M5 17.5v-1a7 7 0 0 1 14 0v1"/><path d="M10 10V6.2a2 2 0 0 1 4 0V10"/><path d="M4.2 17.5v2h15.6v-2"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2.1"/>',
  chat: '<path d="M12 4c4.7 0 8.5 3.2 8.5 7.2s-3.8 7.2-8.5 7.2c-.9 0-1.8-.1-2.6-.3L5 20l1-3.6c-1.6-1.3-2.5-3.1-2.5-5.2C3.5 7.2 7.3 4 12 4z"/>',
  mega: '<path d="M4 10v4a1 1 0 0 0 1 1h2.2l7.3 4V5L7.2 9H5a1 1 0 0 0-1 1z"/><path d="M17.5 9a4 4 0 0 1 0 6"/><path d="M7.5 15l1 4.5"/>',
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.8 9.5V20h12.4V9.5"/><path d="M10 20v-5h4v5"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  chev: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  send: '<path d="M4.5 11.8 20 4.5l-4.5 15.5-3.3-6.4z"/><path d="m12.2 13.6 7.8-9.1"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
  trend: '<path d="M3.5 16.5 9 11l4 4 7.5-7.5"/><path d="M15 7.5h5.5V13"/>',
  people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.8" cy="9.5" r="2.4"/><path d="M15.6 14.3a4.6 4.6 0 0 1 5.4 4.7"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.5M12 7.8h.01"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  phone: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4"/><path d="M10.5 18h3"/>'
};
const icon = (k, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ""}</svg>`;
/* 名前の頭の1文字と色 */
const avc = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return "c" + (h % 7); };
const av = (n, cls = "") => `<span class="av ${avc(n)} ${cls}">${esc(String(n || "?").slice(0, 1))}</span>`;
/* 時刻：今日なら 14:05、昨日なら 昨日、それより前は 12/1 */
function tLabel(ms) {
  if (!ms) return "";
  const d = new Date(Number(ms)), t = C.todayD();
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((t - day) / 86400000);
  if (diff === 0) return `${d.getHours()}:${C.pad(d.getMinutes())}`;
  if (diff === 1) return "昨日";
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
const hm = ms => { const d = new Date(Number(ms)); return `${d.getHours()}:${C.pad(d.getMinutes())}`; };
let toastTimer = 0;
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ---------- 状態 ---------- */
const S = {
  me: LS.get(ME_KEY) || "",
  day: C.todayStr(),
  workers: [], workersLoaded: false,
  jobs: [], closed: [], jobsLoaded: false,
  months: {},                 // "YYYY-MM" → 日報の行
  allMonths: null, allLoading: false,
  cars: null, carsErr: false,
  rooms: {}, roomsLoaded: false, read: {}, msgs: {}, oshirase: {}, oshiraseLoaded: false,
  err: ""
};
const ui = { kMonth: C.todayStr().slice(0, 7), jFilter: "all", jQ: "", jOwner: "", jSort: "recent", jClosed: false, pkQ: "", pinOk: false, nt: { sel: [], q: "", name: "" } };
let store = null;

/* ================== 画面の行き来（戻るボタン・Android の戻るにも対応） ================== */
const nav = { stack: [{ type: "page", page: "home" }] };
/* ブラウザの戻る（Android の戻るボタン）と合わせる。使えない所（試作のページの枠の中など）では、この中だけで戻る */
let histOK = true;
try { history.replaceState({ d: 0 }, ""); } catch (e) { histOK = false; }
function push(e) {
  nav.stack.push(e);
  if (histOK) { try { history.pushState({ d: nav.stack.length - 1 }, ""); } catch (err) { histOK = false; } }
  apply();
}
function replaceTop(e) { nav.stack[nav.stack.length - 1] = e; apply(); }
function back() {
  if (nav.stack.length <= 1) return;
  if (histOK) history.back(); else { nav.stack.pop(); apply(); }
}
function popTo(depth) {
  const n = nav.stack.length - 1 - depth;
  if (n <= 0) { apply(); return; }
  if (histOK) history.go(-n); else { nav.stack.length = depth + 1; apply(); }
}
window.addEventListener("popstate", e => {
  const d = (e.state && e.state.d) || 0;
  while (nav.stack.length - 1 > d) nav.stack.pop();
  apply();
});
const topE = () => nav.stack[nav.stack.length - 1];
const pageE = () => { for (let i = nav.stack.length - 1; i >= 0; i--) if (nav.stack[i].type === "page") return nav.stack[i]; return nav.stack[0]; };
/* 下のボタン：ホームの上に1枚だけ重ねる */
function goTab(page) {
  if (page === "home") { popTo(0); return; }
  if (nav.stack.length === 1) push({ type: "page", page });
  else if (nav.stack.length === 2 && topE().type === "page") replaceTop({ type: "page", page });
  else { popTo(0); setTimeout(() => push({ type: "page", page }), 60); }
}
const go = (page, extra) => push(Object.assign({ type: "page", page }, extra || {}));
const openSheet = (sheet, extra) => push(Object.assign({ type: "sheet", sheet }, extra || {}));

let mountedKey = "", sheetKey = "", rafId = 0;
function refresh() { if (rafId) return; rafId = requestAnimationFrame(() => { rafId = 0; apply(); }); }
function apply() {
  if (!store) return;
  const top = topE();
  let pe = pageE();
  if (!S.me) pe = { type: "page", page: "pick" };
  const key = pe.page + "|" + (pe.id || "");
  if (key !== mountedKey) { mountedKey = key; PAGES[pe.page].mount(pe); window.scrollTo(0, 0); }
  PAGES[pe.page].update(pe);
  renderNav(pe);
  // 今のアプリを中に開いているか
  let ve = null;
  for (let i = nav.stack.length - 1; i >= 0; i--) { if (nav.stack[i].type === "viewer") { ve = nav.stack[i]; break; } if (nav.stack[i].type === "page") break; }
  showViewer(ve);
  // 下から出る画面
  if (top.type === "sheet") {
    const sk = top.sheet + "|" + (top.id || "") + "|" + (top.name || "") + "|" + nav.stack.length;
    if (sk !== sheetKey) { sheetKey = sk; $("sheetBody").innerHTML = SHEETS[top.sheet].html(top); $("sheet").hidden = false; SHEETS[top.sheet].after && SHEETS[top.sheet].after(top); }
    SHEETS[top.sheet].update && SHEETS[top.sheet].update(top);
  } else if (!$("sheet").hidden) { $("sheet").hidden = true; sheetKey = ""; $("sheetBody").innerHTML = ""; }
  document.body.style.overflow = (ve || top.type === "sheet") ? "hidden" : "";
  updateBadge();
}

/* ================== データ ================== */
const thisYm = () => S.day.slice(0, 7);
const monthSubs = {};
function watchMonth(ym) {
  if (monthSubs[ym]) return;
  monthSubs[ym] = store.watchMonth(ym, v => { S.months[ym] = C.toRows(v); refresh(); }, onErr);
}
function onErr(e) {
  S.err = (e && /permission/i.test(String(e.code || e.message))) ? "データを読む許可がありません（事務所に連絡してください）" : "データを読みこめませんでした。電波のよい所で開き直してください。";
  refresh();
}
const myWorker = () => S.workers.find(w => w.name === S.me) || null;
const rowsOfMonths = yms => yms.map(ym => S.months[ym] || []);
function lastUsed() {
  if (S.allMonths) return S.allMonths;
  return C.lastUsedMap(rowsOfMonths(C.recentMonths(3)));
}
function loadAllMonths() {
  if (S.allMonths || S.allLoading) return;
  S.allLoading = true;
  store.loadAllMonths().then(all => {
    S.allMonths = C.lastUsedMap(Object.keys(all).map(ym => C.toRows(all[ym] && all[ym].rows)));
    S.allLoading = false; refresh();
  }).catch(() => { S.allLoading = false; });
}

let personalOn = "", carUnsub = null;
function startBase() {
  store.watchWorkers(v => { S.workers = C.toWorkers(v); S.workersLoaded = true; hideBoot(); refresh(); }, e => { onErr(e); hideBoot(); });
  store.watchJobs(v => { S.jobs = C.toJobs(v); S.jobsLoaded = true; refresh(); }, onErr);
  store.watchClosed(v => { S.closed = C.toClosed(v); refresh(); }, onErr);
  C.recentMonths(3).forEach(watchMonth);
  store.watchRooms(v => { S.rooms = v || {}; S.roomsLoaded = true; syncMsgSubs(); refresh(); openPendingRoom(); }, () => { S.roomsLoaded = true; refresh(); });
  store.watchRead(v => { S.read = v || {}; refresh(); }, () => {});
  store.watchOshirase(v => { S.oshirase = v || {}; S.oshiraseLoaded = true; refresh(); }, () => { S.oshiraseLoaded = true; refresh(); });
  setTimeout(hideBoot, 6000);
}
function startPersonal() {
  if (!S.me || personalOn === S.me) return;
  personalOn = S.me;
  if (store.setMe) store.setMe(S.me);
  syncMsgSubs();
}
/* トークごとのメッセージ（自分が入っているトークだけ） */
const msgSubs = {};
function syncMsgSubs() {
  if (!S.me) return;
  const ids = C.myRooms(S.rooms, S.me).map(r => r.id);
  ids.forEach(id => {
    if (msgSubs[id]) return;
    msgSubs[id] = store.watchMsgs(id, MSG_LIMIT, v => {
      S.msgs[id] = Object.keys(v || {}).map(k => Object.assign({ id: k }, v[k]))
        .sort((a, b) => ((Number(a.t) || 0) - (Number(b.t) || 0)) || (a.id < b.id ? -1 : 1));
      refresh();
    }, () => { S.msgs[id] = S.msgs[id] || []; refresh(); });
  });
  Object.keys(msgSubs).forEach(id => { if (ids.indexOf(id) < 0) { msgSubs[id](); delete msgSubs[id]; } });
}
const myRead = id => Number((S.read[id] || {})[S.me]) || 0;
function unreadTotal() { return C.myRooms(S.rooms, S.me).reduce((a, r) => a + C.unreadOf(S.msgs[r.id], myRead(r.id), S.me), 0); }
let badgeN = -1;
function updateBadge() {
  try {
    const n = S.me ? unreadTotal() : 0;
    if (n === badgeN || !navigator.setAppBadge) return;
    badgeN = n;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  } catch (e) { /* アイコンの数字に対応していない端末 */ }
}
/* お知らせ（新しい順）と、この端末で読んだもの */
const oList = () => Object.keys(S.oshirase || {}).map(id => Object.assign({ id }, S.oshirase[id])).filter(o => o && o.title).sort((a, b) => (Number(b.t) || 0) - (Number(a.t) || 0));
const oSeen = () => { try { return JSON.parse(LS.get(OSEEN_KEY) || "[]"); } catch (e) { return []; } };
const isNewO = o => (Date.now() - (Number(o.t) || 0)) < 30 * 86400000 && oSeen().indexOf(o.id) < 0;
function markSeenO(id) { const s = oSeen(); if (s.indexOf(id) < 0) { s.push(id); LS.set(OSEEN_KEY, JSON.stringify(s.slice(-200))); } }

/* ================== 社内連絡の通知 ================== */
/* このアプリの通知は社内連絡だけ。しくみ：
   - 社内連絡の画面の「🔔 社内連絡の通知をオンにする」→ 端末の許可 → 通知の登録番号を取り、yapp/push に「名前・端末」と保存
   - 社内連絡にメッセージが入ると、サーバー（yotsuba-nippo の Cloud Functions「yappMsgNotify」）が、そのトークの人の端末に送る（送った本人には送らない）
   - 通知の表示と、押したときにそのトークを開くのは sw.js */
const PUSH_KEY = "yapp.pushToken";
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => !!((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true);
const deviceKind = () => isIOS ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "pc";
let pushBusy = false;
function pushState() {
  if (!isLive()) return "demo";
  if (isIOS && !isStandalone()) return "ios-browser";   // iPhone はホーム画面に追加したアプリだけ通知が届く
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && LS.get(PUSH_KEY) ? "on" : "ask";
}
async function savePush() {
  const reg = await navigator.serviceWorker.register("./sw.js");
  await navigator.serviceWorker.ready;
  const token = await store.pushToken(reg, PUSH_VAPID);
  if (!token) throw new Error("登録番号を取れませんでした");
  const old = LS.get(PUSH_KEY);
  await store.savePushToken(token, S.me, deviceKind());
  if (old && old !== token) store.removePushToken(old).catch(() => {});
  LS.set(PUSH_KEY, token);
  return token;
}
function pushOn() {
  if (pushBusy) return;
  const st = pushState();
  if (st === "demo") { toast("見本の画面では、通知は使えません"); return; }
  if (st === "ios-browser") { toast("iPhone は、ホーム画面に追加したアプリから通知をオンにできます"); return; }
  if (st === "unsupported") { toast("この端末では通知を使えません"); return; }
  if (st === "denied") { toast("端末の設定で「よつば」の通知を許可してください"); return; }
  pushBusy = true; refresh();
  // iPhone は、押したすぐあとに許可を聞かないと出ない
  const ask = Notification.permission === "granted" ? Promise.resolve("granted") : Notification.requestPermission();
  Promise.resolve(ask).then(async p => {
    if (p !== "granted") { toast("通知は許可されませんでした"); return; }
    await savePush();
    toast("社内連絡の通知をオンにしました");
  }).catch(e => { console.warn("通知", e); toast("通知をオンにできませんでした。電波のよい所で、もう一度押してください"); })
    .then(() => { pushBusy = false; refresh(); });
}
function pushOff() {
  const t = LS.get(PUSH_KEY);
  LS.del(PUSH_KEY);
  if (t) store.removePushToken(t).catch(() => {});
  if (store.pushDelete) store.pushDelete().catch(() => {});
  toast("社内連絡の通知をオフにしました");
  refresh();
}
/* 開いたとき・名前を変えたとき：登録を新しくする（登録番号が変わることがある。名前も付けなおす） */
function refreshPush() { if (S.me && pushState() === "on") savePush().catch(e => console.warn("通知", e)); }
function pushBar() {
  const st = pushState();
  if (st === "on") return `<div class="pushbar">${icon("bell")}<span>社内連絡の通知：<b>オン</b></span><button data-act="pushOff">オフにする</button></div>`;
  if (st === "ask" || st === "demo") return `<button class="pushbtn" data-act="pushOn"${pushBusy ? " disabled" : ""}>${icon("bell")}${pushBusy ? "準備しています…" : "社内連絡の通知をオンにする"}</button>`;
  if (st === "ios-browser") return `<p class="pushnote">${icon("bell")}iPhone は、このアプリをホーム画面に追加すると、社内連絡の通知が届くようになります</p>`;
  if (st === "denied") return `<p class="pushnote">${icon("bell")}この端末では通知が止められています。端末の設定で「よつば」の通知を許可してください</p>`;
  return "";
}
/* 通知を押したとき：そのトークを開く（閉じていたときは「#room=番号」付きで開く。開いていたときは sw.js から知らせが来る） */
let pendingRoom = "";
try {
  const m = location.hash.match(/room=([^&]+)/);
  if (m) { pendingRoom = decodeURIComponent(m[1]); history.replaceState(history.state, "", location.pathname + location.search); }
} catch (e) { /* */ }
function openPendingRoom() {
  if (!pendingRoom || !S.me || !S.roomsLoaded) return;
  const id = pendingRoom; pendingRoom = "";
  const pe = pageE();
  if (pe.page === "room" && pe.id === id) return;
  popTo(0);
  setTimeout(() => { push({ type: "page", page: "talk" }); push({ type: "page", page: "room", id }); }, 80);
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", ev => {
    if (ev.data && ev.data.type === "openRoom" && ev.data.room) { pendingRoom = String(ev.data.room); openPendingRoom(); }
  });
}

/* ================== 今のアプリを中に開く ================== */
const isLive = () => store && store.mode === "live";
/* 開く前に、そのアプリが覚えている名前をこの名前にしておく（同じ住所なので、名前が入った状態で開く） */
function prefill(k) {
  if (!isLive() || !S.me) return;
  if (k === "nippo" || k === "kakunin" || k === "jochu") LS.set(NAME_KEYS.nippo, S.me);
  if (k === "jochu") { const w = myWorker(); if (w && w.joch) LS.set(NAME_KEYS.jochPlace, w.joch); }
  if (k === "sharyo") LS.set(NAME_KEYS.sharyo, S.me);
}
function openApp(k, replace) {
  prefill(k);
  const e = { type: "viewer", k };
  if (replace) replaceTop(e); else push(e);
}
/* かんたん日報は「1人の名前はスマホ1台だけ」。前のアプリに登録されていたら、開く前に説明する（読むだけ。登録は変えない） */
async function openJochu(replace) {
  const w = myWorker();
  const from = topE();
  // 確かめている間に画面を閉じていたら、上に重ねる
  const rep = () => replace && topE() === from;
  if (isLive() && w) {
    try {
      const lock = await store.getDevlock(w.key);
      const mine = LS.get(NAME_KEYS.jochDev);
      if (lock && lock.dev && lock.dev !== mine) {
        const e = { type: "sheet", sheet: "devlock", os: lock.os || "" };
        if (rep()) replaceTop(e); else push(e);
        return;
      }
    } catch (err) { /* 確かめられないときは、そのまま開く（かんたん日報が自分で確かめる） */ }
  }
  openApp("jochu", rep());
}
let curFrame = "";
/* よつばアプリの通知は社内連絡だけ。中に開いた社用車の「🔔 通知をオンにする」などは出さない
   （社用車のファイルは変えずに、よつばアプリの中で開いたときだけ隠す。今までの社用車アプリの通知は今までどおり） */
function quietCarPush(fr) {
  try {
    const d = fr.contentDocument;
    if (!d || !d.head || d.getElementById("yapp-quiet")) return;
    const st = d.createElement("style");
    st.id = "yapp-quiet";
    st.textContent = '.pushbtn,.pushnote,[data-act="pushOn"],[data-act="goNotify"]{display:none!important}';
    d.head.appendChild(st);
  } catch (e) { /* 開けないときは何もしない */ }
}
function showViewer(e) {
  const v = $("viewer"), fr = $("vFrame");
  if (!e) {
    if (!v.hidden) { v.hidden = true; fr.src = "about:blank"; curFrame = ""; }
    return;
  }
  const L = APPS[e.k];
  $("vTitle").textContent = L.title; $("vSub").textContent = L.sub;
  v.hidden = false;
  if (!isLive()) {
    fr.hidden = true; $("vLoading").hidden = true;
    const d = $("vDemo"); d.hidden = false;
    d.innerHTML = `${icon(e.k === "sharyo" ? "truck" : /^slot/.test(e.k) ? (L.icon || "cal") : "clip")}<h3>ここに「${esc(L.title)}」が開きます</h3>
      <p>本番では、今までの${esc(L.sub)}の画面がこの中にそのまま出ます（データも中身も今までどおり）。上の「‹ ホーム」で戻れます。<br>見本の画面なので、ここでは開きません。</p>
      <a class="btn light" href="${esc(L.url)}" target="_blank" rel="noopener">今のアプリを別に開いてみる</a>`;
    return;
  }
  $("vDemo").hidden = true; fr.hidden = false;
  if (curFrame !== e.k) {
    curFrame = e.k; $("vLoading").hidden = false;
    fr.onload = () => { $("vLoading").hidden = true; if (curFrame === "sharyo") quietCarPush(fr); };
    fr.src = L.url;
  }
}

/* ================== 下のボタン ================== */
function renderNav(pe) {
  const show = S.me && ["home", "kintai", "jobs", "talk", "oshirase"].indexOf(pe.page) >= 0;
  const el = $("nav");
  el.hidden = !show;
  if (!show) return;
  const n = unreadTotal();
  const items = [["home", "home", "ホーム"], ["talk", "chat", "社内連絡"], ["kintai", "clock", "勤怠"], ["jobs", "helmet", "工事"]];
  el.innerHTML = items.map(([k, ic, l]) => `<button class="${pe.page === k ? "on" : ""}" data-act="tab" data-page="${k}" aria-label="${l}">${icon(ic)}${l}${k === "talk" && n ? `<span class="badge">${n > 99 ? "99+" : n}</span>` : ""}</button>`).join("");
}
const topbar = (title, sub, right) => `<header class="topbar"><button class="tb-btn back" data-act="back">${icon("back")}戻る</button><h1>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}</h1>${right || '<span class="tb-sp"></span>'}</header>`;
/* 見出しの左：会社のロゴ */
const brandHead = () => `<div class="hero-top"><img class="logo" src="icons/logo-256.png?v=2" alt="よつば建設工業" width="56" height="56"><div class="brand-t"><b>${esc(BRAND.name)}</b>${BRAND.tagline ? `<small>${esc(BRAND.tagline)}</small>` : ""}</div></div>`;

/* ================== 画面 ================== */
const PAGES = {};

/* ---------- はじめに：名前を選ぶ ---------- */
PAGES.pick = {
  mount() {
    $("view").innerHTML = `<div class="pick-hero">${brandHead()}
      <h1>${S.me ? "名前を選び直します" : "はじめに、あなたの名前を選んでください"}</h1>
      <p>1回選ぶと、日報・社用車・社内連絡・勤怠のすべてに、この名前が出ます。</p></div>
      <div class="page nonav"><label class="search">${icon("search")}<input id="pkQ" type="search" placeholder="名前で探す" autocomplete="off" value="${esc(ui.pkQ)}"></label>
      <div id="pkList"></div>${S.me ? '<button class="btn light" style="margin-top:22px" data-act="back">やめる</button>' : ""}</div>`;
    $("pkQ").addEventListener("input", e => { ui.pkQ = e.target.value; PAGES.pick.update(); });
  },
  update() {
    const el = $("pkList"); if (!el) return;
    if (!S.workersLoaded) { el.innerHTML = `<div class="loading"><span class="spin"></span>名簿を読みこんでいます…</div>`; return; }
    const q = ui.pkQ.trim();
    const act = S.workers.filter(w => w.active !== false);
    const html = C.MGROUPS.map(g => {
      const names = act.filter(w => C.mGroupOf(w) === g).map(w => w.name).filter(n => !q || n.indexOf(q) >= 0).sort(C.byLen);
      return names.length ? `<div class="ngroup"><h3>${g}</h3><div class="ngrid">${names.map(n => `<button class="nbtn${n === S.me ? " on" : ""}" data-act="pickName" data-name="${esc(n)}">${esc(n)}</button>`).join("")}</div></div>` : "";
    }).join("");
    el.innerHTML = html || `<div class="empty">「${esc(q)}」の名前はありません</div>`;
  }
};

/* ---------- ホーム ---------- */
PAGES.home = {
  mount() {
    $("view").innerHTML = `<header class="hero">${brandHead()}
      <h1 class="greet" id="hGreet"></h1><div class="hero-bot"><div class="date" id="hDate"></div><span id="hMe"></span></div></header>
      <div class="home-body"><div id="hErr"></div><section class="card" id="hNews"></section><section class="tiles" id="hTiles"></section>
      <p class="foot">${esc(BRAND.company)} ・ よつばアプリ ${esc(APP_VERSION)}</p></div>`;
  },
  update() {
    const td = S.day, t = C.todayD();
    $("hMe").innerHTML = `<button class="mechip" data-act="meSheet">${av(S.me)}${esc(S.me)} さん</button>`;
    $("hGreet").textContent = BRAND.greeting;
    $("hDate").textContent = C.dLong(t);
    $("hErr").innerHTML = S.err ? `<div class="errbar">${esc(S.err)}</div>` : "";

    /* お知らせ */
    const ol = oList();
    const hasNew = ol.some(isNewO);
    $("hNews").innerHTML = `<div class="news-h">${icon("mega")}<h2>会社からのお知らせ</h2>${hasNew ? '<span class="newb">NEW</span>' : ""}</div>` +
      (ol.length ? `<ul class="news-list">${ol.slice(0, 2).map(o => `<li><button data-act="odetail" data-id="${esc(o.id)}">${o.important ? '<span class="imp">重要</span>' : ""}<span class="t">${esc(o.title)}</span>${isNewO(o) ? '<i class="dot"></i>' : ""}</button></li>`).join("")}</ul>`
        : `<div class="news-empty">${S.oshiraseLoaded ? "いまはお知らせはありません" : "読みこみ中…"}</div>`) +
      `<button class="more" data-act="go" data-page="oshirase">すべてのお知らせを見る ${icon("chev")}</button>`;

    /* 6つのボタン */
    const rows = S.months[thisYm()];
    const today = rows ? C.dayOf(rows, S.me, td) : null;
    const act = S.jobsLoaded ? C.activeJobs(S.jobs, S.closed, lastUsed(), 7, td) : null;
    const un = unreadTotal();
    /* アイコンは icons/app-○○.webp（日報入力・車両予約・工事一覧・社内連絡。もとの絵の余白を切り、角の丸みをそろえたもの）
       並び：上の段「日報入力・車両予約・あき」、下の段「工事一覧・社内連絡・あき」。右の上下はあけてある（config.js の SLOT1・SLOT2） */
    const tiles = [
      { img: "nippo", ic: "clip", col: "green", t: "日報入力", s: today && today.sent ? "今日の日報 ✓" : "おまかせ班長", cls: today && today.sent ? "ok" : "", act: "nippoSheet" },
      { img: "sharyo", ic: "truck", col: "orange", t: "車両予約", s: "おまかせ車庫番", act: "open", k: "sharyo" },
      slotTile(SLOT1, "slot1"),
      { img: "jobs", ic: "helmet", col: "blue", t: "工事一覧", s: act ? `施工中 ${act.length}件` : "進行状況", act: "tab", page: "jobs" },
      { img: "talk", ic: "chat", col: "yel", t: "社内連絡", s: un ? `未読 ${un}件` : "連絡事項", cls: un ? "warn" : "", act: "tab", page: "talk", badge: un },
      slotTile(SLOT2, "slot2")
    ];
    $("hTiles").innerHTML = tiles.map(x => x.slot ? `<div class="tile slot" aria-hidden="true"><span>準備中</span></div>` : `<button class="tile t-${x.col || "green"}" data-act="${x.act}"${x.k ? ` data-k="${x.k}"` : ""}${x.page ? ` data-page="${x.page}"` : ""}>${x.img ? `<span class="tic pic"><img src="icons/app-${x.img}.webp" alt="" width="64" height="64" decoding="async"></span>` : `<span class="tic">${icon(x.ic)}</span>`}<b>${x.t}</b><small class="${x.cls || ""}">${esc(x.s)}</small>${x.badge ? `<span class="badge">${x.badge > 99 ? "99+" : x.badge}</span>` : ""}</button>`).join("");

  }
};

/* ---------- 勤怠管理 ---------- */
PAGES.kintai = {
  mount() {
    const w = myWorker();
    const months = C.recentMonths(12);
    $("view").innerHTML = topbar("勤怠管理", "日報から自動で表示") +
      `<div class="page"><div class="who">${av(S.me)}<div class="t"><b>${esc(S.me)} さん</b><small>${esc(w ? [C.mGroupOf(w), w.shozoku].filter(Boolean).join(" ・ ") : "")}</small></div>
      <select id="kMonth" aria-label="月">${months.map(m => `<option value="${m}"${m === ui.kMonth ? " selected" : ""}>${C.ymLabel(m)}</option>`).join("")}</select></div>
      <div id="kBody"></div>
      <button class="linkcard" data-act="open" data-k="kakunin">${icon("eye")}<span>日報を見る（くわしく）<small>職長手当・監督・指揮者・出した日報</small></span>${icon("chev", "chev")}</button>
      <p class="note">ここは自分の記録だけです。数字が違うときは、職長か事務所に言ってください。記録は職長が日報を送ると、すぐに出ます。</p></div>`;
    $("kMonth").addEventListener("change", e => { ui.kMonth = e.target.value; watchMonth(ui.kMonth); PAGES.kintai.update(); });
    watchMonth(ui.kMonth);
  },
  update() {
    const el = $("kBody"); if (!el) return;
    const ym = ui.kMonth, rows = S.months[ym];
    if (!rows) { el.innerHTML = `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    const k = C.kintaiOf(rows, S.me), td = S.day;
    let html = "";
    if (ym === thisYm()) {
      const x = C.dayOf(rows, S.me, td);
      const cls = x.work.length ? "" : x.off.length ? "off" : "none";
      html += `<div class="card today ${cls}"><div class="h"><span>今日 ${C.dShort(td)}</span><span>${x.work.length ? "出勤" : x.off.length ? "休み" : "まだ"}</span></div>` +
        (x.work.length ? `<div class="v">${esc(x.jobs.join("・") || "日報あり")}</div><div class="s"><b class="num">${C.f1(x.hours)}</b>時間${x.foremen.length ? " ・ 職長 " + esc(x.foremen.join("・")) : ""}</div>`
          : x.off.length ? `<div class="v offr">${esc(x.off.map(r => r.offReason || "休み").join("・"))}</div>`
            : `<div class="v">今日の日報はまだ届いていません</div><div class="s">職長が日報を送ると、ここに出ます</div>`) + `</div>`;
    }
    const fig = (l, v, u, cls) => `<div class="fig ${cls || ""}${v ? "" : " z"}"><small>${l}</small><b>${v}<span>${u}</span></b></div>`;
    const figs = [fig("出勤日数", k.days, "日"), fig("残業", k.ot ? C.f1(k.ot) : 0, "時間", "ot"), fig("休み", k.offDays, "日")];
    if (k.tripD) figs.push(fig("出張", k.tripD, "回"));
    if (k.nightD) figs.push(fig("夜勤", k.nightD, "回"));
    if (figs.length % 2) figs.push(fig("遅刻・早退", k.late || k.early ? C.f1(k.late + k.early) : 0, "時間"));
    html += `<div class="figs">${figs.join("")}</div>`;
    // カレンダー
    const first = C.parseD(ym + "-01"), dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push("<div></div>");
    for (let dd = 1; dd <= dim; dd++) {
      const d = `${ym}-${C.pad(dd)}`, x = k.byDay[d], dow = C.parseD(d).getDay();
      const cls = [C.redDayOf(d) ? "red" : dow === 6 ? "sat" : "", x && x.work ? "w" : x && x.off ? "o" : "", d === td ? "t" : "", d > td ? "fu" : ""].join(" ");
      cells.push(`<button class="cd ${cls}" data-act="dayJump" data-d="${d}"${x ? "" : " disabled"} aria-label="${C.dShort(d)}">${dd}<i></i></button>`);
    }
    html += `<div class="card cal"><div class="cal-h">${C.WD.map(w => `<div>${w}</div>`).join("")}</div><div class="cal-g">${cells.join("")}</div><div class="cal-k"><span class="w">出勤</span><span class="o">休み</span></div></div>`;
    // 時間の内訳
    const kr = k.kinds.map(x => `<div class="kr"><span>${esc(x.k)}</span><b>${C.f1(x.v)}</b></div>`);
    if (k.ot) kr.push(`<div class="kr"><span>残業（工場・現場）</span><b>${C.f1(k.ot)}</b></div>`);
    if (k.late) kr.push(`<div class="kr mn"><span>遅刻</span><b>−${C.f1(k.late)}</b></div>`);
    if (k.early) kr.push(`<div class="kr mn"><span>早退</span><b>−${C.f1(k.early)}</b></div>`);
    html += `<div class="lbl">時間の内訳（${C.ymLabel(ym)}）</div><div class="card krows">${kr.join("") || '<div class="empty" style="padding:14px">この月の時間の記録はありません</div>'}</div>`;
    // 日ごとの記録
    const seenD = {};
    html += `<div class="lbl">日ごとの記録</div>` + (k.mine.length ? k.mine.map(r => {
      const mt = C.matesOf(r, rows), first = !seenD[r.d]; seenD[r.d] = true;
      const tags = [];
      if (!r.off && r.s) tags.push('<span class="tg">出張</span>');
      if (!r.off && r.y) tags.push('<span class="tg">夜勤</span>');
      const brk = r.off ? `<span class="offr">${esc(r.offReason || "休み")}</span>` : (C.brkItems(r).map(p => `<span class="${p.mn ? "mn" : ""}">${esc(p.t)}</span>`).join('<span class="sep">／</span>') || "―");
      const who = C.isKsRow(r) ? [r.kan ? "監督 " + r.kan : "", C.ksList(r.shiki).length ? "指揮者 " + C.ksList(r.shiki).join("・") : ""].filter(Boolean).join("・") : (r.f ? "職長 " + r.f : "");
      return `<div class="vday${r.off ? " off" : ""}"${first ? ` id="day-${r.d}"` : ""}><div class="top"><span class="d">${C.dShort(r.d)}</span>${r.off ? "" : `<span class="tot">${C.f1(C.netOf(r))}</span>`}</div>
        <div class="j">${r.no ? `<span class="no">${esc(r.no)}</span>` : ""}${esc(r.j || "")}</div><div class="brk">${brk}</div>${tags.length ? `<div class="tgs">${tags.join("")}</div>` : ""}
        ${who ? `<div class="h">${esc(who)}</div>` : ""}${mt.length ? `<div class="mates">一緒に行った人：<b>${esc(mt.join("、"))}</b></div>` : ""}</div>`;
    }).join("") : `<div class="card empty">この月の記録はありません</div>`);
    el.innerHTML = html;
  }
};

/* ---------- 工事一覧（日報の注番と同じもの。表示だけ。スマホ向け：大きな切り替え＋1件1行） ---------- */
const agoShort = n => n === null ? "使用なし" : n === 0 ? "今日" : n === 1 ? "昨日" : n + "日前";
const mdOnly = s => { const d = C.parseD(s); return isNaN(d) ? "" : `${d.getMonth() + 1}/${d.getDate()}`; };
PAGES.jobs = {
  mount() {
    $("view").innerHTML = topbar("工事一覧", "日報の管理画面と同じ注番") +
      `<div class="page"><label class="search">${icon("search")}<input id="jQ" type="search" placeholder="工事名・注番・担当で探す" autocomplete="off" value="${esc(ui.jQ)}"></label>
      <div class="seg" id="jSeg" role="tablist"></div>
      <div class="jtools"><label class="selbox"><span>担当</span><select id="jOwner" aria-label="担当"></select></label>
      <label class="selbox"><span>並び</span><select id="jSort" aria-label="並び"><option value="recent">最近の順</option><option value="no">注番の順</option></select></label></div>
      <div id="jWarn"></div><div class="count" id="jCount"></div><div class="jlist" id="jList"></div>
      <button class="morebtn" id="jClosedBtn" data-act="jClosed"></button>
      <p class="note">表示だけです。注番の追加・閉じるは、今までどおり日報の管理画面で行います。工事を押すと、くわしい中身が見られます。</p></div>`;
    $("jQ").addEventListener("input", e => { ui.jQ = e.target.value; PAGES.jobs.update(); });
    $("jOwner").addEventListener("change", e => { ui.jOwner = e.target.value; PAGES.jobs.update(); });
    $("jSort").value = ui.jSort;
    $("jSort").addEventListener("change", e => { ui.jSort = e.target.value; PAGES.jobs.update(); });
    loadAllMonths();
  },
  update() {
    const el = $("jList"); if (!el) return;
    if (!S.jobsLoaded) { el.innerHTML = `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    const td = S.day, LU = lastUsed(), cl = S.closed;
    const isCl = j => cl.indexOf(j.no) >= 0;
    const live = S.jobs.filter(j => !isCl(j));
    const al = j => C.jobAlert(j, LU[j.no], td);
    const staleN = live.filter(j => al(j) !== null).length;
    const fixedN = live.filter(j => j.fixed).length;
    const closedMode = ui.jClosed;
    // 切り替え（すべて・通常・常設・要確認）
    const defs = [["all", "すべて", live.length], ["normal", "通常", live.length - fixedN], ["fixed", "常設", fixedN], ["stale", "要確認", staleN]];
    const seg = $("jSeg");
    seg.hidden = closedMode;
    seg.innerHTML = defs.map(([k, l, n]) => `<button class="${ui.jFilter === k ? "on" : ""}${k === "stale" && n ? " warn" : ""}" data-act="jFilter" data-k="${k}" role="tab" aria-selected="${ui.jFilter === k}">${l}<b>${n}</b></button>`).join("");
    // 担当（件数の多い順）
    const base = closedMode ? S.jobs.filter(isCl) : live;
    const oc = {};
    base.forEach(j => { const o = j.owner || "（担当なし）"; oc[o] = (oc[o] || 0) + 1; });
    const owners = Object.keys(oc).sort((a, b) => (oc[b] - oc[a]) || a.localeCompare(b, "ja"));
    if (ui.jOwner && !oc[ui.jOwner]) ui.jOwner = "";
    $("jOwner").innerHTML = `<option value="">全員（${base.length}）</option>` + owners.map(o => `<option value="${esc(o)}"${ui.jOwner === o ? " selected" : ""}>${esc(o)}（${oc[o]}）</option>`).join("");
    // 要確認のお知らせ（押すと要確認だけにする）
    $("jWarn").innerHTML = (!closedMode && staleN && ui.jFilter !== "stale")
      ? `<button class="jwarn" data-act="jFilter" data-k="stale">${icon("info")}<span>要確認の工事が ${staleN}件 あります（工期の終わり・1か月使っていない）</span>${icon("chev")}</button>` : "";
    // しぼりこみ
    const q = ui.jQ.trim();
    let list = base.filter(j => {
      if (!closedMode) {
        if (ui.jFilter === "normal" && j.fixed) return false;
        if (ui.jFilter === "fixed" && !j.fixed) return false;
        if (ui.jFilter === "stale" && al(j) === null) return false;
      }
      if (ui.jOwner && (j.owner || "（担当なし）") !== ui.jOwner) return false;
      if (q && (j.no + " " + j.name + " " + (j.owner || "")).indexOf(q) < 0) return false;
      return true;
    });
    list = ui.jSort === "no"
      ? list.sort((a, b) => String(a.no).localeCompare(String(b.no)))
      : list.sort((a, b) => String(LU[b.no] || "").localeCompare(String(LU[a.no] || "")) || String(a.no).localeCompare(String(b.no)));
    $("jCount").textContent = `${closedMode ? "閉じた注番　" : ""}${list.length}件${S.allMonths ? "" : S.allLoading ? "（最後に使った日を調べています…）" : ""}`;
    el.innerHTML = list.length ? list.slice(0, 400).map(j => {
      const a = al(j), c = isCl(j), lu = LU[j.no], ago = C.usedDaysAgo(lu, td);
      const st = c ? "" : a === "red" ? "rd" : a === "amber" ? "am" : j.fixed ? "fx" : (ago !== null && ago <= 7 ? "go" : "");
      const pill = c ? '<span class="pill gy">閉じた</span>' : a === "red" ? '<span class="pill rd">要確認</span>'
        : a === "amber" ? `<span class="pill am">あと${C.dayDiff(j.end, td)}日</span>` : j.fixed ? '<span class="pill fx">常設</span>'
        : st === "go" ? '<span class="pill go">施工中</span>' : "";
      return `<button class="jr" data-act="jobDetail" data-id="${esc(j.no)}"><span class="jr-bar s-${st || "no"}"></span>
        <span class="jr-main"><b class="jr-name">${esc(j.name)}</b><span class="jr-meta"><span class="no">${esc(j.no)}</span><span>担当 ${esc(j.owner || "―")}</span>${j.end && !j.fixed ? `<span>工期〜${esc(mdOnly(j.end))}</span>` : ""}</span></span>
        <span class="jr-side">${pill}<small>${S.allMonths || lu ? esc(agoShort(ago)) : "…"}</small></span>${icon("chev", "chev")}</button>`;
    }).join("") + (list.length > 400 ? `<div class="empty" style="padding:16px">ほか ${list.length - 400}件（探す欄でしぼってください）</div>` : "")
      : `<div class="empty">${q ? `「${esc(q)}」の工事はありません` : "該当する工事がありません"}</div>`;
    $("jClosedBtn").textContent = closedMode ? "‹ いつもの一覧に戻る" : `閉じた注番を見る（${cl.length}件）`;
  }
};

/* ---------- 社内連絡（トークの一覧） ---------- */
PAGES.talk = {
  mount() {
    $("view").innerHTML = topbar("社内連絡", "", `<button class="tb-btn back" data-act="newTalk" aria-label="新しいトーク">${icon("plus")}新規</button>`) +
      `<div class="page"><div id="tPush"></div><div id="tList"></div><p class="note">「全体連絡」は全員に届きます。右上の「＋ 新規」で、1対1やグループのトークを作れます。</p></div>`;
  },
  update() {
    const el = $("tList"); if (!el) return;
    $("tPush").innerHTML = pushBar();
    if (!S.roomsLoaded) { el.innerHTML = `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    const rooms = C.myRooms(S.rooms, S.me).sort((a, b) => (b.id === "all") - (a.id === "all") || ((Number(b.last && b.last.t) || 0) - (Number(a.last && a.last.t) || 0)));
    el.innerHTML = `<div class="rooms">${rooms.map(r => {
      const title = C.roomTitle(r, S.me), un = C.unreadOf(S.msgs[r.id], myRead(r.id), S.me);
      const pic = r.id === "all" || r.type === "all" ? `<span class="av all">${icon("mega")}</span>` : r.type === "group" ? `<span class="av grp">${icon("people")}</span>` : av(title);
      const cnt = r.type === "group" ? `<span class="cnt">（${Object.keys(r.members || {}).length}）</span>` : "";
      const last = r.last ? ((r.last.by === S.me ? "あなた：" : r.type === "dm" ? "" : r.last.by + "：") + (r.last.text || "")) : "まだメッセージはありません";
      return `<button class="room" data-act="room" data-id="${esc(r.id)}">${pic}<div class="bd"><div class="r1"><b>${esc(title)}${cnt}</b><small>${esc(tLabel(r.last && r.last.t))}</small></div>
        <div class="r2"><span class="lt">${esc(last)}</span>${un ? `<span class="badge">${un > 99 ? "99+" : un}</span>` : ""}</div></div></button>`;
    }).join("")}</div>`;
  }
};

/* ---------- トークの中 ---------- */
let readTimer = 0, lastMsgCount = -1, roomStick = true;
PAGES.room = {
  mount(pe) {
    const r = roomOf(pe.id);
    const title = r ? C.roomTitle(r, S.me) : "トーク";
    const sub = r && r.type === "group" ? `${Object.keys(r.members || {}).length}人` : r && (r.id === "all" || r.type === "all") ? "全員" : "";
    $("view").innerHTML = `<div class="chat" id="chat">${topbar(title, sub, r && r.type === "group" ? `<button class="tb-btn back" data-act="members" data-id="${esc(pe.id)}" aria-label="メンバー">${icon("people")}</button>` : "")}
      <div class="msgs" id="msgList"></div>
      <div class="compose"><div class="quick" id="quick">${["了解しました", "ありがとうございます", "おつかれさまです", "👍"].map(q => `<button data-act="quick" data-t="${esc(q)}">${esc(q)}</button>`).join("")}</div>
      <div class="crow"><textarea id="msgIn" rows="1" maxlength="${MSG_MAX}" placeholder="メッセージを入力"></textarea><button class="send" id="sendBtn" data-act="send" disabled aria-label="送る">${icon("send")}送る</button></div></div></div>`;
    const ta = $("msgIn");
    ta.addEventListener("input", () => { autoSize(ta); $("sendBtn").disabled = !ta.value.trim(); $("quick").hidden = !!ta.value.trim(); });
    ta.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doSend(); } });
    $("msgList").addEventListener("scroll", e => { const m = e.target; roomStick = m.scrollHeight - m.scrollTop - m.clientHeight < 80; });
    lastMsgCount = -1; roomStick = true;
    fitChat();
  },
  update(pe) {
    const box = $("msgList"); if (!box) return;
    const msgs = S.msgs[pe.id];
    if (!msgs) { box.innerHTML = `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    const r = roomOf(pe.id) || {};
    const rm = (S.read[pe.id] || {});
    let html = "", lastD = "", lastBy = "", lastT = 0;
    if (!msgs.length) html = `<div class="chat-empty">${r.type === "dm" ? "まだメッセージはありません。<br>最初のひとことを送ってみましょう。" : "まだメッセージはありません。"}</div>`;
    msgs.forEach(m => {
      const t = Number(m.t) || Date.now(), d = C.ymd(new Date(t));
      if (d !== lastD) { html += `<div class="dsep"><span>${C.dLong(C.parseD(d))}</span></div>`; lastD = d; lastBy = ""; }
      const mine = m.by === S.me, cont = m.by === lastBy && t - lastT < 5 * 60000;
      lastBy = m.by; lastT = t;
      const rc = mine && !m.del ? C.readCount(rm, m) : 0;
      const tm = `<span class="tm">${mine && rc ? `既読${r.type === "dm" ? "" : " " + rc}<br>` : ""}${hm(t)}</span>`;
      const bub = m.del ? `<div class="bub del">メッセージの送信が取り消されました</div>`
        : `<div class="bub"${mine ? ` data-act="msgMenu" data-id="${esc(m.id)}" role="button"` : ""}>${C.linkify(esc(m.text))}</div>`;
      html += `<div class="msg${mine ? " me" : ""}${cont ? " cont" : ""}">${mine ? "" : av(m.by)}<div class="col">${mine ? "" : `<div class="by">${esc(m.by)}</div>`}<div class="line">${bub}${tm}</div></div></div>`;
    });
    box.innerHTML = html;
    if (roomStick || lastMsgCount < 0 || (msgs.length > lastMsgCount && msgs[msgs.length - 1] && msgs[msgs.length - 1].by === S.me)) box.scrollTop = box.scrollHeight;
    lastMsgCount = msgs.length;
    // 読んだしるし（見ている間だけ。少しまとめて書く）
    const newest = msgs.reduce((a, m) => Math.max(a, Number(m.t) || 0), 0);
    if (newest > myRead(pe.id) && document.visibilityState === "visible" && topE().type === "page") {
      clearTimeout(readTimer);
      readTimer = setTimeout(() => store.setRead(pe.id, S.me, Math.max(store.now(), newest)).catch(() => {}), 600);
    }
  }
};
const roomOf = id => C.myRooms(S.rooms, S.me).find(r => r.id === id) || null;
function autoSize(ta) { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; }
/* iPhone でキーボードが出たときに、入力欄が隠れないように高さを合わせる */
function fitChat() {
  const c = $("chat"); if (!c) return;
  const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  const bar = $("demoBar");
  c.style.setProperty("--vh", (h - (bar && !bar.hidden ? bar.offsetHeight : 0)) + "px");
}
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { fitChat(); const b = $("msgList"); if (b && roomStick) b.scrollTop = b.scrollHeight; });
async function doSend(text) {
  const pe = pageE(); if (pe.page !== "room") return;
  const ta = $("msgIn");
  const t = String(text != null ? text : (ta ? ta.value : "")).trim();
  if (!t) return;
  if (t.length > MSG_MAX) { toast(`${MSG_MAX}文字までです`); return; }
  const r = roomOf(pe.id);
  const init = (pe.id === "all" && !(S.rooms.all && S.rooms.all.type)) ? { name: "全体連絡", type: "all" } : null;
  if (ta && text == null) { ta.value = ""; autoSize(ta); $("sendBtn").disabled = true; $("quick").hidden = false; }
  roomStick = true;
  try { await store.sendMsg(pe.id, S.me, t, init); }
  catch (e) { toast(sendErr(e)); if (ta && text == null) { ta.value = t; autoSize(ta); $("sendBtn").disabled = false; } }
  if (!r) refresh();
}
const sendErr = e => /permission/i.test(String((e && (e.code || e.message)) || "")) ? "送れませんでした（データベースの許可の設定が必要です）" : "送れませんでした。電波のよい所でもう一度送ってください";

/* ---------- お知らせ ---------- */
PAGES.oshirase = {
  mount() {
    $("view").innerHTML = topbar("お知らせ", "会社からの連絡") + `<div class="page"><div id="oList"></div>
      <button class="btn light" style="margin-top:22px" data-act="postO">${icon("plus")}お知らせを出す（事務所の方）</button></div>`;
  },
  update() {
    const el = $("oList"); if (!el) return;
    if (!S.oshiraseLoaded) { el.innerHTML = `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    const ol = oList();
    el.innerHTML = ol.length ? ol.map(o => `<button class="ocard" data-act="odetail" data-id="${esc(o.id)}"><div class="r1">${o.important ? '<span class="imp">重要</span>' : ""}<b>${esc(o.title)}</b>${isNewO(o) ? '<i class="dot"></i>' : ""}</div>
      <small>${esc(oDate(o))}${o.by ? " ・ " + esc(o.by) : ""}</small></button>`).join("") : `<div class="empty">いまはお知らせはありません</div>`;
  }
};
const oDate = o => { if (!o.t) return ""; const d = new Date(Number(o.t)); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${C.WD[d.getDay()]}）`; };
PAGES.odetail = {
  mount(pe) { markSeenO(pe.id); $("view").innerHTML = topbar("お知らせ") + `<div class="page nonav"><div id="oBody"></div></div>`; },
  update(pe) {
    const el = $("oBody"); if (!el) return;
    const o = (S.oshirase || {})[pe.id];
    if (!o) { el.innerHTML = S.oshiraseLoaded ? `<div class="empty">このお知らせは消されました</div>` : `<div class="loading"><span class="spin"></span>読みこみ中…</div>`; return; }
    el.innerHTML = `<article class="card odetail">${o.important ? '<span class="imp">重要</span>' : ""}<h2>${esc(o.title)}</h2><div class="meta">${esc(oDate({ t: o.t }))}${o.by ? " ・ " + esc(o.by) : ""}</div>
      <div class="body">${C.linkify(esc(o.body || ""))}</div></article>
      <button class="btn red" style="margin-top:22px" data-act="delO" data-id="${esc(pe.id)}">このお知らせを消す（事務所の方）</button>`;
  }
};

/* ================== 下から出る小さな画面 ================== */
const SHEETS = {};
SHEETS.confirmMe = {
  html: e => `<div class="confirm-name">${av(e.name)}<b>${esc(e.name)} さん</b><span>でいいですか？</span></div>
    <button class="btn green" data-act="setMe" data-name="${esc(e.name)}">はい、${esc(e.name)}です</button>
    <button class="btn light" data-act="back">ちがう（選び直す）</button>`
};
SHEETS.me = {
  html: () => {
    const w = myWorker();
    return `<div class="confirm-name" style="padding-bottom:8px">${av(S.me)}<b>${esc(S.me)} さん</b><span>${esc(w ? [C.mGroupOf(w), w.shozoku, w.joch].filter(Boolean).join(" ・ ") : "")}</span></div>
      <p class="lead" style="text-align:center">この名前で、日報・社用車・社内連絡・勤怠を使います。</p>
      <button class="btn light" data-act="changeMe">${icon("user")}名前を変える</button>
      <p class="note" style="margin-top:18px"><b>ホーム画面に置くと、アプリのように使えます。</b><br>iPhone：下の共有ボタン →「ホーム画面に追加」<br>Android：右上の︙ →「ホーム画面に追加」</p>
      <p class="note" style="text-align:center;color:var(--faint)">よつばアプリ ${esc(APP_VERSION)}${store.mode === "demo" ? "（見本）" : ""}</p>`;
  }
};
SHEETS.nippo = {
  html: () => {
    const w = myWorker(), hasJ = !!(w && w.joch);
    const leads = C.recentMonths(3).some(ym => (S.months[ym] || []).some(r => r.f === S.me));
    const items = [];
    const nip = { k: "nippo", ic: "clip", t: "日報を書く", s: "職長が、班の日報を送ります" };
    const joc = { k: "jochu", ic: "pen", t: "かんたん日報", s: `常駐の人が、自分の日報を送ります（${w && w.joch ? w.joch : ""}）` };
    const kak = { k: "kakunin", ic: "eye", t: "日報を見る", s: "自分の記録・職長手当・出した日報" };
    if (hasJ) items.push(Object.assign(joc, { first: true }), nip, kak);
    else items.push(Object.assign(nip, { first: leads }), kak);
    return `<h2>日報入力</h2><p class="lead">おまかせ班長の画面が、今までどおり開きます。</p>` +
      items.map(x => `<button class="choice${x.first ? " first" : ""}" data-act="openApp" data-k="${x.k}">${icon(x.ic)}<span><b>${x.t}</b><small>${esc(x.s)}</small></span>${x.first ? '<span class="tag">いつもの</span>' : ""}</button>`).join("") +
      `<button class="btn light" style="margin-top:16px" data-act="back">閉じる</button>`;
  }
};
SHEETS.devlock = {
  html: e => `<h2>${icon("lock")}かんたん日報のスマホの登録</h2>
    <p class="lead">かんたん日報は「1人の名前は、スマホ1台だけ」で使う決まりです。${esc(S.me)}さんの名前は、いま<b>前のかんたん日報（${esc(e.os || "別の画面")}）</b>に登録されています。</p>
    <p class="lead">よつばアプリから送るときは、事務所で日報の管理画面の<b>「スマホの登録をはずす」</b>を1回押してもらってください。それまでは、今までのかんたん日報から送れます。</p>
    <button class="btn" data-act="back">わかりました</button>
    <button class="btn light" data-act="openAppForce" data-k="jochu">それでも開く</button>`
};
SHEETS.jobDetail = {
  html: e => {
    const j = S.jobs.find(x => x.no === e.id);
    if (!j) return `<h2>工事</h2><p class="lead">この注番は見つかりませんでした。</p><button class="btn light" data-act="back">閉じる</button>`;
    const LU = lastUsed(), td = S.day, a = C.jobAlert(j, LU[j.no], td), closed = S.closed.indexOf(j.no) >= 0;
    // 最近の日報（読みこんでいる3か月ぶん）
    const by = {};
    rowsOfMonths(C.recentMonths(3)).forEach(rows => rows.forEach(r => {
      if (r.no !== j.no) return;
      const x = by[r.d] = by[r.d] || { f: new Set(), n: new Set(), h: 0 };
      if (r.f) x.f.add(r.f);
      if (!r.off && r.n) { x.n.add(r.n); x.h += C.netOf(r); }
    }));
    const days = Object.keys(by).sort().reverse().slice(0, 8);
    const meDays = rowsOfMonths(C.recentMonths(3)).reduce((acc, rows) => acc.concat(rows.filter(r => r.no === j.no && r.n === S.me && !r.off).map(r => r.d)), []);
    return `<h2>${esc(j.name)}</h2><dl class="kv"><dt>注番</dt><dd class="num">${esc(j.no)}</dd><dt>担当</dt><dd>${esc(j.owner || "―")}</dd>
      <dt>工期</dt><dd>${esc(C.termTx(j) || "未設定")}</dd><dt>種類</dt><dd>${closed ? "閉じた" : j.fixed ? "常設（年間を通して使う注番）" : "通常"}</dd>
      <dt>最後の日報</dt><dd>${esc(C.agoLabel(C.usedDaysAgo(LU[j.no], td)))}</dd><dt>自分</dt><dd>${meDays.length ? `この3か月で ${new Set(meDays).size}日 入りました` : "この3か月は入っていません"}</dd></dl>
      ${a ? `<div class="warnbox${a === "amber" ? " am" : ""}">${esc(C.alertTx(j, LU[j.no], td))}</div>` : ""}
      <div class="lbl">最近の日報（日・職長・人数）</div><div class="hist">${days.length ? days.map(d => `<div><span>${C.dShort(d)}　${esc([...by[d].f].join("・") || "―")}</span><span>${by[d].n.size}人 ・ ${C.f1(by[d].h)}時間</span></div>`).join("") : '<div><span style="color:var(--faint)">この3か月の日報はありません</span><span></span></div>'}</div>
      <button class="btn light" style="margin-top:18px" data-act="back">閉じる</button>`;
  }
};
SHEETS.newTalk = {
  html: () => `<h2>新しいトーク</h2><p class="lead">話したい人を選んでください。1人なら1対1、2人以上ならグループになります。</p>
    <label class="search">${icon("search")}<input id="ntQ" type="search" placeholder="名前で探す" autocomplete="off"></label>
    <div class="selrow" id="ntSel"></div><label class="field" id="ntNameF" hidden><span>グループの名前</span><input id="ntName" maxlength="30" placeholder="例：東レ 定修 班"></label>
    <div id="ntList" style="margin-top:6px"></div><button class="btn green" style="margin-top:18px" id="ntGo" data-act="ntGo" disabled>トークを始める</button>
    <button class="btn light" data-act="back">やめる</button>`,
  after() {
    ui.nt = { sel: [], q: "", name: "" };
    $("ntQ").addEventListener("input", e => { ui.nt.q = e.target.value; SHEETS.newTalk.update(); });
    $("ntName").addEventListener("input", e => { ui.nt.name = e.target.value; });
  },
  update() {
    const el = $("ntList"); if (!el) return;
    const q = ui.nt.q.trim(), sel = ui.nt.sel;
    const act = S.workers.filter(w => w.active !== false && w.name !== S.me);
    el.innerHTML = C.MGROUPS.map(g => {
      const names = act.filter(w => C.mGroupOf(w) === g).map(w => w.name).filter(n => !q || n.indexOf(q) >= 0).sort(C.byLen);
      return names.length ? `<div class="ngroup"><h3>${g}</h3><div class="ngrid">${names.map(n => `<button class="nbtn${sel.indexOf(n) >= 0 ? " on" : ""}" data-act="ntToggle" data-name="${esc(n)}">${esc(n)}</button>`).join("")}</div></div>` : "";
    }).join("") || `<div class="empty">該当する名前がありません</div>`;
    $("ntSel").innerHTML = sel.map(n => `<button data-act="ntToggle" data-name="${esc(n)}">${esc(n)} ×</button>`).join("");
    $("ntNameF").hidden = sel.length < 2;
    $("ntGo").disabled = !sel.length;
  }
};
SHEETS.members = {
  html: e => {
    const r = roomOf(e.id) || {};
    const ms = Object.keys(r.members || {}).sort(C.byLen);
    return `<h2>${esc(C.roomTitle(r, S.me))}</h2><p class="lead">メンバー ${ms.length}人</p><div class="hist">${ms.map(n => `<div><span style="display:flex;align-items:center;gap:10px">${av(n)}${esc(n)}${n === S.me ? "（あなた）" : ""}</span><span></span></div>`).join("")}</div>
      <button class="btn light" style="margin-top:18px" data-act="back">閉じる</button>`;
  }
};
SHEETS.msgMenu = {
  html: e => `<h2>このメッセージ</h2><p class="lead">取り消すと、みんなの画面から消えて「送信が取り消されました」と出ます。</p>
    <button class="btn red" data-act="unsend" data-id="${esc(e.id)}">送信を取り消す</button><button class="btn light" data-act="back">やめる</button>`
};
SHEETS.pin = {
  html: e => `<h2>${icon("lock")}事務所の方の暗証番号</h2><p class="lead">お知らせを${e.next === "del" ? "消す" : "出す"}には、暗証番号を入れてください。</p>
    <div class="pin"><input id="pinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="暗証番号"></div><div class="err" id="pinErr"></div>
    <button class="btn" data-act="pinOk">OK</button><button class="btn light" data-act="back">やめる</button>`,
  after() { setTimeout(() => { const i = $("pinIn"); if (i) { i.focus(); i.addEventListener("keydown", ev => { if (ev.key === "Enter") act("pinOk", {}); }); } }, 200); }
};
SHEETS.postO = {
  html: () => `<h2>お知らせを出す</h2><p class="lead">全員のホーム画面の「会社からのお知らせ」に出ます。</p>
    <label class="field"><span>題名</span><input id="oTitle" maxlength="60" placeholder="例：年末年始の休暇について"></label>
    <label class="field"><span>本文</span><textarea id="oBodyIn" maxlength="2000" placeholder="伝えたいことを書いてください"></textarea></label>
    <label class="field"><span>出す人（表示されます）</span><input id="oBy" maxlength="30" value="${esc(LS.get("yapp.oshiraseBy") || "事務所")}"></label>
    <label class="check"><input type="checkbox" id="oImp">「重要」の札をつける</label><div class="err" id="oErr"></div>
    <button class="btn green" data-act="postOGo">お知らせを出す</button><button class="btn light" data-act="back">やめる</button>`
};
SHEETS.delO = {
  html: e => `<h2>お知らせを消しますか？</h2><p class="lead">「${esc(((S.oshirase || {})[e.id] || {}).title || "")}」を消します。全員の画面から消え、元に戻せません。</p>
    <button class="btn red" data-act="delOGo" data-id="${esc(e.id)}">消す</button><button class="btn light" data-act="back">やめる</button>`
};

/* ================== ボタンを押したとき ================== */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]");
  if (!b || b.disabled) return;
  if (b.tagName === "A") return;
  act(b.dataset.act, b.dataset, ev);
});
async function act(a, d) {
  switch (a) {
    case "back": back(); break;
    case "tab": goTab(d.page); break;
    case "go": go(d.page); break;
    case "open": openApp(d.k); break;
    case "nippoSheet": openSheet("nippo"); break;
    case "openApp": if (d.k === "jochu") openJochu(true); else openApp(d.k, true); break;
    case "openAppForce": openApp(d.k, true); break;
    case "reloadViewer": { const f = $("vFrame"); $("vLoading").hidden = false; try { f.contentWindow.location.reload(); } catch (e) { f.src = f.src; } break; }
    case "meSheet": openSheet("me"); break;
    case "changeMe": ui.pkQ = ""; replaceTop({ type: "page", page: "pick" }); break;
    case "pickName": openSheet("confirmMe", { name: d.name }); break;
    case "setMe": {
      const changed = S.me && S.me !== d.name;
      S.me = d.name; LS.set(ME_KEY, d.name);
      if (changed) personalOn = "";
      startPersonal();
      refreshPush();
      mountedKey = "";
      popTo(0);
      toast(`${d.name}さん、ようこそ`);
      break;
    }
    case "dayJump": { const el = document.getElementById("day-" + d.d); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); break; }
    case "jFilter": ui.jFilter = d.k; ui.jClosed = false; PAGES.jobs.update(); break;
    case "jClosed": ui.jClosed = !ui.jClosed; ui.jOwner = ""; PAGES.jobs.update(); window.scrollTo(0, 0); break;
    case "jobDetail": openSheet("jobDetail", { id: d.id }); break;
    case "room": go("room", { id: d.id }); break;
    case "pushOn": pushOn(); break;
    case "pushOff": pushOff(); break;
    case "send": doSend(); break;
    case "quick": doSend(d.t); break;
    case "members": openSheet("members", { id: d.id }); break;
    case "msgMenu": openSheet("msgMenu", { id: d.id }); break;
    case "unsend": {
      const pe = pageE(), list = S.msgs[pe.id] || [];
      const wasLast = list.length && list[list.length - 1].id === d.id;
      back();
      store.unsendMsg(pe.id, d.id, wasLast).catch(e => toast(sendErr(e)));
      break;
    }
    case "newTalk": openSheet("newTalk"); break;
    case "ntToggle": { const s = ui.nt.sel, i = s.indexOf(d.name); if (i >= 0) s.splice(i, 1); else s.push(d.name); SHEETS.newTalk.update(); break; }
    case "ntGo": {
      const sel = ui.nt.sel.slice();
      if (!sel.length) return;
      let id;
      try {
        if (sel.length === 1) {
          id = C.dmId(S.me, sel[0]);
          if (!S.rooms[id]) await store.createRoom(id, { type: "dm", members: { [S.me]: true, [sel[0]]: true }, createdBy: S.me });
        } else {
          id = "g_" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
          const members = { [S.me]: true }; sel.forEach(n => { members[n] = true; });
          const name = (ui.nt.name || "").trim() || [S.me].concat(sel).slice(0, 4).join("・") + (sel.length > 3 ? " ほか" : "");
          await store.createRoom(id, { type: "group", name: name.slice(0, 30), members, createdBy: S.me });
        }
      } catch (e) { toast(sendErr(e)); return; }
      replaceTop({ type: "page", page: "room", id });
      break;
    }
    case "odetail": go("odetail", { id: d.id }); break;
    case "postO": if (ui.pinOk) openSheet("postO"); else openSheet("pin", { next: "post" }); break;
    case "delO": if (ui.pinOk) openSheet("delO", { id: d.id }); else openSheet("pin", { next: "del", id: d.id }); break;
    case "pinOk": {
      const v = ($("pinIn") || {}).value || "";
      if (v !== OSHIRASE_PIN) { $("pinErr").textContent = "暗証番号がちがいます"; return; }
      ui.pinOk = true;
      const e = topE();
      replaceTop(e.next === "del" ? { type: "sheet", sheet: "delO", id: e.id } : { type: "sheet", sheet: "postO" });
      break;
    }
    case "postOGo": {
      const title = $("oTitle").value.trim(), body = $("oBodyIn").value.trim(), by = $("oBy").value.trim() || "事務所";
      if (!title) { $("oErr").textContent = "題名を入れてください"; return; }
      LS.set("yapp.oshiraseBy", by);
      try { await store.postOshirase({ title, body, by, important: $("oImp").checked }); back(); toast("お知らせを出しました"); }
      catch (e) { $("oErr").textContent = sendErr(e); }
      break;
    }
    case "delOGo": {
      try {
        await store.deleteOshirase(d.id);
        const i = nav.stack.findIndex(x => x.type === "page" && x.page === "odetail");
        if (i >= 1) popTo(i - 1); else back();
        toast("お知らせを消しました");
      }
      catch (e) { toast(sendErr(e)); }
      break;
    }
    default: break;
  }
}

/* ================== 起動 ================== */
let bootHidden = false;
function hideBoot() { if (bootHidden) return; bootHidden = true; const b = $("boot"); b.classList.add("out"); setTimeout(() => { b.hidden = true; }, 350); }
function bootFail(msg) {
  $("bootMsg").innerHTML = `${esc(msg)}<br><button class="retry" onclick="location.reload()">もう一度読みこむ</button>`;
}
/* 日付が変わったら（夜に開きっぱなしで朝になったなど）読み直す */
function checkDay() {
  const d = C.todayStr();
  if (d === S.day) return;
  S.day = d;
  watchMonth(thisYm());
  refresh();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { checkDay(); refresh(); } });
setInterval(checkDay, 60000);

async function boot() {
  const liveHost = LIVE_HOSTS.indexOf(location.hostname) >= 0 && !/[?#&]demo/.test(location.href);
  try {
    if (liveHost) {
      const { createLiveStore } = await import("./data-live.js");
      store = await createLiveStore();
    } else {
      const { createDemoStore } = await import("./data-demo.js");
      store = createDemoStore();
      $("demoBar").hidden = false;
    }
  } catch (e) {
    console.error(e);
    bootFail("読みこめませんでした。電波のよい所で、もう一度開いてください。");
    return;
  }
  startBase();
  if (S.me) startPersonal();
  apply();
  if (liveHost && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(e => console.warn(e));
  refreshPush();
}
boot();
