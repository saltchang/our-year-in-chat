// 回顧的風格。每種風格用 & 代表「目前選了這個風格」。新增風格時，在這裡加一項；圖表要換畫法時，再到 player.js 的 VARIANT 加上。音樂在 score.js。
"use strict";
const STYLES = {
scrap:{name:"手帳拼貼", note:"紙片、膠帶、手繪圖表", css:""},

game:{name:"復古電玩", note:"對話框、方塊血條、逐格動畫", css:String.raw`
&{--bg:#cfe8f0;--ink:#1f2a52;--paper:#fff;--dot:#1f2a5214;--a:#c02850;--b:#f5a93b;--c:#4f97d0;--me:#d8ecff;font-family:"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:700;
 background:repeating-conic-gradient(var(--dot) 0 25%,transparent 0 50%) 0 0/calc(120px*var(--s,1)) calc(120px*var(--s,1)) var(--bg)}
&[data-p="2"]{--bg:#ffd6dc;--ink:#4a1942;--dot:#4a194212;--a:#b3224f;--b:#ff9f6b;--c:#8f7bd8;--me:#ffe3ea}
&[data-p="3"]{--bg:#cdeeb0;--ink:#173a2b;--dot:#173a2b12;--a:#1f7a3d;--b:#f2c230;--c:#5fb765;--me:#e6f8d4}
&[data-p="4"]{--bg:#dcd6ff;--ink:#2b2160;--dot:#2b216012;--a:#6a35c9;--b:#ffb02e;--c:#7fa8ff;--me:#ece8ff}
&[data-p="5"]{--bg:#30387c;--ink:#1a1d42;--dot:#ffffff0d;--on:#fff;--a:#b8265a;--b:#ffc93c;--c:#7c9cff;--me:#dfe6ff}
&[data-p="6"]{--bg:#ffe08a;--ink:#4a2511;--dot:#4a251112;--a:#b83a0a;--b:#ff9d3c;--c:#4aa595;--me:#fff0c4}
& .page{gap:58px}
& .paper,& .rank,& .bub{border:0;border-radius:0;transform:none;box-shadow:0 -12px var(--ink),0 12px var(--ink),-12px 0 var(--ink),12px 0 var(--ink)}
& .paper{padding:44px 48px;animation:g-pop .4s steps(4) var(--d,0s) both}
& .tape::before{display:none}
& .top{background:var(--ink);color:#fff;padding:24px 40px}& .top h1{font-size:1.45em}
& .foot{padding-bottom:70px}& .foot::after{content:"";position:absolute;right:34px;bottom:26px;border:16px solid transparent;border-top-color:var(--a);border-bottom:0;animation:g-blink 1s steps(2,jump-none) infinite}
& .rise{animation:g-type .7s steps(12) var(--d,0s) both}
& .hero{letter-spacing:0;text-shadow:10px 10px 0 var(--b)}
& .page.in{animation:g-in .4s steps(6) both}& .page.in.back{animation-name:g-inb}
& .page.out{animation:g-out .3s steps(5) both}& .page.out.back{animation-name:g-outb}
& .rank{padding:.35em .6em .5em}& .rank i{height:.6em;border-radius:0;background:repeating-linear-gradient(90deg,var(--k) 0 24px,transparent 24px 32px);animation:g-type 1s steps(12) var(--d,0s) both}
& .ybar{border-radius:0;border-width:12px;background:repeating-linear-gradient(0deg,var(--k) 0 44px,var(--ink) 44px 52px);animation-timing-function:steps(8)}& .ybar span{border-radius:0}
& .cols{background:#fff;box-shadow:0 0 0 12px var(--ink)}& .cols i{border-radius:0;background:repeating-linear-gradient(0deg,var(--k) 0 22px,transparent 22px 28px);animation-timing-function:steps(8)}
& .m{animation:g-pop .3s steps(3) var(--d) both}& .bub{box-shadow:0 -8px var(--ink),0 8px var(--ink),-8px 0 var(--ink),8px 0 var(--ink);margin:8px}
& :is(#cover em,.again){border-radius:0;box-shadow:0 12px 0 var(--ink)}& #cover em{animation:g-blink 1.2s steps(2,jump-none) 1s infinite}& #cover .year{text-shadow:12px 12px 0 var(--b)}
@keyframes g-pop{from{opacity:0;transform:scale(.6)}}
@keyframes g-type{from{clip-path:inset(-20px 100% -20px 0)}to{clip-path:inset(-20px -20px -20px 0)}}
@keyframes g-blink{from{opacity:1}to{opacity:.25}}
@keyframes g-in{from{transform:translateX(105%)}}@keyframes g-inb{from{transform:translateX(-105%)}}
@keyframes g-out{to{transform:translateX(-105%)}}@keyframes g-outb{to{transform:translateX(105%)}}
`},

mag:{name:"雜誌", note:"直排大標、滿版色塊、超大數字", css:String.raw`
&{--bg:#ffd23f;--ink:#1c2f8a;--paper:#fff;--dot:#1c2f8a40;--a:#c81e1e;--b:#1c2f8a;--c:#ff7f50;--me:#fff;background:var(--bg)}
&[data-p="2"]{--bg:#ffb3c7;--c:#fff}
&[data-p="3"]{--bg:#8fe0c4;--c:#fff}
&[data-p="4"]{--bg:#a9d3ff;--c:#fff}
&[data-p="5"]{--bg:#1c2f8a;--ink:#fff;--paper:#2b41a8;--dot:#ffffff55;--a:#ffd23f;--b:#ff8fa8;--c:#8fe0c4;--me:#3d55c4}
&[data-p="6"]{--bg:#ffa869;--c:#fff}
& .page{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto;gap:44px 52px;padding-right:52px}
& .paper{background:none;box-shadow:none;transform:none;padding:0;animation:none}
& .tape::before{display:none}
& :is(h1,.hero,.year,.rank span,.ybar span){font-family:"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:900}
& .top{grid-column:2;grid-row:1/3;max-height:100%;writing-mode:vertical-rl}
& .top h1{inline-size:fit-content;font-size:2.9em;line-height:1.12;max-height:100%;text-wrap:wrap;animation:m-down .7s cubic-bezier(.7,0,.2,1) both}
& .page>:not(.top){grid-column:1}& .page>:only-child{grid-column:1/3;grid-row:1/3}
& .mid.paper{padding:0!important}
& .foot{border-top:14px solid var(--ink);padding-top:30px}
& .rise{animation:fade .5s var(--d,0s) both}
& .hero{font-size:6.6em;letter-spacing:-.06em;margin:.05em 0 .15em -.04em}& p b{font-size:2.3em;letter-spacing:-.04em}
& .page>.col:only-child{justify-content:space-between}& .page>.col:only-child h1{font-size:3em}
& .page.in{animation:m-in .5s cubic-bezier(.7,0,.2,1) both}& .page.in.back{animation-name:m-inb}
& .page.out{animation:m-out .4s both}
& .rank{background:none;box-shadow:none;padding:0;margin-left:-64px;animation:none}& .rank div{padding-left:64px;align-items:baseline}& .rank span{font-size:1.25em}& .rank i{height:1.1em;border-radius:0}
& .ybars{gap:14px}& .ybar{border:0;border-radius:0;padding:0}& .ybar span{border-radius:0;font-size:1em;padding:0;color:var(--ink);background:var(--bg);width:100%;text-align:center}
& .cols{padding:0;gap:6px;background:none}& .cols i{border-radius:0;width:100%}& .tc{text-combine-upright:all}
& .bub{border:0;border-radius:0}& .m{animation:fade .4s var(--d) both}
& .list div{display:block;border-bottom:6px solid var(--ink)}& .list b{display:block;font-size:1.25em}
& :is(#cover em,.again){border-radius:0;color:var(--bg)}& #cover{place-items:stretch;padding:150px 64px 90px}& #cover :is(button,form){text-align:left;width:100%}& #cover .paper{height:100%;display:flex;flex-direction:column;align-items:flex-start;padding:0;text-align:left}
& #cover h1{font-size:170px;line-height:1.1}& #cover .year{font-size:400px;letter-spacing:-.07em;line-height:1;margin:auto 0 0 -14px}& #cover form h1{margin-bottom:auto}& #cover em{animation:none}
@keyframes m-down{from{clip-path:inset(-.3em -.3em 100%)}to{clip-path:inset(-.3em)}}
@keyframes m-in{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}@keyframes m-inb{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes m-out{to{opacity:0}}
`},

film:{name:"電影院", note:"布幕拉開、看板、片尾名單、票根", css:String.raw`
&{--bg:#7a1626;--on:#fbeedb;--ink:#fbeedb;--paper:#1d1720;--dot:#6b5a70;--a:#ffc857;--b:#ee6c4d;--c:#8fb8c9;--me:#4a3b56;
 font-family:"BiauKai","BiauKaiTC","DFKai-SB","TW-Kai","Kaiti TC","Noto Serif CJK TC","Noto Serif TC","Songti TC",serif;
 background:repeating-linear-gradient(90deg,#0005 0,transparent calc(40px*var(--s,1)),#ffffff1c calc(66px*var(--s,1)),transparent calc(92px*var(--s,1)),#0005 calc(135px*var(--s,1))) var(--bg)}
&[data-p="2"]{--bg:#0f525a}&[data-p="3"]{--bg:#2c5a35}&[data-p="4"]{--bg:#46307c}&[data-p="5"]{--bg:#28305c}
& .paper{background:none;box-shadow:none;transform:none;padding:0;text-align:center;animation:none}
& .tape::before{display:none}
& .top{background:#fbeedb padding-box;color:#4a0d18;border:18px dotted var(--a);padding:22px 30px;animation:f-lamp .9s steps(1) both}
& :is(.mid,.chat){background:#1d1720;padding:44px;box-shadow:0 0 0 12px #0d0a0f,0 0 110px #ffe2a866;animation:none}
& .foot{color:#4a0d18;padding:34px 80px;background:radial-gradient(circle 30px at 0 50%,transparent 97%,var(--a)) left/50.5% 100% no-repeat,radial-gradient(circle 30px at 100% 50%,transparent 97%,var(--a)) right/50.5% 100% no-repeat;animation:rise .5s var(--d) both}
& .foot b{color:#8d1020}
& .rise{animation:fade .8s var(--d,0s) both}
& .page.in,& .page.in.back{animation:f-open .7s cubic-bezier(.6,0,.2,1) both}& .page.out,& .page.out.back{animation:f-out .25s both}
& .rank{background:none;box-shadow:none;padding:0;animation:rise 1s linear var(--d,0s) both}& .rank div{gap:1.2em;align-items:baseline}& .rank span{text-align:right}& .rank small{flex:1;text-align:left;color:var(--a);font-size:1em}& .rank i{height:.16em;margin:.3em auto 0;transform-origin:50% 50%}
& .ybar{border:0;background:none;position:relative;z-index:0}& .ybar::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(var(--k),transparent 130%);clip-path:polygon(34% 0,66% 0,100% 100%,0 100%)}& .ybar span{background:#1d1720;border-radius:0}
& .cols i{border-radius:0;background:linear-gradient(var(--k),#1d1720 140%)}& .cols{background:none}
& .chat .bub{border:0;border-radius:0;background:none;padding:0;text-align:center;font-size:1.05em}& .chat .m,& .chat .m.me{align-items:center;animation:fade .5s var(--d) both}& .m.me .bub{color:var(--a)}& .line time{display:none}
& .list div{border:0;display:grid;grid-template-columns:1fr 1.6fr}& .list b{text-align:right}& .list span{text-align:left}
& :is(#cover em,.again){border-radius:0;color:#4a0d18}
& #cover .paper{background:#fbeedb padding-box;color:#4a0d18;border:22px dotted var(--a);animation:f-lamp .9s steps(1) both}& #cover .year{color:#a3152c}& #cover em{background:var(--a)}& #cover input{border-color:#4a0d18}
@keyframes f-lamp{0%{opacity:.35}20%{opacity:1}30%{opacity:.5}45%,to{opacity:1}}
@keyframes f-open{from{clip-path:inset(0 50%)}to{clip-path:inset(0 0)}}@keyframes f-out{to{opacity:0}}
`},

star:{name:"星空", note:"統計變成星座，從黃昏走到日出", css:String.raw`
&{--bg:#24476b;--glow:#8c4a63;--on:#f2f5ff;--ink:#f2f5ff;--paper:#0e1a3a;--dot:#ffffff33;--a:#ffdc8c;--b:#a5dcff;--c:#d3c4ff;--me:#2f4a86;font-family:"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:400;
 background:radial-gradient(circle at 75% 63%,#fffc 0.6px,transparent 1.3px) 0 0/283px 337px,radial-gradient(circle at 79% 28%,#fff9 0.7px,transparent 1.4px) 0 0/283px 337px,radial-gradient(circle at 64% 84%,#cfe0ffb0 0.8px,transparent 1.5px) 0 0/283px 337px,radial-gradient(circle at 16% 61%,#fffc 0.8px,transparent 1.5px) 0 0/283px 337px,radial-gradient(circle at 72% 92%,#cfe0ffb0 0.5px,transparent 1.2px) 0 0/283px 337px,radial-gradient(circle at 54% 61%,#cfe0ffb0 0.4px,transparent 1.1px) 0 0/283px 337px,radial-gradient(circle at 87% 24%,#cfe0ffb0 0.8px,transparent 1.5px) 0 0/283px 337px,radial-gradient(circle at 71% 12%,#fff9 0.4px,transparent 1.1px) 0 0/283px 337px,radial-gradient(circle at 34% 80%,#fff9 0.4px,transparent 1.1px) 0 0/283px 337px,radial-gradient(circle at 45% 60%,#cfe0ff 1.4px,transparent 2.1px) 0 0/419px 523px,radial-gradient(circle at 70% 33%,#cfe0ff 1.5px,transparent 2.2px) 0 0/419px 523px,radial-gradient(circle at 4% 88%,#fff 1.1px,transparent 1.8px) 0 0/419px 523px,radial-gradient(circle at 39% 56%,#cfe0ff 1.2px,transparent 1.9px) 0 0/419px 523px,radial-gradient(circle at 14% 94%,#ffe9b8 1.6px,transparent 2.3px) 0 0/419px 523px,linear-gradient(#0b1430,var(--bg) 62%,var(--glow))}
&[data-p="2"]{--bg:#1c2c5c;--glow:#5a3a72}
&[data-p="3"]{--bg:#12304f;--glow:#1c6660}
&[data-p="4"]{--bg:#141f4a;--glow:#33408a}
&[data-p="5"]{--bg:#0f1838;--glow:#1d2a58}
&[data-p="6"]{--bg:#3a3a72;--glow:#a4502f}
& .page{gap:46px}
& .paper{background:none;box-shadow:none;transform:none;padding:0;animation:fade 1s var(--d,0s) both}
& .tape::before{display:none}
& :is(.mid,.chat){order:1}& .top{order:2}& .foot{order:3}
& h1{font-weight:300;letter-spacing:.04em;font-size:1.9em}& p b{font-weight:300}& .hero{font-weight:200;font-size:5.4em}& .hero b{font-weight:200}
& .rise{animation:fade 1.2s var(--d,0s) both}
& .page.in{animation:s-in .8s cubic-bezier(.1,.7,.2,1) both}& .page.in.back{animation-name:s-inb}& .page.out{animation:s-out .45s ease-in both}& .page.out.back{animation-name:s-outb}
& .star{fill:var(--k);filter:drop-shadow(0 0 14px var(--k))}& circle[fill="var(--a)"]{filter:drop-shadow(0 0 10px var(--a))}
& .bub{border:0;border-radius:40px;background:#ffffff24}& .me .bub{background:#ffdc8c33;border-radius:40px}& .m{animation:fade .9s var(--d) both}
& .list b{font-weight:400}& .list div{border-bottom:2px solid var(--dot)}
& :is(#cover em,.again){color:#14224a}& #cover em{animation:none;box-shadow:0 0 60px #ffdc8c88}& #cover .year{font-weight:200}& #cover input{color:#14224a}
@keyframes s-in{from{opacity:0;transform:scale(.72)}}@keyframes s-inb{from{opacity:0;transform:scale(1.35)}}
@keyframes s-out{to{opacity:0;transform:scale(1.35)}}@keyframes s-outb{to{opacity:0;transform:scale(.72)}}
`},

cozy:{name:"溫馨", note:"毛線針織、縫線布章、十字繡", css:String.raw`
&{--bg:#a8483a;--on:#fff4e2;--ink:#4a2b20;--paper:#fff4e2;--dot:#c9a98c;--a:#b23a2c;--b:#e8a33d;--c:#5f8f7b;--me:#ffdfae;font-family:"Yuanti TC","PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:600;
 background:linear-gradient(to top right,#0000001c 25%,transparent 0 50%,#0000001c 0 75%,transparent 0) 0 0/calc(34px*var(--s,1)) calc(46px*var(--s,1)) var(--bg)}
&::before{content:"";position:absolute;inset:0;background:linear-gradient(to top left,#0000001c 25%,transparent 0 50%,#0000001c 0 75%,transparent 0) 0 0/calc(34px*var(--s,1)) calc(46px*var(--s,1)) var(--bg);-webkit-mask:linear-gradient(90deg,#000 50%,transparent 0) 0 0/calc(68px*var(--s,1)) 100%;mask:linear-gradient(90deg,#000 50%,transparent 0) 0 0/calc(68px*var(--s,1)) 100%}
&[data-p="2"]{--bg:#a34a5c;--a:#a3344e}&[data-p="3"]{--bg:#4a6e54;--a:#2f6b45;--c:#d98b5f}&[data-p="4"]{--bg:#456488;--a:#2f5688;--c:#d9826f}&[data-p="5"]{--bg:#443a63;--a:#6b4596;--c:#d07f8f}&[data-p="6"]{--bg:#a05420;--a:#a84412}
& .page{gap:46px}
& :is(.paper,.rank,.mid.plot){background:var(--paper);border-radius:56px;box-shadow:0 0 0 5px #0001,0 14px 30px #0005;outline:6px dashed var(--b);outline-offset:-24px}
& .paper{padding:58px 64px 52px;text-align:center}& .mid.plot{padding:52px 48px 40px}
& .tape::before{display:none}& .paper{animation:c-in .7s cubic-bezier(.3,1.4,.5,1) var(--d,0s) both}
& .top{align-self:center;max-width:100%}
& .rank{border-radius:40px;outline-width:4px;outline-offset:-12px;padding:.55em 1.3em .8em}& .mid.paper{padding:50px 54px!important}
& .rank i{position:relative;height:.7em;border-radius:6px 0 0 6px;background:repeating-linear-gradient(90deg,var(--k) 0 40px,color-mix(in srgb,var(--k) 62%,#fff) 40px 54px)}
& .rank i::after{content:"";position:absolute;left:100%;top:0;width:22px;height:100%;background:repeating-linear-gradient(var(--k) 0 4px,transparent 4px 9px)}
& .rank i[style^="width:0%"]::after{display:none}
& svg circle[r="395"]{stroke:var(--b);stroke-dasharray:26 18}
& .bub{border:0;border-radius:44px;outline:4px dashed var(--b);outline-offset:-12px;padding:.5em 1em}
& .list div{border-bottom:4px dashed var(--dot);text-align:left}
& .page.in{animation:c-page .7s cubic-bezier(.3,1.2,.5,1) both}& .page.in.back{animation-name:c-pageb}& .page.out,& .page.out.back{animation:s-fade .3s both}
@keyframes c-in{from{opacity:0;transform:rotate(var(--r,0deg)) scale(.86)}}@keyframes c-page{from{transform:translateY(100%)}}@keyframes c-pageb{from{transform:translateY(-100%)}}@keyframes s-fade{to{opacity:0}}
`},

rock:{name:"搖滾", note:"演唱會海報、音波、黑膠唱片", css:String.raw`
&{--bg:#e8401c;--ink:#120e10;--paper:#120e10;--dot:#ffffff40;--a:#ffe14d;--b:#ff6a45;--c:#f4efe6;--me:#ffe14d;font-family:"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:700;background:var(--bg)}
&::before{content:"";position:absolute;inset:0;background:radial-gradient(circle,#120e10 34%,transparent 38%) 0 0/calc(30px*var(--s,1)) calc(30px*var(--s,1)),radial-gradient(circle,#120e10 34%,transparent 38%) calc(15px*var(--s,1)) calc(15px*var(--s,1))/calc(30px*var(--s,1)) calc(30px*var(--s,1));-webkit-mask:linear-gradient(20deg,#0009,transparent 62%);mask:linear-gradient(20deg,#0009,transparent 62%)}
&[data-p="2"]{--bg:#ff5a92;--b:#ff5a92}&[data-p="3"]{--bg:#f2c200;--b:#f28c00}&[data-p="4"]{--bg:#25b0c6;--b:#35c8de}&[data-p="5"]{--bg:#6a2bc4;--b:#a56bff;--on:#fff}&[data-p="6"]{--bg:#ff7a1a}
& .page{gap:56px}
& :is(.paper,.rank,.mid.plot){--ink:#fff8ec;background:#120e10;color:#fff8ec;box-shadow:none}
& .tape::before{display:none}
& .paper{animation:r-slam .35s cubic-bezier(.2,1.6,.4,1) var(--d,0s) both}
& .top{--r:-4deg!important;margin:26px -34px 14px;padding:30px 90px;clip-path:polygon(0 6%,3% 0,22% 4%,47% 0,71% 5%,100% 1%,99% 48%,100% 96%,76% 100%,52% 95%,27% 100%,1% 96%,2% 55%)}
& .top h1{font-size:2.35em;line-height:1.14;font-style:italic;letter-spacing:-.02em}
& :is(.hero,.year){font-style:italic;letter-spacing:-.06em}& .hero{font-size:5.6em}
& .foot{--r:1deg!important;padding:44px 52px;border-left:22px solid var(--a)}
& .mid.plot{padding:36px 30px}& .rise{animation:r-cut .25s steps(2) var(--d,0s) both}
& .rank{padding:.45em .8em .6em;transform:rotate(-.8deg)}& .rank:nth-child(even){transform:rotate(.7deg)}& .rank.right{animation:r-slide .35s cubic-bezier(.2,1.2,.4,1) var(--d,0s) both}
& .rank i{height:.62em;border-radius:0;clip-path:polygon(0 10%,97% 0,100% 32%,98.4% 55%,99.6% 100%,1% 92%)}
& .page .on.rise{align-self:center;background:#120e10;color:#fff8ec;padding:.5em 1em}
& .bub{border:0;border-radius:0;color:#fff8ec;transform:rotate(-.8deg)}& .me .bub{border-radius:0;color:#120e10;transform:rotate(.8deg)}& .m{animation:r-slam .3s var(--d) both}
& :is(#cover em,.again){color:#120e10;border-radius:0;font-weight:900}& #cover .paper{padding:120px 60px 100px;--r:-3deg!important}& #cover .year{font-size:320px}& #cover em{animation:r-beat .42s ease-out infinite}
& #cover input{color:#120e10;border-radius:0}
& .page.in{animation:r-in .3s steps(5) both}& .page.in.back{animation-name:r-inb}& .page.out,& .page.out.back{animation:r-out .2s steps(3) both}
@keyframes r-slam{from{opacity:0;transform:rotate(calc(var(--r,0deg)*3)) scale(1.5)}}
@keyframes r-slide{from{opacity:0;transform:translateX(-110%) skewX(-24deg)}}@keyframes r-cut{from{opacity:0;transform:translateX(-24px)}}
@keyframes r-beat{0%{transform:scale(1.1)}to{transform:scale(1)}}
@keyframes r-in{from{transform:translate(70%,-6%) skewX(-16deg);opacity:0}}@keyframes r-inb{from{transform:translate(-70%,6%) skewX(16deg);opacity:0}}@keyframes r-out{to{opacity:0;transform:scale(1.12)}}
`},

myth:{name:"奇幻", note:"魔法書、水晶、藥水、魔法陣", css:String.raw`
&{--bg:#0f3a38;--glow:#2f8a76;--on:#f5e8c8;--ink:#f5e8c8;--paper:#081a1a;--dot:#f0c75e55;--a:#f0c75e;--b:#6fe0c8;--c:#b79cff;--me:#28584f;font-family:"Songti TC","Noto Serif CJK TC","Noto Serif TC","PMingLiU",serif;font-weight:600;
 background:radial-gradient(circle at 50% 42%,var(--glow),transparent 58%),radial-gradient(circle at 0 100%,#0009,transparent 55%),radial-gradient(circle at 100% 0,#0009,transparent 55%),var(--bg)}
&[data-p="2"]{--bg:#421536;--glow:#9a3f6d;--me:#6b2c55;--b:#ff9fb8}&[data-p="3"]{--bg:#14381f;--glow:#4f8a3c;--me:#2f5c34;--b:#b6e86a}&[data-p="4"]{--bg:#1b2160;--glow:#4a5cc0;--me:#35408a;--b:#7fc4ff}&[data-p="5"]{--bg:#2a1148;--glow:#6a3aa0;--me:#4b2b78;--b:#ff9de0}&[data-p="6"]{--bg:#4a2410;--glow:#b8672a;--b:#ffb36f}
& .page{padding:190px 118px 128px;gap:34px}
& .page::before,& #cover::before{content:"";position:absolute;z-index:-1;inset:128px 40px 44px;border:5px solid var(--a);outline:2px solid var(--a);outline-offset:-18px;
 clip-path:polygon(0 70px,70px 70px,70px 0,calc(100% - 70px) 0,calc(100% - 70px) 70px,100% 70px,100% calc(100% - 70px),calc(100% - 70px) calc(100% - 70px),calc(100% - 70px) 100%,70px 100%,70px calc(100% - 70px),0 calc(100% - 70px))}
& #cover::before{z-index:0}
& .paper{background:none;box-shadow:none;transform:none;padding:0;text-align:center;animation:y-glow 1.1s var(--d,0s) both}
& .tape::before{display:none}
& .top{padding:14px 0 34px}& .top h1{font-size:1.95em;letter-spacing:.08em;color:var(--a);text-shadow:0 0 34px #f0c75e77}
& .top::after,& .foot::before{content:"";display:block;position:static;width:auto;transform:none;opacity:1;animation:none;height:22px;margin:22px 0 0;background:linear-gradient(var(--a),var(--a)) 50% 50%/14px 14px no-repeat,linear-gradient(90deg,transparent,var(--a) 42%,transparent 46% 54%,var(--a) 58%,transparent) 0 50%/100% 3px no-repeat}
& .foot::before{margin:0 0 24px}
& .rise{animation:y-glow .9s var(--d,0s) both}& .hero{text-shadow:0 0 60px #f0c75e88}
& .rank{background:none;box-shadow:none;padding:0;animation:y-glow .9s var(--d,0s) both}& .rank i{height:.62em;border-radius:0;background:linear-gradient(#fff9,transparent 48%,#0004 52%),var(--k);clip-path:polygon(0 50%,1.5% 0,calc(100% - 26px) 0,100% 50%,calc(100% - 26px) 100%,1.5% 100%)}
& .spin{transform-origin:450px 450px;animation:y-spin 60s linear infinite}
& .bub{border:3px solid var(--a);border-radius:4px;background:#081a1acc}& .me .bub{background:var(--me);border-radius:4px}& .m{animation:y-glow .8s var(--d) both}
& .list div{border-bottom:2px solid var(--dot);text-align:left}
& :is(#cover em,.again){color:#1d1405;border-radius:0;clip-path:polygon(26px 0,calc(100% - 26px) 0,100% 50%,calc(100% - 26px) 100%,26px 100%,0 50%);padding-inline:90px}& .again{padding-inline:1.7em}& #cover em{animation:none}& #cover .year{text-shadow:0 0 70px #f0c75e99}& #cover input{color:#1d1405}
& .page.in,& .page.in.back{animation:y-open .9s cubic-bezier(.3,.6,.2,1) both}& .page.out,& .page.out.back{animation:s-fade2 .5s both}
@keyframes y-glow{from{opacity:0;filter:brightness(3) blur(14px)}to{filter:none}}@keyframes y-spin{to{transform:rotate(360deg)}}
@keyframes y-open{from{clip-path:circle(0 at 50% 45%)}to{clip-path:circle(120% at 50% 45%)}}@keyframes s-fade2{to{opacity:0}}
`},

tale:{name:"童話", note:"立體書、城堡、花朵與彩虹", css:String.raw`
&{--bg:#a9dcf5;--low:#fdf0d8;--hill:#8fcf8a;--hill2:#6bb581;--ink:#4a3560;--paper:#fffaf0;--dot:#d9c4e6;--a:#c2346c;--b:#ffb84d;--c:#5fa8dc;--me:#ffe2ec;font-family:"BiauKai","BiauKaiTC","Kaiti TC","DFKai-SB","TW-Kai","Noto Serif CJK TC","Noto Serif TC",serif;font-weight:700;
 background:linear-gradient(var(--bg),var(--low) 78%)}
&[data-p="2"]{--bg:#ffbfd4;--low:#fff0d6;--hill:#f3a3bd;--hill2:#d97fa6}&[data-p="3"]{--bg:#bfe8c4;--low:#fff6cf;--a:#2f7a4a;--b:#ff9f6b;--hill:#8ccf7f;--hill2:#5fae74}&[data-p="4"]{--bg:#cdbdf7;--low:#ffe6f0;--a:#7340b8;--hill:#a894e0;--hill2:#8a74cc}
&[data-p="5"]{--bg:#2b3a80;--low:#8a6bb8;--on:#fff;--hill:#4c5aa0;--hill2:#37437f}&[data-p="6"]{--bg:#ffc98a;--low:#ffeccb;--a:#b8432f;--hill:#f0a562;--hill2:#d9834a}
& .page{perspective:1800px;padding-inline:72px}
& .paper{border-radius:34px;box-shadow:0 12px 0 #4a356022,0 20px 40px #4a356033;transform-origin:50% 100%;animation:t-up .8s cubic-bezier(.3,1.5,.5,1) var(--d,0s) both}
& .tape::before{display:none}
& .top{align-self:center;max-width:100%;padding:26px 110px 28px;border-radius:0;background:var(--a);color:#fff;box-shadow:none;text-align:center;clip-path:polygon(0 0,100% 0,calc(100% - 52px) 50%,100% 100%,0 100%,52px 50%)}
& .mid.plot{background:#fffaf0;border-radius:46% 46% 34px 34px/26% 26% 34px 34px;padding:70px 34px 26px;box-shadow:0 0 0 14px #fff,0 18px 40px #4a356033;transform-origin:50% 100%;animation:t-up .8s cubic-bezier(.3,1.4,.5,1) .2s both}
& .foot{margin:22px 6px 26px;border-radius:70px;padding:40px 64px;box-shadow:none}
& .foot::before,& .foot::after{content:"";position:absolute;z-index:-1;left:40px;right:40px;display:block;width:auto;height:80px;margin:0;transform:none;opacity:1;animation:none;background:radial-gradient(circle at 50% 50%,var(--paper) 39px,transparent 40px) 50% 0/76px 80px round}
& .foot::before{top:-30px}& .foot::after{bottom:-30px}
& .rank{border-radius:60px;padding:.4em 1.1em .65em;box-shadow:0 8px 0 #4a356022}
& .rank i{position:relative;height:.66em;border-radius:0 40px 40px 0;background:linear-gradient(#f27a8a 25%,#ffc65c 0 50%,#7ccb8c 0 75%,#6fb3ec 0)}
& .bub{border:0;border-radius:48px 48px 48px 10px;box-shadow:0 8px 0 #4a356022}& .me .bub{border-radius:48px 48px 10px 48px}
& .page.in{transform-origin:0 50%;animation:t-turn .7s cubic-bezier(.3,.7,.2,1) both}& .page.in.back{transform-origin:100% 50%;animation-name:t-turnb}& .page.out,& .page.out.back{animation:t-out .3s both}
& :is(#cover em,.again){color:#fff}& #cover .paper{border-radius:46% 46% 40px 40px/30% 30% 40px 40px;padding-top:190px;box-shadow:0 0 0 16px #fff,0 24px 60px #4a356055}
@keyframes t-up{from{opacity:0;transform:perspective(1400px) rotateX(-88deg)}}
@keyframes t-turn{from{opacity:0;transform:perspective(2600px) rotateY(70deg)}}@keyframes t-turnb{from{opacity:0;transform:perspective(2600px) rotateY(-70deg)}}@keyframes t-out{to{opacity:0}}
`},

gals:{name:"姊妹淘", note:"大頭貼、格紋、奶茶與串珠", css:String.raw`
&{--bg:#ffb3d3;--ink:#5c1f45;--paper:#fff;--dot:#ffc2dc;--a:#d81b74;--b:#ffb61f;--c:#8a7bf0;--me:#ffd6e8;--on:#5c1f45;font-family:"Yuanti TC","PingFang TC","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif;font-weight:700;
 background:repeating-linear-gradient(90deg,#fff7 0 calc(54px*var(--s,1)),transparent 0 calc(108px*var(--s,1))),repeating-linear-gradient(#fff7 0 calc(54px*var(--s,1)),transparent 0 calc(108px*var(--s,1))),var(--bg)}
&[data-p="2"]{--bg:#ffc09e}&[data-p="3"]{--bg:#a5e6cb;--c:#35b58c}&[data-p="4"]{--bg:#c9b8ff}&[data-p="5"]{--bg:#ff8fbd}&[data-p="6"]{--bg:#ffe27a}
& .page{gap:44px}
& .paper{border-radius:54px;box-shadow:0 0 0 10px var(--a),0 0 0 22px #fff,0 24px 40px #5c1f4533;animation:l-boing .7s var(--d,0s) both}
& .tape::before{display:none}
& .top{background:none;box-shadow:none;padding:10px 20px 6px;text-align:center;--r:-2.5deg!important}
& .top h1{font-size:2.15em;line-height:1.2;color:var(--a);text-shadow:7px 0 #fff,-7px 0 #fff,0 7px #fff,0 -7px #fff,5px 5px #fff,-5px 5px #fff,5px -5px #fff,-5px -5px #fff,0 16px 0 #5c1f4540}
& .mid.plot{background:#fff;border-radius:54px;box-shadow:0 0 0 10px var(--a),0 0 0 22px #fff,0 24px 40px #5c1f4533;margin:14px 22px;padding:36px 26px 20px}
& .mid.paper{margin:14px 22px}
& .foot{margin:22px 22px 60px;padding:36px 48px}
& .foot::after{content:"";position:absolute;right:110px;bottom:-58px;border:30px solid transparent;border-top-color:var(--a);border-right-color:var(--a)}
& .hero{text-shadow:0 10px 0 var(--me)}
& .rank{border-radius:60px;box-shadow:0 0 0 8px var(--k0,var(--a)),0 12px 24px #5c1f4526;margin:0 12px;padding:.4em 1.1em .6em;animation:l-boing .7s var(--d,0s) both}
& .rank i{height:.78em;border-radius:0;background:radial-gradient(circle at 36% 32%,#fff 0 12%,transparent 30%) 0 50%/36px 36px round,radial-gradient(circle,var(--k) 62%,transparent 66%) 0 50%/36px 36px round}
& .bub{border:0;border-radius:50px 50px 50px 12px;box-shadow:0 0 0 6px var(--a)}& .me .bub{border-radius:50px 50px 12px 50px}& .m{animation:l-boing .6s var(--d) both}
& .list div{border-bottom:5px dotted var(--dot)}
& .page.in{animation:l-in .6s cubic-bezier(.3,1.5,.5,1) both}& .page.in.back{animation-name:l-inb}& .page.out,& .page.out.back{animation:l-out .25s both}
& :is(#cover em,.again){color:#fff}
@keyframes l-boing{0%{opacity:0;transform:rotate(var(--r,0deg)) scale(.3)}45%{opacity:1;transform:rotate(var(--r,0deg)) scale(1.08,.92)}65%{transform:rotate(var(--r,0deg)) scale(.95,1.05)}82%{transform:rotate(var(--r,0deg)) scale(1.02,.98)}}
@keyframes l-in{from{transform:translateX(90%) rotate(12deg)}}@keyframes l-inb{from{transform:translateX(-90%) rotate(-12deg)}}@keyframes l-out{to{opacity:0;transform:scale(.8)}}
`},
};
const STYLE_CSS = Object.entries(STYLES).map(([id, s]) => s.css.replaceAll("&", `body[data-style=${id}]`)).join("");
if (typeof module !== "undefined") module.exports = {STYLES, STYLE_CSS};
