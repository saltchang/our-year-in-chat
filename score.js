// 背景音樂的樂譜與合成器，全部原創。由 make-music.py 算成音檔寫進 music.js，網頁本身不會載入這個檔案。
"use strict";
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function synth(ctx, reverb) {
  const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), wet = ctx.createGain(), verb = ctx.createConvolver(), rate = ctx.sampleRate;
  const ir = ctx.createBuffer(2, rate * 2.4, rate), noise = ctx.createBuffer(1, rate, rate), r = rnd(77);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * (1 - i / d.length) ** 3; }
  const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
  verb.buffer = ir; wet.gain.value = reverb; comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp); master.connect(wet).connect(verb).connect(comp); comp.connect(ctx.destination);
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const env = (t, vol, dur, a = .004) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(1e-4, t + a + dur); g.connect(master); return g; };
  const osc = (type, f, t, dur, to) => { const o = ctx.createOscillator(); if (typeof type === "string") o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + dur + .1); return o; };
  // 撥奏音色＝幾個泛音，各自的音量與衰減
  const TONE = {box:[[1,1,1.5],[4,.22,.5],[6.3,.08,.2]], marimba:[[1,1,.45],[3.9,.28,.12]], uke:[[1,1,.7],[2,.5,.4],[3,.28,.25],[4,.12,.15]], piano:[[1,1,1.9],[2,.4,1.2],[3,.16,.8],[4,.07,.5]], bell:[[1,1,3.2],[2.76,.2,1.4],[5.4,.06,.6]], epiano:[[1,1,1.4],[2,.18,.9],[3,.1,.5],[7,.07,.12]], pizz:[[1,1,.28],[2,.45,.16],[3,.2,.1]]};
  const pluck = (tone, n, t, v) => TONE[tone].forEach(([m, k, d]) => osc("sine", hz(n) * m, t, d, env(t, v * k, d)));
  const bass = (n, t, v, d) => osc("triangle", hz(n), t, d, env(t, v, d, .015));
  const pad = (notes, t, v, d, cut = 950) => notes.forEach(n => [-5, 6].forEach(cent => {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.frequency.value = cut; f.connect(g).connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d * 1.25);
    osc("sawtooth", hz(n), t, d * 1.25, f).detune.value = cent;
  }));
  // 有起有落的長音，給手風琴與方波用
  const hold = (type, n, t, v, d, cents = [0], cut = 9000) => cents.forEach(cent => {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.frequency.value = cut; f.connect(g).connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.linearRampToValueAtTime(v * .6, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d);
    osc(type, hz(n), t, d, f).detune.value = cent;
  });
  const wave = duty => { const im = new Float32Array(24), re = new Float32Array(24); for (let k = 1; k < 24; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); return ctx.createPeriodicWave(re, im, {disableNormalization:true}); };
  const kick = (t, v) => { const o = osc("sine", 120, t, .22, env(t, v, .2)); o.frequency.exponentialRampToValueAtTime(46, t + .12); };
  const hiss = (t, v, d, f) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = f > 4000 ? "highpass" : "bandpass"; b.frequency.value = f; s.connect(b).connect(env(t, v, d)); s.start(t, (t * 7) % .5); s.stop(t + d + .05); };
  // 破音吉他：幾個鋸齒波一起送進失真，再濾掉刺耳的高音
  const curve = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * 5));
  const crunch = (notes, t, v, d, cut = 2600) => {
    const pre = ctx.createGain(), dist = ctx.createWaveShaper(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    pre.gain.value = .4 / notes.length ** .5; dist.curve = curve; dist.oversample = "4x"; f.frequency.value = cut; pre.connect(dist).connect(f).connect(g).connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.linearRampToValueAtTime(v * .7, t + d * .85); g.gain.linearRampToValueAtTime(0, t + d);
    notes.forEach(n => [-6, 5].forEach(cent => { osc("sawtooth", hz(n), t, d, pre).detune.value = cent; }));
  };
  return {pluck, bass, pad, hold, wave, kick, hiss, crunch};
}
// 每一格是半拍。0 是休止；這個音會延續到下一個音
const lengths = tune => tune.map((n, k) => { if (!n) return 0; let j = k + 1; while (j < tune.length && !tune[j]) j++; return j - k; });

// play(樂器, 第幾段, 小節資料)。q 是一拍的秒數，at(k) 是第 k 個半拍的時間
const SCORES = {
scrap:{beats:4, reverb:.3, bpm:[98, 104, 100, 86, 66, 78],
  chords:[[48,64,67,71],[45,64,67,72],[41,65,69,72],[43,62,67,71],[40,64,67,71],[45,64,69,72],[38,65,69,72],[43,65,67,71]],
  tune:[[76,0,79,0,81,79,76,0],[72,0,76,0,74,0,72,0],[69,0,72,0,77,76,74,72],[74,0,0,0,71,0,74,0],[79,0,76,0,71,0,76,0],[81,0,79,76,72,0,76,0],[77,0,81,0,79,77,74,0],[74,0,71,0,74,0,0,0]],
  play({pluck, bass, pad, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const e = q / 2, sing = (tone, v) => tune.forEach((n, k) => n && pluck(tone, n, at(k), v));
    if (part === 1) { sing("box", .2); [0,1,2,1,0,1,2,1].forEach((c, k) => pluck("piano", ch[c], at(k), .05)); bass(root, t, .22, q * 1.6); bass(root + 7, at(4), .16, q * 1.4); kick(t, .4); kick(at(4), .34); [2, 6].forEach(k => hiss(at(k), .05, .09, 1800)); [1,3,5,7].forEach(k => hiss(at(k), .018, .04, 7000)); }
    if (part === 2) { sing("marimba", .26); [1,3,5,7].forEach(k => ch.forEach(n => pluck("marimba", n, at(k), .07))); [0,3,4,6].forEach(k => bass(root + (k === 6 ? 7 : 0), at(k), .2, e)); [0,2,4,6].forEach(k => kick(at(k), .36)); [2, 6].forEach(k => hiss(at(k), .09, .1, 1500)); }
    if (part === 3) { sing("uke", .17); [0,2,3,5,6].forEach(k => ch.forEach((n, j) => pluck("uke", n, at(k) + j * .016, k % 2 ? .035 : .055))); bass(root, t, .22, q * 1.5); bass(root, at(4), .16, q * 1.3); for (let k = 0; k < 8; k++) hiss(at(k), k % 2 ? .026 : .014, .05, 6000); kick(t, .32); }
    if (part === 4) { sing("piano", .17); pad(ch, t, .012, q * 4); [0,1,2,1].forEach((c, k) => pluck("piano", ch[c] - 12, at(k * 2 + 1), .07)); bass(root, t, .2, q * 3); }
    if (part === 5) { pad([root + 12, ...ch], t, .017, q * 4); tune.forEach((n, k) => n && k % 4 === 0 && pluck("bell", n, at(k), .13)); bass(root, t, .15, q * 3.6); }
    if (part === 6) { sing("box", .17); pad(ch, t, .013, q * 4); [0,1,2,1].forEach((c, k) => pluck("piano", ch[c], at(k * 2), .07)); bass(root, t, .18, q * 3); }
  }},

// 8 位元遊戲機：兩個方波、一個三角波低音、雜訊鼓
game:{beats:4, reverb:.04, bpm:[132, 116, 88],
  chords:[[48,60,64,67],[53,60,65,69],[50,62,65,69],[55,62,67,71],[45,60,64,69],[53,60,65,69],[55,62,65,71],[48,60,64,67]],
  tune:[[72,76,79,0,84,0,79,76],[77,0,81,79,77,0,72,0],[74,77,81,0,79,77,76,74],[79,0,74,0,71,74,79,0],[81,0,76,0,84,83,81,79],[77,79,81,0,77,0,72,0],[74,0,79,77,76,74,71,0],[72,0,76,0,72,0,0,0]],
  play({hold, bass, wave, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const e = q / 2, len = lengths(tune), lead = (duty, v, echo) => tune.forEach((n, k) => { if (!n) return; const d = Math.min(len[k], 3) * e * .92; hold(wave(duty), n, at(k), v, d); hold(wave(duty), n, at(k) + e * 1.5, v * echo, d * .8); });
    const arp = (duty, v, step) => { for (let k = 0; k < 8 / step; k++) hold(wave(duty), ch[[0,1,2,1][k % 4]], t + k * step * e, v, step * e * .8); };
    if (part === 1) { lead(.25, .13, .25); arp(.5, .035, .5); [0,1,2,3,4,5,6,7].forEach(k => bass(root + (k % 2 ? 12 : 0), at(k), .24, e * .9)); [0,3,4].forEach(k => kick(at(k), .4)); [2,6].forEach(k => hiss(at(k), .16, .1, 3000)); [1,3,5,7].forEach(k => hiss(at(k), .03, .03, 8000)); }
    if (part === 2) { lead(.5, .1, .2); [1,3,5,7].forEach(k => ch.forEach(n => hold(wave(.125), n, at(k), .04, e * .5))); [0,3,4,6].forEach(k => bass(root + (k === 6 ? 7 : 0), at(k), .26, e * 1.2)); [0,4].forEach(k => kick(at(k), .4)); [2,6].forEach(k => hiss(at(k), .1, .08, 3000)); }
    if (part === 3) { lead(.5, .085, .35); arp(.25, .04, 1); bass(root, t, .24, q * 3); }
  }},

// 電鋼琴、搖擺節奏與走動的低音
mag:{beats:4, reverb:.16, swing:.16, bpm:[106, 96, 78],
  chords:[[41,57,60,64,67],[40,55,59,62,67],[38,57,60,64,65],[36,55,59,64,67],[41,57,60,64,67],[40,55,59,62,67],[45,55,61,64,67],[43,57,59,64,65]],
  tune:[[0,0,76,0,79,76,0,72],[0,74,0,71,0,0,67,0],[0,0,72,0,76,0,77,76],[74,0,71,0,0,0,0,0],[0,0,76,79,0,81,0,79],[0,76,0,74,0,71,0,0],[0,73,0,76,0,79,0,76],[0,77,0,76,0,74,0,71]],
  play({pluck, bass, pad, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const e = q / 2, stab = (ks, v) => ks.forEach(k => ch.forEach((n, j) => pluck("epiano", n, at(k) + j * .006, v)));
    if (part === 1) { tune.forEach((n, k) => n && pluck("marimba", n, at(k), .2)); stab([0, 3, 6], .06); [[0,0],[3,0],[4,12],[6,7],[7,10]].forEach(([k, up]) => bass(root + up, at(k), .28, e * 1.1)); [0,3,4].forEach(k => kick(at(k), .42)); [2,6].forEach(k => hiss(at(k), .13, .12, 1900)); for (let k = 0; k < 8; k++) hiss(at(k), k % 2 ? .035 : .02, .04, 8000); }
    if (part === 2) { tune.forEach((n, k) => n && pluck("epiano", n, at(k), .17)); stab([1, 4], .055); [[0,0],[2,7],[4,12],[6,7]].forEach(([k, up]) => bass(root + up, at(k), .28, q * .9)); [2,6].forEach(k => hiss(at(k), .07, .16, 2400)); for (let k = 0; k < 8; k++) hiss(at(k), .02, .05, 7000); kick(t, .34); }
    if (part === 3) { tune.forEach((n, k) => n && pluck("epiano", n, at(k), .15)); stab([0], .07); pad(ch, t, .007, q * 4, 700); bass(root, t, .25, q * 2.2); bass(root + 7, at(5), .16, q); [2,6].forEach(k => hiss(at(k), .03, .2, 2400)); }
  }},

// 老電影院的華爾滋：手風琴、撥弦與鋼琴
film:{beats:3, reverb:.3, bpm:[152, 126, 92],
  chords:[[45,60,64,69],[50,62,65,69],[43,59,62,67],[48,60,64,67],[41,60,65,69],[50,62,65,69],[40,59,62,68],[45,60,64,69],[41,60,65,69],[43,59,62,67],[48,60,64,67],[45,60,64,69],[41,60,65,69],[50,62,65,69],[40,59,62,68],[45,60,64,69]],
  tune:[[76,0,0,0,72,76],[77,0,0,76,74,0],[74,0,0,0,71,74],[76,0,0,74,72,0],[72,0,77,0,81,0],[81,0,79,77,74,0],[80,0,76,0,74,71],[72,0,0,0,69,0],[81,0,0,0,77,81],[83,0,0,81,79,0],[84,0,79,0,76,0],[76,0,0,77,79,81],[81,0,77,0,72,0],[74,0,77,0,81,0],[80,0,83,0,80,76],[81,0,0,0,0,0]],
  play({pluck, hold, bass, pad}, part, {t, q, at, root, ch, tune}) {
    const len = lengths(tune), squeeze = v => tune.forEach((n, k) => n && hold("sawtooth", n, at(k), v, len[k] * q / 2 * .97, [-7, 7], 2600));
    if (part === 1) { squeeze(.05); pluck("pizz", root, t, .4); [2, 4].forEach(k => ch.forEach(n => pluck("pizz", n, at(k), .12))); bass(root, t, .2, q); }
    if (part === 2) { tune.forEach((n, k) => n && pluck("box", n, at(k), .19)); pluck("pizz", root, t, .34); [2, 4].forEach(k => ch.forEach(n => pluck("pizz", n, at(k), .09))); pad(ch, t, .008, q * 3); }
    if (part === 3) { tune.forEach((n, k) => n && pluck("piano", n, at(k), .19)); pad([root + 12, ...ch], t, .013, q * 3, 1200); bass(root, t, .2, q * 2.6); [2, 4].forEach((k, j) => pluck("piano", ch[j], at(k), .06)); }
  }},

// 緩慢的長音、鐘琴與流動的分解和弦
star:{beats:4, reverb:.75, bpm:[72, 66, 74],
  chords:[[48,64,67,71,74],[45,60,64,67,71],[41,60,64,67,69],[43,60,62,67,74],[40,59,62,67,71],[45,60,64,67,71],[41,57,60,64,67],[43,60,62,67,69]],
  tune:[[79,0,0,0,83,0,0,0],[84,0,0,0,76,0,0,0],[81,0,0,0,0,0,79,0],[74,0,0,0,0,0,0,0],[79,0,0,0,0,0,83,0],[88,0,0,0,84,0,0,0],[81,0,0,0,76,0,0,0],[79,0,0,0,74,0,0,0]],
  play({pluck, bass, pad}, part, {t, q, at, root, ch, tune}) {
    const ring = (tone, v) => tune.forEach((n, k) => n && pluck(tone, n, at(k), v));
    pad(ch, t, part === 2 ? .014 : .011, q * 4, part === 3 ? 1300 : 850); bass(root, t, .17, q * 3.6);
    if (part === 1) { ring("bell", .13); [0,2,1,3,2,1,3,2].forEach((c, k) => pluck("box", ch[c], at(k), .045)); }
    if (part === 2) ring("bell", .12);
    if (part === 3) { ring("piano", .16); [0,1,2,3,2,1,2,3].forEach((c, k) => pluck("piano", ch[c], at(k), .06)); ring("bell", .04); }
  }},

// 爐火邊的木吉他與鋼琴
cozy:{beats:4, reverb:.32, swing:.1, bpm:[88, 78, 66],
  chords:[[41,60,65,69],[45,60,64,69],[46,62,65,70],[48,60,64,67],[50,62,65,69],[45,60,64,69],[46,62,65,70],[41,60,65,69]],
  tune:[[72,0,77,0,76,77,0,0],[76,0,72,0,69,0,0,0],[70,0,74,0,77,0,74,0],[72,0,0,0,67,0,72,0],[74,0,77,0,81,0,77,0],[76,0,72,0,0,0,69,0],[70,72,74,0,77,0,74,72],[77,0,0,0,0,0,0,0]],
  play({pluck, bass, pad, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const sing = (tone, v, up = 0) => tune.forEach((n, k) => n && pluck(tone, n + up, at(k), v)), pick = v => [0,1,2,1,0,2,1,2].forEach((c, k) => pluck("uke", ch[c], at(k), v));
    if (part === 1) { sing("piano", .2); pick(.075); bass(root, t, .22, q * 1.8); bass(root + 7, at(4), .16, q * 1.6); kick(t, .28); kick(at(5), .18); [2,6].forEach(k => hiss(at(k), .035, .12, 2200)); [1,3,5,7].forEach(k => hiss(at(k), .014, .05, 7000)); }
    if (part === 2) { sing("epiano", .19); [2,3,6,7].forEach(k => ch.forEach((n, j) => pluck("uke", n, at(k) + j * .02, .045))); bass(root, t, .22, q * 2.6); pad(ch, t, .006, q * 4, 700); [2,6].forEach(k => hiss(at(k), .025, .14, 2200)); }
    if (part === 3) { sing("box", .14); sing("piano", .08, -12); pad(ch, t, .012, q * 4); [0,1,2,1].forEach((c, k) => pluck("piano", ch[c], at(k * 2 + 1), .05)); bass(root, t, .19, q * 3.4); }
  }},

// 破音吉他、鼓與低音，最後一段是慢版
rock:{beats:4, reverb:.12, bpm:[144, 124, 84],
  chords:[[40,52,59,64],[43,55,62,67],[45,57,64,69],[36,48,55,60],[40,52,59,64],[43,55,62,67],[38,50,57,62],[47,47,54,59]],
  tune:[[76,0,79,76,0,74,76,0],[74,0,71,0,74,0,79,0],[76,0,76,79,81,0,79,76],[79,0,0,76,0,0,74,0],[76,0,79,76,0,83,81,0],[79,0,74,0,71,0,74,0],[78,0,74,0,69,0,74,78],[75,0,78,0,83,0,0,0]],
  play({pluck, bass, crunch, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const e = q / 2, len = lengths(tune), solo = (v, cut) => tune.forEach((n, k) => n && crunch([n], at(k), v, len[k] * e * .95, cut)), snare = (k, v) => { hiss(at(k), v, .16, 1700); hiss(at(k), v * .5, .1, 5000); };
    if (part === 1) { solo(.075, 3200); for (let k = 0; k < 8; k++) { crunch(ch, at(k), k % 4 ? .05 : .075, k % 4 ? e * .55 : e * .95, k % 4 ? 1300 : 2600); bass(root, at(k), .2, e * .8); hiss(at(k), .05, .05, 8000); } [0,3,4].forEach(k => kick(at(k), .6)); [2,6].forEach(k => snare(k, .24)); }
    if (part === 2) { solo(.06, 2400); [[0,1.6],[3,.8],[4,.5],[6,1.6]].forEach(([k, d]) => crunch(ch, at(k), .065, e * d, 2200)); [0,2,3,4,6,7].forEach(k => bass(root + (k === 7 ? 12 : 0), at(k), .24, e)); [0,3,5].forEach(k => kick(at(k), .55)); [2,6].forEach(k => snare(k, .2)); for (let k = 0; k < 8; k += 2) hiss(at(k), .05, .07, 7500); }
    if (part === 3) { solo(.05, 2000); crunch(ch, t, .035, q * 3.9, 1100); [0,1,2,1,0,1,2,1].forEach((c, k) => pluck("uke", ch[c] + 12, at(k), .075)); bass(root, t, .24, q * 3); kick(t, .5); kick(at(5), .3); snare(4, .16); }
  }},

// 笛子、豎琴與遠方的鼓，多利安調式
myth:{beats:3, reverb:.6, bpm:[126, 104, 84],
  chords:[[38,62,65,69],[48,60,64,67],[38,62,65,69],[43,59,62,67],[41,60,65,69],[48,60,64,67],[45,60,64,69],[38,62,65,69],[46,62,65,70],[41,60,65,69],[48,60,64,67],[38,62,65,69],[43,59,62,67],[48,60,64,67],[45,61,64,69],[38,62,65,69]],
  tune:[[74,0,0,77,76,74],[72,0,0,0,67,0],[74,0,77,0,81,0],[83,0,0,81,79,0],[81,0,0,77,72,0],[79,0,76,0,72,0],[76,0,0,74,72,0],[74,0,0,0,0,0],[82,0,0,81,77,0],[81,0,0,0,77,0],[79,0,76,0,79,0],[81,0,0,77,74,0],[83,0,0,79,74,0],[76,0,79,0,84,0],[81,0,0,79,76,73],[74,0,0,0,0,0]],
  play({pluck, hold, bass, pad, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const len = lengths(tune), flute = v => tune.forEach((n, k) => { if (!n) return; const d = len[k] * q / 2; hold("triangle", n, at(k), v, d * .98, [-3, 4], 2400); hiss(at(k), v * .12, .08, 3000); }), harp = (v, up) => [0,1,2,0,1,2].forEach((c, k) => pluck("uke", ch[c] + (k > 2 ? 12 : 0) + up, at(k), v));
    if (part === 1) { flute(.13); harp(.08, 0); bass(root, t, .22, q * 2.4); kick(t, .5); kick(at(3), .26); [2,4,5].forEach(k => hiss(at(k), .03, .07, 1500)); }
    if (part === 2) { tune.forEach((n, k) => n && pluck("bell", n, at(k), .12)); harp(.07, 0); pad(ch, t, .009, q * 3); bass(root, t, .2, q * 2.8); kick(t, .3); }
    if (part === 3) { flute(.1); pad([root + 12, ...ch], t, .013, q * 3, 800); bass(root, t, .17, q * 2.8); [0,2,4].forEach((k, j) => pluck("box", ch[j] + 12, at(k), .05)); }
  }},

// 音樂盒圓舞曲
tale:{beats:3, reverb:.35, bpm:[156, 126, 96],
  chords:[[43,62,67,71],[42,62,66,69],[40,59,64,67],[48,60,64,67],[47,62,67,71],[45,60,64,69],[50,60,66,69],[43,62,67,71],[48,60,64,67],[47,62,67,71],[45,60,64,69],[43,62,67,71],[48,60,64,67],[47,62,67,71],[50,60,66,69],[43,62,67,71]],
  tune:[[83,0,0,81,79,0],[78,0,81,0,86,0],[83,0,79,0,76,0],[76,0,79,0,84,0],[83,0,0,84,86,0],[81,0,84,0,81,0],[78,0,81,0,78,74],[79,0,0,0,74,0],[84,0,83,0,84,0],[86,0,0,83,79,0],[81,0,79,0,81,0],[83,0,0,0,79,0],[84,0,88,0,84,0],[86,0,83,0,79,0],[81,0,78,0,74,78],[79,0,0,0,0,0]],
  play({pluck, bass, pad, hiss}, part, {t, q, at, root, ch, tune}) {
    const sing = (tone, v, up = 0) => tune.forEach((n, k) => n && pluck(tone, n + up, at(k), v)), waltz = (tone, v) => [2, 4].forEach(k => ch.forEach(n => pluck(tone, n, at(k), v)));
    if (part === 1) { sing("box", .18); sing("marimba", .1, -12); pluck("pizz", root, t, .4); waltz("pizz", .11); bass(root, t, .16, q); hiss(t, .02, .06, 7000); [2, 4].forEach(k => hiss(at(k), .012, .04, 8000)); }
    if (part === 2) { sing("piano", .15, -12); sing("bell", .05); pluck("pizz", root, t, .34); waltz("uke", .05); bass(root, t, .15, q * 2); }
    if (part === 3) { sing("box", .15); pad(ch, t, .012, q * 3, 1100); bass(root, t, .17, q * 2.8); [0,1,2].forEach((c, k) => pluck("piano", ch[c], at(k * 2), .06)); }
  }},

// 拍手、跳動的低音與電鋼琴
gals:{beats:4, reverb:.14, bpm:[120, 108, 92],
  chords:[[43,62,66,71],[45,61,64,69],[42,61,64,69],[47,62,66,69],[43,62,66,71],[45,61,64,69],[38,61,66,69],[38,62,66,69]],
  tune:[[78,0,81,0,0,78,76,0],[76,0,73,0,76,0,78,0],[76,0,73,0,0,69,73,0],[74,0,0,78,0,74,0,71],[71,0,74,78,0,81,0,78],[76,0,0,81,0,78,76,0],[78,0,74,0,81,0,78,0],[74,0,0,0,0,0,0,0]],
  play({pluck, bass, pad, kick, hiss}, part, {t, q, at, root, ch, tune}) {
    const e = q / 2, sing = (tone, v, up = 0) => tune.forEach((n, k) => n && pluck(tone, n + up, at(k), v)), stab = (ks, v) => ks.forEach(k => ch.forEach(n => pluck("epiano", n, at(k), v))), clap = (k, v) => [0, .012, .024].forEach(d => hiss(at(k) + d, v, .09, 1900));
    if (part === 1) { sing("marimba", .2); sing("box", .07, 12); stab([1,3,5,7], .055); for (let k = 0; k < 8; k++) { bass(root + (k % 2 ? 12 : 0), at(k), .24, e * .8); hiss(at(k), k % 2 ? .045 : .015, .05, 8000); } [0,2,4,6].forEach(k => kick(at(k), .5)); [2,6].forEach(k => clap(k, .09)); }
    if (part === 2) { sing("epiano", .18); stab([0,3,6], .05); [[0,0],[3,0],[4,12],[7,7]].forEach(([k, up]) => bass(root + up, at(k), .26, e * 1.3)); [0,3,4].forEach(k => kick(at(k), .42)); [2,6].forEach(k => clap(k, .07)); for (let k = 0; k < 8; k++) hiss(at(k), .02, .04, 8000); }
    if (part === 3) { sing("piano", .16); sing("bell", .03); stab([0,4], .055); pad(ch, t, .008, q * 4, 900); bass(root, t, .22, q * 2.4); [2,6].forEach(k => clap(k, .03)); }
  }},
};
const loopOf = (style, part) => 60 / SCORES[style].bpm[part - 1] * SCORES[style].beats * SCORES[style].chords.length;
// 整首重複兩次再多一小節，讓 make-music.py 剪出能無縫循環的一段。回傳 base64 的 float32 立體聲
async function render(style, part) {
  const s = SCORES[style], q = 60 / s.bpm[part - 1], bar = q * s.beats, n = s.chords.length, rate = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(bar * (n * 2 + 1) * rate), rate), band = synth(ctx, s.reverb);
  for (let i = 0; i <= n * 2; i++) { const t = i * bar, [root, ...ch] = s.chords[i % n]; s.play(band, part, {t, q, root, ch, tune:s.tune[i % n], at:k => t + (k + (k % 2 ? s.swing || 0 : 0)) * q / 2}); }
  const out = await ctx.startRendering(), pcm = new Float32Array(out.length * 2);
  for (let c = 0; c < 2; c++) out.getChannelData(c).forEach((x, i) => { pcm[i * 2 + c] = x; });
  let str = ""; const u = new Uint8Array(pcm.buffer);
  for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(str);
}
