// 執行方式：node --test
"use strict";
const {test} = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const {spawnSync} = require("node:child_process");
const C = require("./core.js");

test("解析：多行訊息、上午下午、系統訊息、媒體", () => {
  const m = C.parse("\uFEFF[LINE] 測試的聊天記錄\r\n\r\n2026/2/13（週五）\r\n01:36\t甲\t第一行\r\n2026/12/25\r\n2026/12/25（一）\r\n第二行\r\n下午 1:05\t乙\t[貼圖]\r\n13:06\t乙\t通話時間 1:02\r\n13:07\t\t乙已加入群組\r\n");
  assert.deepEqual(m.map(x => [x.day, x.time, x.kind]), [["2026-02-13", "01:36", "text"], ["2026-02-13", "13:05", "media"], ["2026-02-13", "13:06", "system"], ["2026-02-13", "13:07", "system"]]);
  assert.equal(m[0].text, "第一行\n2026/12/25\n2026/12/25（一）\n第二行");  // 訊息裡的日期不是日期列
  const days = raw => C.parse("2026/2/13（五）\n10:00\t甲\t活動\n" + raw).map(x => x.day);
  assert.deepEqual(days("2026/12/25（五）\n10:01\t乙\t好\n\n2026/2/14（六）\n10:00\t甲\t早\n"), ["2026-02-13", "2026-02-13", "2026-02-14"]);  // 訊息裡的活動日期，星期正確也不算
  assert.deepEqual(days("\n2026/12/25（五）\n地點：公園\n\n2026/2/14（六）\n10:00\t甲\t早\n"), ["2026-02-13", "2026-02-14"]);
  assert.deepEqual(days("99:99\tx\ty\n\n2026/99/99（四）\n10:00\t甲\t早\n"), ["2026-02-13", "2026-02-13"]);  // 不存在的時間與日期
});
test("遮蔽：很長的空白不會卡住", () => { const t = performance.now(); for (const w of ["賴", "生日", "ig"]) C.mask(w + " ".repeat(20000) + "x", []); assert.ok(performance.now() - t < 2000); });

const LEAKS = {
  "0912-345-678":"電話 0912-345-678", "0912345678":"打０９１２３４５６７８", "345 678":"0912 345 678", "2345-6789":"(02) 2345-6789", "+886":"+886 912 345 678",
  "a.b@mail.com":"寄到 a.b@mail.com 喔", "A123456789":"我是A123456789", "4111":"卡 4111 1111 1111 1111", "hunter2":"密碼是 hunter2", "abc99":"wifi: abc99",
  "example.com":"看 https://example.com/a?token=1", "忠孝東路":"我家在忠孝東路四段100號5樓", "ABC-1234":"車牌 ABC-1234", "@someone":"問 @someone", "sk-":"sk-abcdefghijklmnop1234",
  "九一二":"零九一二三四五六七八", "小明":"今天小明說好", "王小明":"王小明來了", "秘密社":"在秘密社集合",
  "hunter3":"密碼：\nhunter3!", "amychen_88":"我的 LINE 是 amychen_88", "amychen88":"加我賴 amychen88", "amy.chen":"IG amy.chen_88", "amychen77":"ID: amychen77",
  "0912/345":"0912/345/678", "0912_345":"0912_345_678", "0912、":"0912、345、678", "0912~":"0912~345~678", "零九":"零九一二 三四五 六七八",
  "文化路":"板橋區文化路一段", "A棟":"住A棟5F", "12F":"12F-3", "12鄰":"水源里12鄰", "1203":"1203房", "一百號":"忠孝東路四段一百號五樓", "123":"復興街123號",
  "ABC 1":"ABC 1234", "6A-":"6A-1234", "-A5":"1234-A5", "lin.ee":"lin.ee/abcd", "youtu":"youtu.be/abc", "line:":"line://ti/p/x", "2580":"門禁 2580#", "5566":"提款卡 5566",
  "1995":"生日 1995/3/2", "中正路":"中正路12-3號", "民生路":"民生路12之3號", "府中路":"府中路 29-1 號 3 樓", "hunter4":"pw: hunter4", "hunter5":"pass: hunter5", "2581":"解鎖碼 2581", "amychen66":"WeChat: amychen66", "84年":"民國84年3月2日生", "阿明":"阿明說好", "明明":"明明來了", "@@":"問 @@a",
};
for (const [secret, text] of Object.entries(LEAKS)) test(`遮蔽：${text}`, () => {
  const s = [...C.nameTokens(["王小明"]), "秘密社"], out = C.mask(text, s);
  assert.ok(!out.includes(secret) && out.includes("■"), out);
  assert.deepEqual(C.findHard(out, s), []);
});
test("一般對話不會被遮", () => { for (const t of ["晚上 7 點吃火鍋", "哈哈哈哈哈哈", "2026 年 3 月 21 日", "買 3 杯奶茶", "12:30 見", "15號見面", "走路 10 分鐘就到", "去逛街花了 500 元", "在路上 5 分鐘到", "迷路了 30 分鐘", "我在二樓", "想弄 3 個", "生日快樂", "路路傳了 1,234 則", "明天賴床", "資料從 2025/01/01 開始", "12/25 12:30 集合", "走路 10-15 分鐘", "pass 了"]) assert.equal(C.mask(t, []), t); });

test("成品資料不含真名與個資，統計正確", () => {
  const msgs = C.parse(C.sample()), who = [...new Set(C.real(msgs).map(m => m.who))], nick = Object.fromEntries(who.map((w, i) => [w, "ABC"[i]])), secrets = C.nameTokens(who);
  const risky = msgs.filter(m => /電話|寄到/.test(m.text)).slice(0, 4).map(m => m.id), year = "2026";
  const cards = C.buildCards({msgs, year, nick, secrets, words:["珍珠"], events:[["2026-05-01", "打 0912345678"]], scenes:[risky], closing:who[0]});
  const out = JSON.stringify(cards);
  for (const x of [...who, "0900", "0912", "test@"]) assert.ok(!out.includes(x), x);
  assert.deepEqual(C.audit(cards, secrets), []);
  assert.ok(C.audit([{title:"漏網", lines:["0912345678"]}], []).length);
  const n = C.inYear(C.real(msgs), year).length;
  assert.equal(+cards[0].hero.replace(",", ""), n);
  assert.equal(cards.find(c => c.type === "clock").hours.reduce((a, b) => a + b), n);
});

test("網頁禁止連網，程式沒有連網或儲存的呼叫", () => {
  const AUTHOR = '<a href="https://github.com/saltchang/our-year-in-chat" target="_blank" rel="noopener noreferrer">';  // 唯一的對外連結，使用者點了才會打開
  assert.match(fs.readFileSync("index.html", "utf8"), /default-src 'none';[^"]*connect-src 'none'; form-action 'none'/);
  for (const f of ["core.js", "app.js", "player.js", "styles.js", "wall.js", "keep.js", "film.js", "index.html"]) assert.doesNotMatch(fs.readFileSync(f, "utf8").replace(AUTHOR, "").replace(f === "keep.js" ? /indexedDB/g : "", ""), /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|(?:src|href)="https?:/, f);
  assert.doesNotMatch(fs.readFileSync("app.js", "utf8"), /\.innerHTML/);
});

test("影片：MP4 的每個區塊都接得上，索引指到正確的位置", () => {
  const {filmFile} = require("./film.js"), pic = n => new Uint8Array(1000).fill(n), sound = {aac:true, rate:48000, chunks:[{b:new Uint8Array(50).fill(7), d:1024}, {b:new Uint8Array(60).fill(8), d:1024}]};
  const file = Buffer.from(filmFile({W:720, H:1280, chunks:[{b:pic(1), t:0, key:true}, {b:pic(2), t:33333, key:false}], desc:new Uint8Array([1, 66, 0, 31]), total:133, sound}));
  const boxes = []; for (let i = 0; i < file.length; i += file.readUInt32BE(i)) { assert.ok(file.readUInt32BE(i) >= 8); boxes.push(file.toString("latin1", i + 4, i + 8)); }
  assert.deepEqual(boxes, ["ftyp", "moov", "mdat"]);
  const starts = []; for (let i = file.indexOf("stco"); i > 0; i = file.indexOf("stco", i + 1)) starts.push(file.readUInt32BE(i + 12));
  assert.deepEqual(starts.map(i => file[i]), [1, 7]);  // 影像與聲音的第一筆資料
  const t = file.indexOf("stts"); assert.deepEqual([4, 8, 12, 16, 20].map(i => file.readUInt32BE(t + 4 + i)), [2, 1, 3000, 1, 8970]);  // 最後一格停到影片結束
});

test("每張卡都有不重複的來源，製作頁才能打開對應的編輯畫面", () => {
  const msgs = C.parse(C.sample()), who = [...new Set(C.real(msgs).map(m => m.who))], ids = C.real(msgs).slice(-3).map(m => m.id);
  const cards = C.buildCards({msgs, year:"2026", nick:Object.fromEntries(who.map((w, i) => [w, "ABC"[i]])), secrets:[], words:["露營", "晚安", "電影", "火鍋", "下雨", "珍珠", "奶茶"], topics:[{name:"露營", terms:["露營"]}, {name:"貼圖", kind:"貼圖"}], extras:["first"], events:[["2026-05-01", "露營"]], scenes:[ids]});
  const keys = cards.map(c => c.key || c.id);
  assert.ok(keys.every(Boolean)); assert.equal(new Set(keys).size, keys.length);
  for (const k of ["words1", "topic0", "topic1", "king1", "events", "scene0", "end"]) assert.ok(keys.includes(k), k);
});

test("拖曳過的順序會保留，新的頁接在原本的前一頁後面", () => {
  const list = [..."abcde"].map(id => ({id})), ids = (l, o) => C.arrange(l, o).map(p => p.id).join("");
  assert.equal(ids(list, null), "abcde");
  assert.equal(ids(list, ["a", "d", "b", "e"]), "adbce");      // c 是新的，接在 b 後面
  assert.equal(ids(list.slice(0, 3), ["c", "x", "a", "b"]), "cab");  // x 已經不在
  assert.equal(ids(list, ["b", "e"]), "abcde");
});

test("減少動態時，播放器不會自動翻頁", () => {
  assert.match(fs.readFileSync("player.js", "utf8"), /if \(!still && clock >= dur/);  // 靜止模式的 clock 一開始就超過 dur
});

test("名稱與字詞的特殊情況", () => {
  assert.ok(C.nameTokens(["歐陽小明"]).includes("小明"));
  const raw = "2026/1/1（四）\n" + "10:00\t甲\ttoString toString\n".repeat(30), msgs = C.parse(raw);
  assert.ok(C.words(msgs, []).every(([, n]) => Number.isInteger(n)));
  const cards = C.buildCards({msgs, year:"2026", nick:{甲:"constructor"}, secrets:[]});
  assert.equal(cards[0].hero, "30");
  assert.doesNotMatch(JSON.stringify(cards), /native code/);
});
test("主題：則數、月份、第一次出現、推薦與遮蔽", () => {
  const raw = "2025/12/31（三）\n10:00\t甲\t喝奶茶\n\n2026/1/1（四）\n10:00\t甲\t奶茶奶茶\n10:01\t乙\tＴＥＡ\n10:02\t甲\t咖啡\n\n2026/3/1（日）\n10:00\t甲\ttea\n", msgs = C.parse(raw);
  const make = topics => C.buildCards({msgs, year:"2026", nick:{甲:"A", 乙:"B"}, secrets:["秘密社"], topics}).filter(c => c.type === "months");
  const [c] = make([{name:"茶", terms:["奶茶", "tea"], story:"秘密社的茶"}, {name:"沒有", terms:["沒有"], story:""}]);
  assert.deepEqual(c.rows.map(r => r[1]), [2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.match(c.lines.join(), /\*\*3\*\* 則訊息提到，A最常說/); assert.match(c.lines.join(), /2025 年有 1 則。這份紀錄第一次提到是 2025\/12\/31/);
  assert.equal(c.lines[0], "■■■的茶");
  assert.equal(make([{name:"茶", terms:["奶茶", "tea"], story:""}, {name:"沒有", terms:["沒有"], story:""}]).length, 1);
  const s = C.real(C.parse(C.sample())), now = C.inYear(s, "2026");
  assert.ok(C.rising(C.words(now, []), s, "2026").some(([w]) => w === "露營")); assert.ok(C.hintTopics(now).length > 2);
  for (const [name, terms] of Object.values(C.TOPICS)) { assert.ok(name.length <= 14); assert.deepEqual(C.findHard(name + "\n" + terms), []); }
});
test("每種風格都有自己的樣式，而且不載入外部檔案", () => {
  const {STYLES, STYLE_CSS} = require("./styles.js");
  for (const f of ["player.js", "styles.js", "index.html"]) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /font-family:[^;}]*Emoji/, f);  // iPhone 會用表情符號字型畫數字
  assert.deepEqual(Object.keys(STYLES), ["scrap", "game", "mag", "film", "star", "cozy", "rock", "myth", "tale", "gals"]);
  assert.equal(fs.readFileSync("music.js", "utf8").split("\n").filter(x => x.startsWith("//")).length, 1);
  const music = JSON.parse(fs.readFileSync("music.js", "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, ""));
  assert.deepEqual(Object.keys(music).sort(), Object.keys(STYLES).sort());
  for (const songs of Object.values(music)) for (const s of songs) {
    assert.deepEqual(Object.keys(s), ["pad", "loop", "mp3"]);  // gitleaks 不掃 music.js，所以在這裡確認只有音檔
    assert.ok(s.loop > 5 && s.mp3.length > 50000 && /^SUQz[\w+/]+=*$/.test(s.mp3));
  }
  assert.doesNotMatch(STYLE_CSS, /url\(|@import|&/);
});
test("帳號已刪除的「不明」：群組全部忽略，兩人聊天照常", () => {
  const rows = (who, n) => `10:00\t${who}\t哈哈奶茶\n`.repeat(n);
  const make = raw => { const msgs = C.parse("2026/1/1（四）\n" + raw); return [new Set(C.real(msgs).map(m => m.who)), C.buildCards({msgs, year:"2026", nick:{甲:"A", 乙:"B", 不明:"對方"}, secrets:[]})]; };
  const [who, group] = make(rows("不明", 9) + rows("甲", 3) + rows("乙", 2)), [, pair] = make(rows("不明", 9) + rows("甲", 3));
  assert.deepEqual([...who], ["甲", "乙"]); assert.equal(group[0].hero, "5"); assert.match(group.at(-1).lines[1], /不含系統訊息與不明成員/);
  assert.equal(pair[0].hero, "12"); assert.match(JSON.stringify(pair), /對方傳了 \*\*9\*\*/);
});
test("貼圖與表情符號：組合、膚色與愛心都算一個", () => {
  const raw = "2025/12/31（三）\n10:00\t甲\t[貼圖]\n\n2026/1/1（四）\n10:00\t甲\t好👍🏽❤️❤👨‍👩‍👧🇹🇼 1️⃣ ©(emoji)\n10:01\t乙\t[貼圖]\n\n2026/3/1（日）\n10:00\t乙\t[貼圖]\n10:01\t甲\t😂\n", msgs = C.parse(raw), year = C.inYear(C.real(msgs), "2026");
  assert.deepEqual(C.emojis(year).map(x => x.e), ["👍🏽", "❤️", "❤️", "👨‍👩‍👧", "🇹🇼", "😂"]);
  const all = C.buildCards({msgs, year:"2026", nick:{甲:"A", 乙:"B"}, secrets:[], topics:[{name:"貼圖", kind:"貼圖", story:""}, {name:"表情符號", kind:"表情符號", story:"最愛愛心"}]}), [s, e, king] = ["貼圖", "表情符號", "誰是貼圖王？"].map(t => all.find(c => c.title === t));
  assert.deepEqual(king ? king.rows : [], []);  // 只有一個人傳，不排名
  assert.deepEqual(s.rows.map(r => r[1]), [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]); assert.match(s.lines.join(), /\*\*2\*\* 張貼圖。,2025 年傳了 1 張/);
  assert.deepEqual(e.rows[0], ["❤️", 2]); assert.equal(e.lines[0], "最愛愛心"); assert.match(e.lines[1], /\*\*6\*\* 個表情符號。/);
  const more = C.buildCards({msgs:C.parse(raw + "10:02\t乙\t😂😂\n10:03\t甲\t[貼圖]\n"), year:"2026", nick:{甲:"A", 乙:"B"}, secrets:[], topics:[{name:"x", kind:"貼圖"}, {name:"y", kind:"表情符號"}]});
  assert.deepEqual(more.find(c => c.title === "誰是貼圖王？").rows, [["B", 2], ["A", 1]]);
  assert.deepEqual(more.find(c => c.title === "誰是表情符號王？").rows, [["❤️ A", 6], ["😂 B", 2]]);
  assert.deepEqual(C.findHard("0912\u200D345\u200D678".replace(/\u200D/g, ""), []).length, 1);
  assert.equal(C.mask(C.parse("2026/1/1（四）\n10:00\t甲\t0912\u200D345\u200D678\n")[0].text, []), "■■■■■■");
});
test("可勾選的主題：每一張的數字都對，資料不足時略過", () => {
  const raw = ["2025/12/31（三）", "10:00\t甲\t哈哈哈", "", "2026/1/1（四）", "02:00\t乙\t還沒睡", "09:00\t甲\t早安啊", "09:01\t乙\t早安", "", "2026/1/2（五）", "03:00\t甲\t晚安", "10:00\t乙\t早安哈哈哈哈", "10:01\t甲\t可愛你", "10:02\t甲\t愛你 謝謝", "", "2026/1/3（六）", "10:00\t乙\t下班 加油", ...Array(5).fill("11:00\t甲\t好的呀"), ...Array(5).fill("11:00\t乙\t收到"), ...Array(5).fill("11:00\t甲\t在路上"), ...Array(6).fill("11:00\t甲\t0912345678")].join("\n") + "\n";
  const make = (extras, opt, text = raw) => Object.fromEntries(C.buildCards({msgs:C.parse(text), year:"2026", nick:{甲:"A", 乙:"B"}, secrets:[], extras, opt}).filter(c => c.id).map(c => [c.id, c]));
  const c = make(Object.keys(C.EXTRAS), {duel:["早安", "晚安"], trip:{from:"2026-01-01", to:"2026-01-02", name:"旅行"}, persona:{乙:"電話 0912345678"}});
  assert.deepEqual(c.first.rows, [["B", 2], ["A", 1]]);  // 1/1 凌晨算前一年，1/2 凌晨算 1/1
  assert.deepEqual(c.five.rows.map(r => r[1]), [3, 1, 0, 0, 1]);
  assert.deepEqual(c.kind.rows.map(r => r[1]), [1, 0, 1, 1]);  // 「可愛你」不算
  assert.deepEqual(c.laugh.rows, [["2025 年 A", 3], ["2026 年 B", 4]]); assert.match(c.laugh.lines[1], /A把冠軍交給了B/);
  assert.deepEqual(c.duel.rows, [["早安", 3], ["晚安", 1]]); assert.match(c.duel.lines[0], /「早安」勝出，多了 \*\*2\*\* 則/);
  assert.deepEqual(c.trip.rows, [["旅行", 4], ["平常", 22]]); assert.equal(c.trip.title, "那幾天特別安靜");
  assert.deepEqual(c.catch.rows.map(r => r[0]).sort(), ["在路上", "好的呀", "收到"].sort());  // 電話不會變成口頭禪
  assert.equal(c.chars.rows[0][0], "A"); assert.match(c.persona.rows.find(r => r[0] === "B")[1], /^電話 ■+。/);
  assert.equal(c.filler, undefined);
  assert.deepEqual(make(Object.keys(C.EXTRAS), {}, "2026/1/1（四）\n10:00\t甲\t嗨\n"), {});
  assert.match(make(["duel"], {duel:["下班", "晚安"]}).duel.lines[0], /平手/);
});
test("很長的訊息不會卡住", () => { const t = performance.now(); for (const x of ["a", "a.", "1 ", "中", "a1-"]) C.mask(x.repeat(20000), ["王小明"]); assert.ok(performance.now() - t < 3000); });

const guard = (mode, input, dir = process.cwd()) => spawnSync("sh", [path.resolve(".claude/guard.sh"), mode], {input:JSON.stringify(input), env:{...process.env, CLAUDE_PROJECT_DIR:dir}}).status;
test("Claude Code 防護", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "guard-")), hidden = path.join(dir, "notes.md");
  fs.writeFileSync(hidden, "2026/1/1（四）\n10:00\t甲\t早\n");
  try {
    assert.equal(guard("prompt", {prompt:"10:00\t甲\t早\n10:01\t乙\t早\n10:02\t甲\t好"}), 2);
    assert.equal(guard("prompt", {prompt:"上午 10:00 甲 早\n上午 10:01 乙 早\n下午 1:02 甲 好"}), 2);
    assert.equal(guard("prompt", {prompt:"[LINE] 與甲的聊天記錄"}), 2);
    assert.equal(guard("prompt", {prompt:"看 @chat.txt"}), 2);
    assert.equal(guard("prompt", {prompt:"請帶我製作年度回顧，10:00 前完成"}), 0);
    assert.equal(guard("tool", {tool_name:"Read", tool_input:{file_path:hidden}}), 2);
    assert.equal(guard("tool", {tool_name:"Bash", tool_input:{command:"cat ~/Downloads/*"}}), 2);
    for (const command of ["head chat.txt", "cat chat.TXT", "cd ~/Downloads && cat *", "ls ~/Downloads", "grep -r x ~/Desktop", "cat ~/下載/*", "ls ~/桌面"]) assert.equal(guard("tool", {tool_name:"Bash", tool_input:{command}}), 2, command);
    for (const command of ["grep -n 下載 app.js", 'grep -n "下載回顧" app.js']) assert.equal(guard("tool", {tool_name:"Bash", tool_input:{command}}), 0, command);
    for (const prompt of ["> 10:00 甲 早\n> 10:01 乙 早", "  10:00 甲 早\n  10:01 乙 早", "[10:00] 甲: 早\n[10:01] 乙: 早", '看 @"我的 聊天.txt"']) assert.equal(guard("prompt", {prompt}), 2, prompt);
    assert.equal(guard("tool", {tool_name:"Read", tool_input:{file_path:path.resolve("app.js")}}), 0);
    assert.equal(guard("tool", {tool_name:"Bash", tool_input:{command:"node --test"}}), 0);
    assert.equal(guard("prompt", {prompt:"2026/2/13（週五）\n10:00 甲 早"}), 2);
    assert.equal(guard("tool", {tool_name:"Grep", tool_input:{pattern:"x", path:hidden}}), 2);
    assert.equal(guard("tool", {tool_name:"Bash", tool_input:{command:"cat *"}}, dir), 2);  // 專案資料夾裡有聊天紀錄
    const dl = path.join(dir, "Downloads", "app"); fs.mkdirSync(dl, {recursive:true});
    assert.equal(guard("tool", {cwd:dl, tool_name:"Read", tool_input:{file_path:path.join(dl, "app.js")}}, dl), 0);
  } finally { fs.rmSync(dir, {recursive:true}); }
});

test("git 防護：聊天紀錄與成品不能 commit", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-")), git = (...a) => spawnSync("git", ["-c", "commit.gpgsign=false", "-c", "user.name=t", "-c", "user.email=t@example.com", ...a], {cwd:dir, encoding:"utf8"});
  try {
    git("init", "-q"); git("config", "core.hooksPath", path.resolve(".githooks"));
    fs.copyFileSync(".gitignore", path.join(dir, ".gitignore")); fs.copyFileSync("core.js", path.join(dir, "core.js"));
    fs.writeFileSync(path.join(dir, "chat.txt"), "x"); git("add", ".");
    assert.equal(git("diff", "--cached", "--name-only").stdout, ".gitignore\ncore.js\n");
    assert.equal(git("commit", "-qm", "ok").status, 0);
    for (const [name, text] of [["chat.txt", "x"], ["a.md", "10:00\t甲\t早\n"], ["b.md", "\uFEFF[LINE] 與甲的聊天記錄\n"], ["c.md", "10:00 甲 早安\n10:01 乙 早安\n"], ["d.md", "<li>10:00\t甲\t早\n"], ["r.html", '<script id="recap-' + 'data">{"title"']]) {
      fs.writeFileSync(path.join(dir, name), text); git("add", "-f", name);
      assert.equal(git("commit", "-qm", "bad").status, 1, name);
      git("rm", "-q", "--cached", name);
    }
  } finally { fs.rmSync(dir, {recursive:true}); }
});
test("有不明成員時，片尾的固定文字不會擋住下載", () => {
  const msgs = C.parse("2026/1/1（四）\n" + "10:00\t甲\t早安\n10:01\t乙\t早安\n10:02\t不明\t早安\n".repeat(20));
  const cards = C.buildCards({msgs, year:"2026", nick:{甲:"A", 乙:"B"}, secrets:[], extras:Object.keys(C.EXTRAS)});
  assert.match(JSON.stringify(cards), /不明成員/); assert.deepEqual(C.audit(cards, []), []);
});
test("常用詞：長詞與裡面的短詞都留下，次數和回顧卡片一致", () => {
  const filler = [..."天地山水花鳥風月雲雨春夏秋冬東西南北"], rows = [];
  for (let i = 0; i < 100; i++) rows.push("我愛你", `珍珠奶茶${filler[i % 18]}`, `${filler[i % 18]}，${filler[i * 7 % 18]}，我，你，我，你`);
  for (let i = 0; i < 50; i++) rows.push("愛你", "奶茶");
  const msgs = C.parse("2026/1/1（四）\n" + rows.map(t => `10:00\t甲\t${t}\n`).join("")), got = C.words(msgs, []), o = Object.fromEntries(got);
  assert.equal(o["我愛你"], 100); assert.equal(o["愛你"], 150); assert.equal(o["珍珠奶茶"], 100); assert.equal(o["奶茶"], 150); assert.ok(!("我愛" in o));
  const card = C.buildCards({msgs, year:"2026", nick:{甲:"A"}, secrets:[], words:["我愛你", "愛你"]}).find(c => c.title === "你們的常用詞");
  assert.deepEqual(card.rows, [["愛你", 150], ["我愛你", 100]]);
  assert.ok(!C.words(msgs, ["愛你"]).some(([w]) => w.includes("愛你")));
});
test("常用詞分頁、比例與變多的詞", () => {
  const list = Array.from({length:4000}, (_, i) => ["詞" + i, 4000 - i]);
  assert.deepEqual([1, 5, 10].map(p => C.topShare(list, p).length), [60, 200, 400]); assert.equal(C.topShare(list.slice(0, 9), 5).length, 9);
  const names = Array.from({length:20}, (_, i) => String.fromCharCode(0x4e00 + i * 7) + "詞"), msgs = C.parse("2026/1/1（四）\n" + names.map((w, i) => `10:00\t甲\t${w}\n`.repeat(i + 1)).join(""));
  const pages = k => C.buildCards({msgs, year:"2026", nick:{甲:"A"}, secrets:[], words:names.slice(0, k)}).filter(c => c.title.startsWith("你們的常用詞"));
  assert.deepEqual([0, 1, 6, 7, 13, 18, 20].map(k => pages(k).map(c => c.rows.length)), [[], [1], [6], [4, 3], [5, 5, 3], [6, 6, 6], [6, 6, 6]]);
  assert.equal(pages(6)[0].title, "你們的常用詞"); assert.deepEqual(pages(18).map(c => c.title.slice(-3)), ["（一）", "（二）", "（三）"]);
  assert.ok(pages(18).every(c => c.max === 18)); assert.equal(pages(18)[2].rows.at(-1)[1], 1);
  const old = "2025/1/1（三）\n" + "10:00\t甲\t今天TEA 吃飯\n".repeat(210) + "\n2026/1/1（四）\n" + "10:00\t甲\t露營露營ＴＥＡ\n".repeat(20);
  const r = C.rising([["露營", 40], ["TEA", 20]], C.parse(old), "2026"); assert.deepEqual(r.map(x => x.slice(0, 3)), [["露營", 20, 0]]);
});

test("星期在前、年份在後的日期列也看得懂，月和日的順序用星期判斷", () => {
  const file = days => "[LINE] 與範例小安的聊天\r\n儲存日期：01/01/2027 09:00\r\n" + days.map(d => `\r\n${d}\r\n21:05\t範例小安\t晚安\r\n21:06\t範例小北\t[貼圖]\r\n`).join("");
  const days = text => [...new Set(C.parse(text).map(m => m.day))];
  assert.deepEqual(days(file(["五, 05/01/2026", "四, 12/31/2026"])), ["2026-05-01", "2026-12-31"]);
  assert.deepEqual(days(file(["五, 01/05/2026", "四, 31/12/2026"])), ["2026-05-01", "2026-12-31"]);
  assert.deepEqual(days(file(["週五, 5/1/2026"])), ["2026-05-01"]);
  // 訊息裡的日期、星期不符的日期都不是日期列
  const msgs = C.parse(file(["五, 05/01/2026"]) + "21:07\t範例小安\t要約哪天\r\n六, 05/02/2026\r\n21:08\t範例小北\t好\r\n\r\n一, 05/05/2026\r\n21:09\t範例小安\t嗯\r\n");
  assert.deepEqual([...new Set(msgs.map(m => m.day))], ["2026-05-01"]);
  assert.equal(msgs.length, 5);
});

test("不同語言與地區的日期、時間寫法，讀出來都一樣", () => {
  const read = (date, time = "21:05") => { const m = C.parse(`[LINE] x\r\n\r\n${date}\r\n${time}\t甲\t晚安\r\n`)[0]; return m && `${m.day} ${m.time}`; };
  for (const d of ["2026/12/29（週二）", "2026/12/29(二)", "2026.12.29 星期二", "2026年12月29日 星期二", "2026年12月29日(火)", "2026/12/29周二", "2026.12.29 火曜日", "2026.12.29 Tuesday", "2026-12-29 (Tue)", "Tue, 2026-12-29", "民國115/12/29（週二）", "二, 12/29/2026", "週二, 29/12/2026", "29/12/2026（週二）", "Tue, 12/29/2026", "Tuesday, 29/12/2026", "Tue, 29.12.2026"]) assert.equal(read(d), "2026-12-29 21:05", d);
  for (const d of ["2026/12/29", "2026年12月27日", "2026/12/29（週三）", "Wed, 12/29/2026", "二, 13/29/2026", "二, 12/29/26", "12/29（二）"]) assert.equal(read(d), undefined, d);
  for (const [t, want] of [["下午9:05", "21:05"], ["晚上 9:05", "21:05"], ["9:05 PM", "21:05"], ["9:05\u202FPM", "21:05"], ["9:05pm", "21:05"], ["PM 9:05", "21:05"], ["9:05 p.m.", "21:05"], ["午後9:05", "21:05"], ["上午12:05", "00:05"], ["凌晨12:05", "00:05"], ["12:05 AM", "00:05"], ["12:05 PM", "12:05"], ["中午12:05", "12:05"], ["中午11:05", "11:05"], ["中午1:05", "13:05"], ["9:05", "09:05"]]) assert.equal(read("2026/12/29（週二）", t), "2026-12-29 " + want, t);
});
test("英文與日文介面的標記、系統訊息與多行訊息", () => {
  const kinds = raw => C.parse("[LINE] x\r\n\r\nTue, 12/29/2026\r\n" + raw).map(m => [m.kind, m.text]);
  assert.deepEqual(kinds("9:01 PM\tA\t[Sticker]\r\n9:01 PM\tA\t[Photo]\r\n9:01 PM\tA\t[Voice message]\r\n9:01 PM\tA\t[スタンプ]\r\n").map(x => x.join()), ["media,[貼圖]", "media,[照片]", "media,[語音訊息]", "media,[貼圖]"]);
  assert.deepEqual(kinds("9:01 PM\tA\t☎ Call time 3:21\r\n9:02 PM\tA\t☎ Missed call\r\n9:03 PM\tA unsent a message.\r\n9:04 PM\tB joined the chat.\r\n9:05 PM\tA\t好\r\n").map(x => x[0]), ["system", "system", "system", "system", "text"]);
  assert.deepEqual(kinds('9:01 PM\tA\t"第一行\r\n他說""好"""\r\n9:02 PM\tA\t"單行"\r\n').map(x => x[1]), ['第一行\n他說"好"', '"單行"']);
  assert.deepEqual(kinds('9:01 PM\tA\t"第一行\r\n第二行"\r\n9:02 PM\tA\t沒有\r\n引號\r\n').map(x => x[1]), ['"第一行\n第二行"', "沒有\n引號"]);  // 使用者自己打的引號要留著
});
