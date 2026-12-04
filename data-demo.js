/* =====================================================================
   よつばアプリ — 見本のデータ（本番の住所以外で開いたとき）
   本番と同じ形のデータを、この端末の中だけで作って動かします。どこにも送りません。
   ===================================================================== */
import { ymd, todayD, addDays, redDayOf, recentMonths, dmId } from "./calc.js";

const WORKERS = [
  ["田中", "自社"], ["佐藤", "自社"], ["鈴木", "自社"], ["高橋", "自社"], ["伊藤", "自社"], ["渡辺", "自社"],
  ["山本", "自社"], ["中村", "自社"], ["小林", "自社"], ["加藤", "自社"], ["吉田", "自社"], ["山田", "自社"],
  ["松本", "常駐協力", "トレロン常駐"], ["井上", "常駐協力", "トレロン常駐"], ["木村", "常駐協力", "小川常駐"], ["林", "常駐協力", "東方工場"],
  ["清水", "外注協力"], ["山口", "外注協力"], ["森", "外注協力"], ["池田", "外注協力"]
];
const JOBS = [
  { no: "OT26201", name: "東レ 定修 配管修理", owner: "大西", start: "2026-11-16", end: "2026-12-26" },
  { no: "OT26214", name: "長野 配管設備工事", owner: "水元", start: "2026-11-02", end: "2026-12-10" },
  { no: "YY26087", name: "鉄骨架台 製作・据付", owner: "水元", start: "2026-11-20", end: "" },
  { no: "TJ65040", name: "浄化センター 是正作業", owner: "大西", start: "", end: "2026-12-03" },
  { no: "JP26041", name: "発電所 受台 製作", owner: "本山", start: "2026-12-01", end: "2027-01-31" },
  { no: "SK26110", name: "ポンプベース 製作", owner: "井谷", start: "", end: "" },
  { no: "KO00001", name: "工場内 製作（常設）", owner: "松高", fixed: true },
  { no: "KO00002", name: "松前倉庫 整理（常設）", owner: "松高", fixed: true }
];
/* 見本：一覧が長いときの見え方を試すための工事 */
["配管 更新工事", "ポンプ 架台 製作", "モーターベース 製作", "タンク 架台 補修", "ダクト 取替", "手すり 製作・取付", "点検歩廊 製作", "配管サポート 製作"].forEach((nm, i) => {
  const own = ["大西", "水元", "本山", "井谷"][i % 4];
  JOBS.push({ no: "OT26" + String(300 + i), name: ["A工場", "B工場", "C発電所", "D浄化センター"][i % 4] + " " + nm, owner: own, start: "", end: i === 2 ? "2026-11-20" : "" });
});
/* 乱数（毎回同じ見本になるように） */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

function makeRows() {
  const months = {};
  recentMonths(3).forEach(ym => { months[ym] = []; });
  const t = todayD();
  const crews = [["田中", "佐藤", "清水", "山口"], ["鈴木", "高橋", "伊藤", "森"], ["渡辺", "山本", "中村", "池田"], ["小林", "加藤", "吉田", "山田"]];
  const jobFor = ["OT26201", "OT26214", "YY26087", "KO00001"];
  for (let i = 75; i >= 0; i--) {
    const day = addDays(t, -i), d = ymd(day), ym = d.slice(0, 7);
    if (!months[ym] || redDayOf(d)) continue;
    const sat = day.getDay() === 6;
    crews.forEach((crew, ci) => {
      if (sat && rnd() < 0.6) return;
      let no = jobFor[ci];
      if (i > 40 && ci === 1) no = "TJ65040";
      if (i < 4 && ci === 2) no = "JP26041";
      const job = JOBS.find(j => j.no === no);
      const genba = no !== "KO00001";
      const batch = "b" + d.replace(/-/g, "") + ci;
      const ot = rnd() < 0.3 ? pick([0.5, 1, 1.5, 2]) : 0;
      crew.forEach(n => {
        const w = WORKERS.find(x => x[0] === n);
        const row = { d, n, k: w[1], f: crew[0], no, j: job.name, batch, at: d + " 17:2" + ci, h: {} };
        if (rnd() < 0.06) { row.off = true; row.offReason = pick(["有給", "休み", "振休"]); }
        else {
          row.h[(sat ? "休日" : "平日") + (genba ? "現場" : "工場")] = 8;
          if (ot) row.h[genba ? "現場残業" : "工場残業"] = ot;
          if (genba && no === "TJ65040") row.s = true;
        }
        months[ym].push(row);
      });
    });
    // 常駐の人（かんたん日報）
    WORKERS.filter(w => w[2]).forEach(w => {
      if (sat) return;
      const row = { d, n: w[0], k: w[1], no: "", j: w[2], src: "joch", by: w[0], batch: "j" + d + w[0], h: {} };
      if (rnd() < 0.05) { row.off = true; row.offReason = "有給"; } else row.h[w[2] === "東方工場" ? "平日工場" : "平日現場"] = 8;
      months[ym].push(row);
    });
  }
  return months;
}

export function createDemoStore() {
  const t = todayD(), td = ymd(t);
  const now = () => Date.now();
  const H = 3600000;
  const data = {
    workers: Object.fromEntries(WORKERS.map((w, i) => ["w" + String(i + 1).padStart(3, "0"), { name: w[0], kubun: w[1], shozoku: w[1] === "自社" ? "よつば建設" : "協力会社", active: true, ...(w[2] ? { joch: w[2] } : {}) }])),
    jobs: Object.fromEntries(JOBS.map(j => [j.no, Object.assign({ active: true }, j)])),
    closed: ["TJ65040"],
    months: makeRows(),
    cars: {
      vehicles: [
        { id: "v1", plateArea: "愛媛", plateClass: "400", plateKana: "あ", plateNum: "12-34", kind: "ハイエース", type: "バン" },
        { id: "v2", plateArea: "愛媛", plateClass: "100", plateKana: "い", plateNum: "56-78", kind: "キャンター 2t", type: "トラック" },
        { id: "v3", plateArea: "愛媛", plateClass: "500", plateKana: "う", plateNum: "90-12", kind: "プロボックス", type: "普通車" },
        { id: "v4", plateArea: "愛媛", plateClass: "400", plateKana: "え", plateNum: "34-56", kind: "キャラバン", type: "バン" },
        { id: "v5", plateArea: "愛媛", plateClass: "100", plateKana: "お", plateNum: "78-90", kind: "エルフ 3t", type: "トラック" },
        { id: "v6", plateArea: "愛媛", plateClass: "500", plateKana: "か", plateNum: "11-22", kind: "アクア", type: "普通車" }
      ],
      reservations: [
        { id: "r1", vehicleId: "v2", who: "鈴木", site: "長野 配管設備工事", from: ymd(addDays(t, -2)), to: ymd(addDays(t, 2)), returnedAt: null },
        { id: "r2", vehicleId: "v4", who: "渡辺", site: "東レ 定修", from: td, to: td, returnedAt: null }
      ],
      repairs: [{ id: "p1", vehicleId: "v5", status: "in_repair" }]
    },
    rooms: {
      all: { name: "全体連絡", type: "all", last: null },
      g_teishu: { name: "東レ 定修 班", type: "group", members: { 田中: true, 佐藤: true, 清水: true, 山口: true, 大西: true } }
    },
    msgs: {
      all: [
        { id: "m1", by: "大西", text: "おつかれさまです。年末年始の休みは 12/29〜1/4 です。くわしくはお知らせを見てください。", t: now() - 50 * H },
        { id: "m2", by: "松高", text: "今週は寒くなります。朝の路面凍結に気をつけて、車はゆっくり走ってください。", t: now() - 26 * H },
        { id: "m3", by: "水元", text: "長野の現場、明日は8時に現地集合です。", t: now() - 3 * H }
      ],
      g_teishu: [
        { id: "m4", by: "大西", text: "明日の定修、配管の材料は松前工場に置いてあります。朝積んでいってください。", t: now() - 20 * H },
        { id: "m5", by: "佐藤", text: "了解しました", t: now() - 19 * H }
      ]
    },
    read: { all: { 大西: now(), 松高: now() - 2 * H, 水元: now() }, g_teishu: { 大西: now(), 佐藤: now() } },
    oshirase: {
      o1: { title: "年末年始の休暇について", body: "12月29日（火）から1月4日（月）まで休みです。\n1月5日（火）から通常どおりです。\n休み中の連絡は、事務所の携帯までお願いします。", by: "事務所", important: true, t: now() - 30 * H },
      o2: { title: "12月度 安全管理の重点事項", body: "① 朝の路面凍結に注意（車はゆっくり）\n② 高所作業は安全帯を必ず使う\n③ 年末で急ぐ時ほど、声かけと指さし確認を", by: "安全衛生委員会", t: now() - 60 * H },
      o3: { title: "健康診断の日程", body: "1月20日（水）に会社で行います。時間は後日お知らせします。", by: "事務所", t: now() - 9 * 24 * H }
    }
  };
  data.rooms.all.last = { ...data.msgs.all[2] };
  data.rooms.g_teishu.last = { ...data.msgs.g_teishu[1] };

  /* 見つづける人たちに知らせるしくみ */
  const subs = {};
  const on = (k, fn) => { (subs[k] = subs[k] || new Set()).add(fn); return () => subs[k].delete(fn); };
  const fire = k => (subs[k] || new Set()).forEach(fn => fn());
  const later = fn => setTimeout(fn, 120);   // 本物と同じく、少しあとで届く
  const watch = (k, get, cb) => { later(() => cb(get())); return on(k, () => cb(get())); };
  const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const msgsObj = id => Object.fromEntries((data.msgs[id] || []).slice(-60).map(m => [m.id, Object.assign({}, m)]));
  let n = 100;

  return {
    mode: "demo",
    now,
    /* 見本：名前を選んだ人も、トークと予約に入れておく */
    setMe(me) {
      if (!me) return;
      const g = data.rooms.g_teishu;
      g.members[me] = true;
      const other = me === "大西" ? "松高" : "大西";
      const id = dmId(me, other);
      if (!data.rooms[id]) {
        data.rooms[id] = { type: "dm", members: { [me]: true, [other]: true }, last: null };
        data.msgs[id] = [{ id: "d1", by: other, text: `${me}さん、明日の朝、工場に寄ってから現場に行ってもらえますか？`, t: now() - 2 * H }];
        data.rooms[id].last = { ...data.msgs[id][0] };
      }
      if (!data.cars.reservations.some(r => r.who === me)) {
        data.cars.reservations.push({ id: "rm", vehicleId: "v1", who: me, site: "東レ 定修", from: td, to: ymd(addDays(t, 1)), returnedAt: null });
      }
      ["rooms", "msgs:" + id, "cars"].forEach(fire);
    },

    watchWorkers: cb => watch("workers", () => clone(data.workers), cb),
    watchJobs: cb => watch("jobs", () => clone(data.jobs), cb),
    watchClosed: cb => watch("closed", () => clone(data.closed), cb),
    watchMonth: (ym, cb) => watch("month:" + ym, () => clone(data.months[ym] || null), cb),
    loadAllMonths: () => new Promise(ok => later(() => ok(Object.fromEntries(Object.keys(data.months).map(ym => [ym, { rows: clone(data.months[ym]) }]))))),
    getDevlock: () => Promise.resolve(null),

    watchCars: cb => watch("cars", () => clone(data.cars), cb),

    watchRooms: cb => watch("rooms", () => clone(data.rooms), cb),
    watchRead: cb => watch("read", () => clone(data.read), cb),
    watchMsgs: (id, limit, cb) => watch("msgs:" + id, () => msgsObj(id), cb),
    watchOshirase: cb => watch("oshirase", () => clone(data.oshirase), cb),

    sendMsg(roomId, me, text, roomInit) {
      const m = { id: "x" + (n++), by: me, text, t: now() };
      (data.msgs[roomId] = data.msgs[roomId] || []).push(m);
      data.rooms[roomId] = Object.assign(data.rooms[roomId] || {}, roomInit || {}, { last: { by: me, text: text.slice(0, 80), t: m.t } });
      fire("msgs:" + roomId); fire("rooms");
      return Promise.resolve();
    },
    unsendMsg(roomId, msgId, wasLast) {
      const m = (data.msgs[roomId] || []).find(x => x.id === msgId);
      if (m) { m.text = ""; m.del = true; }
      if (wasLast && data.rooms[roomId] && data.rooms[roomId].last) data.rooms[roomId].last.text = "（送信を取り消しました）";
      fire("msgs:" + roomId); fire("rooms");
      return Promise.resolve();
    },
    createRoom(roomId, d) { data.rooms[roomId] = Object.assign({}, d, { createdAt: now() }); data.msgs[roomId] = data.msgs[roomId] || []; fire("rooms"); return Promise.resolve(); },
    setRead(roomId, me, tt) { (data.read[roomId] = data.read[roomId] || {})[me] = tt; fire("read"); return Promise.resolve(); },
    postOshirase(o) { data.oshirase["o" + (n++)] = Object.assign({}, o, { t: now() }); fire("oshirase"); return Promise.resolve(); },
    deleteOshirase(id) { delete data.oshirase[id]; fire("oshirase"); return Promise.resolve(); }
  };
}
