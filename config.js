/* =====================================================================
   よつばアプリ — 設定
   ここだけ書きかえれば、つなぎ先・文言・暗証番号を変えられます。
   ===================================================================== */

export const APP_VERSION = "1.0";

/* 本番のデータにつなぐ住所（GitHub Pages）。それ以外（手元で開いた・試作のページ）は見本のデータで動く */
export const LIVE_HOSTS = ["sorakami6-cloud.github.io", "nomurakougyouipad-oss.github.io"];

/* Firebase の部品の版。社用車・週間予定と同じ版にそろえる（社用車の README「Firebase の版を上げるとき」） */
export const FIREBASE_SDK = "12.19.0";

/* ① 日報（おまかせ班長）— 名簿・注番・日報を読む。社内連絡・お知らせもここの yapp/ に入れる */
export const NIPPO_CONFIG = {
  apiKey: "AIzaSyDRTF3YW0oTbMcN3cwsmMDJWoLX4HpVtPk",
  authDomain: "yotsuba-nippo.firebaseapp.com",
  databaseURL: "https://yotsuba-nippo-default-rtdb.firebaseio.com",
  projectId: "yotsuba-nippo",
  storageBucket: "yotsuba-nippo.firebasestorage.app",
  messagingSenderId: "1007360975873",
  appId: "1:1007360975873:web:ac229f3f4016b81e994c00"
};

/* ② 社用車（おまかせ車庫版）— 空き台数と自分の予約を読むだけ */
export const SHARYO_CONFIG = {
  apiKey: "AIzaSyBAojmnXm1dnvkbIKhZ3g1iijkpVu9OG4g",
  authDomain: "yotsuba-sharyo.firebaseapp.com",
  projectId: "yotsuba-sharyo",
  storageBucket: "yotsuba-sharyo.firebasestorage.app",
  messagingSenderId: "428021791978",
  appId: "1:428021791978:web:89f40a93a9f6e89fd06b93"
};

/* ボタンを押したときに開く、今のアプリ（中身は今までどおり） */
/* よつばアプリと同じ住所（sorakami6-cloud.github.io）に置いた日報・社用車を開く。同じ住所なので名前を引きつげる */
const BASE = "https://sorakami6-cloud.github.io";
export const LINKS = {
  nippo:   { url: `${BASE}/nippo/nippo.html`,     title: "日報を書く",   sub: "おまかせ班長" },
  jochu:   { url: `${BASE}/nippo/jochu.html`,     title: "かんたん日報", sub: "おまかせ班長" },
  kakunin: { url: `${BASE}/nippo/kakunin.html`,   title: "日報を見る",   sub: "おまかせ班長" },
  sharyo:  { url: `${BASE}/yotsuba-sharyo/`,      title: "車両予約",     sub: "おまかせ車庫番" }
};

/* ホームの6つのボタンのうち、2つはあけてある。新しいアプリができたら、ここに書く。
   null のあいだは「準備中」のあきになる。書くと、そこにボタンが出て、押すと中に開く（「‹ ホーム」で戻れる）
   例：export const SLOT1 = { url: `${BASE}/新しいアプリのフォルダ/`, title: "ボタンの名前", sub: "小さい説明", icon: "cal" };
   icon は cal（カレンダー）・clip・truck・helmet・clock・chat・people・user・eye から選ぶ */
export const SLOT1 = null;   // 上の段の右
export const SLOT2 = null;   // 下の段の右（勤怠は下のボタンから開ける）

/* 今のアプリが、この端末に覚えている名前の鍵（同じ住所なので、ここに入れておくと名前が入った状態で開く） */
export const NAME_KEYS = {
  nippo: "yotsuba.me",            // 日報を書く・かんたん日報・日報を見る（3つ共通）
  jochPlace: "yotsuba.joch",      // かんたん日報の常駐先
  jochDev: "yotsuba.dev",         // かんたん日報の「この端末の番号」（読むだけ）
  sharyo: "sharyo_me"             // 社用車
};

/* ホームの見出し */
export const BRAND = { name: "YOTSUBA", tagline: "", greeting: "今日も一日、ご安全に！", company: "よつば建設工業" };

/* お知らせを出す・消すときの暗証番号（事務所の人だけが知っている番号にしてください）。
   ページのもとの文字を見れば分かる番号なので、外の人への鍵にはなりません（日報の管理画面と同じ考え方） */
export const OSHIRASE_PIN = "428";

/* 社内連絡の通知（このアプリの通知は社内連絡だけ）
   yotsuba-nippo の Firebase コンソール → プロジェクトの設定 → Cloud Messaging → ウェブプッシュ証明書 の鍵（公開してよい鍵）
   送るのは yotsuba-nippo の Cloud Functions「yappMsgNotify」（functions/index.js） */
export const PUSH_VAPID = "BGTINkCp1fKKPhss2oAaLPbDRv693KEmnQ0aGyx6bWkWbCzSg7r8cjgGUozY8gewDsF6H0LC6Oz0YpXBt3w6a_E";

/* 社内連絡・お知らせを入れる場所（日報のデータベースの中。今の日報データとは別の入れ物） */
export const YAPP = "yapp";

/* 社内連絡：トーク1つで読みこむ数・1通の文字数 */
export const MSG_LIMIT = 60;
export const MSG_MAX = 1000;
