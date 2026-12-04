// よつばアプリ（yotsuba-nippo）社内連絡の通知
// 社内連絡にメッセージが入ったら（yapp/msgs/{トーク}/{番号} ができたら）、そのトークの人のスマホに通知を送る
// - 送った本人には送らない。全体連絡は通知をオンにした全員へ、グループ・1対1はメンバーだけへ（plan.js）
// - 届け先の端末：yapp/push/{登録番号} = { token, name, platform, t }（アプリの社内連絡の画面「🔔 社内連絡の通知をオンにする」で登録）
// - 無効になった端末（アプリを消した・通知の許可を取り消した）は、送ったときに消す
// - data だけで送り、表示は sw.js が行う（iPhone でも同じ動きにするため。社用車アプリと同じ形）
// デプロイ：このフォルダの1つ上（firebase.json がある所）で
//   firebase deploy --only functions:yapp:yappMsgNotify --project yotsuba-nippo
// （codebase「yapp」だけを入れ替える。日報のデータベースのルールなど、ほかのものには触らない）
const { onValueCreated } = require("firebase-functions/v2/database");
const { setGlobalOptions, logger } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { getMessaging } = require("firebase-admin/messaging");
const { pushPlan } = require("./plan");

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 3 }); // 日報のデータベース（us-central1）と同じ所
const YAPP = "yapp";

// 無効になった端末
const DEAD = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token"]);

exports.yappMsgNotify = onValueCreated({ ref: `/${YAPP}/msgs/{room}/{id}`, instance: "yotsuba-nippo-default-rtdb" }, async e => {
  const m = e.data.val();
  const room = e.params.room;
  if (!m || m.del || !m.by) return;
  const db = getDatabase();
  const [rs, ps] = await Promise.all([db.ref(`${YAPP}/rooms/${room}`).get(), db.ref(`${YAPP}/push`).get()]);
  const plan = pushPlan(room, rs.val(), m, ps.val());
  if (!plan.targets.length) return;
  for (let i = 0; i < plan.targets.length; i += 500) {
    const chunk = plan.targets.slice(i, i + 500);
    const res = await getMessaging().sendEachForMulticast({
      tokens: chunk.map(t => t.token),
      data: plan.data,
      webpush: { headers: { Urgency: "high", TTL: String(24 * 3600) } }
    });
    const dead = [];
    res.responses.forEach((r, j) => {
      if (r.success) return;
      const code = r.error && r.error.code;
      if (DEAD.has(code)) dead.push(chunk[j].key);
      else logger.warn(`送れませんでした（${chunk[j].name}）`, code, r.error && r.error.message);
    });
    await Promise.all(dead.map(k => db.ref(`${YAPP}/push/${k}`).remove().catch(() => {})));
    logger.info(`社内連絡「${plan.data.title}」${res.successCount}件送信、無効な端末 ${dead.length}件を消しました`);
  }
});
