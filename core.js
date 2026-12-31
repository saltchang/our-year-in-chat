// 解析、遮蔽、統計與產生卡片。全部是純函式，不碰畫面、檔案與網路。
"use strict";

/* ---------- 解析 LINE 匯出檔 ---------- */
// 日期與時間的寫法會隨手機的語言和地區改變，例如「2026/12/29（週二）」、「二, 12/29/2026」、「Tue, 29/12/2026」、「29/12/2026（週二）」
const WEEK = "(?:星期|週|周|禮拜)?[日一二三四五六天]|[日月火水木金土]曜日?|[月火水木金土]|(?:sun|mon|tue|wed|thu|fri|sat)[a-z]{0,6}";
const DATE = new RegExp(`^(?:[（(]?(${WEEK})[）)]?[.,，]*\\s*)?(?:(民國\\s*\\d{2,3}|\\d{4})\\s*年\\s*(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日|(民國\\s*\\d{2,3}|\\d{4}|\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4}|\\d{1,2}))[,，]?\\s*(?:[（(]?(${WEEK})[）)]?)?\\s*$`, "i");
const weekday = w => /^[a-z]/i.test(w) ? "sunmontuewedthufrisat".indexOf(w.slice(0, 3).toLowerCase()) / 3 : Math.max(..."日一二三四五六 日月火水木金土 天".split(" ").map(x => x.indexOf(w.replace(/曜日?|星期|週|周|禮拜/, ""))));
// 傳回 [月/日的讀法, 日/月的讀法]。年份在前時只有一種。日期存在、星期也相符才算
function readDates(line) {
  const x = line.length < 40 && DATE.exec(line), w = x && (x[1] || x[8]);
  if (!w) return [];
  const [a, b, c] = x[2] ? x.slice(2, 5) : x.slice(5, 8), year = a.startsWith("民國") ? +a.slice(2) + 1911 : a.length === 4 ? +a : 0;
  const day = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCDate() === +d && t.getUTCDay() === weekday(w) && `${y}-${m.padStart(2, 0)}-${d.padStart(2, 0)}`; };
  if (year) { const one = c.length < 3 && day(year, b, c); return [one, one]; }
  return c.length === 4 ? [day(c, a, b), day(c, b, a)] : [];
}
const HALF = "上午|下午|凌晨|清晨|早上|中午|晚上|半夜|午前|午後|[ap]\\.?m\\.?";
// 只有兩欄的是系統訊息，例如「20:55〔Tab〕某人已加入」
const MSG = new RegExp(`^(${HALF})?\\s*([01]?\\d|2[0-3]):([0-5]\\d)\\s*(${HALF})?\\t(?:([^\\t]*)\\t)?(.*)$`, "i");
const hour24 = (h, half = "") => !half || half === "中午" && h === 11 ? h : h % 12 + (/下午|中午|晚上|午後|p/i.test(half) ? 12 : 0);
const MEDIA = /^\[(貼圖|照片|影片|語音訊息|檔案)\]$/;
// 英文與日文介面的標記，換成中文的，後面的統計才算得到
const MARKS = Object.entries({貼圖:"stickers?|スタンプ|贴图", 照片:"photos?|images?|写真|画像", 影片:"videos?|動画|视频", 語音訊息:"voice messages?|audio|ボイスメッセージ|语音消息", 檔案:"files?|ファイル|文件"}).map(([k, v]) => [`[${k}]`, new RegExp(`^\\[(?:${v})\\]$`, "i")]);
const CALL = /^(?:☎\s*)?(?:通話時間|Call time) ?(?:(\d+):)?(\d+):(\d+)$/;
// 整則以 [ ] 包住又不是媒體的，是轉帳、行程等系統卡片
const SYSTEM = /^(?:(?:☎\s*)?(?:通話時間 ?[\d:]+|未接來電|無人接聽|您已結束通話|已取消通話|Call time ?[\d:]+)|☎\s*(?:Missed call|No answer|Call cancell?ed|Cancell?ed call|不在着信|応答なし|キャンセル)|.{1,30} unsent a message\.?|.{0,30}メッセージの送信を取り消しました。?|您已張貼至記事本內。|.{0,30}已收回訊息。?|.{1,30}已(?:建立|新增|更新|刪除)(?:記事本|相簿|行程|活動).{0,30}|\[[^\[\]\n]{3,}\])$/;

function parse(raw) {
  const msgs = [];
  let day = "";
  const lines = raw.replace(/^\uFEFF/, "").replace(/[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2069]|\u200D(?!\p{Extended_Pictographic})/gu, "").split(/\r?\n/);
  // 月和日的順序看整份檔案：星期相符的日期比較多的，就是正確的順序
  const dates = lines.map(readDates), fits = n => dates.filter(d => d[n]).length, order = fits(1) > fits(0) ? 1 : 0;
  for (const [i, line] of lines.entries()) {
    // 訊息裡也可能有單獨一行日期。真正的日期列前面是空行，後面接著訊息
    const m = day && MSG.exec(line), next = (!day || !lines[i - 1]) && MSG.test(lines[i + 1] ?? "") && dates[i][order];
    if (next && next >= day) day = next;  // 日期倒退的那一行是訊息內容，不是日期列
    else if (m) {
      msgs.push({day, time:`${String(hour24(+m[2], m[1] || m[4])).padStart(2, 0)}:${m[3]}`, who:m[5] || "", text:m[6]});
    } else if (msgs.length) msgs.at(-1).text += "\n" + line;
  }
  msgs.forEach((m, id) => { m.id = id; m.text = m.text.trim(); m.text = MARKS.find(x => x[1].test(m.text))?.[0] || m.text; });
  // 有些版本會把多行訊息包在雙引號裡。全部都包著才拿掉，以免動到使用者自己打的引號
  const long = msgs.filter(m => m.text.includes("\n"));
  if (long.every(m => /^"[^]*"$/.test(m.text))) for (const m of long) m.text = m.text.slice(1, -1).replaceAll('""', '"').trim();
  msgs.forEach(m => {
    const media = MEDIA.exec(m.text);
    m.kind = !m.who || (!media && SYSTEM.test(m.text)) ? "system" : media ? "media" : "text";
  });
  // 帳號刪除後，LINE 會把名稱換成「不明」。群組裡可能是好幾個人混在一起，所以全部忽略；兩人聊天時就是對方，照常統計
  if (new Set(real(msgs).map(m => m.who)).size > 2) for (const m of msgs) if (isUnknown(m.who)) m.kind = "system";
  return msgs;
}
const isUnknown = who => /^(?:不明|unknown|沒有成員)$/i.test(who.trim());

/* ---------- 個資與機密 ---------- */
// 命中就一定遮住，使用者不能關掉。寧可多遮
const NUM = "[\\d零〇一二三四五六七八九十百]";
const HARD = [
  ["網址", /[a-z][a-z0-9+.-]{1,15}:\/\/\S+|www\.\S+|(?<![a-z0-9.-])[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){0,4}\.(?:[a-z]{2,10}\/\S*|(?:com|net|org|tw|io|me|cc|gg|app|dev|jp|cn|hk|ee|ly|be)\b)/gi],
  ["電子郵件", /(?<![\w.+-])[\w.+-]{1,64}\s*@\s*[\w-]+(?:\.[\w-]+)+/g],
  // 密碼常寫在下一行，所以連下一行一起遮
  ["帳號或密碼", /(?:密碼|帳號|帳戶|驗證碼|卡號|戶名|統編|末[三四五]碼|安全碼|line\s*id|password|passwd|passcode|pwd|\bpw\b|\bpass\s*[:：]|解鎖碼|\bpin\b|\botp\b|token|secret|api.?key)[^\n]*(?:\n[^\n]*)?|wi-?fi[^\n]*?[a-z0-9]{4,}[^\n]*|(?:門禁|提款卡|大門)\D{0,6}\d+#?/gi],
  ["社群帳號", /(?:賴|\b(?:ig|id|fb|tg|wechat|telegram|instagram)\b)\s*(?:帳號\s*)?(?:(?:是|[:：])\s*)?[a-z0-9][\w.]{3,}|\bline\b\s*(?:是|[:：])\s*[a-z0-9][\w.-]{3,}/gi],
  ["身分證或證件號碼", /(?<![a-z0-9])[a-z][a-d0-9]\d{8}(?!\d)|(?<![a-z0-9])[a-z]{1,2}\d{6,9}(?!\d)/gi],
  ["電話、帳號或長串數字", /\+?\d(?:[\s\-().－]*\d){5,}|(?<!\d)0\d(?:[\s\-()./_、~～]*\d){7,8}|[零〇一二三四五六七八九](?:\s*[零〇一二三四五六七八九]){5,}/g],
  ["生日", /生日\s*(?:(?:是|[:：])\s*)?(?:民國\s*)?\d[^\n]{0,15}|民國\s*\d+\s*年[^\n]{0,10}|\d{4}[/.年-]\s*\d{1,2}[/.月-]\s*\d{1,2}\s*日?\s*(?:出生|生的?(?![\u4e00-\u9fff]))/g],
  ["金鑰", /-----BEGIN[^\n]*|\b(?:sk|pk|ghp|gho|xox[abp]|AKIA|AIza)[\w-]{10,}|(?<![\w+/=-])(?=[a-z+/=_-]*\d)(?=[\d+/=_-]*[a-z])[\w+/=-]{16,}/gi],
  ["地址", new RegExp(`[\\u4e00-\\u9fff]{1,6}(?:路|街|大道)\\s*${NUM}+(?:\\s*[-之]\\s*${NUM}+)?\\s*[段巷弄號樓](?:${NUM}|[\\s段巷弄號樓之室房F-])*|\\d+\\s*[巷弄]|(?:3[2-9]|[4-9]\\d|\\d{3,})\\s*號|\\d+\\s*號\\s*(?:之\\s*\\d+|${NUM}+\\s*樓|\\d+\\s*F)|${NUM}+\\s*樓之\\s*${NUM}+|[A-Z\\d一二三四五六七八九十]\\s*棟|(?<![a-z0-9])\\d{1,2}F(?:-\\d+)?(?![a-z0-9])|\\d+\\s*鄰|\\d{2,4}\\s*[室房]`, "gi")],
  ["車牌", /(?<![A-Za-z0-9])(?:[A-Za-z]{2,3}-?\d{3,4}|[A-Z]{2,3}\s\d{4}|[A-Z0-9]{2,3}-\d{4}|\d{3,4}-[A-Za-z]{2,3}|\d{4}-[A-Z0-9]{2})(?![A-Za-z0-9])/g],
  ["提及的人", /@[^\s@]+/g],
];
// 只提醒，由使用者決定
const SOFT = [
  ["地點", /[縣市][\u4e00-\u9fff]{1,3}[區鄉鎮]|住在|我家|地址|社區/],
  ["健康", /醫院|診所|醫生|醫師|回診|手術|吃藥|藥物|憂鬱|焦慮症|諮商|確診|懷孕|驗孕|月經|生理期|經痛|住院|健檢|病/],
  ["金錢", /匯款|轉帳|薪水|薪資|[年月]薪|存款|貸款|負債|股票|保單|信用卡|\d+\s*[萬kK元塊]|\$\s*\d/],
  ["親密內容", /避孕|保險套|做愛|愛愛|色色|性愛|裸|胸部|高潮|內褲|內衣|自慰|想要你/],
  ["工作或機密", /機密|保密|內部|客戶|合約|報價|離職|面試|公司|老闆|主管|同事|別說出去|不要跟別人說/],
  ["衝突或傷害", /自殺|去死|分手|離婚|吵架|外遇|劈腿|討厭/],
  ["信仰或政治", /教會|聖經|牧師|佛教|投票給|政黨/],
  ["未成年人或家人", /兒子|女兒|小孩|幼兒園|國小|學校/],
];
const half = s => s.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));  // 全形轉半形，長度不變
const escRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 真名會以片段或小名出現：整個名稱、每一段、去掉姓氏的部分，以及小明、阿明、明明這類叫法
const COMPOUND = /^(?:歐陽|司馬|上官|諸葛|司徒|東方|張簡|范姜|夏侯|皇甫|尉遲)/;
function nameTokens(names) {
  const out = new Set();
  for (const n of names) for (const t of [n.trim(), ...(half(n).match(/[a-z]{2,}|[\u4e00-\u9fff]{2,}/gi) || [])]) {
    if (t.length < 2) continue;
    out.add(t);
    const given = /^[\u4e00-\u9fff]{3,4}$/.test(t) ? COMPOUND.test(t) ? t.slice(2) : t.length === 3 ? t.slice(1) : "" : "";
    if (given.length === 2) { const x = given[1]; for (const v of [given, "小" + x, "阿" + x, x + x]) out.add(v); }
  }
  return [...out];
}

// secrets：要額外遮住的字（真名與使用者自己填的字）。同一組字只編譯一次，訊息多時才不會卡住
let last = {key:"", rx:null};
function findHard(text, secrets = []) {
  const s = half(text), hits = [], key = secrets.join("\n");
  if (key !== last.key) last = {key, rx:new RegExp(secrets.map(half).sort((a, b) => b.length - a.length).map(escRx).join("|"), "gi")};
  for (const [type, rx] of key ? [...HARD, ["姓名或指定字詞", last.rx]] : HARD) for (const m of s.matchAll(rx)) if (/[^■\s]/.test(m[0])) hits.push({type, text:m[0], start:m.index, end:m.index + m[0].length});
  return hits;
}
function mask(text, secrets) {
  for (let hits; (hits = findHard(text, secrets)).length;) {
    const chars = text.split("");
    for (const h of hits) for (let i = h.start; i < h.end; i++) if (!/\s/.test(chars[i])) chars[i] = "■";
    text = chars.join("");
  }
  return text.replace(/■{6,}/g, "■■■■■■");  // 不透露原本的長度
}
const softTypes = text => SOFT.filter(([, rx]) => rx.test(half(text))).map(([t]) => t);

/* ---------- 統計 ---------- */
const count = (list, key) => { const o = Object.create(null); for (const x of list) { const k = key(x); o[k] = (o[k] || 0) + 1; } return o; };
const ranked = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
const laughs = t => (t.match(/[哈]{2,}/g) || []).reduce((n, x) => n + x.length, 0);
const longest = t => Math.max(0, ...(t.match(/哈+/g) || []).map(x => x.length));
const real = msgs => msgs.filter(m => m.kind !== "system");
const inYear = (msgs, y) => msgs.filter(m => m.day.startsWith(y + "-"));
const STOP = new Set("因為 所以 但是 可是 然後 就是 還是 沒有 什麼 怎麼 這個 那個 這樣 那樣 我們 你們 他們 自己 可以 不是 不會 不要 知道 覺得 真的 現在 今天 明天 昨天 時候 一下 一個 如果 應該 已經 比較 好像 而且 或是 不過 只是 其實 有點 剛剛 等等 這邊 那邊 the and you for that this".split(" "));

// 一次數完很多詞在文字裡出現幾次，詞長 2 到 8。看整段文字，不看斷詞，所以和回顧裡的次數一致。once：每則只算一次
function tally(texts, list, once = false) {
  const hit = new Map(list.map(w => [w, {n:0, at:-1, end:0}]));
  texts.forEach((s, at) => { for (let i = 0; i < s.length; i++) for (let k = 2; k <= 8 && i + k <= s.length; k++) {
    const x = hit.get(s.slice(i, i + k)); if (x && (x.at !== at || !once && i >= x.end)) { x.n++; x.at = at; x.end = i + k; }
  } });
  return new Map([...hit].map(([w, x]) => [w, x.n]));
}
// 取次數最多的前幾 %，至少 60 個
const topShare = (list, percent) => list.slice(0, Math.max(60, Math.ceil(list.length * percent / 100)));
// 常用詞與詞組，依次數排列。斷詞會把「我愛你」切成三個字，所以把相鄰的詞接起來一起算。
// 長詞和裡面的短詞都留下；只在長詞裡出現的片段（例如「我愛」）與連打三次以上的同一個字才捨去
function words(msgs, secrets) {
  if (!Intl.Segmenter) return [];
  const seg = new Intl.Segmenter("zh-Hant", {granularity:"word"}), c = new Map(), texts = msgs.filter(m => m.kind === "text").map(m => m.text);
  let total = 0;
  for (const text of texts) {
    if (findHard(text, secrets).length) continue;
    let run = [];
    for (const {segment:w, isWordLike} of seg.segment(text)) {
      if (!isWordLike || /\d|^哈+$/.test(w)) { run = []; continue; }
      run = [...run.slice(-5), w]; total++;
      for (let k = 1; k <= run.length; k++) {
        const t = run.slice(-k), key = t.join("");
        if (key.length > 12) break;
        const x = c.get(key); if (x) x.n++; else c.set(key, {n:1, t});
      }
    }
  }
  const n = w => c.get(w)?.n || 0, found = [...c].filter(([, x]) => x.n > 2), inside = new Set();
  for (const [w, x] of found) if (x.t.length > 1) for (const part of [x.t.slice(1), x.t.slice(0, -1)].map(t => t.join(""))) if (x.n >= n(part) * .9) inside.add(part);
  // 詞組要比湊巧相鄰更常一起出現，才算一個詞
  const sticks = t => t.slice(1).every((_, i) => { const a = n(t.slice(0, i + 1).join("")), b = n(t.slice(i + 1).join("")), ab = n(t.join("")); return ab * total >= 4 * a * b || ab >= Math.min(a, b) / 2; });
  const good = found.filter(([w, {t}]) => w.length > 1 && w.length < 9 && !/^(.)\1{2,}$/.test(w) && !t.every(x => STOP.has(x.toLowerCase())) && (t.length === 1 || !/^[的了嗎吧呢啊喔啦]|的$/.test(w) && !inside.has(w) && sticks(t)) && !softTypes(w).length).map(([w]) => w);
  return [...tally(texts, good)].sort((a, b) => b[1] - a[1]);
}
// 常見主題：[預設名稱, 要統計的詞]。只列出這一年至少提到 5 則的主題
const TOPICS = {
  美食:["今天要吃什麼？", "好吃、餐廳、火鍋、午餐、晚餐、宵夜"], 飲料:["續命水補給站", "奶茶、咖啡、珍奶、手搖、飲料"], 旅行:["心已經飛出去了", "旅行、旅遊、機票、飯店、行李、出國"],
  毛小孩:["主子駕到", "貓咪、狗狗、毛小孩、貓貓、鏟屎"], 追劇看電影:["再看一集就睡", "電影、追劇、影集、動漫、Netflix"], 運動:["明天一定去運動", "運動、健身、跑步、爬山、瑜珈、球賽"],
  遊戲:["再玩一場就好", "遊戲、電動、手遊、打怪、Switch"], 天氣:["業餘氣象臺", "下雨、颱風、好熱、好冷、雨傘"], 睡覺:["說好的早點睡", "晚安、睡覺、熬夜、失眠、想睡"], 節日:["又有理由慶祝了", "生日、聖誕、跨年、中秋、過年"]};
const splitTerms = s => [...new Set(s.split(/[,，、\n]+/).map(x => x.trim()).filter(Boolean))].slice(0, 10);
const mention = (msgs, terms) => { const rx = new RegExp(terms.map(t => escRx(half(t))).join("|"), "i"); return terms.length ? msgs.filter(m => m.kind === "text" && rx.test(half(m.text))) : []; };
// 貼圖匯出後只剩「[貼圖]」，所以只算張數。LINE 專屬的表情貼只剩英文代號，不列入表情符號
const stickers = msgs => msgs.filter(m => m.text === "[貼圖]");
const EMOJI = /\p{Regional_Indicator}{2}|(?![©®™])\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})*)*/gu;
const emojis = msgs => msgs.flatMap(m => m.kind === "text" ? (m.text.match(EMOJI) || []).map(x => { const e = x.replace(/\uFE0F/g, ""); return {day:m.day, who:m.who, e:/\p{Emoji_Presentation}|\p{Regional_Indicator}/u.test(e) ? e : e + "\uFE0F"}; }) : []);
const SPECIAL = {貼圖:[stickers, "張", "能貼圖就不打字"], 表情符號:[emojis, "個", "表情比話還多"]};
const hintSpecial = msgs => Object.entries(SPECIAL).map(([kind, [find, unit, name]]) => [kind, find(msgs).length, unit, name]).filter(x => x[1] >= 5);
const hintTopics = msgs => Object.entries(TOPICS).map(([label, [name, t]]) => [label, name, t, mention(msgs, splitTerms(t)).length]).filter(x => x[3] >= 5).sort((a, b) => b[3] - a[3]);
// 這一年變多的詞：每則訊息提到的比例，至少是過去的兩倍。過去的訊息太少時不比較
function rising(list, msgs, year) {
  const text = msgs.filter(m => m.kind === "text"), now = inYear(text, year), old = text.filter(m => m.day < year), low = t => half(t).toLowerCase();
  if (old.length < 200) return [];
  const [a, b] = [now, old].map(l => tally(l.map(m => low(m.text)), list.map(([w]) => low(w)), true));
  return list.map(([w]) => [w, a.get(low(w)), b.get(low(w))]).filter(x => x[1] >= 5).map(x => [...x, x[1] / now.length / ((x[2] + 1) / old.length)]).filter(x => x[3] >= 2).sort((x, y) => y[3] - x[3]);
}
// 值得回味的日子：笑最長的幾天，加上話最多的一天
function hintDays(msgs, limit = 6) {
  const best = Object.create(null);
  for (const m of msgs) if (m.kind === "text") best[m.day] = Math.max(best[m.day] || 0, longest(m.text));
  const fun = ranked(best).filter(x => x[1] > 5).slice(0, limit).map(([d, n]) => [d, `連打 ${n} 個哈`]);
  const busy = ranked(count(msgs, m => m.day))[0];
  return busy && !fun.some(x => x[0] === busy[0]) ? [...fun, [busy[0], "話最多的一天"]] : fun;
}

/* ---------- 卡片 ---------- */
const fmt = n => n.toLocaleString("en-US");
const md = d => `${+d.slice(5, 7)} 月 ${+d.slice(8)} 日`;
const hour = h => `${h < 5 ? "凌晨" : h < 12 ? "早上" : h < 13 ? "中午" : h < 18 ? "下午" : "晚上"} ${h % 12 || 12} 點`;
const few = rows => rows.length <= 6 ? rows : [...rows.slice(0, 5), [`其他 ${rows.length - 5} 人`, rows.slice(5).reduce((n, r) => n + r[1], 0)]];

const list2 = xs => xs.join("、");
const dayNo = d => Date.parse(d) / 864e5;
const winner = rows => rows.length && (rows.length < 2 || rows[0][1] > rows[1][1]) ? rows[0] : null;  // 平手時沒有贏家
// 每天第一則訊息。清晨 5 點換日，半夜還在聊的算前一天
const firstOfDay = (msgs, y) => { const o = Object.create(null); for (const m of msgs) { const d = +m.time.slice(0, 2) < 5 ? new Date(Date.parse(m.day) - 864e5).toISOString().slice(0, 10) : m.day; if (d.startsWith(y + "-")) o[d] ??= m; } return Object.values(o); };
const FILLERS = ["啊", "喔", "欸", "耶", "啦", "吧", "然後", "就是", "其實"], KIND = {謝謝:/謝謝|感謝/, 辛苦了:/辛苦/, 加油:/加油/, 愛你:/(?<!可)愛[你妳]/};

// 可以勾選的主題。每一項回傳 [色調, 標題, 種類, 文字, 其他欄位]，資料不足時回傳 null
// x = {all: 全部訊息, year: 這一年的訊息, text: 這一年的文字訊息, name, safe, secrets, y: 年份, opt: 使用者填的內容}
const EXTRAS = {
  first:{label:"誰先開口？", make({all, y, name}) {
    const rows = ranked(count(firstOfDay(all, y), name)), top = winner(rows);
    return rows.length < 2 ? null : [2, "誰先開口？", "rank", [top ? `有 **${fmt(top[1])}** 天，是${top[0]}先傳第一則訊息。` : "第一名平手！", "清晨 5 點換日。"], {rows:few(rows), unit:"天"}];
  }},
  chars:{label:"字數大對決", make({year, text, name}) {
    const o = Object.create(null); for (const m of text) o[name(m)] = (o[name(m)] || 0) + [...m.text.replace(/\s/g, "")].length;
    const rows = ranked(o), top = winner(rows), most = winner(ranked(count(year, name)));
    return rows.length < 2 ? null : [2, "字數大對決", "rank", [top ? `${top[0]}打了 **${fmt(top[1])}** 個字。` : "第一名平手！", ...(top && most && most[0] !== top[0] ? [`不過，傳最多則訊息的是${most[0]}。`] : [])], {rows:few(rows), unit:"字"}];
  }},
  filler:{label:"年度贅詞大賞", make({text, name}) {
    const hits = FILLERS.map(w => [w, text.filter(m => m.text.includes(w))]).filter(x => x[1].length >= 5).sort((a, b) => b[1].length - a[1].length);
    if (hits.length < 3) return null;
    // 特別獎：和平常說話的比例相比，最集中在某一個人身上的詞
    const usual = count(text, name), special = Object.keys(usual).length < 2 ? [] : hits.flatMap(([w, l]) => ranked(count(l, name)).map(([n, v]) => ({w, n, v, share:v / l.length, lift:v / l.length - usual[n] / text.length}))).filter(x => x.v >= 5 && x.share > .5).sort((a, b) => b.lift - a.lift);
    return [4, "年度贅詞大賞", "rank", special.length ? [`特別獎頒給${special[0].n}的「${special[0].w}」。`, `每 100 則「${special[0].w}」，有 **${Math.round(special[0].share * 100)}** 則是${special[0].n}說的。`] : [], {rows:hits.slice(0, 5).map(([w, l]) => [w, l.length]), unit:"則"}];
  }},
  catch:{label:"年度口頭禪", make({text, secrets}) {
    const rows = ranked(count(text.filter(m => m.text.length > 1 && m.text.length <= 10 && /[a-z\u4e00-\u9fff]/i.test(m.text) && !/[\d\n[\]()]/.test(m.text)), m => m.text)).slice(0, 60).filter(([t, n]) => n >= 5 && !softTypes(t).length && !findHard(t, secrets).length).slice(0, 5);
    return rows.length < 3 ? null : [4, "年度口頭禪", "rank", ["整則訊息只有這句話，才算一次。"], {rows, unit:"次"}];
  }},
  five:{label:"一天五個詞", make({text}) {
    const rows = ["早安", "下班", "晚餐", "到家", "晚安"].map(w => [w, mention(text, [w]).length]), hi = winner(ranked(Object.fromEntries(rows))), lo = winner([...rows].sort((a, b) => a[1] - b[1]).map(([w, n]) => [w, -n]));
    return rows.filter(r => r[1]).length < 3 ? null : [3, "你們的一天，五個詞就夠", "rank", [...(hi ? [`最常說的是「${hi[0]}」，有 **${fmt(hi[1])}** 則。`] : []), ...(lo ? [`最少說的是「${lo[0]}」，${lo[1] ? `只有 ${fmt(-lo[1])} 則` : "一則也沒有"}。`] : [])], {rows, unit:"則"}];
  }},
  kind:{label:"好聽的話", make({text, name}) {
    const rows = Object.entries(KIND).map(([w, rx]) => [w, text.filter(m => rx.test(m.text)).length]), who = ranked(count(text.filter(m => Object.values(KIND).some(rx => rx.test(m.text))), name)), top = winner(who);
    return rows.filter(r => r[1]).length < 2 ? null : [5, "好聽的話，要多說", "rank", who.length > 1 && top ? [`最常說好話的是${top[0]}，有 **${fmt(top[1])}** 則。`] : [], {rows, unit:"則"}];
  }},
  laugh:{label:"笑聲主導權", make({all, y, name}) {
    const byYear = Object.create(null);
    for (const m of all) { const n = m.kind === "text" && m.day.slice(0, 4) <= y ? laughs(m.text) : 0, k = m.day.slice(0, 4); if (n) (byYear[k] ??= Object.create(null))[name(m)] = (byYear[k][name(m)] || 0) + n; }
    const win = Object.entries(byYear).map(([k, o]) => [k, winner(ranked(o)) || ["平手", ranked(o)[0][1]]]).slice(-5);
    if (win.length < 2 || win.at(-1)[0] !== y || new Set(all.map(name)).size < 2) return null;
    const [was, now] = win.slice(-2).map(w => w[1][0]);
    return [4, "笑聲主導權", "rank", ["每一年，打出最多「哈」的人。", ...(was === "平手" || now === "平手" ? [] : [was === now ? `${now}衛冕成功！` : `${was}把冠軍交給了${now}。`])], {rows:win.map(([k, [n, v]]) => [`${k} 年 ${n}`, v]), unit:"個"}];
  }},
  duel:{label:"兩詞對決", make({text, safe, opt}) {
    const words = (opt.duel || []).map(w => w.trim()); if (words.length !== 2 || !words[0] || !words[1] || words[0] === words[1]) return null;
    const rows = words.map(w => [safe(w), mention(text, [w]).length]), top = winner([...rows].sort((a, b) => b[1] - a[1]));
    return rows[0][1] + rows[1][1] === 0 ? null : [3, "兩詞對決", "bars", [top ? `「${top[0]}」勝出，多了 **${fmt(Math.abs(rows[0][1] - rows[1][1]))}** 則。` : "平手！", "數字是提到這個詞的訊息數。"], {rows, unit:"則"}];
  }},
  trip:{label:"那幾天的訊息量", make({year, safe, opt}) {
    const t = opt.trip || {}, first = year[0].day, last = year.at(-1).day, from = t.from < first ? first : t.from, to = t.to > last ? last : t.to;
    if (!from || !to || from > to) return null;
    const days = dayNo(to) - dayNo(from) + 1, rest = dayNo(last) - dayNo(first) + 1 - days, inside = year.filter(m => m.day >= from && m.day <= to).length;
    if (rest < 1) return null;
    const a = Math.round(inside / days), b = Math.round((year.length - inside) / rest);
    return [5, a < b ? "那幾天特別安靜" : a > b ? "那幾天特別有話說" : "那幾天和平常一樣", "bars", [`${md(from)}${from === to ? "" : `至 ${md(to)}`}，平均一天 **${fmt(a)}** 則。`, `其他日子，平均一天 ${fmt(b)} 則。`], {rows:[[safe(t.name || "那幾天"), a], ["平常", b]], unit:"則"}];
  }},
  persona:{label:"聊天人格鑑定書", make({all, year, text, y, name, safe, opt}) {
    const stats = {"先開口 # 天":firstOfDay(all, y), "貼圖 # 張":stickers(year), "照片 # 張":year.filter(m => m.text === "[照片]"), "表情符號 # 個":emojis(text), "「哈」# 個":text.flatMap(m => Array.from({length:laughs(m.text)}, () => m)), "謝謝 # 則":text.filter(m => KIND.謝謝.test(m.text)), "加油 # 則":text.filter(m => KIND.加油.test(m.text)), "辛苦了 # 則":text.filter(m => KIND.辛苦了.test(m.text)), "問句 # 則":text.filter(m => /[?？嗎]/.test(m.text))};
    const total = count(year, name), by = Object.entries(stats).map(([k, l]) => [k, count(l, name), l.length]);
    // 每個人挑兩個：和自己的發言比例相比，占得最多的項目
    const rows = ranked(total).slice(0, 6).map(([n, v]) => [n, by.filter(([, o]) => (o[n] || 0) >= 3).map(([k, o, sum]) => [k.replace("#", fmt(o[n])), o[n] / sum / (v / year.length)]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0])]).filter(r => r[1].length);
    const title = n => { const t = Object.entries(opt.persona || {}).find(([who]) => name({who}) === n)?.[1].trim(); return t ? `${safe(t)}。` : ""; };
    return rows.length ? [5, "聊天人格鑑定書", "list", ["每個人挑出和別人相比最突出的項目。"], {rows:rows.map(([n, s]) => [n, title(n) + list2(s)])}] : null;
  }},
};

// o = {msgs, year, nick:{顯示名稱:暱稱}, secrets, title, words:[詞], topics:[{name, terms:[詞], story} 或 {name, kind:"貼圖"｜"表情符號", story}], events:[[日期, 文字]], scenes:[[訊息 id]], closing,
//      extras:[EXTRAS 的名稱], opt:{duel:[詞, 詞], trip:{from, to, name}, persona:{顯示名稱:稱號}}}
// 每張卡：{type, p: 色調 1 到 6, title, lines, key: 來源, …}。字串一律先遮蔽
function buildCards(o) {
  const all = real(o.msgs), year = inYear(all, o.year), safe = s => mask(s, o.secrets), name = m => o.nick[m.who];
  if (!year.length) throw Error("這一年沒有訊息");
  const text = year.filter(m => m.kind === "text"), days = count(year, m => m.day), cards = [];
  const add = (type, p, title, lines, more = {}) => cards.push({type, p, title, lines, ...more});

  add("big", 1, `${o.year} 年，你們聊了`, ["則訊息。", `有聊天的日子共 ${fmt(Object.keys(days).length)} 天。`], {key:"total", hero:fmt(year.length)});

  const years = Object.entries(count(all, m => m.day.slice(0, 4))).filter(([y]) => y <= o.year).slice(-5);
  if (years.length > 1) add("bars", 1, "一年一年聊過來", [`資料從 ${all[0].day.replaceAll("-", "/")} 開始。`], {key:"years", rows:years});

  const by = few(ranked(count(year, name)));
  if (by.length > 1) add("rank", 2, "誰的話最多？", [`${by[0][0]}傳了 **${fmt(by[0][1])}** 則。`], {key:"who", rows:by, unit:"則"});

  const hours = Array.from({length:24}, () => 0);
  for (const m of year) hours[+m.time.slice(0, 2)]++;
  const peak = hours.indexOf(Math.max(...hours));
  add("clock", 2, "你們最常聊天的時間", [`是${hour(peak)}。`, `那一個小時裡，一共有 **${fmt(hours[peak])}** 則訊息。`], {key:"hours", hours, peak});

  const busy = ranked(days)[0];
  add("days", 3, "每一天，都是一個點", [`${md(busy[0])}話最多。`, `一天 **${fmt(busy[1])}** 則。`], {key:"days", days:Object.fromEntries(Object.entries(days).map(([d, n]) => [d.slice(5), n]))});

  const media = ranked(count(year.filter(m => m.kind === "media"), m => m.text.slice(1, -1)));
  const calls = inYear(o.msgs, o.year).map(m => CALL.exec(m.text)).filter(Boolean), min = Math.round(calls.reduce((n, c) => n + (+c[1] || 0) * 60 + +c[2] + c[3] / 60, 0));
  if (media.length || calls.length) add("rank", 3, "不只有文字", calls.length ? [`還講了 **${fmt(calls.length)}** 通電話，一共 ${fmt(Math.floor(min / 60))} 小時 ${min % 60} 分。`] : [], {key:"media", rows:media, unit:"則"});

  const ha = Object.create(null);
  for (const m of text) { const n = laughs(m.text); if (n) ha[name(m)] = (ha[name(m)] || 0) + n; }
  if (ranked(ha).length) add("rank", 4, "這一年的笑聲", [`一共 **${fmt(Object.values(ha).reduce((a, b) => a + b))}** 個「哈」。`], {key:"laughs", rows:few(ranked(ha)), unit:"個"});

  // 一頁最多 6 個詞，平均分頁；每頁的長條用同一個比例
  const top = (o.words || []).slice(0, 18).map(w => [safe(w), text.reduce((n, m) => n + m.text.split(w).length - 1, 0)]).sort((a, b) => b[1] - a[1]), size = Math.ceil(top.length / Math.ceil(top.length / 6));
  for (let i = 0; i < top.length; i += size) add("rank", 4, "你們的常用詞" + (top.length > 6 ? `（${"一二三"[i / size]}）` : ""), [], {key:`words${i / size}`, rows:top.slice(i, i + size), unit:"次", max:top[0][1]});
  for (const [i, t] of (o.topics || []).entries()) {
    const key = `topic${i}`;
    if (t.kind) {
      const [find, unit] = SPECIAL[t.kind], hit = find(year), who = ranked(count(hit, name)), prev = String(o.year - 1), month = count(hit, m => +m.day.slice(5, 7));
      if (!hit.length) continue;
      const lines = [...(t.story ? [safe(t.story)] : []), `這一年傳了 **${fmt(hit.length)}** ${unit}${t.kind}。`, ...(all.some(m => m.day.startsWith(prev)) ? [`${prev} 年傳了 ${fmt(find(inYear(all, prev)).length)} ${unit}。`] : [])];
      if (t.kind === "貼圖") add("months", 4, safe(t.name), lines, {key, rows:Array.from({length:12}, (_, i) => [`${i + 1}月`, month[i + 1] || 0])});
      else add("rank", 4, safe(t.name), [...lines, "不含 LINE 專屬的表情貼。"], {key, rows:ranked(count(hit, x => x.e)).slice(0, 6), unit:"次"});
      if (who.length > 1) {  // 誰傳最多。表情符號再加上每個人最常用的那一個
        const fav = Object.fromEntries(who.map(([n]) => [n, t.kind === "貼圖" ? n : `${ranked(count(hit.filter(x => name(x) === n), x => x.e))[0][0]} ${n}`]));
        add("rank", 4, `誰是${t.kind}王？`, [who[0][1] > who[1][1] ? `${who[0][0]}傳了 **${fmt(who[0][1])}** ${unit}。` : "第一名平手！", ...(t.kind === "貼圖" ? [] : ["名字前面，是每個人最常用的表情符號。"])], {key:`king${i}`, rows:few(who).map(([n, v]) => [fav[n] || n, v]), unit});
      }
      continue;
    }
    const hit = mention(year, t.terms), who = ranked(count(hit, name)), ever = mention(all, t.terms), prev = String(o.year - 1), hasPrev = all.some(m => m.day.startsWith(prev));
    if (!hit.length) continue;
    const month = count(hit, m => +m.day.slice(5, 7));
    add("months", 4, safe(t.name), [...(t.story ? [safe(t.story)] : []), `這一年有 **${fmt(hit.length)}** 則訊息提到${who.length > 1 && who[0][1] > who[1][1] ? `，${who[0][0]}最常說` : ""}。`,
      [hasPrev ? `${prev} 年有 ${fmt(mention(inYear(all, prev), t.terms).length)} 則。` : "", `這份紀錄第一次提到是 ${ever[0].day.replaceAll("-", "/")}。`].join(""),
      ...(t.terms.length > 1 || t.terms[0] !== t.name ? [`統計的詞：${safe(t.terms.join("、"))}`] : [])],
      {key, rows:Array.from({length:12}, (_, i) => [`${i + 1}月`, month[i + 1] || 0])});
  }
  if (o.events?.length) add("list", 5, "這一年的重要日子", [], {key:"events", rows:[...o.events].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, t]) => [md(d), safe(t)])});

  const me = by[0][0];
  for (const [i, ids] of (o.scenes || []).entries()) {
    const part = ids.map(id => o.msgs[id]);
    add("chat", 5, `${md(part[0].day)}的對話`, [], {key:`scene${i}`, msgs:part.map(m => [m.time, name(m), safe(m.text), name(m) === me ? 1 : 0])});
  }
  for (const id of o.extras || []) {
    const made = EXTRAS[id].make({all, year, text, name, safe, secrets:o.secrets, y:o.year, opt:o.opt || {}});
    if (made) add(made[2], made[0], made[1], made[3], {id, ...made[4]});
  }
  cards.sort((a, b) => a.p - b.p);  // 依色調排序，音樂才會一段一段往下走
  add("end", 6, "謝謝這一年的你們", [safe(o.closing || "明年，也請多多指教。"), `統計期間：${md(year[0].day)}至 ${md(year.at(-1).day)}，不含系統訊息${inYear(o.msgs, o.year).some(m => m.kind === "system" && isUnknown(m.who)) ? "與不明成員" : ""}。`], {key:"end"});
  return cards;
}

// 輸出前的最後檢查：逐一檢查所有文字，回傳問題清單。不依賴前面是否遮過
function audit(value, secrets, path = "") {
  if (typeof value === "string") return findHard(value.replace(/\*\*/g, ""), secrets).map(h => `${path}：${h.type}「${h.text}」`);
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => audit(v, secrets, path || (value.title ?? `第 ${+k + 1} 頁`)));
  return [];
}

/* ---------- 虛構範例 ---------- */
// 依使用者拖曳過的順序排列。之後才出現的頁，接在原本的前一頁後面
function arrange(list, order) {
  if (!order) return list;
  const out = order.flatMap(id => list.filter(p => p.id === id));
  list.forEach((p, i) => { if (!out.includes(p)) out.splice(i && out.indexOf(list[i - 1]) + 1, 0, p); });
  return out;
}

function sample() {
  let seed = 7;
  const r = n => (seed = seed * 16807 % 2147483647) % n, pick = a => a[r(a.length)];
  const who = ["範例小安", "範例小北", "範例小晴"];
  const say = ["早安", "午餐吃什麼", "想喝珍珠奶茶", "晚餐吃火鍋好不好", "哈哈哈😂", "哈哈哈哈哈哈哈哈哈哈🤣🤣", "週末去看電影", "晚安🌙", "[貼圖]", "[貼圖]", "[照片]", "好喔👍❤️", "謝謝你欸", "辛苦了，加油啊", "然後就是這樣吧", "珍珠奶茶半糖少冰", "看電影買票了嗎", "通話時間 12:34", "下雨了記得帶傘", "我的電話是 0900-000-000", "寄到 test@example.com"];
  const camp = ["週末去露營", "露營要帶帳篷嗎", "露營好好玩"];
  const out = ["[LINE] 範例群組的聊天記錄", "儲存日期：2026/12/30 12:00", ""];
  for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2026, 11, 30); t += 864e5) {
    const d = new Date(t);
    const rows = [];
    for (let h = 7 + r(6), n = r(9); n && h < 24; n--, h += r(4)) rows.push(`${String(h).padStart(2, 0)}:${String(54 - n * 6).padStart(2, 0)}\t${pick(who)}\t${pick(t < Date.UTC(2026, 0, 1) || r(8) ? say : camp)}`);
    if (rows.length) out.push(`${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}（${"日一二三四五六"[d.getUTCDay()]}）`, ...rows, "");
  }
  return out.join("\r\n");
}

if (typeof module !== "undefined") module.exports = {arrange, parse, mask, findHard, softTypes, nameTokens, words, topShare, hintDays, TOPICS, splitTerms, mention, hintTopics, hintSpecial, EXTRAS, emojis, rising, buildCards, audit, sample, inYear, real, isUnknown};
