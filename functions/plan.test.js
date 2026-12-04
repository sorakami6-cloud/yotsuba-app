// node functions/plan.test.js で試す
const assert = require("assert");
const { pushPlan } = require("./plan");

const push = {
  t1: { token: "t1", name: "田中", platform: "ios" },
  t2: { token: "t2", name: "佐藤", platform: "android" },
  t3: { token: "t3", name: "鈴木", platform: "android" },
  t4: { name: "佐藤", platform: "pc" },          // token が無い古い形：入れ物の名前を使う
  bad: { token: "t5" }                            // 名前が無い：送らない
};

// 全体連絡：送った本人（田中）以外の、通知をオンにした全員
let p = pushPlan("all", { type: "all", name: "全体連絡" }, { by: "田中", text: "明日は 8時 集合です" }, push);
assert.deepStrictEqual(p.targets.map(t => t.token).sort(), ["t2", "t3", "t4"]);
assert.strictEqual(p.data.title, "全体連絡");
assert.strictEqual(p.data.body, "田中：明日は 8時 集合です");
assert.strictEqual(p.data.tag, "room_all");
assert.strictEqual(p.data.url, "./#room=all");

// 1対1：相手だけ。題は送った人の名前
p = pushPlan("dm_佐藤__田中", { type: "dm", members: { 佐藤: true, 田中: true } }, { by: "田中", text: "了解です" }, push);
assert.deepStrictEqual(p.targets.map(t => t.token).sort(), ["t2", "t4"]);
assert.strictEqual(p.data.title, "田中さん");
assert.strictEqual(p.data.body, "了解です");

// グループ：メンバーだけ
p = pushPlan("g_1", { type: "group", name: "東レ 定修 班", members: { 田中: true, 鈴木: true } }, { by: "田中", text: "x" }, push);
assert.deepStrictEqual(p.targets.map(t => t.token), ["t3"]);
assert.strictEqual(p.data.title, "東レ 定修 班");

// 取り消し・空・送り主なしは送らない
assert.strictEqual(pushPlan("all", { type: "all" }, { by: "田中", text: "a", del: true }, push).targets.length, 0);
assert.strictEqual(pushPlan("all", { type: "all" }, { by: "田中", text: "  " }, push).targets.length, 0);
assert.strictEqual(pushPlan("all", { type: "all" }, { text: "a" }, push).targets.length, 0);
// 登録が1つも無い
assert.strictEqual(pushPlan("all", { type: "all" }, { by: "田中", text: "a" }, null).targets.length, 0);

// 長い文は切る
p = pushPlan("dm_佐藤__田中", { type: "dm", members: { 佐藤: true, 田中: true } }, { by: "田中", text: "あ".repeat(150) }, push);
assert.strictEqual(p.data.body.length, 101);

console.log("plan.test.js: OK");
