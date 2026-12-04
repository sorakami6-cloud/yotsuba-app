/* =====================================================================
   よつばアプリ — 本番のデータにつなぐ部品（Firebase）
   - 日報・社用車のデータは「読むだけ」。書きかえない
   - 書くのは、日報のデータベースの yapp/（社内連絡・お知らせ・通知の登録）だけ
   ===================================================================== */
import { FIREBASE_SDK, NIPPO_CONFIG, SHARYO_CONFIG, YAPP } from "./config.js";

const CDN = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK}`;

export async function createLiveStore() {
  const [A, D] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-database.js`)
  ]);
  const { initializeApp } = A;
  const { getDatabase, ref, onValue, get, set, update, push, serverTimestamp, query, limitToLast } = D;

  const nippoApp = initializeApp(NIPPO_CONFIG, "nippo");
  const ndb = getDatabase(nippoApp);

  /* サーバーの時計とのずれ（既読・並び順を端末の時計に左右されないように） */
  let offset = 0;
  onValue(ref(ndb, ".info/serverTimeOffset"), s => { offset = Number(s.val()) || 0; });
  const now = () => Date.now() + offset;

  /* 値を見つづける。エラーは画面に出せるよう onErr へ */
  const watch = (db, path, cb, onErr, q) =>
    onValue(q || ref(db, path), s => cb(s.val()), e => { console.warn(path, e); onErr && onErr(e); });

  /* ---------- 社用車（Firestore・匿名ログイン）は、必要になってから読みこむ ---------- */
  let carReady = null;
  function carDb() {
    if (carReady) return carReady;
    carReady = (async () => {
      const [F, U] = await Promise.all([import(`${CDN}/firebase-firestore.js`), import(`${CDN}/firebase-auth.js`)]);
      // 社用車アプリと同じ名前（[DEFAULT]）で開くと、同じ端末の匿名ログインをいっしょに使える
      const app = initializeApp(SHARYO_CONFIG);
      const auth = U.getAuth(app);
      await new Promise((ok, ng) => {
        const off = U.onAuthStateChanged(auth, u => { if (u) { off(); ok(u); } }, ng);
        if (!auth.currentUser) U.signInAnonymously(auth).catch(ng);
      });
      return { F, fdb: F.getFirestore(app) };
    })();
    return carReady;
  }

  /* ---------- 社内連絡の通知（Firebase Cloud Messaging）。オンにするときだけ読みこむ ---------- */
  let msgMod = null;
  function messaging() {
    if (!msgMod) msgMod = import(`${CDN}/firebase-messaging.js`).then(async M => {
      if (!(await M.isSupported())) throw Object.assign(new Error("この端末では通知を使えません"), { code: "unsupported" });
      return { M, m: M.getMessaging(nippoApp) };
    }).catch(e => { msgMod = null; throw e; });
    return msgMod;
  }
  /* 登録番号を、データベースの名前に使えない文字だけ置きかえて入れ物の名前にする（中にも番号そのものを入れる） */
  const tokenKey = t => String(t).replace(/[.#$\[\]\/]/g, "_");

  return {
    mode: "live",
    now,
    serverTime: serverTimestamp,

    /* ===== 日報（読むだけ） ===== */
    watchWorkers: (cb, e) => watch(ndb, "master/workers", cb, e),
    watchJobs: (cb, e) => watch(ndb, "master/jobs", cb, e),
    watchClosed: (cb, e) => watch(ndb, "master/closed", cb, e),
    watchMonth: (ym, cb, e) => watch(ndb, `nippo/${ym}/rows`, cb, e),
    /* 工事一覧の「最後に使った日」用。日報を見る（kakunin.html）と同じく全部の月を読む */
    loadAllMonths: () => get(ref(ndb, "nippo")).then(s => s.val() || {}),
    getDevlock: key => get(ref(ndb, `master/devlock/${key}`)).then(s => s.val()),

    /* ===== 社用車（読むだけ） ===== */
    watchCars(cb, onErr) {
      let unsubs = [], dead = false;
      const st = { vehicles: null, reservations: null, repairs: null };
      const emit = () => { if (st.vehicles && st.reservations && st.repairs) cb(st); };
      carDb().then(({ F, fdb }) => {
        if (dead) return;
        const list = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
        const err = e => { console.warn("sharyo", e); onErr && onErr(e); };
        unsubs = [
          F.onSnapshot(F.collection(fdb, "vehicles"), s => { st.vehicles = list(s); emit(); }, err),
          F.onSnapshot(F.query(F.collection(fdb, "reservations"), F.where("returnedAt", "==", null)), s => { st.reservations = list(s); emit(); }, err),
          F.onSnapshot(F.query(F.collection(fdb, "repairs"), F.where("status", "==", "in_repair")), s => { st.repairs = list(s); emit(); }, err)
        ];
      }).catch(e => { console.warn("sharyo", e); onErr && onErr(e); });
      return () => { dead = true; unsubs.forEach(u => u()); };
    },

    /* ===== 社内連絡・お知らせ（yapp/ に読み書き） ===== */
    watchRooms: (cb, e) => watch(ndb, `${YAPP}/rooms`, cb, e),
    watchRead: (cb, e) => watch(ndb, `${YAPP}/read`, cb, e),
    watchMsgs: (roomId, limit, cb, e) => watch(ndb, null, cb, e, query(ref(ndb, `${YAPP}/msgs/${roomId}`), limitToLast(limit))),
    watchOshirase: (cb, e) => watch(ndb, `${YAPP}/oshirase`, cb, e),

    /* 送る：メッセージと、トークの「最後のひとこと」を同時に書く。全体連絡はトークの入れ物もここで作る */
    sendMsg(roomId, me, text, roomInit) {
      const key = push(ref(ndb, `${YAPP}/msgs/${roomId}`)).key;
      const up = {};
      up[`${YAPP}/msgs/${roomId}/${key}`] = { by: me, text, t: serverTimestamp() };
      up[`${YAPP}/rooms/${roomId}/last`] = { by: me, text: text.slice(0, 80), t: serverTimestamp() };
      if (roomInit) Object.keys(roomInit).forEach(k => { up[`${YAPP}/rooms/${roomId}/${k}`] = roomInit[k]; });
      return update(ref(ndb), up);
    },
    unsendMsg(roomId, msgId, wasLast) {
      const up = {};
      up[`${YAPP}/msgs/${roomId}/${msgId}/text`] = "";
      up[`${YAPP}/msgs/${roomId}/${msgId}/del`] = true;
      if (wasLast) up[`${YAPP}/rooms/${roomId}/last/text`] = "（送信を取り消しました）";
      return update(ref(ndb), up);
    },
    createRoom: (roomId, data) => set(ref(ndb, `${YAPP}/rooms/${roomId}`), Object.assign({}, data, { createdAt: serverTimestamp() })),
    setRead: (roomId, me, t) => set(ref(ndb, `${YAPP}/read/${roomId}/${me}`), t),
    postOshirase: o => set(push(ref(ndb, `${YAPP}/oshirase`)), Object.assign({}, o, { t: serverTimestamp() })),
    deleteOshirase: id => set(ref(ndb, `${YAPP}/oshirase/${id}`), null),

    /* ===== 社内連絡の通知：この端末の登録（yapp/push/{登録番号} = { token, name, platform, t }） ===== */
    pushToken: (reg, vapidKey) => messaging().then(({ M, m }) => M.getToken(m, { vapidKey, serviceWorkerRegistration: reg })),
    pushDelete: () => messaging().then(({ M, m }) => M.deleteToken(m)),
    savePushToken: (token, name, platform) => set(ref(ndb, `${YAPP}/push/${tokenKey(token)}`), { token, name, platform, t: serverTimestamp() }),
    removePushToken: token => set(ref(ndb, `${YAPP}/push/${tokenKey(token)}`), null)
  };
}
