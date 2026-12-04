// 社内連絡の通知：だれに・どんな文で送るかを決める（サーバーにつながずに試せるよう、別ファイル）
//   room：トークの番号　r：yapp/rooms/{トーク}　m：新しいメッセージ　push：yapp/push の中身（{ 入れ物の名前: { token, name, platform, t } }）
//   返す値：{ targets: [{ key, token, name }], data: { title, body, tag, url, room } }。送らないときは targets が空
const cut = (s, n) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n) + "…" : t;
};

function pushPlan(room, r, m, push) {
  r = r || {};
  const none = { targets: [], data: null };
  if (!m || m.del || !m.by || !String(m.text || "").trim()) return none;
  const all = room === "all" || r.type === "all";           // 全体連絡：通知をオンにした全員
  const dm = !all && (r.type === "dm" || /^dm_/.test(room)); // 1対1
  const members = all ? null : new Set(Object.keys(r.members || {}));
  const targets = [];
  const seen = new Set();
  Object.keys(push || {}).forEach(key => {
    const v = push[key] || {};
    const token = v.token || key;
    if (!v.name || v.name === m.by || seen.has(token)) return; // 送った本人には送らない
    if (members && !members.has(v.name)) return;              // グループ・1対1はメンバーだけ
    seen.add(token);
    targets.push({ key, token, name: v.name });
  });
  if (!targets.length) return none;
  const title = dm ? `${m.by}さん` : all ? "全体連絡" : cut(r.name || "社内連絡", 30);
  const body = dm ? cut(m.text, 100) : `${m.by}：${cut(m.text, 90)}`;
  return {
    targets,
    data: { title, body, tag: `room_${room}`, url: `./#room=${encodeURIComponent(room)}`, room }
  };
}

module.exports = { pushPlan, cut };
