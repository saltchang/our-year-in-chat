// 故事頁播放器。app.js 會把 PLAYER_CSS、PLAYER_BODY 與 boot() 的原始碼寫進成品，所以 boot() 不能使用外面的變數。
"use strict";
const PLAYER_CSS = String.raw`
*{box-sizing:border-box;margin:0}
body{--ink:#3a332b;--paper:#fffdf6;--on:var(--ink);--me:#dbe6d3;--bg:#efe6d3;--dot:#cdbf9f;--a:#c24a34;--b:#e9b44c;--c:#8fae8a}
body[data-p="2"]{--bg:#f5d8d6;--dot:#dfaeb0;--a:#a92f5c;--b:#f2a65a;--c:#7f9fc6;--me:#dfe7f3}
body[data-p="3"]{--bg:#d3e3d0;--dot:#a5c2a3;--a:#26694c;--b:#f0b93f;--c:#e68a5f;--me:#fbe6bd}
body[data-p="4"]{--bg:#cddaea;--dot:#a0b5cf;--a:#30518f;--b:#f0b84c;--c:#e38f88;--me:#f8dfdb}
body[data-p="5"]{--bg:#28305a;--dot:#454f82;--a:#a86512;--b:#f3c55b;--c:#8d9bd6;--me:#e2e5f7;--on:#f4ecd8}
body[data-p="6"]{--bg:#f6dcc0;--dot:#e0b88f;--a:#b8432f;--b:#eeb04a;--c:#d98a7c;--me:#fbe3d8}
html,body{height:100%;overflow:hidden}body{position:fixed;inset:0}
body{font-family:W,"Noto Serif CJK TC","Noto Serif TC","Songti TC","Apple Color Emoji","Noto Color Emoji",serif;font-weight:600;color:var(--ink);line-height:1.5;
 background:var(--bg) radial-gradient(var(--dot) calc(2.5px*var(--s,1)),transparent calc(3px*var(--s,1))) center/calc(45px*var(--s,1)) calc(45px*var(--s,1));
 transition:background-color .5s;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#stage{position:absolute;left:50%;top:50%;width:1080px;height:var(--h,1920px);transform:translate(-50%,-50%) scale(var(--s,1))}
#bars{position:absolute;z-index:9;left:40px;right:40px;top:30px;display:flex;gap:7px}
#bars i{flex:1;height:7px;border-radius:4px;background:color-mix(in srgb,var(--on) 24%,transparent);overflow:hidden}
#bars i::before{content:"";display:block;height:100%;background:var(--on);transform:scaleX(var(--v,0));transform-origin:0 0}
#pause{position:absolute;z-index:10;right:28px;top:42px;width:84px;height:72px;border:0;background:none;color:var(--on);cursor:pointer}
#said{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
.shot #bars,.shot #mute,.shot #pause{display:none}
#pause svg{width:32px;height:32px;margin:auto;fill:currentColor}
#pause .play,.paused #pause .stop{display:none}.paused #pause .play{display:inline}
button:focus-visible{outline:5px solid var(--a);outline-offset:-4px;border-radius:14px}
.page{position:absolute;inset:0;padding:150px 64px 64px;display:flex;flex-direction:column;gap:38px}
.page.in{animation:in .42s cubic-bezier(.2,.8,.3,1) both}.page.in.back{animation-name:inb}
.page.out{animation:out .3s ease-in both}.page.out.back{animation-name:outb}
.mid{flex:1;min-height:0;position:relative}
.col{display:flex;flex-direction:column;justify-content:space-evenly}
.paper{position:relative;background:var(--paper);box-shadow:0 10px 26px #2b1d0a40;padding:56px 56px 44px;transform:rotate(var(--r,0deg));animation:drop .6s cubic-bezier(.2,1.3,.4,1) var(--d,0s) both}
.tape::before{content:"";position:absolute;z-index:1;top:-28px;left:50%;width:230px;height:58px;margin-left:-115px;background:var(--b);opacity:.88;transform:rotate(-3deg);animation:stick .3s ease-out calc(var(--d,0s) + .45s) both}
p+p{margin-top:14px}h1+p{margin-top:20px}
.nb{white-space:nowrap}
p b{font-weight:900;color:var(--a);font-size:1.8em;line-height:1.1;margin:0 .06em}
b[data-v]{display:inline-block;text-align:right;font-variant-numeric:tabular-nums}
.on{color:var(--on)}
svg{display:block;overflow:visible}
.rough{filter:url(#rough)}
.rise{animation:rise .55s cubic-bezier(.2,.8,.3,1) var(--d,0s) both}
.pop{animation:pop .5s cubic-bezier(.3,1.5,.5,1) var(--d,0s) both;transform-box:fill-box;transform-origin:center}
.draw{stroke-dasharray:1;animation:draw var(--t,1s) ease-in-out var(--d,0s) both}
.fade{animation:fade .6s var(--d,0s) both}
.growy{transform-origin:50% 100%;animation:growy .9s cubic-bezier(.2,1.2,.4,1) var(--d,0s) both}
svg .growy{transform-box:fill-box}
#decor{position:absolute;inset:auto 0 0;height:21%;pointer-events:none}#decor svg{width:100%;height:100%}
.growx{transform-origin:0 50%;animation:growx 1s cubic-bezier(.2,.9,.3,1) var(--d,0s) both}
@keyframes in{from{transform:translateX(105%) rotate(5deg)}}
@keyframes inb{from{transform:translateX(-105%) rotate(-5deg)}}
@keyframes out{to{transform:translateX(-60%) rotate(-4deg);opacity:0}}
@keyframes outb{to{transform:translateX(60%) rotate(4deg);opacity:0}}
@keyframes drop{from{opacity:0;transform:translateY(-140px) rotate(-7deg) scale(1.08)}}
@keyframes stick{from{opacity:0;transform:rotate(-14deg) scale(1.7)}}
@keyframes rise{from{opacity:0;transform:translateY(46px)}}
@keyframes pop{from{opacity:0;transform:scale(0) rotate(-25deg)}}
@keyframes draw{from{stroke-dashoffset:1;opacity:0}2%{opacity:1}to{stroke-dashoffset:0}}
@keyframes fade{from{opacity:0}}
@keyframes growy{from{transform:scaleY(0)}}
@keyframes growx{from{transform:scaleX(0)}}
@keyframes left{from{opacity:0;transform:translateX(-110%)}}
@keyframes right{from{opacity:0;transform:translateX(110%)}}
.m{display:flex;flex-direction:column;align-items:flex-start;animation:msg .45s cubic-bezier(.3,1.5,.5,1) var(--d) both;transform-origin:0 100%}
.m.me{align-items:flex-end;transform-origin:100% 100%}
@keyframes msg{from{opacity:0;transform:scale(.3)}}
.bub{background:var(--paper);border:5px solid var(--ink);border-radius:30px 36px 32px 8px;padding:.3em .7em;line-height:1.42;overflow-wrap:anywhere;white-space:pre-wrap}
.me .bub{background:var(--me);border-radius:34px 30px 8px 32px}
#cover{position:absolute;inset:0;z-index:20;border:0;background:none;font:inherit;color:var(--ink);cursor:pointer;display:grid;place-items:center;padding:0 90px}
#cover:focus-visible{outline:none}#cover:focus-visible em{outline:6px solid var(--ink);outline-offset:8px}#cover .paper{width:100%;padding:110px 60px 90px;text-align:center}#cover h1{font-size:104px}#cover .year{font-size:230px;font-weight:900;line-height:1.1;color:var(--a)}
#cover em{display:inline-block;font-style:normal;font-size:54px;color:var(--paper);background:var(--a);border-radius:60px;padding:22px 74px;margin:44px 0 30px;animation:beat 1.1s ease-in-out 1.2s infinite alternate}#cover small{display:block;font-size:36px}
@keyframes beat{to{transform:scale(1.07)}}
body:not(.started) :is(#bars,#pause,#mute){visibility:hidden}
#mute{position:absolute;z-index:10;right:112px;top:42px;width:84px;height:72px;border:0;background:none;color:var(--on);cursor:pointer}
#mute svg{width:44px;height:44px;margin:auto;fill:currentColor;stroke:currentColor;stroke-width:3;stroke-linecap:round}.muted #mute .snd,body:not(.muted) #mute .off{display:none}
@media (orientation:landscape) and (max-height:480px){#stage{visibility:hidden!important}body::after{content:"請把手機轉直觀看";position:absolute;inset:0;display:grid;place-items:center;font-size:24px}}
.paused .page *,.paused .page *::before{animation-play-state:paused!important}
.measure *,.measure *::before{animation:none!important}
.page{font-size:calc(46px*var(--z,1))}
h1{font-size:1.75em;line-height:1.25;font-weight:900;overflow-wrap:anywhere;text-wrap:balance}
p{overflow-wrap:anywhere;text-wrap:balance}
.hero{font-size:4.6em;font-weight:900;line-height:1.1;color:var(--a);letter-spacing:-.03em}
.ybars{display:flex;align-items:flex-end;gap:36px;height:100%}
.ybar{flex:1;min-height:3.6em;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:.4em 0;border:7px solid var(--ink);border-radius:26px 34px 22px 30px;background:var(--k)}
.ybar span{background:var(--paper);padding:0 .35em;border-radius:12px;font-size:.9em}
.rank{background:var(--paper);box-shadow:0 8px 20px #2b1d0a33;padding:.35em .7em .5em}
.rank div{display:flex;gap:.6em}.rank span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:900}.rank small{font-size:.85em;white-space:nowrap}
.rank i{display:block;height:.45em;border-radius:.2em;background:var(--k);margin-top:.15em}
.cols{display:flex;align-items:stretch;gap:12px;height:100%;padding:26px 22px 14px;background:var(--paper)}
.cols div{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center;font-size:.62em;line-height:1.5;white-space:nowrap}
.cols i{display:block;width:78%;min-height:6px;border-radius:12px 16px 0 0;background:var(--k)}.cols u{flex:1;width:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-decoration:none;min-height:0}
.list div{display:flex;gap:1em;border-bottom:3px dashed var(--dot);padding:.35em 0}.list b{color:var(--a);white-space:nowrap}.list span{flex:1;overflow-wrap:anywhere}
.chat{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-evenly;gap:14px}
.who{font-size:.65em;color:var(--on);margin:0 14px 4px}
.line{display:flex;align-items:flex-end;gap:16px;max-width:880px}.me .line{flex-direction:row-reverse}
time{font-size:.6em;color:var(--on);opacity:.8}
.again{font:inherit;color:var(--paper);background:var(--a);border:0;border-radius:40px;padding:.4em 1.2em;margin-top:.7em;cursor:pointer}
#cover:not(button){cursor:auto}#cover input{display:block;width:100%;font:600 52px monospace;padding:20px;margin:30px 0 0;border:5px solid var(--ink);border-radius:18px;text-align:center;user-select:text;-webkit-user-select:text}
#cover button{font:inherit;border:0;background:none;color:inherit;cursor:pointer}#cover p{font-size:40px;margin-top:20px}
@media (prefers-reduced-motion:reduce){#pause{display:none}*,*::before,*::after{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
const PLAYER_BODY = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rough"><feTurbulence baseFrequency=".025" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></svg>
<div id="decor" aria-hidden="true"></div><p id="said" role="status"></p>
<main id="stage">
  <div id="bars" aria-hidden="true"></div>
  <button id="pause" aria-label="暫停" aria-pressed="false"><svg class="stop" viewBox="0 0 32 32"><path d="M5 3h8v26H5zM19 3h8v26h-8z"/></svg><svg class="play" viewBox="0 0 32 32"><path d="M6 2l22 14L6 30z"/></svg></button>
  <button id="mute" aria-label="靜音" aria-pressed="false"><svg viewBox="0 0 44 44"><path d="M6 16h8l10-9v30l-10-9H6z"/><path class="snd" d="M30 15q6 7 0 14M35 10q10 12 0 24" fill="none"/><path class="off" d="M31 17l9 10M40 17l-9 10" fill="none"/></svg></button>
  <div id="cover"></div>
</main>`;

function boot() {
"use strict";
const read = id => JSON.parse(document.getElementById(id).textContent);
const SONGS = read("songs"), box = read("recap-data"), shot = box.shot;  // shot：只顯示一頁的縮圖，沒有聲音與動畫。0 是封面，1 是第一張卡
const $ = id => document.getElementById(id), stage = $("stage"), bars = $("bars"), cover = $("cover");
let CARDS;

/* ---------- 封面與解密 ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function open(password) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", salt:bytes(box.salt), iterations:box.iter}, base, {name:"AES-GCM", length:256}, false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM", iv:bytes(box.iv)}, key, bytes(box.data))));
}
let style;
// 固定在畫面下方的背景圖
const DECOR = {
  tale:`<svg viewBox="0 0 1080 500" preserveAspectRatio="xMidYMax slice"><g fill="var(--hill2)"><path d="M0 500V250q180-130 400-20t680-60v330z"/><path d="M730 215v-120h40v-50l28-44 28 44v50h44v-80l34-54 34 54v80h40v120z"/></g><path d="M0 500V360q260-130 540-30t540 0v170z" fill="var(--hill)"/></svg>`,
};
const setStyle = s => { document.body.dataset.style = style = String(s); $("decor").innerHTML = DECOR[style] || ""; };
function ready(data) {
  CARDS = data.cards; setStyle(data.style);
  cover.innerHTML = `<button id="go"><div class="paper tape" style="--r:-1.2deg"><h1>${esc(data.title)}</h1><div class="year">${esc(data.year)}</div><em>開始播放</em><small>${shot != null || SONGS.length ? "有背景音樂，記得打開聲音<br>" : ""}點右邊下一頁・點左邊上一頁・按住暫停</small></div></button>`;
  bars.innerHTML = CARDS.map(() => "<i></i>").join("");
  $("go").addEventListener("click", start); if (shot == null) $("go").focus();
}
if (box.data) {
  setStyle(box.style);
  cover.innerHTML = `<form class="paper tape"><h1>我們的年度回顧</h1><p>請輸入密碼</p><input id="pw" aria-label="密碼" autocomplete="off" autocapitalize="off" spellcheck="false"><button><em>打開</em></button><p id="msg" role="alert"></p></form>`;
  cover.firstChild.addEventListener("submit", async e => {
    e.preventDefault();
    $("msg").textContent = "正在打開…";
    if (!globalThis.crypto?.subtle) { $("msg").textContent = "這個瀏覽器不能解密，請改用新版的 Chrome、Safari 或 Firefox。"; return; }
    try { ready(await open($("pw").value.trim())); } catch { $("msg").textContent = "密碼不正確，請再試一次。"; }
  });
} else ready(box);

/* ---------- 畫面 ---------- */
const at = d => `style="--d:${d.toFixed(2)}s"`;
// **粗體** 的純數字會從 0 跑到該值
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, (_, x) => /^[\d,]+$/.test(x) ? `<b data-v="${x}">${x}</b>` : `<b>${x}</b>`);
const ps = (list, d = .6) => list.map((s, i) => `<p class="rise" ${at(d + i * .6)}>${md(s)}</p>`).join("");
const paper = (html, d = 0, r = 0, cls = "") => `<div class="paper tape ${cls}" style="--d:${d}s;--r:${r}deg">${html}</div>`;
const head = c => paper(`<h1>${c.title.split(/(\d{1,4})/).map((x, i) => i % 2 ? `<span class="tc">${x}</span>` : esc(x)).join("")}</h1>`, 0, -.8, "top");
const foot = (c, d) => c.lines.length ? paper(ps(c.lines, d + .3), d, .7, "foot") : "";
const color = i => `--k:var(--${"abc"[i % 3]})`;
// 直條圖：每個月或每小時
const cols = (rows, peak) => { const max = Math.max(1, ...rows.map(r => r[1])); return `<div class="mid"><div class="cols">${rows.map(([k, v, n], i) => `<div>${n ? `<span class="fade" ${at(1 + i * .08)}>${v ? v.toLocaleString("en-US") : ""}</span>` : ""}<u style="flex:0 1 ${v / max * 86}%"><i class="growy" style="height:100%;--k:var(--${i === peak ? "a" : "c"});--d:${(.5 + i * .06).toFixed(2)}s"></i></u><span>${esc(k)}&#8203;</span></div>`).join("")}</div></div>`; };
const topOf = rows => rows.reduce((best, r, i) => r[1] > rows[best][1] ? i : best, 0);
// 星座圖：數字越大，星星越高、越亮
const sky = rows => {
  const max = Math.max(1, ...rows.map(r => r[1])), hi = topOf(rows), pt = rows.map((r, i) => [70 + i * 820 / Math.max(1, rows.length - 1), 700 - 560 * r[1] / max]);
  return `<div class="mid"><svg viewBox="0 0 960 860" style="width:100%;height:100%" aria-hidden="true"><path class="draw" pathLength="1" style="--d:.5s;--t:2s" d="M${pt.map(p => p.map(Math.round)).join("L")}" fill="none" stroke="var(--on)" stroke-opacity=".6" stroke-width="3"/>${rows.map(([k, v], i) => `<g class="fade" ${at(.5 + i * 2 / rows.length)}><circle class="star" style="--k:var(--${i === hi ? "a" : "b"})" cx="${pt[i][0].toFixed(0)}" cy="${pt[i][1].toFixed(0)}" r="${(7 + 17 * v / max).toFixed(1)}"/>${rows.length < 7 || i === hi ? `<text x="${pt[i][0].toFixed(0)}" y="${(pt[i][1] - 46).toFixed(0)}" text-anchor="middle" font-size="40" fill="var(--on)">${v.toLocaleString("en-US")}</text>` : ""}<text x="${pt[i][0].toFixed(0)}" y="800" text-anchor="middle" font-size="${rows.length < 7 ? 40 : 32}" fill="var(--on)">${esc(k)}</text></g>`).join("")}</svg></div>`;
};
const SCENE = {
  months:c => `${head(c)}${cols(c.rows.map(r => [...r, 1]), topOf(c.rows))}${foot(c, 1.6)}`,
  big:c => `<div class="mid col">${paper(`<h1>${esc(c.title)}</h1><div class="hero"><b data-v="${esc(c.hero)}" style="--d:.5s">${esc(c.hero)}</b></div>${ps(c.lines, 1.6)}`, 0, -1)}</div>`,
  bars(c) {
    const max = Math.max(1, ...c.rows.map(r => r[1]));
    return `${head(c)}<div class="mid"><div class="ybars">${c.rows.map(([k, v], i) => `<div class="ybar growy" style="height:${v / max * 100}%;${color(i)};--d:${.6 + i * .4}s"><span>${v.toLocaleString("en-US")}</span><span>${esc(k)}</span></div>`).join("")}</div></div>${foot(c, 2)}`;
  },
  rank(c) {
    const max = c.max || Math.max(1, ...c.rows.map(r => r[1]));
    return `${head(c)}<div class="mid col">${c.rows.map(([k, v], i) => `<div class="rank right" ${at(.5 + i * .3)}><div><span>${esc(k)}</span><small>${v.toLocaleString("en-US")} ${esc(c.unit)}</small></div><i class="growx" style="width:${v / max * 100}%;${color(i)};--d:${.8 + i * .3}s"></i></div>`).join("")}</div>${foot(c, 1 + c.rows.length * .3)}`;
  },
  clock(c) {
    const max = Math.max(...c.hours), pt = (h, r) => [450 + r * Math.sin(h * Math.PI / 12), 450 - r * Math.cos(h * Math.PI / 12)].map(v => v.toFixed(1));
    const spokes = c.hours.map((v, h) => `<path class="draw" pathLength="1" style="--d:${.6 + h * .08}s;--t:.5s" d="M${pt(h, 150)}L${pt(h, 150 + 235 * v / max)}" stroke="var(--${h === c.peak ? "a" : "c"})" stroke-width="${h === c.peak ? 42 : 28}"/>`).join("");
    const ticks = [0, 6, 12, 18].map(h => { const [x, y] = pt(h, 428); return `<text x="${x}" y="${+y + 13}" text-anchor="middle" font-size="38" fill="var(--on)">${h}</text>`; }).join("");
    return `${head(c)}<div class="mid"><svg viewBox="0 0 900 900" style="width:100%;height:100%" aria-hidden="true"><circle cx="450" cy="450" r="395" fill="var(--paper)" stroke="var(--ink)" stroke-width="7"/>${spokes}${ticks}<circle cx="450" cy="450" r="20" fill="var(--ink)"/></svg></div>${foot(c, 2.6)}`;
  },
  days(c) {
    const max = Math.max(...Object.values(c.days));
    const rows = Array.from({length:12}, (_, m) => { let s = ""; for (let d = 1; d <= 31; d++) { const v = c.days[`${String(m + 1).padStart(2, 0)}-${String(d).padStart(2, 0)}`]; if (v) s += `<circle cx="${92 + d * 27}" cy="${34 + m * 66}" r="${(15 * Math.sqrt(v / max)).toFixed(1)}" fill="var(--${v === max ? "a" : "c"})"/>`; } return `<g class="fade" ${at(.5 + m * .12)}><text x="70" y="${47 + m * 66}" text-anchor="end" font-size="34" fill="var(--ink)">${m + 1} 月</text>${s}</g>`; }).join("");
    return `${head(c)}<div class="paper mid" style="padding:30px 24px;--d:.3s"><svg viewBox="0 0 960 800" style="width:100%;height:100%" aria-hidden="true">${rows}</svg></div>${foot(c, 2)}`;
  },
  list:c => `${head(c)}<div class="mid col">${paper(`<div class="list">${c.rows.map(([k, t], i) => `<div class="rise" ${at(.7 + i * .3)}><b>${esc(k)}</b><span>${esc(t)}</span></div>`).join("")}</div>`, .3, .5)}</div>${foot(c, 1 + c.rows.length * .3)}`,
  chat:c => `${head(c)}<div class="chat">${c.msgs.map(([t, who, text, me], i) => `<div class="m ${me ? "me" : ""}" ${at(.6 + i * .8)}><div class="who">${esc(who)}</div><div class="line"><div class="bub">${esc(text)}</div><time>${esc(t)}</time></div></div>`).join("")}</div>`,
  end:c => `<div class="mid col">${paper(`<h1>${esc(c.title)}</h1><p class="rise" style="margin-top:.6em;--d:.6s">${md(c.lines[0])}</p><p class="rise" style="font-size:.65em;margin-top:1.4em;--d:1.2s">${md(c.lines[1])}</p><button class="again">再看一次</button>`, 0, -1)}</div>`,
};

const hourCols = c => `${head(c)}${cols(c.hours.map((v, h) => [h % 6 ? "" : h, v]), c.peak)}${foot(c, 2.2)}`;
// 自訂圖案的直條圖。art 收到 {x, y, h, w, k, few, hot}：中心、頂端、高度、寬度、顏色。lift 是圖案高出頂端多少，room 是上方要留的空間，center 是上下對稱
const plot = (rows, hot, art, {lift = 0, room = 0, center = false} = {}) => {
  const max = Math.max(1, ...rows.map(r => r[1])), step = 960 / rows.length, few = rows.length < 7, size = few ? 46 : 32, full = 740 - lift - room;
  return `<div class="mid plot"><svg viewBox="0 0 960 900" style="width:100%;height:100%" aria-hidden="true">${rows.map(([k, v], i) => {
    const x = (i + .5) * step, h = full * v / max, y = center ? 440 - h / 2 : 820 - h, w = Math.min(step * .82, 250);
    return `<g>${v ? art({x, y, h, w, few, hot:i === hot, k:`var(--${i === hot ? "a" : few ? "bc"[i % 2] : "c"})`, d:`--d:${(.4 + i * (few ? .4 : .06)).toFixed(2)}s`}) : ""}${few || rows.length < 13 || i === hot ? `<text class="fade" ${at(1 + i * .08)} x="${x}" y="${(y - lift - 14).toFixed(0)}" text-anchor="middle" font-size="${size}" fill="var(--ink)">${v ? v.toLocaleString("en-US") : ""}</text>` : ""}<text x="${x}" y="876" text-anchor="middle" font-size="${size}" fill="var(--ink)">${esc(k)}</text></g>`;
  }).join("")}</svg></div>`;
};
const hours = c => c.hours.map((v, h) => [h % 6 ? "" : h, v]);
// 用同一種圖案畫月份、小時與少量比較
const drawn = (art, opt, wide = art, wideOpt = opt) => ({
  months:c => `${head(c)}${plot(c.rows, topOf(c.rows), art, opt)}${foot(c, 1.6)}`,
  bars:c => `${head(c)}${plot(c.rows, topOf(c.rows), wide, wideOpt)}${foot(c, 2)}`,
  clock:c => `${head(c)}${plot(hours(c), c.peak, art, opt)}${foot(c, 2.2)}`,
});
// 自訂圖案的 24 小時圓盤。ray 收到 (角度, 比例, 是否最高)，畫在朝上的方向
const dial = (c, face, ray, r = 330) => {
  const max = Math.max(...c.hours);
  return `${head(c)}<div class="mid"><svg viewBox="0 0 900 900" style="width:100%;height:100%" aria-hidden="true">${face}${c.hours.map((v, h) => v ? `<g transform="rotate(${h * 15} 450 450)"><g class="fade" ${at(.5 + h * .07)}>${ray(v / max, h === c.peak)}</g></g>` : "").join("")}${[0, 6, 12, 18].map(h => `<text x="${(450 + r * Math.sin(h * Math.PI / 12)).toFixed(0)}" y="${(464 - r * Math.cos(h * Math.PI / 12)).toFixed(0)}" text-anchor="middle" font-size="42" fill="var(--on)">${h}</text>`).join("")}</svg></div>${foot(c, 2.4)}`;
};
const n0 = v => v.toFixed(0);
// 十字繡：一格 32，畫滿該有的高度
const stitch = ({x, h, w, k, d}) => { const s = 32, nx = Math.max(1, Math.floor(w / s)), ny = Math.max(1, Math.round(h / s)); let p = ""; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const l = x - nx * s / 2 + i * s + 5, t = 820 - (j + 1) * s + 5; p += `M${n0(l)} ${n0(t)}l22 22m0-22l-22 22`; } return `<path class="fade" style="${d}" d="${p}" fill="none" stroke="${k}" stroke-width="9" stroke-linecap="round"/>`; };
// 音波：上下對稱的小方塊
const wave = ({x, y, h, w, k, d}) => { let p = ""; for (let t = 0; t < h / 2; t += 22) { const e = Math.min(15, h / 2 - t); p += `M${n0(x - w / 2)} ${n0(y + h / 2 - t - 2)}h${n0(w)}v${-e}h${n0(-w)}zM${n0(x - w / 2)} ${n0(y + h / 2 + t + 2)}h${n0(w)}v${e}h${n0(-w)}z`; } return `<path class="fade" style="${d}" d="${p}" fill="${k}"/>`; };
const amp = ({x, y, h, w, k, d}) => { const r = w * .36, n = Math.floor(h / (w * .86)); return `<g class="growy" style="${d}"><rect x="${n0(x - w / 2)}" y="${n0(y)}" width="${n0(w)}" height="${n0(h)}" fill="${k}"/>${Array.from({length:n}, (_, i) => `<circle cx="${x}" cy="${n0(820 - (i + .5) * h / n)}" r="${n0(r)}" fill="#120e10"/><circle cx="${x}" cy="${n0(820 - (i + .5) * h / n)}" r="${n0(r * .45)}" fill="${k}"/>`).join("")}</g>`; };
const crystal = ({x, y, h, w, k, d}) => { const b = Math.min(h * .4, w * .9), l = n0(x - w / 2), r = n0(x + w / 2), s = n0(y + b); return `<g class="growy" style="${d}"><path d="M${x} ${n0(y)}L${r} ${s}V820H${l}V${s}z" fill="${k}"/><path d="M${x} ${n0(y)}L${l} ${s}V820H${n0(x - w * .12)}z" fill="#fff" opacity=".42"/></g>`; };
const potion = ({x, y, h, w, k, d}) => { const u = w * .8, l = x - u / 2; return `<rect x="${n0(l + 12)}" y="${n0(y + 6)}" width="${n0(u - 24)}" height="${n0(Math.max(0, h - 18))}" rx="18" fill="${k}" class="growy" style="${d}"/><g fill="#fff" opacity=".5"><circle cx="${n0(x - 30)}" cy="${n0(y + h * .4)}" r="11"/><circle cx="${n0(x + 34)}" cy="${n0(y + h * .6)}" r="16"/><circle cx="${n0(x + 6)}" cy="${n0(y + h * .8)}" r="8"/></g><path d="M${n0(l - 16)} 62h${n0(u + 32)}M${n0(l)} 66V790q0 30 30 30h${n0(u - 60)}q30 0 30-30V66" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/>`; };
const flower = ({x, y, h, w, k, hot, d}) => { const r = Math.min(w * .3, 24); return `<path class="growy" style="${d}" d="M${x} 820V${n0(y)}M${x} ${n0(820 - h * .35)}q${n0(w * .45)} -6 ${n0(w * .42)} -34M${x} ${n0(820 - h * .5)}q${n0(-w * .45)} -6 ${n0(-w * .42)} -34" fill="none" stroke="#5a9e5f" stroke-width="7" stroke-linecap="round"/><g class="pop" style="${d}">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${n0(y - r * .85)}" rx="${n0(r * .62)}" ry="${n0(r * .85)}" fill="${k}" transform="rotate(${a} ${x} ${n0(y)})"/>`).join("")}<circle cx="${x}" cy="${n0(y)}" r="${n0(r * .5)}" fill="${hot ? "#ffe08a" : "#fff4c4"}"/></g>`; };
const tower = ({x, y, h, w, k, d}) => { const u = w * .72, l = x - u / 2; return `<g class="growy" style="${d}"><path d="M${n0(l)} 820V${n0(y)}h${n0(u)}V820z" fill="${k}"/><path d="M${n0(l - 24)} ${n0(y + 4)}L${x} ${n0(y - 118)}L${n0(l + u + 24)} ${n0(y + 4)}z" fill="var(--ink)"/>${h > 150 ? `<path d="M${x - 24} ${n0(y + 118)}v-44a24 24 0 0 1 48 0v44z" fill="#fff4c4"/>` : ""}${h > 330 ? `<path d="M${x - 40} 820v-86a40 40 0 0 1 80 0v86z" fill="var(--ink)" opacity=".6"/>` : ""}</g>`; };
const HEART = "M0 14C-34-8-22-36 0-20C22-36 34-8 0 14z";
// 奶茶杯：杯子高度固定，奶茶的高度代表數量
const cup = ({x, y, h, w, k, d}) => { const u = w * .84, l = x - u / 2; return `<path d="M${n0(x + 18)} 100L${n0(x + 44)} 0" stroke="var(--a)" stroke-width="20" stroke-linecap="round"/><rect class="growy" style="${d}" x="${n0(l + 8)}" y="${n0(y)}" width="${n0(u - 16)}" height="${n0(h)}" rx="22" fill="${k}" opacity=".85"/><g class="fade" style="--d:1.6s" fill="#4a2413">${h > 90 ? [[-.32, 30], [-.12, 26], [.1, 32], [.31, 27], [-.22, 66], [0, 70], [.21, 64]].map(([a, b]) => `<circle cx="${n0(x + a * u)}" cy="${820 - b}" r="17"/>`).join("") : ""}</g><rect x="${n0(l)}" y="104" width="${n0(u)}" height="720" rx="28" fill="none" stroke="var(--ink)" stroke-width="7"/><rect x="${n0(l - 12)}" y="88" width="${n0(u + 24)}" height="24" rx="12" fill="var(--a)"/>`; };
// 緞帶曲線：控制點只在水平方向移動，不會畫出比資料更高的點
const ribbon = (rows, hot) => {
  const max = Math.max(1, ...rows.map(r => r[1])), step = 900 / (rows.length - 1), pt = rows.map((r, i) => [30 + i * step, 800 - 640 * r[1] / max]), all = rows.length < 13;
  const line = pt.map(([x, y], i) => i ? `C${n0(x - step / 2)} ${n0(pt[i - 1][1])} ${n0(x - step / 2)} ${n0(y)} ${n0(x)} ${n0(y)}` : `M${n0(x)} ${n0(y)}`).join("");
  return `<div class="mid plot"><svg viewBox="0 0 960 900" style="width:100%;height:100%" aria-hidden="true"><path class="fade" style="--d:1.4s" d="${line}V820H30z" fill="var(--me)"/><path class="draw" pathLength="1" style="--d:.4s;--t:1.6s" d="${line}" fill="none" stroke="var(--c)" stroke-width="16" stroke-linecap="round"/>${rows.map(([k, v], i) => { const [x, y] = pt[i].map(n0); return `${all || i === hot ? `<g class="fade" ${at(.6 + i * .1)}><path d="${HEART}" transform="translate(${x} ${y}) scale(${i === hot ? 2 : .9})" fill="var(--${i === hot ? "a" : "b"})"/><text x="${x}" y="${y - (i === hot ? 72 : 40)}" text-anchor="middle" font-size="34" fill="var(--ink)">${v ? v.toLocaleString("en-US") : ""}</text></g>` : ""}<text x="${x}" y="870" text-anchor="middle" font-size="31" fill="var(--ink)">${esc(k)}</text>`; }).join("")}</svg></div>`;
};
// 各風格換掉的圖表；沒有列出的沿用 SCENE
const VARIANT = {
  cozy:{...drawn(stitch), clock:SCENE.clock},
  rock:{...drawn(wave, {center:true}, amp, {}), clock:c => dial(c, `<circle cx="450" cy="450" r="420" fill="#120e10"/><g fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3">${[390, 360, 330, 300, 270, 240, 210, 180].map(r => `<circle cx="450" cy="450" r="${r}"/>`).join("")}</g><circle cx="450" cy="450" r="130" fill="var(--b)"/><circle cx="450" cy="450" r="16" fill="#120e10"/>`, (v, hot) => `<path d="M450 306v${n0(-240 * v)}" stroke="var(--${hot ? "a" : "c"})" stroke-width="${hot ? 40 : 24}"/>`, 98)},
  myth:{...drawn(crystal, {}, potion, {room:90}), clock:c => dial(c, `<g class="spin" fill="none" stroke="var(--a)"><circle cx="450" cy="450" r="420" stroke-width="4"/><circle cx="450" cy="450" r="372" stroke-width="3"/><circle cx="450" cy="450" r="396" stroke-width="26" stroke-dasharray="5 26 14 18" opacity=".75"/></g><g fill="none" stroke="var(--a)" stroke-width="3" opacity=".8"><circle cx="450" cy="450" r="150"/><path d="M450 300L580 525H320zM450 600L320 375H580z"/></g>`, (v, hot) => `<path d="M450 ${n0(288 - 190 * v)}l${hot ? 24 : 15} ${n0(120 * v)}L450 292l${hot ? -24 : -15} ${n0(-70 * v - 4)}z" fill="var(--${hot ? "a" : "b"})"/>`, 100)},
  tale:{...drawn(flower, {lift:40}, tower, {lift:122}), clock:c => dial(c, `<circle cx="450" cy="450" r="430" fill="#fffaf0"/>`, (v, hot) => `<ellipse cx="450" cy="${n0(320 - 95 * v)}" rx="${hot ? 34 : 25}" ry="${n0(95 * v + 12)}" fill="var(--${hot ? "a" : "c"})"/>`, 88)},
  gals:{...drawn(cup, {room:90}), months:c => `${head(c)}${ribbon(c.rows, topOf(c.rows))}${foot(c, 1.8)}`, clock:c => `${head(c)}${ribbon(hours(c), c.peak)}${foot(c, 2.2)}`},
  game:{clock:hourCols},
  mag:{clock:hourCols},
  star:{
    bars:c => `${head(c)}${sky(c.rows)}${foot(c, 2.4)}`,
    months:c => `${head(c)}${sky(c.rows)}${foot(c, 2.4)}`,
    // 每一列是一顆星，面積代表數量
    rank(c) {
      const max = c.max || Math.max(1, ...c.rows.map(r => r[1])), step = 860 / c.rows.length;
      return `${head(c)}<div class="mid"><svg viewBox="0 0 960 860" style="width:100%;height:100%" aria-hidden="true">${c.rows.map(([k, v], i) => { const y = (i + .5) * step, x = 130 + (i % 2) * 90, name = [...k]; return `<g class="fade" ${at(.4 + i * .3)}><circle class="star" style="--k:var(--${"abc"[i % 3]})" cx="${x}" cy="${y.toFixed(0)}" r="${(Math.min(64, step * .44) * Math.sqrt(v / max) + 3).toFixed(1)}"/><text x="${x + 110}" y="${(y - 4).toFixed(0)}" font-size="50" fill="var(--on)">${esc(name.length > 12 ? name.slice(0, 11).join("") + "…" : k)}</text><text x="${x + 110}" y="${(y + 48).toFixed(0)}" font-size="38" fill="var(--on)" opacity=".85">${v.toLocaleString("en-US")} ${esc(c.unit)}</text></g>`; }).join("")}</svg></div>${foot(c, 1 + c.rows.length * .3)}`;
    },
    clock(c) {
      const max = Math.max(...c.hours), pt = (h, r) => [450 + r * Math.sin(h * Math.PI / 12), 450 - r * Math.cos(h * Math.PI / 12)].map(v => v.toFixed(1));
      return `${head(c)}<div class="mid"><svg viewBox="0 0 900 900" style="width:100%;height:100%" aria-hidden="true"><circle class="draw" pathLength="1" style="--d:.3s;--t:2s" cx="450" cy="450" r="330" fill="none" stroke="var(--on)" stroke-opacity=".45" stroke-width="3"/>${c.hours.map((v, h) => { const [x, y] = pt(h, 330); return `<g class="fade" ${at(.4 + h * .08)}><circle class="star" style="--k:var(--${h === c.peak ? "a" : "b"})" cx="${x}" cy="${y}" r="${(4 + 38 * Math.sqrt(v / max)).toFixed(1)}"/></g>`; }).join("")}${[0, 6, 12, 18].map(h => { const [x, y] = pt(h, 235); return `<text x="${x}" y="${+y + 13}" text-anchor="middle" font-size="40" fill="var(--on)">${h}</text>`; }).join("")}</svg></div>${foot(c, 2.4)}`;
    },
  },
};

/* ---------- 音樂 ---------- */
const music = {
  // 進頁面就先解碼，按下開始才出聲
  load() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (navigator.audioSession) navigator.audioSession.type = "playback";  // iPhone 靜音鍵開著也能播
    this.ctx = new AC({latencyHint:"playback"}); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.bufs = SONGS.map(s => new Promise((ok, no) => this.ctx.decodeAudioData(Uint8Array.from(atob(s.mp3), c => c.charCodeAt(0)).buffer, ok, no)));
    this.bufs.forEach(b => b.catch(e => console.error("音樂解碼失敗", e)));
  },
  start() { if (this.ctx) { this.on = true; this.ctx.resume(); } },
  // 換幕時淡出舊的、淡入新的
  async play(mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    const id = this.id = (this.id || 0) + 1;
    const buffer = await this.bufs[mood - 1], {pad, loop} = SONGS[mood - 1], t = this.ctx.currentTime;
    if (id !== this.id) return;
    if (this.src && this.ctx.state !== "running") { this.src.stop(); this.src.disconnect(); }  // 靜音時時鐘凍結，排淡出會疊在一起
    else if (this.src) { this.fade.gain.setValueAtTime(1, t); this.fade.gain.linearRampToValueAtTime(0, t + .6); this.src.stop(t + .7); }
    this.fade = this.ctx.createGain(); this.fade.gain.setValueAtTime(0, t); this.fade.gain.linearRampToValueAtTime(1, t + (this.src ? .3 : .02)); this.fade.connect(this.master);
    this.src = Object.assign(this.ctx.createBufferSource(), {buffer, loop:true, loopStart:pad, loopEnd:pad + loop});
    this.src.connect(this.fade); this.src.start(t, pad);
  },
  // 靜音、暫停、切到別的分頁、按住超過 0.3 秒時停；快速點擊翻頁不中斷
  update() {
    if (!this.on) return;
    this.play(Math.ceil(CARDS[cur].p * SONGS.length / 6)).catch(() => {});
    clearTimeout(this.timer);
    const apply = () => {
      const off = document.body.classList.contains("muted") || (!still && paused) || held || document.hidden, g = this.master.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setTargetAtTime(off ? 0 : 1, t, .05);
      if (off) this.timer = setTimeout(() => this.ctx.suspend(), 250); else this.ctx.resume();
    };
    if (held && !document.hidden) this.timer = setTimeout(apply, 300); else apply();
  }
};
if (shot == null) music.load();

/* ---------- 播放 ---------- */
const still = shot != null || matchMedia("(prefers-reduced-motion: reduce)").matches;  // 使用者要求減少動態時，直接顯示完成畫面，手動翻頁
let cur = -1, page, clock = 0, last = 0, dur = 1e9, counters = [], paused = false, held = 0;

function show(i, back = false) {
  if (i < 0 || i >= CARDS.length) return;
  const old = page, c = CARDS[i];
  stage.querySelectorAll(".page.out").forEach(x => x.remove());
  if (old) { old.className = `page out ${back ? "back" : ""}`; old.inert = true; old.addEventListener("animationend", e => e.target === old && old.remove()); if (still) old.remove(); }
  cur = i; clock = 0;
  document.body.dataset.p = c.p;
  page = document.createElement("section");
  page.className = `page ${old ? "in" : ""} ${back ? "back" : ""}`;
  page.setAttribute("aria-label", `第 ${i + 1} 頁，共 ${CARDS.length} 頁`);
  const type = style === "star" && c.type === "bars" && c.id ? "rank" : c.type;  // 星空的折線只給有時間順序的資料
  page.innerHTML = (VARIANT[style]?.[type] || SCENE[type])(c);
  stage.append(page);
  page.classList.add("measure"); shrink(); page.classList.remove("measure");  // 進場動畫的位移會讓高度量錯
  counters = [...page.querySelectorAll("b[data-v]")].map(el => { el.style.minWidth = Math.ceil(el.offsetWidth) + "px"; return {el, v:+el.dataset.v.replaceAll(",", ""), s:el.dataset.v, t:(parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0) * 1000 + 150}; });
  const end = Math.max(...page.getAnimations({subtree:true}).map(a => a.effect.getComputedTiming().endTime).filter(Number.isFinite), 0);
  dur = Math.max(end + 3000, page.textContent.length * 90 + 2500);
  [...bars.children].forEach((b, k) => b.style.setProperty("--v", k < i ? 1 : 0));
  page.querySelector(".again")?.addEventListener("click", () => go(-cur));
  if (shot == null) document.getElementById("said").textContent = `第 ${i + 1} 頁，共 ${CARDS.length} 頁。${page.innerText}`;  // 讓螢幕閱讀器念出這一頁
  if (still) clock = 1e6;
  draw(); music.update();
}
// 內容放不下時縮小字級。每一區塊都不能超出版面，也不能擠出自己的框
function shrink() {
  const over = () => { const kids = [...page.children]; return kids.some(x => x.offsetTop + x.offsetHeight > page.clientHeight - 60 || x.offsetLeft < 0 || x.offsetLeft + x.offsetWidth > page.clientWidth - 30 || (x.matches(".mid,.chat,.top") && (x.scrollHeight > x.clientHeight + (x.matches(".top") ? 60 : 4) || x.scrollWidth > x.clientWidth + 90))); };
  for (let z = 1; z >= .4; z -= .04) { page.style.setProperty("--z", z.toFixed(2)); if (!over()) break; }
}
function draw() {
  for (const k of counters) { const x = Math.min(1, Math.max(0, (clock - k.t) / 1300)); const s = x === 1 ? k.s : Math.round(k.v * (1 - (1 - x) ** 3)).toLocaleString("en-US"); if (k.el.textContent !== s) k.el.textContent = s; }
  bars.children[cur].style.setProperty("--v", still ? 1 : Math.min(1, clock / dur));
}
function tick(now) {
  if (cur >= 0 && !paused && !held && !document.hidden) {
    clock += Math.min(1000, now - last); draw();
    if (!still && clock >= dur && cur < CARDS.length - 1) show(cur + 1);
  }
  last = now; requestAnimationFrame(tick);
}
const sync = () => { document.body.classList.toggle("paused", !still && (paused || !!held)); document.getElementById("pause").setAttribute("aria-pressed", paused); music.update(); };
const toggle = () => { if (still) return; paused = !paused; sync(); };
const go = step => { if (!still) { paused = false; sync(); } show(cur + step, step < 0); };

/* 點右／左翻頁、左右滑、按住暫停、鍵盤 */
let down = null;
addEventListener("pointerdown", e => { if (cur < 0 || e.target.closest("button,input") || !e.isPrimary || e.button) return; down = {id:e.pointerId, x:e.clientX, t:performance.now()}; held = performance.now(); sync(); });
addEventListener("pointerup", e => {
  if (e.pointerId !== down?.id) return;
  const dx = e.clientX - down.x, quick = performance.now() - down.t < 300; down = null; held = 0; sync();
  if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); else if (quick) go(e.clientX < innerWidth * .35 ? -1 : 1);
});
addEventListener("pointercancel", e => { if (e.pointerId !== down?.id) return; down = null; held = 0; sync(); });
addEventListener("contextmenu", e => e.preventDefault());
addEventListener("keydown", e => {
  if (cur < 0) return;
  if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
  else if (e.key === " " && !e.target.closest("button,input")) { e.preventDefault(); toggle(); }
});
document.getElementById("pause").addEventListener("click", toggle);
const fit = () => {  // 比 9:16 長的手機，把版面拉高用滿螢幕。不用 innerWidth：手機會把超出的內容也算進去
  const {clientWidth: w, clientHeight: h} = document.body, k = Math.min(w / 1080, h / 1920);
  document.body.style.setProperty("--s", k); stage.style.setProperty("--h", Math.min(2340, h / k) + "px");
};
addEventListener("resize", () => { fit(); if (page) shrink(); }); fit();
if (shot == null) requestAnimationFrame(t => { last = t; tick(t); });
else { document.body.classList.add("shot"); if (shot) start(); document.getAnimations().forEach(a => { try { a.finish(); } catch { a.pause(); } }); }
// 瀏覽器規定要先點一下才能出聲，所以從封面開始
function start() { document.getElementById("cover").remove(); document.body.classList.add("started"); music.start(); show(0); }
document.getElementById("mute").addEventListener("click", e => { e.currentTarget.setAttribute("aria-pressed", document.body.classList.toggle("muted")); music.update(); });
document.addEventListener("visibilitychange", () => music.update());
globalThis.film?.({show, seek(t) { clock = t; draw(); }, pause() { paused = true; }, songs:SONGS, cards:CARDS, get dur() { return dur; }, get counters() { return counters; }});  // 只有製作影片時才有 film()，見 film.js
}
