// 操作介面。聊天內容只放在記憶體，使用者勾選「記住進度」時才交給 keep.js 儲存；顯示時一律用 textContent，不用 innerHTML。
// 四個畫面：start 選檔案、board 全部的頁、review 逐頁檢查、save 下載。使用者填的內容都放在 D
"use strict";
const $ = id => document.getElementById(id);
// 關掉自動填寫，瀏覽器才不會把填過的字記在硬碟裡
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); if ("autocomplete" in e) e.autocomplete = "off"; e.append(...kids.flat().filter(x => x || x === 0)); return e; };
const on = (e, type, fn) => { e.addEventListener(type, fn); return e; };
const btn = (text, cls, fn, more = {}) => on(el("button", {type:"button", className:"btn " + cls, ...more}, text), "click", fn);
const field = (label, input, hint) => el("label", {}, label, hint && el("small", {textContent:hint}), input);
const input = (value, fn, more = {}) => on(el("input", {type:"text", ...more, value}), "input", e => fn(e.target.value));
const check = (label, checked, fn, more = {}, ...hint) => el("label", {className:"check"}, on(el("input", {type:"checkbox", checked, ...more}), "change", e => fn(e.target.checked, e.target)), el("span", {}, label, ...hint));
const pick = (options, value, fn, ariaLabel) => { const s = el("select", {ariaLabel}, options.map(([v, t]) => el("option", {value:v, textContent:t}))); s.value = value; return on(s, "change", () => fn(s.value)); };
const small = text => el("small", {textContent:text}), tell = (text, more = {}) => el("p", {className:"tell", textContent:text, ...more});
const note = (title, ...text) => el("p", {className:"oops"}, el("b", {textContent:title}), ...text);
const b64 = buf => { let s = ""; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); };
const json = x => JSON.stringify(x).replace(/</g, "\\u003c");
const BOOT = `(${boot})();`.replace(/\r\n?/g, "\n");  // 瀏覽器會把換行統一成 LF，雜湊要用同樣的內容
const TITLE = "我們的年度回顧";
const FILM = [filmSound, filmFile, film].join("\n").replace(/\r\n?/g, "\n");  // 只放進製作影片的 iframe
let D = null, msgs = [], people = [], vocab = [], up = [], pages = [], hash = "", filmHash = "", canFilm = "", version = 0, view = "start", sheet = null, gone = null, full = "", timer = 0, stale = false;
const files = [];  // 每次下載的密碼都留著，空字串代表沒有密碼

/* ---------- 水泥牆。安全規則不允許載入圖片檔，所以自己畫 ---------- */
(async () => {
  const tile = await createImageBitmap(new Blob([Uint8Array.from(atob(WALL), c => c.charCodeAt(0))], {type:"image/webp"})), wall = $("wall"), ctx = wall.getContext("2d");
  new ResizeObserver(() => { const {clientWidth:w, offsetHeight:h} = document.body; if (wall.width === w && wall.height === h) return; wall.width = w; wall.height = h; ctx.fillStyle = ctx.createPattern(tile, "repeat"); ctx.fillRect(0, 0, w, h); }).observe(document.body);
})().catch(() => {});  // 畫不出來時，留下灰色底

/* 音樂檔很大，所以在背景載入，不擋住操作。要在下面的安全規則加上之前開始載入。載入失敗時，回顧仍可播放，只是沒有音樂 */
const music = new Promise(ok => document.head.append(el("script", {src:"music.js", onload:() => ok(true), onerror:() => ok(false)})));

/* 成品和製作影片的程式固定不變，所以只允許這兩段執行。這條規則加上後，本頁也不能再執行其他內嵌程式 */
(async () => {
  if (!globalThis.crypto?.subtle) { $("err").replaceChildren(note("這個瀏覽器太舊了", "請改用新版的 Chrome、Safari、Edge 或 Firefox 打開這個網頁。")); $("pick").hidden = true; return; }
  [hash, filmHash] = (await Promise.all([BOOT, FILM].map(x => crypto.subtle.digest("SHA-256", new TextEncoder().encode(x))))).map(b64);
  document.head.append(el("meta", {httpEquiv:"Content-Security-Policy", content:`script-src 'sha256-${hash}' 'sha256-${filmHash}'`}));
  $("choose").disabled = $("demo").disabled = false;
  const m = parse(sample()), who = [...new Set(real(m).map(x => x.who))], c = buildCards({msgs:m, year:"2026", nick:Object.fromEntries(who.map((w, i) => [w, ["安安", "阿北", "晴晴"][i]])), secrets:nameTokens(who)});
  const shot = (style, card) => print({style, title:TITLE, year:"2026", cards:card ? [card] : [], shot:card ? 1 : 0});
  $("photos").append(shot("cozy", c.find(x => x.key === "who")), shot("tale"), shot("scrap", c.find(x => x.key === "hours")));
})();

/* ---------- 成品頁面 ---------- */
// 縮圖就是真正的成品頁面，只是停在完成的樣子
function print(data) {
  const f = el("iframe", {loading:"lazy", tabIndex:-1, inert:true, sandbox:"allow-scripts", title:""});
  on(f, "load", () => f.classList.add("on")); f.srcdoc = page(data, []);
  return el("span", {className:"print", ariaHidden:"true"}, f);
}
const bare = ({key, ...c}) => c;  // key 只有製作頁用得到
const shotOf = (p, style = D.style) => ({style, title:recapTitle(), year:D.year, cards:p.card ? [bare(p.card)] : [], shot:p.card ? 1 : 0});
function page(data, songs = [], making = false) {  // making：製作影片用的頁面，不會下載
  return `<!doctype html><html lang="zh-Hant-TW" translate="no" spellcheck="false"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'${making ? ` 'sha256-${filmHash}'; img-src data:` : ""}; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${TITLE}</title><style>${PLAYER_CSS}${STYLE_CSS}</style></head><body>${PLAYER_BODY}<script type="application/json" id="recap-data">${json(data)}</script><script type="application/json" id="songs">${json(songs)}</script>${making ? `<script>${FILM}</script>` : ""}<script>${BOOT}</script></body></html>`;
}
const strings = v => typeof v === "string" ? [v.replace(/\*\*/g, "")] : typeof v === "number" ? [fmt(v)] : Array.isArray(v) ? [v.map(x => strings(x).join(" ")).join(typeof v[0] === "object" ? "\n" : " ")] : [];
const describe = c => [c.title, ...(c.hero ? [c.hero] : []), ...c.lines.flatMap(strings), ...strings(c.rows || []), ...(c.msgs || []).map(([t, w, x]) => `${t} ${w}：${x}`), ...(c.hours ? ["每個小時的訊息數"] : []), ...(c.days ? ["每一天的訊息數"] : [])].filter(Boolean).join("\n");
const textOf = p => p.card ? describe(p.card) : `${recapTitle()}\n${D.year}`;
const recapTitle = () => mask(D.title.trim() || TITLE, secrets());

/* ---------- 讀檔 ---------- */
async function load(read, demo) {
  $("err").replaceChildren(); $("pick").hidden = true; $("busy").hidden = false;
  await new Promise(ok => setTimeout(ok, 50));  // 先讓「正在讀取」顯示出來
  try {
    const next = parse(await read()), list = real(next);
    if (list.length < 20) { $("err").replaceChildren(note("看不懂這個檔案", "請選手機版 LINE 匯出的 .txt 檔。取得方法寫在下面。")); $("how").open = true; return; }
    msgs = next; people = [...new Set(list.map(m => m.who))];
    const year = list.at(-1).day.slice(0, 4);
    D = {year, title:TITLE, names:Object.fromEntries(people.map((w, i) => [w, demo ? ["安安", "阿北", "晴晴"][i] : ""])), showNames:false, hide:"", share:"1", words:null, order:null, topics:[], extras:["first", "chars", "filler", "catch", "five", "kind", "laugh"], duel:["", ""], trip:["", "", ""], persona:{}, events:demo ? [{date:`${year}-05-01`, text:"第一次一起露營"}] : [], scenes:[], closing:"", style:Object.keys(STYLES)[0], removed:new Set(), ok:new Set(), agreed:false, plain:false, saved:false, first:files.length, demo:!!demo};
    chatId = crypto.randomUUID?.() || String(Math.random()); said = ""; learn();
    // 先放進一個最特別的詞和貼圖，使用者可以再改
    const top = up[0] || vocab[0], sticker = hintSpecial(yearMsgs()).find(x => x[0] === "貼圖");
    if (top) addTopic(`聊不完的「${top[0]}」`, top[0]);
    if (sticker) addTopic(sticker[3], "", "貼圖");
    if (demo) { const day = hintDays(yearMsgs())[0][0]; D.scenes = [{day, ids:real(msgs).filter(m => m.day === day).slice(0, 4).map(m => m.id)}]; }
    gone = null; version++; $("board").replaceChildren(); build(); go("board");
  } catch (e) { console.error("讀檔失敗", e.name); $("err").replaceChildren(note("讀不到這個檔案", "請重新匯出，再試一次。")); }  // 錯誤訊息可能帶有內容，只印類型
  finally { $("busy").hidden = true; $("pick").hidden = false; }
}
on($("choose"), "click", () => $("file").click());
on($("file"), "change", e => { const f = e.target.files[0]; if (f) load(async () => { const t = await f.text(); $("file").value = ""; return t; }); });
on($("demo"), "click", () => load(async () => sample(), true));
on($("resume"), "click", () => go("board"));

/* ---------- 記住進度。不勾選就完全不存 ---------- */
let keep = false, kept = 0, chatId = "", said = "", saving = 0, line = Promise.resolve();  // kept：上次存好的時間
function store() { if (!keep || !D || D.demo) return; clearTimeout(saving); saving = setTimeout(storeNow, 400); }
function storeNow() {
  clearTimeout(saving); saving = 0;
  line = line.then(async () => {
    if (!keep || !D || D.demo) return;
    const at = Date.now(), first = !kept;
    await writeKept(() => ({id:chatId, chat:msgs, work:{at, D:{...D, agreed:false, plain:false, saved:false}}}));
    kept = at; if (first) { said = ""; drawKeep(); }
  }).catch(e => { console.error("存不了進度", e?.name); keep = false; said = "這個瀏覽器存不了進度。關掉網頁後內容會消失，請一次做完。"; drawKeep(); });
}
on(document, "visibilitychange", () => { if (document.hidden) storeNow(); });
function remember() { keep = true; said = ""; storeNow(); drawKeep(); }
function forget(text = "已清除本機紀錄。") {
  keep = false; clearTimeout(saving); saving = 0; drawKeep();
  return line = line.then(dropKept).then(() => { kept = 0; said = text; }, () => { said = "清除失敗。請到瀏覽器的設定，清除這個網站的資料。"; }).then(drawKeep);
}
async function comeBack() {
  $("err").replaceChildren(); $("busy").hidden = false; $("pick").hidden = $("keep").hidden = true;
  try {
    await line; const [work, chat, id] = await readKept("work", "chat", "id");
    msgs = chat; people = [...new Set(real(msgs).map(m => m.who))]; D = {...work.D, first:files.length}; chatId = id; uid = Math.max(0, ...D.topics.map(t => t.uid)); said = "";
    gone = null; version++; $("board").replaceChildren(); learn(); build(); go("board");
  } catch (e) { console.error("讀不到進度", e?.name); D = null; $("err").replaceChildren(note("接不回上次的進度", "請重新選擇聊天紀錄。")); }
  finally { $("busy").hidden = true; $("pick").hidden = $("keep").hidden = false; }
}
const clearBtn = ask => { const b = btn("清除本機紀錄", "text", () => { if (ask && !b.sure) { b.sure = true; b.textContent = "確定清除？再按一次"; } else forget(); }); return b; };
// 說明隨著勾選改變。首頁與全部的頁共用
function drawKeep() {
  $("safe").replaceChildren(el("b", {textContent:"聊天紀錄只留在這台裝置"}), keep ? "你選擇了記住進度，所以聊天紀錄會存在這個瀏覽器裡，隨時可以清除。本網頁不會將聊天內容傳送至外部伺服器或網站，也不會把聊天紀錄送給任何 AI 工具。" : "本網頁不會儲存或將聊天內容傳送至外部伺服器或網站，也不會把聊天紀錄送給任何 AI 工具，你的聊天紀錄只會留在本裝置。");
  if ($("tip")) $("tip").textContent = `點一頁就能修改或拿掉，按住不放可以拖曳順序。${keep && !D.demo ? "進度會自動存在這個瀏覽器裡。" : "關掉網頁後內容會消失，請一次做完。"}`;
  if (!canKeep) return;
  const day = t => new Date(t).toLocaleDateString("zh-TW", {month:"long", day:"numeric"});
  for (const root of document.querySelectorAll(".keep")) {
    const focus = root.contains(document.activeElement), home = root.id === "keep", status = el("p", {role:"status", textContent:said});
    if (home && kept && (!D || D.demo)) root.replaceChildren(el("div", {className:"kept"}, el("b", {textContent:"上次的進度還在"}), small(`${day(kept)}存在這個瀏覽器裡，${day(kept + KEEP_DAYS * 864e5)}後失效。選擇新的聊天紀錄，會取代這份進度。`), btn("接續上次的進度", "", comeBack), clearBtn(true)), status);
    else if (!home && D?.demo) root.replaceChildren();
    else root.replaceChildren(check(`在這台裝置記住進度 ${KEEP_DAYS / 7} 週`, keep, v => v ? remember() : forget(kept ? undefined : ""), {}, small(keep ? `聊天紀錄和進度會存在這個瀏覽器裡，最後一次使用後 ${KEEP_DAYS / 7} 週失效。使用這個瀏覽器的人都看得到，做完後請清除。` : "現在不會儲存，關掉網頁後內容就會消失。共用的裝置請不要勾選。")), ...(kept ? [clearBtn()] : []), status);
    if (focus) root.querySelector("input,button")?.focus();
  }
}
drawKeep();
if (canKeep) readKept("work").then(([work]) => {
  if (!work) return;
  if (Date.now() - work.at > KEEP_DAYS * 864e5) return forget(`上次的進度超過 ${KEEP_DAYS / 7} 週，已經清除。`);
  kept = work.at; keep = true; drawKeep();
}).catch(() => {});

/* ---------- 名字、遮字與常用詞 ---------- */
const yearMsgs = () => inYear(real(msgs), D.year);
// 沒填暱稱時用的名字
const fallback = (who, i) => isUnknown(who) ? "對方" : D.showNames && [...who.trim()].slice(0, 12).join("") || `成員${i + 1}`;
const nick = () => Object.fromEntries(people.map((who, i) => [who, D.names[who].trim() || fallback(who, i)]));
function secrets() {
  const used = Object.values(nick()), words = D.hide.split(/[\s,，、]+/).filter(Boolean);
  // 使用者自己取的暱稱可以出現；其餘真名片段與指定的字都要遮。勾選顯示名字時，只遮指定的字
  return [...nameTokens(people.filter(who => !D.showNames && !isUnknown(who))).filter(t => !used.some(u => u.includes(t))), ...nameTokens(words), ...words];
}
// 年份、名字或要遮的字改變後，重新找常用詞
function learn() {
  stale = false;
  vocab = words(yearMsgs(), secrets()); up = rising(topShare(vocab, 10), real(msgs), D.year);
  const has = new Set(vocab.map(x => x[0])); const old = D.words, keep = old?.filter(w => has.has(w));
  D.words = keep?.length || old?.length === 0 ? keep : vocab.slice(0, 6).map(x => x[0]);  // 使用者自己清空時，不要再加回來
}
function nameNotes() {
  const names = Object.values(nick()), out = [];
  if (D.showNames) out.push("你選擇了顯示名字，LINE 名稱會出現在回顧裡。");
  else if (Object.entries(nick()).some(([who, n]) => who.trim() === n)) out.push("有暱稱和 LINE 顯示名稱相同。如果那是真名，請改掉。");
  if (new Set(names).size < names.length) out.push("有人的暱稱相同，他們的統計會合在一起。");
  if (!D.showNames && people.some(who => who.trim().length === 1)) out.push("有顯示名稱只有一個字，程式無法自動遮住，請特別留意對話內容。");
  return out;
}

/* ---------- 產生頁面 ---------- */
const tripOk = () => D.trip[0] && D.trip[0] <= D.trip[1] && D.trip.slice(0, 2).every(d => d.startsWith(D.year));
const duelOk = () => { const [a, b] = D.duel.map(x => x.trim()); return a && b && a !== b; };
const termsOf = t => splitTerms(t.terms), hits = t => t.kind ? SPECIAL[t.kind][0](yearMsgs()).length : mention(yearMsgs(), termsOf(t)).length;
const events = () => D.events.filter(e => e.date.startsWith(D.year));
const live = () => pages.filter(p => !D.removed.has(p.id));
const signOf = p => JSON.stringify([p.title, p.card ? bare(p.card) : [textOf(p), nameNotes()]]);  // 內容有變，這一頁就要重新檢查
const todo = () => live().filter(p => !D.ok.has(signOf(p)));
function build() {
  clearTimeout(timer); timer = 0;
  const cards = buildCards({msgs, year:D.year, nick:nick(), secrets:secrets(), words:D.words, topics:D.topics.map(t => t.kind ? {name:t.name.trim() || t.kind, kind:t.kind, story:t.note.trim()} : {name:t.name.trim() || termsOf(t)[0], terms:termsOf(t), story:t.note.trim()}), extras:D.extras, opt:{duel:duelOk() ? D.duel : [], trip:tripOk() ? {from:D.trip[0], to:D.trip[1], name:D.trip[2].trim()} : {}, persona:D.persona}, events:events().map(e => [e.date, e.text]), scenes:D.scenes.map(s => s.ids), closing:D.closing.trim()});
  pages = arrange([{id:"cover", kind:"cover", title:"封面"}, ...cards.map(card => {
    const [, name, n] = /^([a-z]+)(\d*)$/.exec(card.key || "extra"), title = {total:"一年的訊息數", end:"最後一頁"}[name] || card.title;
    if (card.id) return {id:"x-" + card.id, kind:"extras", title, card};
    if (name === "topic" || name === "king") return {id:name + D.topics[n].uid, kind:"topics", title, card};
    if (name === "scene") return {id:"scene" + D.scenes[n].day, kind:"scenes", title, card};
    return {id:card.key, kind:{words:"words", events:"events", end:"end"}[name] || "base", title, card};
  })], D.order);
}
// 內容改過之後，要重新產生、重新確認同意，也恢復成有密碼
function touch() {
  version++; D.agreed = D.plain = D.saved = false;
  clearTimeout(timer); timer = setTimeout(() => { build(); refresh(); }, 250);
}
const flush = () => { if (stale) learn(); else if (!timer) return; build(); refresh(); };
function refresh() { if (view === "board") drawBoard(); if (view === "review") drawReview(); sheet?.preview?.(); refocus(); store(); }
// 重畫後，剛才按的按鈕可能已經不在。把焦點放回畫面上，鍵盤使用者才不用從頭開始
function refocus() { if (!sheet && document.activeElement === document.body) ($(view).querySelector(".toast .btn") || $(view).querySelector("h1"))?.focus({preventScroll:true}); }
const drop = p => { D.removed.add(p.id); gone = p; full = ""; version++; D.agreed = D.plain = D.saved = false; refresh(); };
const back = id => {
  gone = null;
  const over = (list, name, max) => list.some(x => name(x) === id) && list.filter(x => !D.removed.has(name(x))).length >= max;
  full = over(D.scenes, x => "scene" + x.day, 3) ? "對話片段最多 3 段，先拿掉一段才能放回來。" : over(D.topics, x => "topic" + x.uid, 12) ? "專屬主題最多 12 個，先拿掉一個才能放回來。" : "";
  if (full) return refresh();
  D.removed.delete(id); version++; D.agreed = D.plain = D.saved = false; refresh();
};
const toast = () => full ? el("p", {className:"toast", role:"status", textContent:full}) : gone && el("p", {className:"toast", role:"status"}, `已拿掉「${gone.title}」`, btn("放回來", "text", () => back(gone.id)));

/* ---------- 換畫面。返回鍵先關視窗，再回上一個畫面 ---------- */
function show(v) {
  view = v; gone = null; full = "";
  for (const id of ["start", "board", "review", "save"]) $(id).hidden = id !== v;
  if (v === "start") $("resume").hidden = !D;
  if (v === "board") drawBoard();
  if (v === "review") { seen = new Set(D.ok); at = 0; all = false; drawReview(); }
  if (v === "save") drawSave();
  drawKeep(); store();
  scrollTo(0, 0); $(v).querySelector("h1")?.focus({preventScroll:true});
}
const go = v => { history.pushState({v}, ""); show(v); };
history.replaceState({v:"start"}, "");
on(window, "popstate", () => { if (sheet) return closeSheet(true); const v = history.state?.v || "start"; if (v !== view) show(v === "start" || D ? v : "start"); });

/* ---------- 全部的頁 ---------- */
const h1 = text => el("h1", {tabIndex:-1, textContent:text});
const tiles = new Map();  // 頁面 id → 縮圖。內容沒變就沿用，不重新載入
function drawBoard() {
  const root = $("board"), list = live(), names = Object.values(nick()).join("、"), none = !D.showNames && !Object.values(D.names).some(x => x.trim());
  if (!root.firstChild) {
    tiles.clear();
    root.append(el("header", {className:"slip"}, el("div", {}, h1(""), el("div", {className:"form"}, on(el("button", {type:"button", id:"who"}), "click", () => openEditor("cover")), on(el("button", {type:"button", id:"look", className:"sty"}), "click", openStyles)))),
      el("main", {className:"table"}, el("p", {id:"tip"}), el("div", {className:"keep"}),
        el("div", {className:"prints2", id:"grid"}, on(el("button", {type:"button", className:"tile addp"}, el("span", {className:"print", ariaHidden:"true", textContent:"＋"}), small("加一頁")), "click", openMenu)), el("p", {className:"sr", role:"status", id:"said"}), el("section", {className:"back", id:"gone"}), el("p", {}, btn("換一份聊天紀錄", "text", () => go("start")))),
      el("div", {className:"dock", id:"dock"}));
    sortable($("grid"));
  }
  root.querySelector("h1").textContent = `回顧做好了，共 ${list.length} 頁`;
  $("who").replaceChildren(small("標題與成員"), el("strong", {textContent:recapTitle()}), el("span", {textContent:none ? `還沒取暱稱，先叫${names}` : names}), el("u", {textContent:none ? "取暱稱" : "修改"}));
  if ($("look").key !== D.style + recapTitle() + D.year) { $("look").key = D.style + recapTitle() + D.year; $("look").replaceChildren(print(shotOf(pages[0])), small("風格"), el("strong", {textContent:STYLES[D.style].name}), el("u", {textContent:"更換"})); }
  const grid = $("grid"), ids = new Set(list.map(p => p.id));
  for (const [id, t] of tiles) if (!ids.has(id)) { t.remove(); tiles.delete(id); }
  list.forEach((p, i) => {  // 移動 iframe 會讓它重新載入，所以只插入新的，不搬動舊的
    let t = tiles.get(p.id); const data = shotOf(p), key = JSON.stringify(data);
    if (!t) { t = on(el("button", {type:"button", className:"tile"}, el("span"), small("")), "click", () => openPage(p.id)); tiles.set(p.id, t); }
    if (t.key !== key) { t.key = key; t.firstChild.replaceWith(print(data)); }
    t.ariaLabel = `修改：${p.title}`; if (!fixed(p)) t.setAttribute("aria-keyshortcuts", ["Left", "Right"].map(x => `Shift+Arrow${x}`).join(" ")); t.lastChild.textContent = p.title;
    if (grid.children[i] !== t) grid.insertBefore(t, grid.children[i]);
  });
  const hidden = pages.filter(p => D.removed.has(p.id));
  $("gone").hidden = !hidden.length;
  $("gone").replaceChildren(el("h2", {textContent:"拿掉的頁"}), el("p", {textContent:"點一下就放回來。"}), el("div", {className:"pool"}, hidden.map(p => on(el("button", {type:"button", className:"chip", textContent:p.title}), "click", () => back(p.id)))));
  $("dock").replaceChildren(...[toast(), btn("播放看看", "alt", openPlayer), btn(todo().length ? "檢查後下載" : "去下載", "", () => go(todo().length ? "review" : "save"))].filter(Boolean));
}

/* ---------- 調整順序。封面固定在最前面，最後一頁固定在最後面 ---------- */
const fixed = p => ["cover", "end"].includes(p.kind);
function movePage(p, to) {  // to：在 live() 裡的新位置
  const next = live().filter(x => x !== p)[to], t = tiles.get(p.id), grid = $("grid");
  pages = pages.filter(x => x !== p); pages.splice(pages.indexOf(next), 0, p); D.order = pages.map(x => x.id);
  if (grid.moveBefore) grid.moveBefore(t, tiles.get(next.id)); else grid.insertBefore(t, tiles.get(next.id));  // moveBefore 不會讓縮圖重新載入
  D.saved = false; version++; refresh();  // 內容不變，不用重新確認
  $("said").textContent = `「${p.title}」移到第 ${to + 1} 頁`;
}
function sortable(grid) {
  let d = null, wait = 0, moved = false;
  const pageOf = e => { const t = e.target.closest(".tile"), p = live().find(x => tiles.get(x.id) === t); return p && !fixed(p) ? p : null; };
  const start = () => {
    clearTimeout(wait); d.all = live().map(p => tiles.get(p.id)); d.slots = d.all.map(t => [t.offsetLeft, t.offsetTop]); d.from = d.to = d.all.indexOf(d.t);
    d.on = true; d.t.setPointerCapture(d.pointer); d.t.classList.add("held"); grid.classList.add("sorting"); requestAnimationFrame(roll);
  };
  const follow = () => {
    const x = d.x + scrollX - d.x0, y = d.y + scrollY - d.y0, far = ([a, b]) => Math.hypot(a - d.slots[d.from][0] - x, b - d.slots[d.from][1] - y);
    d.t.style.translate = `${x}px ${y}px`;
    let to = d.to; for (let i = 1; i < d.slots.length - 1; i++) if (far(d.slots[i]) < far(d.slots[to])) to = i;
    if (to === d.to) return;
    d.to = to;
    d.all.forEach((t, i) => { if (t === d.t) return; const k = i - (i > d.from), n = k + (k >= to); t.style.translate = `${d.slots[n][0] - d.slots[i][0]}px ${d.slots[n][1] - d.slots[i][1]}px`; });
  };
  const roll = () => {  // 拖到畫面上下邊緣時，自動捲動
    if (!d?.on) return;
    const v = d.y < 80 ? -10 : d.y > innerHeight - 130 ? 10 : 0; if (v) { scrollBy(0, v); follow(); }
    requestAnimationFrame(roll);
  };
  const end = keep => {
    clearTimeout(wait); const s = d; d = null; if (!s?.on) return;
    grid.classList.remove("sorting"); s.t.classList.remove("held"); for (const t of s.all) t.style.translate = "";
    moved = true; setTimeout(() => { moved = false; }, 50);  // 放開時的點擊不算「點一頁」
    if (keep && s.to !== s.from) movePage(s.p, s.to);
  };
  on(grid, "pointerdown", e => {
    const p = pageOf(e); if (!p || d || !e.isPrimary || e.button) return;
    d = {p, t:tiles.get(p.id), pointer:e.pointerId, x:e.clientX, y:e.clientY, x0:e.pageX, y0:e.pageY}; wait = setTimeout(start, 350);
  });
  on(window, "pointermove", e => {
    if (e.pointerId !== d?.pointer) return;
    d.x = e.clientX; d.y = e.clientY;
    if (d.on) follow(); else if (Math.hypot(e.pageX - d.x0, e.pageY - d.y0) > 8) e.pointerType === "mouse" ? start() : end();  // 手指還沒按住就移動，是在捲動畫面
  });
  on(window, "pointerup", e => { if (e.pointerId === d?.pointer) end(true); });
  on(window, "pointercancel", e => { if (e.pointerId === d?.pointer) end(false); });
  grid.addEventListener("touchmove", e => { if (d?.on) e.preventDefault(); }, {passive:false});
  on(grid, "contextmenu", e => { if (d) e.preventDefault(); });
  grid.addEventListener("click", e => { if (moved) { e.stopPropagation(); moved = false; } }, true);
  on(grid, "keydown", e => {
    const step = {ArrowLeft:-1, ArrowRight:1}[e.key], p = step && e.shiftKey && pageOf(e); if (!p) return;
    const to = live().indexOf(p) + step; e.preventDefault(); if (to > 0 && to < live().length - 1) { movePage(p, to); tiles.get(p.id).focus(); }
  });
}

/* ---------- 視窗 ---------- */
// make(box) 放進內容。hold 回傳錯誤文字時，按「完成」不會關掉
function openSheet(title, make, {card, className = "", ok = "完成"} = {}) {
  if (sheet) { const old = sheet; sheet = null; old.dlg.close(); old.dlg.remove(); }
  const body = el("div", {className:"body"}), foot = el("div", {className:"foot"}), msg = tell("", {role:"alert", hidden:true}), big = el("div", {className:"big"}), dlg = el("dialog", {className:`sheet ${card ? "has" : ""} ${className}`, ariaLabel:title});
  const s = sheet = {dlg, body, hold:null, extra:el("span")};
  const done = () => { const e = s.hold?.() || ""; msg.textContent = e; msg.hidden = !e; if (!e) closeSheet(); };
  if (card) {
    let key = "";
    s.preview = () => {
      const p = pages.find(x => x.id === card), gone = !p || D.removed.has(card), next = gone ? "" : JSON.stringify(shotOf(p));
      if (gone) s.extra.replaceChildren(); if (gone || next === key) return;
      key = next; big.replaceChildren(print(shotOf(p)));
      s.extra.replaceChildren(["cover", "end"].includes(p.kind) ? "" : btn("拿掉這一頁", "alt", () => { closeSheet(); drop(p); }));
    };
    s.preview();
  }
  dlg.append(...(card ? [big] : []), el("h2", {tabIndex:-1, textContent:title}), body, foot); foot.append(msg, s.extra, s.ok = btn(ok, "", done));
  make(body, s); document.body.append(dlg);
  on(dlg, "close", () => { if (sheet === s) closeSheet(); }); on(dlg, "cancel", e => { e.preventDefault(); done(); }); on(dlg, "click", e => { if (e.target === dlg) done(); });
  if (!history.state?.sheet) history.pushState({v:view, sheet:1}, "");
  dlg.showModal(); dlg.querySelector("h2").focus();
}
function closeSheet(popped) {
  const s = sheet; if (!s) return;
  s.hold?.();  // 填好但沒按「加入」的內容也要留下
  sheet = null; s.dlg.close(); s.dlg.remove(); flush();
  if (!popped && history.state?.sheet) history.back();
}
const TITLES = {cover:"標題與成員", words:"常用詞", topics:"專屬主題", extras:"有趣的統計", events:"重要日子", scenes:"對話片段"};
const EDIT = {cover:editNames, words:editWords, topics:editTopics, extras:editExtras, events:editEvents, scenes:editScenes};
const openEditor = (kind, id) => openSheet(TITLES[kind], (box, s) => EDIT[kind](box, s, id), {card:id});
function openPage(id) {
  const p = pages.find(x => x.id === id); if (!p) return;
  if (EDIT[p.kind]) return openEditor(p.kind, id);
  openSheet(p.title, box => box.append(p.kind === "end" ? field("最後想說的話", input(D.closing, v => { D.closing = v; touch(); }, {maxLength:50, placeholder:"明年，也請多多指教。"})) : el("p", {textContent:"這一頁的數字是從聊天紀錄算出來的，不能修改。不想放的話，可以拿掉。"})), {card:id});
}
function openMenu() {
  const kinds = [["words", "排出你們最常說的詞"], ["topics", "一件你們常聊的事"], ["extras", "誰先開口、年度口頭禪等 10 種"], ["events", "旅行、生日、紀念日"], ["scenes", "挑幾則訊息放進來"]];
  openSheet("要加哪一種？", box => box.append(el("div", {className:"menu"}, kinds.map(([kind, hint]) => {
    const p = pages.find(x => x.kind === kind);
    return on(el("button", {type:"button"}, p ? print(shotOf(p)) : el("span", {className:"print", ariaHidden:"true"}), el("span", {}, el("strong", {textContent:TITLES[kind]}), small(hint))), "click", () => {
      if (kind === "words" || kind === "events") { let n = 0; for (const x of pages) if (x.kind === kind) n += D.removed.delete(x.id); if (n) touch(); }  // 拿掉過的這幾頁，從這裡加回來
      openEditor(kind);
    });
  }))));
}
function openStyles() {
  openSheet("換風格", box => {
    const second = live().find(p => p.id === "years") || live()[1], list = Object.entries(STYLES).map(([id, s]) => on(el("button", {type:"button", ariaPressed:String(id === D.style)}, print(shotOf(pages[0], id)), second && print(shotOf(second, id)), el("span", {textContent:s.name})), "click", e => {
      D.style = id; D.saved = false; version++; list.forEach(b => { b.ariaPressed = String(b === e.currentTarget); }); refresh();  // 只換外觀，內容不變，不用重新確認
    }));
    box.append(el("p", {textContent:"音樂和動畫也會一起換。"}), el("div", {className:"looks"}, list));
    requestAnimationFrame(() => box.querySelector("[aria-pressed=true]").scrollIntoView({block:"center"}));
  });
}
const recap = () => ({style:D.style, title:recapTitle(), year:D.year, cards:live().filter(p => p.card).map(p => bare(p.card))});
async function openPlayer() {
  const f = el("iframe", {id:"frame", title:"播放預覽", sandbox:"allow-scripts"}), dlg = el("dialog", {className:"player", ariaLabel:"播放預覽"}, el("div", {className:"stage"}, f), el("div", {className:"keys"}, btn("關閉", "", () => closeSheet()))), s = sheet = {dlg};
  document.body.append(dlg); on(dlg, "close", () => { if (sheet === s) closeSheet(); });
  history.pushState({v:view, sheet:1}, ""); dlg.showModal();
  const wait = setTimeout(() => f.after(el("p", {className:"wait", role:"status", textContent:"正在載入音樂…"})), 300), data = recap(), songs = await tunes(); clearTimeout(wait);
  dlg.querySelector(".wait")?.remove(); f.srcdoc = page(data, songs);
}
const mute = () => note("這一份沒有背景音樂", "音樂檔沒有載入。想要音樂時，請檢查網路後重新打開網頁再做一次。");
const tunes = async () => await music ? MUSIC[D.style] : [];

/* ---------- 各種內容的編輯畫面 ---------- */
function editNames(box) {
  const notes = el("div", {role:"status"}), rows = people.map((who, i) => input(D.names[who], v => { D.names[who] = v; stale = true; touch(); say(); }, {maxLength:12, ariaLabel:`${who} 的暱稱`}));
  const say = () => { rows.forEach((x, i) => { x.placeholder = fallback(people[i], i); }); notes.replaceChildren(...nameNotes().map(t => tell(t))); };
  const years = [...new Set(real(msgs).map(m => m.day.slice(0, 4)))].reverse();
  box.append(field("回顧的標題", input(D.title, v => { D.title = v; touch(); }, {maxLength:16, placeholder:TITLE, id:"title"})),
    field("要回顧哪一年", Object.assign(pick(years.map(y => [y, `${y} 年`]), D.year, y => { D.year = y; D.scenes = []; D.trip = ["", "", D.trip[2]]; stale = true; touch(); }), {id:"year"})),
    Object.assign(check("沒填暱稱的人，直接顯示 LINE 名稱", D.showNames, v => { D.showNames = v; stale = true; touch(); say(); }, {id:"showNames"}, small("勾選前，請先問過聊天室裡的每個人。")), {className:"check showname"}),
    el("h3", {textContent:"每個人在回顧裡叫什麼？"}), el("p", {}, small("請不要使用真實姓名。")), el("div", {id:"nicks"}, people.map((who, i) => el("label", {className:"line"}, el("span", {textContent:who}), rows[i]))), notes,
    field("還有哪些字要遮住？", on(el("textarea", {rows:2, id:"hide", value:D.hide}), "input", e => { D.hide = e.target.value; stale = true; touch(); }), "例如朋友的名字、公司、學校、常去的地方。用空格或逗號分開。"),
    el("p", {}, small("電話、地址、密碼、證件號碼等常見格式的個資會自動遮住。")));
  say();
}
const SHARES = [1, 3, 5, 10, 20, 50].map(n => [String(n), `最常說的前 ${n}%`]);
// 可以搜尋的詞。搜尋時找全部的詞，不受範圍限制
function wordList(find, keep = []) {
  const top = topShare(vocab, +D.share), seen = new Set(top.map(x => x[0])), q = find.trim().toLowerCase();
  return q ? vocab.filter(([w]) => w.toLowerCase().includes(q)) : [...top, ...vocab.filter(([w]) => keep.includes(w) && !seen.has(w))];
}
const chip = (w, n, fn) => on(el("button", {type:"button", className:"chip", value:w}, w, n != null && small(fmt(n))), "click", fn);
function editWords(box) {
  const count = el("p", {role:"status"}), pool = el("div", {className:"pool", id:"words"}); let find = "", len = "";
  const mark = () => { const full = D.words.length >= 18; count.textContent = `已選 ${D.words.length} 個，最多 18 個。每 6 個詞會排成一頁。`; for (const b of pool.querySelectorAll("button")) { const on = D.words.includes(b.value); b.ariaPressed = String(on); b.disabled = full && !on; } };
  const fill = () => {
    const list = wordList(find, D.words).filter(([w]) => !len || ([...w].length > 2) === (len === "3"));
    pool.replaceChildren(...list.map(([w, n]) => chip(w, n, () => { D.words = D.words.includes(w) ? D.words.filter(x => x !== w) : [...D.words, w]; for (const id of ["words0", "words1", "words2"]) D.removed.delete(id); mark(); touch(); })), ...(list.length ? [] : [el("p", {textContent:find.trim() ? `找不到「${find.trim()}」。可以在「專屬主題」自己寫。` : "沒有符合的詞。"})]));
    pool.scrollTop = 0; mark();
  };
  box.append(count, input("", v => { find = v; fill(); }, {type:"search", placeholder:"找一個詞", ariaLabel:"找一個詞", autocomplete:"off"}),
    el("div", {className:"line"}, pick(SHARES, D.share, v => { D.share = v; fill(); }, "顯示範圍"), pick([["", "不限長度"], ["2", "2 個字"], ["3", "3 個字以上"]], "", v => { len = v; fill(); }, "詞的長度")), pool);
  fill();
}
let uid = 0;
const addTopic = (name, terms, kind = "") => D.topics.push({uid:++uid, name, terms, kind, note:""});
function editTopics(box, s, id = "") {
  const count = el("p", {role:"status"}), pool = el("div", {className:"pool", id:"ideas"}), tools = el("div", {className:"line"}), msg = tell("", {role:"status"}), rows = el("div", {id:"topics"}), list = yearMsgs(); let from = "common", find = "";
  const gone = t => D.removed.has("topic" + t.uid), shown = () => D.topics.filter(t => !gone(t)), same = (t, terms, kind) => t.terms === terms && t.kind === kind;
  // 拿掉過的主題，再加一次就是放回來
  const toggle = (name, terms, kind = "") => {
    const old = D.topics.find(t => same(t, terms, kind));
    if (old && gone(old)) { D.removed.delete("topic" + old.uid); D.removed.delete("king" + old.uid); } else if (old) D.topics = D.topics.filter(t => t !== old); else addTopic(name, terms, kind);
    draw(); touch();
  };
  const common = [...hintSpecial(list).map(([kind, n,, name]) => [kind, n, name, "", kind]), ...hintTopics(list).map(([label, name, terms, n]) => [label, n, name, terms, ""])];
  const options = () => from === "common" ? common : (from === "up" ? up.filter(([w]) => w.toLowerCase().includes(find.trim().toLowerCase())) : wordList(find)).map(([w, n]) => [w, n, `聊不完的「${w}」`, w, ""]);
  const mark = () => { const full = shown().length >= 12; count.textContent = `已選 ${shown().length} 個，最多 12 個。每個主題會多一頁，列出提到幾次、誰最常說。`; for (const b of pool.querySelectorAll("button")) { const on = shown().some(t => same(t, b.topic[3], b.topic[4])); b.ariaPressed = String(on); b.disabled = full && !on; } };
  const fill = () => {
    const all = options();
    pool.replaceChildren(...all.map(o => Object.assign(chip(o[0], o[1], () => toggle(o[2], o[3], o[4])), {topic:o})), ...(all.length ? [] : [el("p", {textContent:from === "up" ? "沒有過去的紀錄可以比較，或沒有特別常說的詞。" : "找不到。可以在下面自己寫一個詞。"})]));
    pool.scrollTop = 0; mark();
  };
  const switchTo = v => { from = v; find = ""; tools.replaceChildren(...(v === "common" ? [] : [input("", x => { find = x; fill(); }, {type:"search", placeholder:"找一個詞", ariaLabel:"找一個詞", autocomplete:"off"}), ...(v === "all" ? [pick(SHARES, D.share, x => { D.share = x; fill(); }, "顯示範圍")] : [])])); fill(); };
  const draw = () => {
    mark();
    rows.replaceChildren(...(shown().length ? [el("h3", {textContent:"已選的主題，點開可以修改"})] : []), ...shown().map(t => {
      const info = el("small", {role:"status"}), say = () => { const n = hits(t); info.textContent = n ? t.kind ? `這一年傳了 ${fmt(n)} ${SPECIAL[t.kind][1]}。` : `這一年有 ${fmt(n)} 則訊息提到。` : "這一年沒有人說過，所以不會出現在回顧裡。"; }, title = el("summary", {textContent:t.name || t.terms});
      say();
      return el("details", {className:"box", open:id === "topic" + t.uid || id === "king" + t.uid}, title, field("頁面標題", input(t.name, v => { t.name = v; title.textContent = v || t.terms || t.kind; touch(); }, {maxLength:14})),
        !t.kind && field("要統計的詞，用逗號分開", input(t.terms, v => { t.terms = v; say(); mark(); touch(); }, {maxLength:80})), info,
        field("補充一句話", input(t.note, v => { t.note = v; touch(); }, {maxLength:60, placeholder:"可以不填"})), btn("刪除這個主題", "text", () => { D.topics = D.topics.filter(x => x !== t); draw(); touch(); }));
    }));
  };
  const own = el("input", {type:"text", maxLength:20, ariaLabel:"自己寫一個詞", placeholder:"或自己寫一個詞"});
  const add = () => {
    const w = own.value.trim(); if (!w) return "";
    if (shown().length >= 12) return "已經有 12 個主題，先刪除一個才能再加。";
    if (shown().some(t => same(t, w, ""))) return `「${w}」已經加入了，請換一個詞，或清空欄位。`;
    if (!splitTerms(w).length || !mention(list, splitTerms(w)).length) return `這一年沒有人說過「${w}」，請換一個詞，或清空欄位。`;
    own.value = ""; toggle(`聊不完的「${w}」`.length > 14 ? w.slice(0, 14) : `聊不完的「${w}」`, w); return "";
  };
  s.hold = add;
  const form = on(el("form", {className:"line"}, own, el("button", {className:"btn alt", textContent:"加入"})), "submit", e => { e.preventDefault(); const w = own.value.trim(); msg.textContent = add() || (w ? `已加入「${w}」。` : ""); });
  box.append(count, field("從哪裡挑？", pick([["common", "常見主題"], ["all", "全部常用詞"], ["up", "今年特別常說"]], "common", switchTo)), tools, pool, form, msg, rows);
  switchTo("common"); draw();
}
function editExtras(box, s) {
  const more = {
    duel:() => el("div", {className:"line"}, input(D.duel[0], v => { D.duel[0] = v; touch(); }, {maxLength:8, ariaLabel:"第一個詞", placeholder:"例如：工作"}), "對", input(D.duel[1], v => { D.duel[1] = v; touch(); }, {maxLength:8, ariaLabel:"第二個詞", placeholder:"例如：放假"})),
    trip:() => ["第一天", "最後一天"].map((t, i) => field(t, input(D.trip[i], v => { D.trip[i] = v; touch(); }, {type:"date", min:`${D.year}-01-01`, max:`${D.year}-12-31`}))).concat(field("名稱", input(D.trip[2], v => { D.trip[2] = v; touch(); }, {maxLength:8, placeholder:"例如：日本旅行"}))),
    persona:() => [el("p", {textContent:"可以替大家取稱號，不填也行。"}), ...ranked(count(yearMsgs(), m => m.who)).slice(0, 6).map(([who]) => el("label", {className:"line"}, el("span", {textContent:nick()[who]}), input(D.persona[who] || "", v => { D.persona[who] = v; touch(); }, {maxLength:14, placeholder:"例如：貼圖發射器"})))],
  };
  const need = {duel:() => !duelOk() && "填兩個不同的詞，這一頁才會出現。", trip:() => !tripOk() && `選好 ${D.year} 年的第一天和最後一天，這一頁才會出現。`}, states = [];
  box.append(el("p", {textContent:"勾選一種，就會多一頁。"}), ...Object.entries(EXTRAS).map(([id, x]) => {
    const page = "x-" + id, sub = el("div", {className:"sub"}), form = el("div"), why = tell("", {role:"status"}), active = () => D.extras.includes(id) && !D.removed.has(page);
    const say = () => { why.textContent = !active() || pages.some(p => p.id === page) ? "" : need[id]?.() || (timer ? "" : "資料不足，所以沒有這一頁。"); sub.hidden = !active() || !more[id] && !why.textContent; };
    if (more[id]) form.append(...[more[id]()].flat()); sub.append(form, why); states.push(say); say();
    return el("div", {}, check(x.label, active(), v => { D.extras = D.extras.filter(e => e !== id); D.removed.delete(page); if (v) D.extras.push(id); touch(); say(); }, {value:id}), sub);
  }));
  const old = s.preview; s.preview = () => { old?.(); states.forEach(f => f()); };
}
function editEvents(box, s) {
  const count = el("p", {role:"status"}), rows = el("div"), form = el("div"), msg = tell("", {role:"alert"});
  const date = el("input", {type:"date", min:`${D.year}-01-01`, max:`${D.year}-12-31`}), text = el("input", {type:"text", maxLength:30, placeholder:"例如：第一次一起露營"});
  const draw = () => {
    count.textContent = `已寫 ${events().length} 個，最多 8 個。會依日期排成一頁。`; form.hidden = events().length >= 8;
    rows.replaceChildren(...events().map(e => el("div", {className:"line item"}, el("span", {textContent:md(e.date)}), el("span", {textContent:e.text}), btn("刪除", "text", () => { D.events = D.events.filter(x => x !== e); draw(); touch(); }))));
  };
  const add = () => {
    const t = text.value.trim(); if (!date.value && !t) return "";
    if (!date.value) return "還沒選日期。"; if (!date.value.startsWith(D.year)) return `請選 ${D.year} 年的日期。`; if (!t) return "還沒寫發生了什麼事。";
    D.events = [...D.events, {date:date.value, text:t}].sort((a, b) => a.date < b.date ? -1 : 1); D.removed.delete("events"); date.value = text.value = ""; draw(); touch(); return "";
  };
  s.hold = add;
  form.append(el("h3", {textContent:"加一個日子"}), field("日期", date), field("發生了什麼事？", text), el("p", {className:"gap"}, btn("加入這一天", "alt", () => { const empty = !date.value && !text.value.trim(); msg.textContent = add() || (empty ? "先選日期，再寫發生了什麼事。" : ""); })), msg);
  box.append(count, rows, form); draw();
}
function editScenes(box, s, id = "") {
  const total = el("p", {role:"status"}), rows = el("div"), list = el("div", {id:"msgs"}), hide = secrets(), names = nick(), days = hintDays(yearMsgs());
  const shown = () => D.scenes.filter(x => !D.removed.has("scene" + x.day)), date = on(el("input", {type:"date", min:`${D.year}-01-01`, max:`${D.year}-12-31`, value:id.slice(5)}), "change", () => draw());
  // 勾選就算數，不需要另外按「加入」
  const put = (day, ids) => { D.removed.delete("scene" + day); D.scenes = [...D.scenes.filter(x => x.day !== day), ...(ids.length ? [{day, ids:ids.sort((a, b) => a - b)}] : [])].sort((a, b) => a.day < b.day ? -1 : 1); head(); touch(); };
  const pool = el("div", {className:"pool"}, days.map(([d, why]) => on(el("button", {type:"button", className:"chip", value:d}, md(d), small(why)), "click", () => { date.value = d; draw(); })));
  const head = () => { total.textContent = `已選 ${shown().length} 段，最多 3 段，每段最多 8 則。`; rows.replaceChildren(...shown().map(x => el("div", {className:"line item"}, el("span", {textContent:md(x.day)}), el("span", {textContent:`${x.ids.length} 則`}), btn("刪除", "text", () => { put(x.day, []); draw(); })))); };
  const draw = () => {
    head(); const day = date.value; for (const b of pool.children) b.ariaPressed = String(b.value === day);
    if (!day) return list.replaceChildren();
    const all = yearMsgs().filter(m => m.day === day), picked = () => shown().find(x => x.day === day)?.ids || [];
    if (!all.length) return list.replaceChildren(tell("這一天沒有訊息，請換一天。"));
    if (!picked().length && shown().length >= 3) return list.replaceChildren(tell("已經有 3 段了，先刪除一段才能再加。"));
    const lock = () => { const full = picked().length >= 8; for (const x of list.querySelectorAll("input")) x.disabled = x.long || full && !x.checked; };
    list.replaceChildren(el("h3", {textContent:"勾選要放進回顧的訊息"}), el("p", {}, small("「■」是自動遮住的個資。")), el("div", {className:"msgs"}, all.map((m, i) => {
      const soft = [...softTypes(m.text), ...(all.slice(Math.max(0, i - 2), i).some(x => /密碼|帳號|帳戶|驗證碼|門禁|卡號|地址/.test(x.text)) ? ["前面剛問過密碼、帳號或地址"] : [])], long = m.text.length > 150;
      return check(`${m.time} ${names[m.who]}：${mask(m.text, hide)}`, picked().includes(m.id), v => { put(day, v ? [...picked(), m.id] : picked().filter(x => x !== m.id)); lock(); }, {value:m.id, long}, long && small("太長，不能選"), soft.length > 0 && el("span", {className:"warn", textContent:"可能敏感：" + soft.join("、")}));
    }))); lock();
  };
  box.append(total, rows, el("h3", {textContent:"選一天"}), pool, field("或自己選日期", date), list); draw();
}

/* ---------- 逐頁檢查 ---------- */
let seen = new Set(), at = 0, all = false;  // seen：進來之前就檢查過的頁，這次不用再看
// 要特別留意的理由。逐頁看和一次看完全部都用這一份
function alerts(p, text) {
  const soft = softTypes(text);
  return [p.kind === "scenes" && note("這一頁有對話原文", "請逐字看過，留意姓名、公司和秘密。"), text.includes("■") && note("這一頁有自動遮住的字", "請確認前後的內容沒有透露同一件事。"), soft.length > 0 && note(`可能敏感：${soft.join("、")}`, "請確認大家都願意公開。"), ...(p.id === "cover" ? nameNotes().map(t => note(t)) : [])].filter(Boolean);
}
const switchReview = v => { all = v; seen = new Set(D.ok); at = 0; $("review").replaceChildren(); drawReview(); scrollTo(0, 0); $("review").querySelector("h1").focus({preventScroll:true}); };
// 每一頁的結尾進過畫面，才算看過。改過的頁會換成新的一列，所以要重新看
const watch = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { e.target.closest(".row").seen = true; watch.unobserve(e.target); } });
// 把還沒檢查的頁列在同一個畫面，看到最後再一次確認
function drawAll(root, home) {
  const list = todo(), row = p => {
    const text = textOf(p), warn = alerts(p, text), acts = [p.kind !== "base" && btn("修改", "text", () => openPage(p.id)), !["cover", "end"].includes(p.kind) && btn("拿掉", "text", () => drop(p))];
    return Object.assign(el("section", {className:"row"}, print(shotOf(p)), el("div", {}, el("h2", {tabIndex:-1, textContent:p.title}), ...warn, el("pre", {className:"words", textContent:text.startsWith(p.title + "\n") ? text.slice(p.title.length + 1) : text}), el("div", {className:"acts"}, ...acts))), {key:signOf(p) + D.style, sign:signOf(p), name:p.title, warn:warn.length > 0});
  };
  if (!root.querySelector(".rows")) root.replaceChildren(el("div", {className:"rhead"}, home, btn("改成一頁一頁看", "text", () => switchReview(false))), el("div", {className:"intro"}), el("div", {className:"rows"}), el("div", {className:"ask last"}), el("div", {className:"float"}));
  const [, intro, rows, last, float] = root.children, keep = new Map([...rows.children].map(x => [x.key, x])), next = list.map(p => keep.get(signOf(p) + D.style) || row(p));
  for (const x of keep.values()) if (!next.includes(x)) x.remove();
  next.forEach((x, i) => { if (rows.children[i] !== x) { rows.insertBefore(x, rows.children[i]); watch.observe(x.querySelector(".acts")); } });  // 沒變的不搬動，縮圖才不會重新載入
  const care = next.filter(x => x.warn), yes = () => { if (timer || stale) return; const left = [...rows.children].filter(x => !x.seen); gone = null;
    if (left.length) { full = `還有 ${left.length} 頁沒看到最後，請從「${left[0].name}」往下看。`; drawReview(); left[0].scrollIntoView({block:"start"}); left[0].querySelector("h2").focus({preventScroll:true}); return; }
    full = ""; for (const x of rows.children) D.ok.add(x.sign); if (todo().length) drawReview(); else go("save"); };
  intro.replaceChildren(h1(`這 ${list.length} 頁都可以給大家看嗎？`), el("p", {textContent:"請從第一頁看到最後一頁，留意姓名、公司，或只有你們知道的秘密。程式認不出所有的個資。"}),
    care.length ? el("div", {className:"oops"}, el("b", {textContent:`其中 ${care.length} 頁要特別留意`}), el("div", {className:"pool"}, care.map(x => on(el("button", {type:"button", className:"chip", textContent:x.name}), "click", () => x.scrollIntoView({block:"start"}))))) : "");
  last.replaceChildren(el("h2", {textContent:"已經看到最後了"}), el("p", {textContent:"按下後，上面每一頁都算檢查過。還沒看到的頁，會先帶你回去看。"}), el("div", {className:"acts"}, btn("都可以，去下載", "", yes)));
  float.replaceChildren(...[toast()].filter(Boolean)); float.hidden = !float.firstChild;
}
function drawReview() {
  const root = $("review"), list = live().filter(p => !seen.has(signOf(p))), home = btn("回到全部的頁", "text", () => go("board"));
  root.classList.toggle("none", !list.length || all && !todo().length); root.classList.toggle("all", all && todo().length > 0);
  if (all && todo().length) return drawAll(root, home);
  if (!list.length || all) return root.replaceChildren(el("div", {className:"ask"}, h1("每一頁都檢查過了"), el("p", {textContent:"之後改過的頁，會再請你看一次。"}), el("div", {className:"acts"}, btn("去下載", "", () => go("save")), home)));
  at = Math.min(at, list.length - 1);
  const p = list[at], sign = signOf(p), text = textOf(p), rest = todo().filter(x => x !== p), key = JSON.stringify(shotOf(p)), old = root.querySelector(".shot");
  if (drawReview.sign !== sign) { drawReview.sign = sign; drawReview.since = performance.now(); }
  const yes = () => {
    if (performance.now() - drawReview.since < 400) return;  // 連點兩下時，不能把還沒看到的下一頁也算成看過
    if (timer || stale) return;  // 內容正在更新，等新的畫面出來再確認
    D.ok.add(sign); gone = null; store(); if (!rest.length) return go("save");
    at = at < list.length - 1 ? at + 1 : list.indexOf(rest[0]); drawReview(); scrollTo(0, 0); root.querySelector("h1").focus({preventScroll:true});
  };
  const shot = old?.key === key ? old : Object.assign(el("div", {className:"shot"}, print(shotOf(p))), {key});
  const head = el("div", {className:"rhead"}, home, el("span", {textContent:`還剩 ${todo().length} 頁`}), todo().length > 1 && btn("一次看完全部", "text", () => switchReview(true)));
  const ask = el("div", {className:"ask"}, h1("這一頁可以給大家看嗎？"), el("p", {textContent:"請留意姓名、公司，或只有你們知道的秘密。程式認不出所有的個資。"}),
    ...alerts(p, text),
    el("pre", {className:"words", tabIndex:0, ariaLabel:"這一頁的文字", textContent:text}),
    el("div", {className:"acts"}, btn(rest.length ? "可以" : "可以，去下載", "", yes), !["cover", "end"].includes(p.kind) && btn("拿掉", "alt", () => drop(p)), p.kind !== "base" && btn("修改", "text", () => openPage(p.id)), at > 0 && btn("上一頁", "text", () => { at--; refresh(); })), toast());
  if (shot === old) { root.firstChild.replaceWith(head); root.lastChild.replaceWith(ask); } else root.replaceChildren(head, shot, ask);  // 縮圖沒變就不要重新載入
}

/* ---------- 下載 ---------- */
function newPassword() {  // 16 個字元，去掉容易看錯的字；31 種字元約 79 位元
  const abc = "abcdefghjkmnpqrstuvwxyz23456789", out = [];
  while (out.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 248 && out.length < 16) out.push(abc[x % 31]);
  return out.join("").replace(/.{4}(?=.)/g, "$&-");
}
async function encrypt(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 600000, enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", salt, iterations:iter}, base, {name:"AES-GCM", length:256}, false, ["encrypt"]);
  return {style:data.style, salt:b64(salt), iv:b64(iv), iter, data:b64(await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, enc.encode(JSON.stringify(data))))};
}
const leaks = data => [...new Set(audit(data.cards, secrets()).concat(audit(data.title, secrets(), "標題")))];
let made = null;  // iPhone 上做好、等使用者按「儲存或傳送檔案」的網頁
const iOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
// 用系統的分享選單存檔。回傳按鈕和錯誤訊息
function shareBtn(file, label) {
  const failed = tell("", {role:"alert"});
  return [el("p", {className:"acts"}, btn(label, "", () => { failed.textContent = ""; navigator.share({files:[file]}).catch(e => { if (e.name !== "AbortError") failed.textContent = "沒有儲存成功。請再按一次，或改用 Safari 打開這個網頁。"; }); }, {id:"share"})), failed];
}
const shareable = (parts, type, name) => { const f = new File(parts, `我們的年度聊天回顧-${name}`, {type}); return iOS() && navigator.canShare?.({files:[f]}) ? f : null; };
function give(parts, type, name) {  // 防護腳本用「我們的年度聊天回顧-」認出成品
  const url = URL.createObjectURL(new Blob(parts, {type}));
  el("a", {href:url, download:`我們的年度聊天回顧-${name}`}).click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
/* 影片。開放電腦版的 Chromium，以及 iOS 26、Safari 26 以上。Android 還沒測過，所以不開放 */
(async () => {
  const u = navigator.userAgentData, sound = codec => AudioEncoder.isConfigSupported({codec, sampleRate:48000, numberOfChannels:2, bitrate:128000}).then(x => x.supported);
  if (!(u ? !u.mobile && u.platform !== "Android" : /^Apple/.test(navigator.vendor)) || !globalThis.VideoEncoder || !globalThis.AudioEncoder) return;
  if (!(await VideoEncoder.isConfigSupported({codec:"avc1.42001f", width:720, height:1280, bitrate:3.5e6, framerate:30, avc:{format:"avc"}})).supported) return;
  canFilm = await sound("mp4a.40.2") ? "aac" : await sound("opus") ? "opus" : "";
  if (view === "save") drawSave();  // 第一次檢查編碼器要等一下，可能已經走到下載頁
})().catch(() => {});
function openFilm() {
  if (!canFilm || !D.agreed || todo().length) return;
  const data = recap(), bad = leaks(data);
  if (bad.length) return drawSave({bad});
  openSheet("下載影片 (Beta)", (box, s) => {
    const bar = el("progress", {max:data.cards.length, value:0, ariaLabel:"製作進度"}), text = el("p"), wait = el("p", {textContent:iOS() ? "需要幾分鐘。請停在這個畫面，不要切換 App 或鎖定螢幕。" : "大約需要 1 分鐘，請讓這個分頁留在畫面上。"}), done = el("div", {role:"status"}), f = el("iframe", {className:"filming", title:"", inert:true, tabIndex:-1, sandbox:"allow-scripts"});
    let awake, songs; const quiet = () => songs.length ? [] : [mute()], end = (...x) => { off.abort(); f.remove(); awake?.release(); s.hold = null; s.extra.replaceChildren(); s.ok.hidden = false; [wait, bar, text].forEach(e => e.remove()); done.replaceChildren(...x); s.ok.focus(); };
    const off = new AbortController();
    const make = async () => {
      s.hold = () => "影片還沒做好。要停止，請按「取消製作」。"; const stop = btn("取消製作", "alt", () => { s.hold = null; closeSheet(); }); s.extra.replaceChildren(stop); stop.focus();
      text.textContent = "正在準備…"; s.ok.hidden = true; box.replaceChildren(wait, bar, text, done);
      addEventListener("message", ({source, data:m}) => {
        if (!f.isConnected) return off.abort();
        if (source !== f.contentWindow) return;
        if (m.page) { bar.value = m.page; text.textContent = m.page < m.of ? `已完成 ${m.page + 1} 頁，一共 ${m.of + 1} 頁` : "正在加上音樂…"; }
        else if (m.file) {
          const name = `${data.year}.mp4`, file = shareable([m.file], "video/mp4", name);
          if (file) return end(el("p", {textContent:"影片做好了，還沒存檔。按下後選「儲存影片」，或直接傳給對方。影片沒有密碼，請只傳給信任的人。"}), ...shareBtn(file, "儲存或傳送影片"), ...quiet());
          give([m.file], "video/mp4", name); end("影片下載好了。影片沒有密碼，請只傳給信任的人。", ...quiet());
        }
        else end(note("影片做不出來", "請關掉其他分頁再試一次，或改用「下載網頁」。"), small(`錯誤代碼：${m.error}`));
      }, {signal:off.signal});
      for (const t of tiles.values()) t.remove();  // 收起看不到的縮圖，省記憶體。回到全部的頁時會再畫
      navigator.wakeLock?.request("screen").then(x => { awake = x; if (off.signal.aborted) x.release(); }, () => {});  // 螢幕關掉就會停止製作
      songs = await tunes(); f.srcdoc = page(data, songs, true); box.append(f);
      if (!songs.length) box.append(note("這部影片沒有背景音樂", "音樂檔沒有載入。想要音樂時，請檢查網路後重新打開網頁再做一次。"));
    };
    box.append(note("影片沒有密碼", "任何拿到檔案的人都看得到內容，也可以再轉傳。需要密碼時，請改用「下載網頁」。"), canFilm === "opus" ? small("這個瀏覽器做的影片，在部分手機上可能沒有聲音。要傳到手機時，建議用 Windows 或 Mac 製作。") : "", iOS() ? note("建議先下載網頁", "這個功能還在測試。製作失敗時，這個網頁可能會重新載入，還沒下載的回顧就會消失。") : "", el("p", {className:"gap"}, btn("我知道了，開始製作", "", make, {id:"makefilm"})));
  }, {ok:"關閉"});
}
async function save() {
  if (!D.agreed || todo().length) return;
  const data = recap(), v = version, bad = leaks(data);
  if (bad.length) return drawSave({bad});
  drawSave({busy:true});
  const password = D.plain ? "" : newPassword(), songs = await tunes(), html = page(password ? await encrypt(data, password) : data, songs);
  if (v !== version || view !== "save") return;  // 加密期間內容被改過，或已經離開
  files.push(password); D.saved = true; D.quiet = !songs.length;
  const name = `${data.year}-${files.length}.html`;
  // iPhone 的 Chrome 會直接打開 blob: 網頁，不會下載，所以改用系統的分享選單。製作要等，分享要由新的點擊觸發
  made = shareable([html], "text/html", name);
  if (!made) give([html], "text/html", name);
  drawSave(); scrollTo(0, 0); $("save").querySelector("h1").focus({preventScroll:true});
}
function drawSave({busy = false, bad} = {}) {
  const root = $("save"), list = live(), left = todo().length, n = files.length, pw = files[n - 1], home = btn("回到全部的頁", "text", () => go("board")), acts = (...x) => el("p", {className:"acts"}, ...x);
  const plain = () => check("不加密碼", D.plain, v => { D.plain = v; drawSave(); $("plain").focus(); }, {id:"plain", disabled:busy}, small("任何拿到檔案的人都看得到內容，不建議。"));
  const old = files.map((x, i) => [i + 1, x]).slice(0, D.saved ? -1 : undefined).filter(x => x[1]).map(([i, x]) => el("span", {className:"oldpw", textContent:`第 ${i} 份的密碼：${x}`}));
  const filmBtn = () => canFilm && btn("下載影片 (Beta)", "alt", openFilm, {disabled:busy || !D.agreed, id:"film"});
  const oldBox = old.length > 0 && el("p", {className:"oops"}, ...old);
  let body;
  if (bad) body = [h1("還不能下載"), note("內容可能含有個資", bad.join("；"), "。請修改或拿掉這幾頁，或到「標題與成員」檢查暱稱和要遮住的字，再回來下載。"), acts(home), oldBox];
  else if (left) body = [h1(`還有 ${left} 頁沒檢查`), el("p", {textContent:"每一頁都看過，才能下載。"}), acts(btn("繼續檢查", "", () => go("review")), home), oldBox];
  else if (D.saved) {
    const code = el("div", {className:"pw", textContent:pw}), copy = btn("複製密碼", made ? "alt" : "", () => { const select = () => getSelection().selectAllChildren(code); navigator.clipboard ? navigator.clipboard.writeText(pw).then(() => { copy.textContent = "已複製密碼"; }, select) : select(); });
    body = [h1(`${n > 1 ? `第 ${n} 份` : "回顧"}${made ? "做好了" : "下載好了"}`), ...(made ? [el("p", {textContent:"還沒存檔。按下後選「儲存到檔案」，或直接傳給對方。"}), ...shareBtn(made, "儲存或傳送檔案")] : []), ...(pw ? [el("p", {textContent:"請現在記下密碼，關掉網頁後就找不回來。"}), code, el("p", {}, copy), el("p", {textContent:"檔案和密碼請分開傳送。打開檔案、輸入密碼，就能播放。"})] : [el("p", {textContent:"這一份沒有密碼，打開就能播放。請只傳給信任的人，不要放到網路上。"})]), D.quiet && mute(),
      n - D.first > 1 ? el("p", {className:"oops"}, el("b", {textContent:"前面下載的檔案不會跟著改變"}), "請大家改用這一份。", ...old) : oldBox,
      el("section", {className:"again"}, el("h2", {textContent:"要再下載一份嗎？"}), plain(), acts(btn(busy ? "正在製作檔案…" : D.plain ? "下載沒有密碼的網頁" : "下載有密碼的網頁", "alt", save, {disabled:busy, id:"again"}), filmBtn(), home))];
  } else body = [h1("下載你們的回顧"), el("p", {textContent:`一共 ${list.length} 頁，風格是「${STYLES[D.style].name}」。`}), el("p", {}, el("b", {textContent:"網頁"}), D.plain ? "可以翻頁，沒有密碼。" : "可以翻頁，會加上密碼。", el("br"), el("b", {textContent:"影片"}), canFilm ? "從頭播到尾，沒有密碼。" : "這個瀏覽器不能製作。請用電腦版的 Chrome 或 Edge，或更新到 iOS 26 以上。"),
    check("聊天室裡的每個人都同意做這份回顧", D.agreed, v => { D.agreed = v; drawSave(); $("agreed").focus(); }, {id:"agreed", disabled:busy}), plain(), acts(btn(busy ? "正在製作檔案…" : "下載網頁", "", save, {disabled:busy || !D.agreed, id:"download"}), filmBtn(), home), !D.agreed && el("p", {}, small("勾選「每個人都同意」後，就能下載。")), oldBox];
  const key = JSON.stringify([list[0], list[3], list[7]].map(p => p && shotOf(p))), fan = root.firstChild?.key === key ? root.firstChild : Object.assign(el("div", {className:"fan"}, [list[3] || list[0], list[0], list[7] || list.at(-1)].map(p => el("div", {}, print(shotOf(p))))), {key});
  const box = el("div", {}, ...body); if (fan === root.firstChild) root.lastChild.replaceWith(box); else root.replaceChildren(fan, box);
}
