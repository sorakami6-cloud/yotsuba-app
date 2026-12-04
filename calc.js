/* =====================================================================
   よつばアプリ — 計算だけの部品（画面にもデータベースにもさわらない）
   今のアプリと同じ数え方にそろえています。直すときは、もとのアプリも見ること。
     日報の数え方 … nippo/kakunin.html（日報を見る）
     工事の警告   … nippo/nippo.html・kanri.html の jobAlert
     車の状態     … yotsuba-sharyo/app.js の status・currentUse
   ===================================================================== */

/* ---------- 日付 ---------- */
export const WD = ["日", "月", "火", "水", "木", "金", "土"];
export const pad = n => String(n).padStart(2, "0");
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseD = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const todayD = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
export const todayStr = () => ymd(todayD());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const ymOf = s => String(s).slice(0, 7);
/* 12/4（金） */
export function dShort(s) { const d = parseD(s); return isNaN(d) ? String(s || "") : `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; }
/* 12月4日（金） */
export function dLong(d) { return `${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）`; }
/* 2026-12 → 2026年12月 */
export const ymLabel = ym => String(ym || "").replace("-", "年") + "月";
/* 今月から n か月前までの "YYYY-MM"（新しい順） */
export function recentMonths(n, base = todayD()) {
  const out = [];
  for (let i = 0; i < n; i++) { const d = new Date(base.getFullYear(), base.getMonth() - i, 1); out.push(ymd(d).slice(0, 7)); }
  return out;
}
/* 日付のちがい（a − b の日数） */
export const dayDiff = (a, b) => Math.round((parseD(a) - parseD(b)) / 86400000);

/* ---- 暦の休日（日曜・祝日）。日報アプリ（jochu.html・kanri.html）の jpHolidays と同じ計算 ---- */
const HOL = {};
export function jpHolidays(y) {
  if (HOL[y]) return HOL[y];
  const h = {};
  const key = (m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const nthMon = (m, n) => { const w = new Date(y, m - 1, 1).getDay(); return 1 + ((8 - w) % 7) + (n - 1) * 7; };
  const shunbun = Math.floor(20.8431 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
  const shubun = Math.floor(23.2488 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
  [[1, 1, "元日"], [1, nthMon(1, 2), "成人の日"], [2, 11, "建国記念の日"], [2, 23, "天皇誕生日"],
   [3, shunbun, "春分の日"], [4, 29, "昭和の日"], [5, 3, "憲法記念日"], [5, 4, "みどりの日"], [5, 5, "こどもの日"],
   [7, nthMon(7, 3), "海の日"], [8, 11, "山の日"], [9, nthMon(9, 3), "敬老の日"], [9, shubun, "秋分の日"],
   [10, nthMon(10, 2), "スポーツの日"], [11, 3, "文化の日"], [11, 23, "勤労感謝の日"]]
    .forEach(a => { h[key(a[0], a[1])] = a[2]; });
  Object.keys(h).sort().forEach(k => {           // 振替休日
    const d = parseD(k);
    if (d.getDay() !== 0) return;
    const x = new Date(d);
    do { x.setDate(x.getDate() + 1); } while (h[key(x.getMonth() + 1, x.getDate())] && x.getFullYear() === y);
    if (x.getFullYear() === y) h[key(x.getMonth() + 1, x.getDate())] = "振替休日";
  });
  Object.keys(h).sort().forEach(k => {           // 国民の休日
    const d = parseD(k); d.setDate(d.getDate() + 1);
    const mid = key(d.getMonth() + 1, d.getDate());
    const n2 = new Date(d); n2.setDate(n2.getDate() + 1);
    if (!h[mid] && d.getDay() !== 0 && d.getFullYear() === y && h[key(n2.getMonth() + 1, n2.getDate())]) h[mid] = "国民の休日";
  });
  return (HOL[y] = h);
}
export function redDayOf(s) { const d = parseD(s); return d.getDay() === 0 ? "日曜" : (jpHolidays(d.getFullYear())[s] || ""); }

/* ---------- 名簿（日報アプリと同じ区分・並び順） ---------- */
export const MGROUPS = ["自社", "常駐協力", "外注協力"];
export const isKana = s => /^[ァ-ヴー]+$/.test(s);
export const byLen = (a, b) => (isKana(a) - isKana(b)) || (a.length - b.length) || a.localeCompare(b, "ja");
/* 古い「協力」や空欄は「常駐協力」 */
export function mGroupOf(w) {
  if (!w || w.kubun === "自社") return "自社";
  if (w.kubun === "外注協力") return "外注協力";
  return "常駐協力";
}
export function toWorkers(raw) {
  return Object.keys(raw || {}).map(k => Object.assign({ key: k }, raw[k])).filter(w => w && w.name);
}

/* ---------- 日報の行（nippo/{年-月}/rows） ----------
   1行＝1人1件：{ d:日付, n:名前, k:区分, f:職長, no:注番, j:件名, h:{時間の種類:時間}, late, early,
                  off:休み, offReason, s:出張, y:夜勤, batch, kan:監督, shiki:指揮者, src, by, dev } */
export function toRows(v) {
  if (!v) return [];
  return (Array.isArray(v) ? v : Object.keys(v).sort((a, b) => a - b).map(k => v[k])).filter(Boolean);
}
export const PAPER_KINDS = ["平日工場", "平日現場", "休日工場", "休日現場", "工場残業", "現場残業", "移動行き", "移動帰り", "早出", "深夜", "突発"];
export const WORK_KINDS = ["平日工場", "平日現場", "休日工場", "休日現場"];
export const OT_KINDS = ["工場残業", "現場残業"];                        // 「残業」として大きく出す分（日報を見ると同じ）
export const LIST_KINDS = PAPER_KINDS.filter(k => OT_KINDS.indexOf(k) < 0);
export const f1 = v => (Math.round((v || 0) * 10) / 10).toFixed(1);
export const totalOf = h => { h = h || {}; return PAPER_KINDS.reduce((a, k) => a + (h[k] || 0), 0); };
export const netOf = r => Math.max(0, totalOf(r.h) - (r.late || 0) - (r.early || 0));
export const jobKey = r => r.no || r.j || "";
export function ksList(v) {
  if (Array.isArray(v)) return v.filter(Boolean);
  if (v && typeof v === "object") return Object.keys(v).sort().map(k => v[k]).filter(Boolean);
  return v ? [String(v)] : [];
}
export const isKsRow = r => !!(r && (r.kan || ksList(r.shiki).length));
/* 同じ送信のかたまり。batch がない古い行は 日付＋工事＋職長 */
const bKey = r => r.batch || (r.d + "|" + jobKey(r) + "|" + (r.f || ""));
/* その日、同じ送信に入っていた他の人（休みの人は入れない） */
export function matesOf(r, rows) {
  const k = bKey(r), out = [];
  rows.forEach(x => {
    if (x === r || x.off || !x.n || x.n === r.n) return;
    if (bKey(x) !== k) return;
    if (out.indexOf(x.n) < 0) out.push(x.n);
  });
  return out;
}

/* 1か月の自分の勤怠。日報を見る（kakunin.html）の renderView と同じ数え方
   出勤日数＝休みでない行の日の数／残業＝工場残業＋現場残業／出張・夜勤は1日1回 */
export function kintaiOf(rows, name) {
  const mine = rows.filter(r => r.n === name).sort((a, b) => String(b.d).localeCompare(String(a.d)));
  const work = mine.filter(r => !r.off);
  const sum = k => work.reduce((a, r) => a + ((r.h && r.h[k]) || 0), 0);
  const workDays = new Set(work.map(r => r.d));
  const offRows = mine.filter(r => r.off);
  // 休みの日：その日に働いた行がない日だけ（半日出て休みの行もある日は出勤に数える）
  const offDays = new Set(offRows.map(r => r.d).filter(d => !workDays.has(d)));
  const byDay = {};
  mine.forEach(r => {
    const x = byDay[r.d] = byDay[r.d] || { work: false, off: false, reasons: [], hours: 0 };
    if (r.off) { x.off = true; const why = r.offReason || "休み"; if (x.reasons.indexOf(why) < 0) x.reasons.push(why); }
    else { x.work = true; x.hours += netOf(r); }
  });
  return {
    mine, work,
    days: workDays.size,
    ot: OT_KINDS.reduce((a, k) => a + sum(k), 0),
    offDays: offDays.size,
    tripD: new Set(work.filter(r => r.s).map(r => r.d)).size,
    nightD: new Set(work.filter(r => r.y).map(r => r.d)).size,
    kinds: LIST_KINDS.filter(k => sum(k)).map(k => ({ k, v: sum(k) })),
    late: work.reduce((a, r) => a + (r.late || 0), 0),
    early: work.reduce((a, r) => a + (r.early || 0), 0),
    byDay
  };
}
/* 1日ぶんの内訳の文字（例：平日現場 8.0／現場残業 1.5） */
export function brkItems(r) {
  const h = r.h || {};
  const p = PAPER_KINDS.filter(k => h[k]).map(k => ({ t: `${k} ${f1(h[k])}`, mn: false }));
  if (r.late) p.push({ t: `遅刻 −${f1(r.late)}`, mn: true });
  if (r.early) p.push({ t: `早退 −${f1(r.early)}`, mn: true });
  return p;
}
/* その日の自分の行（今日の勤怠の表示用） */
export function dayOf(rows, name, d) {
  const mine = rows.filter(r => r.n === name && r.d === d);
  const work = mine.filter(r => !r.off);
  return {
    sent: mine.length > 0,
    work,
    off: mine.filter(r => r.off),
    hours: work.reduce((a, r) => a + netOf(r), 0),
    jobs: [...new Set(work.map(r => r.j || r.no || "").filter(Boolean))],
    foremen: [...new Set(work.map(r => r.f || "").filter(Boolean))]
  };
}
/* 自分が送った日報があるか（職長として・かんたん日報） */
export function sentBy(rows, name, d) { return rows.some(r => r.d === d && (r.f === name || r.by === name)); }

/* ---------- 工事一覧（注番マスタ master/jobs と 閉じた注番 master/closed） ---------- */
export function toJobs(raw) { return Object.values(raw || {}).filter(j => j && j.no); }
export function toClosed(raw) { return Array.isArray(raw) ? raw.filter(Boolean) : Object.values(raw || {}).filter(Boolean); }
/* 注番ごとに、最後に日報で使った日 */
export function lastUsedMap(rowLists) {
  const m = {};
  rowLists.forEach(rows => rows.forEach(r => { if (r.no && r.d && (!m[r.no] || r.d > m[r.no])) m[r.no] = r.d; }));
  return m;
}
export const dOnly = s => { if (!s) return ""; const d = parseD(s); return isNaN(d) ? String(s) : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };
export function termTx(j) {
  if (!j.start && !j.end) return "";
  return (j.start ? dOnly(j.start) : "―") + " 〜 " + (j.end ? dOnly(j.end) : "―");
}
/* 何日前に使ったか（null＝使用なし） */
export function usedDaysAgo(last, today = todayStr()) { return last ? dayDiff(today, last) : null; }
export function agoLabel(n) { return n === null ? "使用なし" : n === 0 ? "今日に使用" : n === 1 ? "昨日に使用" : n + "日前に使用"; }
/* null=通常 / "amber"=終了7日前から / "red"=終了当日から または1か月未使用（日報アプリと同じ） */
export function jobAlert(j, lastUsed, today = todayStr()) {
  if (!j || j.fixed) return null;
  if (j.end) {
    const d = dayDiff(j.end, today);
    if (isNaN(d)) return null;
    if (d <= 0) return "red";
    if (d <= 7) return "amber";
    return null;
  }
  const u = usedDaysAgo(lastUsed, today);
  return (u !== null && u > 30) ? "red" : null;
}
export function alertTx(j, lastUsed, today = todayStr()) {
  const a = jobAlert(j, lastUsed, today);
  if (a === "red") return j.end ? (dayDiff(j.end, today) === 0 ? "工期 本日まで" : "工期 " + (-dayDiff(j.end, today)) + "日超過") : "1か月以上なし";
  if (a === "amber") return "工期 あと" + dayDiff(j.end, today) + "日";
  return "";
}
/* 今動いている工事：閉じていない注番（常設はのぞく）で、最近（days日以内）日報に出てきたもの。新しい順 */
export function activeJobs(jobs, closed, lastUsed, days = 7, today = todayStr()) {
  return jobs.filter(j => !j.fixed && closed.indexOf(j.no) < 0 && lastUsed[j.no] && dayDiff(today, lastUsed[j.no]) <= days)
    .sort((a, b) => String(lastUsed[b.no]).localeCompare(String(lastUsed[a.no])) || String(a.no).localeCompare(String(b.no)));
}

/* ---------- 社用車（yotsuba-sharyo）。app.js の status・currentUse と同じ決め方 ----------
   予約は「返却していない・取り消していない」ものだけを渡す */
export function plateOf(v) { return [v.plateArea, v.plateClass, v.plateKana, v.plateNum].filter(Boolean).join(" "); }
export function carSummary(data, me, today = todayStr()) {
  const vehicles = (data.vehicles || []).filter(v => !v.retired);
  const res = (data.reservations || []).filter(r => !r.returnedAt && !r.canceled);
  const repairs = (data.repairs || []).filter(r => r.status === "in_repair");
  const use = v => res.filter(r => r.vehicleId === v.id && r.from <= today).sort((a, b) => (a.to > b.to ? 1 : a.to < b.to ? -1 : 0))[0] || null;
  const status = v => v.inspection ? "insp" : repairs.some(r => r.vehicleId === v.id) ? "fix" : (use(v) ? "use" : "free");
  const shown = vehicles.filter(v => !v.hidden);
  const free = shown.filter(v => status(v) === "free" && !v.owner).length;   // 車両一覧の「空き」と同じ
  const byId = id => vehicles.find(v => v.id === id) || null;
  const mineNow = res.filter(r => r.who === me && r.from <= today).sort((a, b) => (a.to > b.to ? 1 : -1))[0] || null;
  const mineNext = res.filter(r => r.who === me && r.from > today).sort((a, b) => (a.from > b.from ? 1 : -1))[0] || null;
  return {
    free, total: shown.length,
    now: mineNow ? { r: mineNow, v: byId(mineNow.vehicleId), late: mineNow.to < today } : null,
    next: mineNext ? { r: mineNext, v: byId(mineNext.vehicleId) } : null
  };
}

/* ---------- 社内連絡 ---------- */
/* 1対1のトークの番号（2人の名前を並べて決める。同じ2人なら同じトーク） */
export function dmId(a, b) { return "dm_" + [a, b].sort().join("__"); }
/* 自分が入っているトーク。全体連絡はいつも入る */
export function myRooms(rooms, me) {
  const list = Object.keys(rooms || {}).map(id => Object.assign({ id }, rooms[id]))
    .filter(r => r.id === "all" || r.type === "all" || (r.members && r.members[me]));
  if (!list.some(r => r.id === "all")) list.push({ id: "all", type: "all", name: "全体連絡" });
  return list;
}
export function roomTitle(room, me) {
  if (room.id === "all" || room.type === "all") return room.name || "全体連絡";
  if (room.type === "dm") return Object.keys(room.members || {}).filter(n => n !== me)[0] || room.name || "トーク";
  return room.name || Object.keys(room.members || {}).join("・");
}
/* 未読：自分以外が送った、読んだ時刻より新しいメッセージ */
export function unreadOf(msgs, readT, me) {
  return (msgs || []).filter(m => m.by !== me && !m.del && (Number(m.t) || 0) > (Number(readT) || 0)).length;
}
/* 既読の数：そのトークで、送った時刻より後に読んだ人（送った本人は入れない） */
export function readCount(readMap, msg) {
  return Object.keys(readMap || {}).filter(n => n !== msg.by && (Number(readMap[n]) || 0) >= (Number(msg.t) || 0)).length;
}
/* 文中のURLをリンクに（escape 済みの文字に使う） */
export function linkify(escaped) {
  return escaped.replace(/https?:\/\/[^\s<>"']+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
}
