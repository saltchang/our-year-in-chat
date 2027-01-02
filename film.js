// 把回顧畫成 MP4 影片。這三個函式會整段寫進製作影片用的 iframe，不能使用外部變數。成品裡沒有這些程式
"use strict";
// P 是 player.js 交出來的播放器。逐格把畫面轉成圖片，再編碼成影片
async function film(P) {
  const tell = (x, move = []) => parent.postMessage(x, "*", move);  // 這個 iframe 只會放在製作頁裡
  try {
    const W = 720, H = 1280, k = W / 1080, fps = 30, slow = 10, batch = 10, $ = id => document.getElementById(id), stage = $("stage"), body = document.body;
    const canvas = new OffscreenCanvas(W, H), out = canvas.getContext("2d", {alpha:false}), clean = new OffscreenCanvas(1080, 1920), still = clean.getContext("2d", {alpha:false}); out.imageSmoothingQuality = "high";

    /* 編碼 */
    const chunks = []; let desc, fail, now = 0, n = 0;
    const enc = new VideoEncoder({error:e => { fail = e; }, output:(c, m) => {
      if (m?.decoderConfig?.description) desc = new Uint8Array(m.decoderConfig.description);
      const b = new Uint8Array(c.byteLength); c.copyTo(b); chunks.push({b, t:c.timestamp, key:c.type === "key"});
    }});
    enc.configure({codec:"avc1.42001f", width:W, height:H, bitrate:3.5e6, framerate:fps, avc:{format:"avc"}});
    const push = async ms => {
      while (!fail && enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 1));
      if (fail) throw fail;
      const f = new VideoFrame(canvas, {timestamp:Math.round(now * 1000), duration:Math.round(ms * 1000)});
      enc.encode(f, {keyFrame:n++ % 60 === 0}); f.close(); now += ms;
    };

    /* 畫面。每一格都是凍結的頁面：動畫先算成那個時間點的數值。多格上下排在同一張圖，比較省記憶體。
       先用原始大小畫，再縮小：iPhone 的瀏覽器在縮放時會切掉陰影 */
    const text = x => new XMLSerializer().serializeToString(x), esc = x => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const css = esc([...document.querySelector("style").sheet.cssRules].filter(r => !/data-style=/.test(r.selectorText || "") || r.selectorText.includes(`"${body.dataset.style}"`)).map(r => r.cssText).join("\n") + "*,*::before,*::after{animation-play-state:paused!important;transition:none!important}#cover em,#cover small{display:none!important}.again{visibility:hidden!important}");
    const defs = text(document.querySelector("body > svg")) + text($("decor"));
    let mark = 0;
    const moving = () => {
      const m = new Map();
      for (const a of document.getAnimations()) {
        const {target:e, pseudoElement:p} = a.effect; a.pause();
        if (!a.animationName || !e.isConnected) continue;
        const sel = `[data-n="${e.dataset.n ??= ++mark}"]${p || ""}`, x = m.get(sel) || {sel, e, p, old:!!e.closest(".out") && !e.matches(".out"), anims:[], props:new Set()};  // 正在離開的那一頁，裡面的動畫都已經播完
        for (const f of a.effect.getKeyframes()) for (const k in f) if (!/^(offset|computedOffset|easing|composite)$/.test(k)) x.props.add(k.replace(/[A-Z]/g, c => "-" + c.toLowerCase()));
        x.anims.push(a); m.set(sel, x);
      }
      return [...m.values()];
    };
    const jump = (list, t) => { for (const x of list) for (const a of x.anims) a.currentTime = x.old ? 99000 : t; };
    // 把動畫算成那個時間點的數值。iPhone 的瀏覽器在圖片裡不會照負的延遲跳到那個時間
    const freeze = (list, t) => {
      jump(list, t);
      return list.map(({sel, e, p, props}) => { const c = getComputedStyle(e, p); return [sel, "animation:none!important;" + [...props].map(k => `${k}:${c.getPropertyValue(k)}!important`).join(";")]; });
    };
    const picture = frames => {
      const rules = frames.map((x, f) => x.rules.map(([sel, v]) => `[data-f="${f}"]${sel},[data-f="${f}"] ${sel}{${v}}`).join("")).join("");
      const cells = frames.map(({bg, html}, f) => `<foreignObject x="0" y="${f * 1920}" width="1080" height="1920"><body xmlns="http://www.w3.org/1999/xhtml" class="started" data-f="${f}" ${body.dataset.n ? `data-n="${body.dataset.n}"` : ""} data-p="${body.dataset.p || 1}" data-style="${body.dataset.style}" style="--s:1;position:relative;inset:auto;width:1080px;height:1920px;overflow:hidden;${bg}">${defs}<main id="stage" style="--h:1920px;left:0;top:0;transform:none;isolation:isolate">${html}</main></body></foreignObject>`).join("");
      return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error("畫面轉不成圖片")); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${1920 * frames.length}"><style>${css}${esc(rules)}</style>${cells}</svg>`); });
    };
    const paint = async (frames, over) => {
      for (let a = 0; a < frames.length; a += batch) {
        const some = frames.slice(a, a + batch), img = await picture(some);
        for (let f = 0; f < some.length; f++) {
          // Safari 直接畫時，圖裡的陰影會上下顛倒或被切掉，所以先轉成點陣圖。Chromium 不允許這樣做
          if (/^Apple/.test(navigator.vendor)) { const b = await createImageBitmap(img, 0, f * 1920, 1080, 1920); still.drawImage(b, 0, 0); b.close(); } else still.drawImage(img, 0, -f * 1920);
          out.drawImage(clean, 0, 0, W, H); over?.(some[f].t); await push(1000 / fps);
        }
      }
    };

    /* 封面播 1 秒，再停 1.5 秒 */
    const intro = moving(), cover = text($("cover"));  // 先編號再轉成文字
    await paint(Array.from({length:fps}, (_, f) => ({rules:freeze(intro, f * 1000 / fps), t:0, bg:"", html:cover})));
    for (let f = 0; f < 1.5 * slow; f++) await push(1000 / slow);
    $("cover").remove(); body.classList.add("started"); body.style.transition = "none"; P.pause();

    const color = (e, name) => getComputedStyle(e)[name], pen = body.appendChild(document.createElement("i")), turns = []; pen.style.color = "var(--on)";
    let last = color(body, "backgroundColor");
    for (let i = 0; i < P.cards.length; i++) {
      P.show(i); turns.push({at:now / 1000, p:P.cards[i].p});
      const list = moving(), bg = color(body, "backgroundColor"), ink = color(pen, "color"), dur = P.dur;
      const bars = t => { const c = P.cards.length, w = (1000 - 7 * (c - 1)) / c; out.fillStyle = ink; for (let j = 0; j < c; j++) { const x = 40 + j * (w + 7); out.globalAlpha = .24; out.fillRect(x * k, 30 * k, w * k, 7 * k); out.globalAlpha = 1; out.fillRect(x * k, 30 * k, w * k * (j < i ? 1 : j > i ? 0 : t / dur), 7 * k); } };
      const end = Math.min(dur, 40 + Math.max(500, ...document.getAnimations().map(a => a.effect.getComputedTiming().endTime).filter(Number.isFinite), ...P.counters.map(c => c.t + 1300)));
      const frames = []; let t = 0;
      for (; t < end; t += 1000 / fps) {
        P.seek(t); if (t > 700) stage.querySelector(".page.out")?.remove();
        frames.push({rules:freeze(list, t), t, bg:t < 500 ? `background-color:color-mix(in srgb,${bg} ${(t / 5).toFixed(0)}%,${last});` : "", html:[...stage.querySelectorAll(".page")].map(text).join("")});
      }
      jump(list, 0);  // 回到開頭，換頁時才找得到這一頁的動畫
      await paint(frames, bars);
      // shortcut: 動畫播完後只更新進度條，所以不斷循環的裝飾動畫會停住；要讓它們繼續動時，這段也要逐格畫
      for (; t < dur; t += 1000 / slow) { out.drawImage(clean, 0, 0, W, H); bars(t); await push(1000 / slow); }
      last = bg; tell({page:i + 1, of:P.cards.length});
    }
    await enc.flush(); if (fail) throw fail; enc.close();
    const file = filmFile({W, H, chunks, desc, total:now, sound:await filmSound(P.songs, turns, now / 1000)});
    tell({file:file.buffer}, [file.buffer]);
  } catch (e) { tell({error:e?.name || "Error"}); }
}
// 音樂和播放器一樣依主題換段、淡入淡出。每次只算 20 秒，省記憶體
async function filmSound(songs, pages, secs) {
  if (!songs.length) return null;
  const rate = 48000, part = 20, chunks = [], base = {sampleRate:rate, numberOfChannels:2, bitrate:128000}; let fail;
  const aac = (await AudioEncoder.isConfigSupported({...base, codec:"mp4a.40.2"})).supported;  // Linux 的瀏覽器沒有 AAC
  const enc = new AudioEncoder({error:e => { fail = e; }, output:c => {
    const b = new Uint8Array(c.byteLength); c.copyTo(b); chunks.push({b, d:aac ? 1024 : Math.round(c.duration * rate / 1e6)});
  }});
  enc.configure({...base, codec:aac ? "mp4a.40.2" : "opus"});
  const turns = [], bufs = {};
  for (const {p, at} of pages) { const m = Math.ceil(p * songs.length / 6) - 1; if (turns.at(-1)?.m !== m) turns.push({m, at:turns.length ? at : 0}); }
  turns.forEach((x, i) => { x.to = turns[i + 1]?.at ?? secs; });
  // 音量照著轉折點走，點和點之間是直線
  const ramp = (gain, pts, from, to) => {
    const at = t => { const i = pts.findIndex(x => x[0] >= t); if (i < 1) return pts.at(i)[1]; const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); };
    gain.setValueAtTime(at(from), 0); for (const [t, v] of pts) if (t > from && t < to) gain.linearRampToValueAtTime(v, t - from); gain.linearRampToValueAtTime(at(to), to - from);
  };
  for (let from = 0; from < secs; from += part) {
    const to = Math.min(secs, from + part), len = Math.round((to - from) * rate), ctx = new OfflineAudioContext(2, len, rate), master = ctx.createGain(); master.connect(ctx.destination);
    ramp(master.gain, [[0, 1], [Math.max(0, secs - 1.5), 1], [secs, 0]], from, to);
    for (const x of turns) {
      if (x.at >= to) continue;
      if (x.to + .6 <= from) { delete bufs[x.m]; continue; }
      const {pad, loop, mp3} = songs[x.m], fade = ctx.createGain(), src = ctx.createBufferSource();
      src.buffer = bufs[x.m] ||= await ctx.decodeAudioData(Uint8Array.from(atob(mp3), c => c.charCodeAt(0)).buffer);
      src.loop = true; src.loopStart = pad; src.loopEnd = pad + loop;
      ramp(fade.gain, [[x.at, 0], [x.at + .3, 1], [Math.max(x.at + .3, x.to), 1], [x.to + .6, 0]], from, to);
      src.connect(fade).connect(master); src.start(Math.max(0, x.at - from), pad + Math.max(0, from - x.at) % loop);
    }
    const pcm = await ctx.startRendering(), data = new Float32Array(len * 2); data.set(pcm.getChannelData(0)); data.set(pcm.getChannelData(1), len);
    const a = new AudioData({format:"f32-planar", sampleRate:rate, numberOfFrames:len, numberOfChannels:2, timestamp:Math.round(from * 1e6), data}); enc.encode(a); a.close();
    while (!fail && enc.encodeQueueSize) await new Promise(r => setTimeout(r, 5));
    if (fail) throw fail;
  }
  await enc.flush(); if (fail) throw fail; enc.close();
  return {aac, chunks, rate};
}
// 最小的 MP4 封裝。索引放在前面，傳到手機可以邊載邊播
function filmFile({W, H, chunks, desc, total, sound}) {
  const ints = (size, set) => (...v) => { const b = new Uint8Array(v.length * size), d = new DataView(b.buffer); v.forEach((x, i) => d[set](i * size, x)); return b; };
  const u32 = ints(4, "setUint32"), u16 = ints(2, "setUint16"), u8 = (...v) => new Uint8Array(v), z = n => new Uint8Array(n), s = t => new TextEncoder().encode(t);
  const cat = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const box = (name, ...a) => { const c = cat(a); return cat([u32(c.length + 8), s(name), c]); }, full = (name, flags, ...a) => box(name, u32(flags), ...a);
  const list = a => { const b = new Uint8Array(a.length * 4), d = new DataView(b.buffer); a.forEach((x, i) => d.setUint32(i * 4, x)); return b; };
  const unity = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);
  const runs = d => { const r = []; for (const x of d) if (r.at(-1)?.[1] === x) r.at(-1)[0]++; else r.push([1, x]); return list([r.length, ...r.flat()]); };
  const trak = (id, video, scale, durs, sizes, entry, keys, offset) => {
    const len = durs.reduce((a, b) => a + b, 0);
    return box("trak", full("tkhd", 3, u32(0, 0, id, 0, Math.round(len / scale * 1000), 0, 0), u16(0, video ? 0 : 1, video ? 0 : 256, 0), unity, u32(video ? W * 65536 : 0, video ? H * 65536 : 0)),
      box("mdia", full("mdhd", 0, u32(0, 0, scale, len), u16(0x55c4, 0)), full("hdlr", 0, u32(0), s(video ? "vide" : "soun"), z(12), s("x\0")),
        box("minf", video ? full("vmhd", 1, z(8)) : full("smhd", 0, z(4)), box("dinf", full("dref", 0, u32(1), full("url ", 1))),
          box("stbl", full("stsd", 0, u32(1), entry), full("stts", 0, runs(durs)), ...(keys ? [full("stss", 0, list([keys.length, ...keys]))] : []), full("stsc", 0, u32(1, 1, sizes.length, 1)), full("stsz", 0, list([0, sizes.length, ...sizes])), full("stco", 0, u32(1, offset))))));
  };
  const scale = 90000, end = Math.round(total * 90), at = chunks.map(c => Math.round(c.t * scale / 1e6)), durs = at.map((t, i) => (at[i + 1] ?? end) - t);
  const video = box("avc1", z(6), u16(1), z(16), u16(W, H), u32(0x480000, 0x480000, 0), u16(1), z(32), u16(24, 0xffff), box("avcC", desc)); let audio;
  if (sound) {
    const head = [z(6), u16(1), z(8), u16(2, 16, 0, 0), u32(sound.rate * 65536)], d = new Uint8Array([17, 144]);  // AAC-LC、48 kHz、雙聲道。不用編碼器給的設定，因為 iOS 26 的格式不同，會變成沒有聲音
    audio = sound.aac ? box("mp4a", ...head, full("esds", 0, u8(3, 23 + d.length, 0, 0, 0, 4, 15 + d.length, 64, 21, 0, 0, 0), u32(128000, 128000), u8(5, d.length), d, u8(6, 1, 2))) : box("Opus", ...head, box("dOps", u8(0, 2), u16(312), u32(sound.rate), u16(0), u8(0)));
  }
  const pics = chunks.map(c => c.b), notes = sound ? sound.chunks.map(c => c.b) : [], size = a => a.reduce((n, x) => n + x.length, 0);
  const ftyp = box("ftyp", s("isom"), u32(512), s("isomiso2avc1mp41"));
  const moov = from => box("moov", full("mvhd", 0, u32(0, 0, 1000, Math.round(total), 65536), u16(256, 0), z(8), unity, z(24), u32(3)),
    trak(1, true, scale, durs, pics.map(x => x.length), video, chunks.flatMap((c, i) => c.key ? [i + 1] : []), from), ...(sound ? [trak(2, false, sound.rate, sound.chunks.map(c => c.d), notes.map(x => x.length), audio, null, from + size(pics))] : []));
  const from = ftyp.length + moov(0).length + 8;
  return cat([ftyp, moov(from), u32(size(pics) + size(notes) + 8), s("mdat"), ...pics, ...notes]);
}
if (typeof module !== "undefined") module.exports = {filmFile};
