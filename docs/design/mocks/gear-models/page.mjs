import { readFileSync as r, writeFileSync } from "fs";
import { DEF, FIX, LEFT, out, fix, left } from "./assign.mjs";
import { all } from "./cat.mjs";
import { GEAR_KINDS } from "/home/user/logchamp/client/src/lib/gearKinds.js";
const LABEL = Object.fromEntries(GEAR_KINDS);
const img = (k) => "data:image/png;base64," + r(new URL(`./img/${k}.png`, import.meta.url)).toString("base64");
const peg = all.filter((e) => e.now === "peg").length;
const pegIn = (o) => Object.values(o).flat().filter((e) => e.now === "peg").length;
const n = { peg, models: pegIn(out), fix: pegIn(fix), left: pegIn(left) };
const models = DEF.map(([k, name, tier, note]) => {
  const now = {};
  for (const e of out[k]) now[e.now] = (now[e.now] || 0) + 1;
  return { k, name, tier, note, lifts: out[k].map((e) => [e.name, e.tier === "rare" ? 0 : e.tier === "known" ? 1 : 2]), now: Object.entries(now).sort((a, b) => b[1] - a[1]), src: img(k) };
});
const used = [...new Set([...models.flatMap((m) => m.now.map((x) => x[0])), ...FIX.map((f) => f[0]), ...Object.values(fix).flat().map((e) => e.now)])];
const D = {
  models, today: Object.fromEntries(used.map((k) => [k, { name: LABEL[k], src: img("now-" + k) }])),
  fix: FIX.map(([k]) => ({ k, lifts: fix[k].map((e) => [e.name, e.now]) })),
  left: LEFT.map(([name, why]) => ({ name, why, lifts: left[name].map((e) => e.name) })),
};
const must = models.filter((m) => m.tier === "must"), nice = models.filter((m) => m.tier === "nice");
const count = (a) => a.reduce((s, m) => s + m.lifts.length, 0);
const pc = (v) => ((v / peg) * 100).toFixed(2) + "%";
writeFileSync(new URL("./index.html", import.meta.url), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Missing gear models</title>
<meta name="claude:search" content="A picking list of proposed pixel art gym equipment models for a weightlifting app, such as a pec deck, kettlebell and trap bar. Each card shows the new picture beside today's picture and the lifts it covers. Mark each one keep or skip, then copy the picks as text. Dark arena look with blue pixel drawings.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Jersey+20&display=swap">
<style>
:root{color-scheme:dark;--bg:#090b17;--floor:#12162b;--lift:#1b2140;--ink:#eef0ff;--soft:#aab2dc;--blue:#8b9bff;--no:#ff9db0}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:12px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Atkinson Hyperlegible",system-ui,sans-serif;overflow-x:clip;padding-bottom:84px}
h1,h2,h3{font-family:"Jersey 20","Atkinson Hyperlegible",system-ui,sans-serif;font-weight:400;line-height:1;margin:0}
h1{font-size:clamp(42px,8vw,64px)}h2{font-size:clamp(33px,5vw,44px)}h3{font-size:30px}
p{margin:0;max-width:68ch}.soft{color:var(--soft)}
section,header{padding:clamp(26px,4vw,48px) max(16px,calc((100vw - 1200px)/2))}
header{display:grid;gap:16px}
.bar{display:flex;height:44px;border-radius:4px;overflow:hidden;max-width:900px}
.bar i{display:block}.k1{background:var(--blue)}.k2{background:#4d5aa8}.k3{background:#2a3158}
.key{display:flex;flex-wrap:wrap;gap:6px 22px;list-style:none;margin:0;padding:0}.key li{display:flex;gap:8px;align-items:center}
.key i{width:14px;height:14px;border-radius:2px;flex:none}.key b{font-size:20px}
.head{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:end;justify-content:space-between;margin-bottom:20px}.head div:first-child{display:grid;gap:6px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:18px}
article{background:var(--floor);border-radius:8px;overflow:hidden;display:flex;flex-direction:column;outline:2px solid transparent}
article[data-pick=keep]{outline-color:var(--blue)}article[data-pick=skip] .pic,article[data-pick=skip] .txt{opacity:.45}
.pic{position:relative;background:radial-gradient(ellipse at 50% 88%,#232b55 0,#0e1226 62%)}
.pic img{display:block;width:100%;image-rendering:pixelated;aspect-ratio:180/138}
article .pic{display:grid;grid-template-columns:27% minmax(0,1fr);align-items:stretch}.now{margin:0;background:#090b17;font-size:13px;line-height:1.2;color:var(--soft);padding:10px 6px 8px 10px;display:flex;flex-direction:column;justify-content:space-between}
.txt{padding:14px 16px 4px;display:grid;gap:8px;flex:1;align-content:start}
.txt ul,.plain{margin:0;padding:0;list-style:none}.txt li{padding:1px 0}.txt li small{color:var(--soft);font-size:13px}
details summary{cursor:pointer;color:var(--blue);min-height:44px;display:flex;align-items:center}
.pick{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px 16px}
button{font:700 16px/1 "Atkinson Hyperlegible",system-ui,sans-serif;min-height:46px;border-radius:6px;border:2px solid #4a5590;background:transparent;color:var(--ink);padding:0 16px;cursor:pointer}
button:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #fff;outline-offset:2px}
button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#090b17}button.no[aria-pressed=true]{background:var(--no);border-color:var(--no)}
.alt{background:var(--floor)}.alt article{background:var(--lift)}
.rows{display:grid;gap:14px}
.row{display:grid;grid-template-columns:104px minmax(0,1fr);gap:14px;align-items:center;padding-bottom:14px;border-bottom:1px solid #2a3158}
.row img{width:104px;image-rendering:pixelated}.row b{display:block;font-size:18px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:26px}.cols div{display:grid;gap:8px;align-content:start}
textarea{width:100%;background:var(--lift);color:var(--ink);border:2px solid #4a5590;border-radius:6px;font:16px/1.45 "Atkinson Hyperlegible",system-ui,sans-serif;padding:12px;resize:vertical}
label{display:block;font-weight:700;margin-bottom:6px}
.dock{position:fixed;inset:auto 0 0 0;background:#1b2140;padding:10px max(16px,calc((100vw - 1200px)/2)) calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:center;justify-content:space-between;z-index:2}
.dock .main{background:var(--blue);border-color:var(--blue);color:#090b17;flex:none}
</style></head><body>
<header>
<h1>${models.length} gear models the arena is missing</h1>
<p>Every big picture was drawn with the app's own drawing code. The small one on the left is what the app shows for those lifts today. Mark each one Keep or Skip, then copy your picks and paste them back in the chat.</p>
<p><b>${n.peg} lifts show plain plates today.</b> Here is what would happen to them:</p>
<div class="bar" role="img" aria-label="${n.models} get a new model, ${n.fix} get a model the app already has, ${n.left} stay on plain plates"><i class="k1" style="width:${pc(n.models)}"></i><i class="k2" style="width:${pc(n.fix)}"></i><i class="k3" style="width:${pc(n.left)}"></i></div>
<ul class="key"><li><i class="k1"></i><span><b>${n.models}</b> get a new model</span></li><li><i class="k2"></i><span><b>${n.fix}</b> get one the app already has</span></li><li><i class="k3"></i><span><b>${n.left}</b> stay on plates</span></li></ul>
<p class="soft">Another ${Object.values(out).flat().length - n.models} lifts that show the wrong gear today would get the right one too. There are ${all.length} lifts in all.</p>
</header>
<section class="alt" id="must"><div class="head"><div><h2>Must have: ${must.length}</h2><p class="soft">Gear for a lift nearly everyone does, or that two or more common lifts share, or that you asked for. Covers ${count(must)} lifts.</p></div><button data-all="must">Keep all ${must.length}</button></div><div class="grid" id="g-must"></div></section>
<section id="nice"><div class="head"><div><h2>Nice to have: ${nice.length}</h2><p class="soft">Mostly one machine for one lift, or gear for rarer lifts. Covers ${count(nice)} lifts.</p></div><button data-all="nice">Keep all ${nice.length}</button></div><div class="grid" id="g-nice"></div></section>
<section class="alt" id="fixes"><div class="head"><div><h2>No new model needed: ${Object.values(fix).flat().length} lifts</h2><p class="soft">The app already has the right model. It just does not match the name yet. This is a small fix.</p></div></div><div class="rows" id="fix"></div></section>
<section id="leave"><div class="head"><div><h2>Probably skip</h2><p class="soft">${n.left} lifts that can stay on plain plates. Not drawn.</p></div></div><div class="cols" id="left"></div></section>
<section class="alt" id="new"><div class="head"><div><h2>Gear with no lift in the app</h2><p class="soft">These need the lift added first, and that means a database change. Say in the notes if you want any.</p></div></div>
<div class="cols"><div><div class="pic" style="border-radius:8px;overflow:hidden"><img alt="A bar shaped like a ladder with angled handles and plates" src="${img("swissbar")}"></div><h3>Swiss bar</h3><p>Bench and row with angled handles. This one is drawn.</p></div>
<ul class="plain" style="display:grid;gap:12px;align-content:start"><li><b>Lower back machine.</b> The seated one where you push back against a pad.</li><li><b>Standing hip machine.</b> One leg swings against a roller. I tried to draw it and it did not read well.</li><li><b>Neck machine.</b></li><li><b>Cambered squat bar.</b></li><li><b>Viking press.</b> Standing press with a lever and two handles.</li><li><b>Seated tib raise machine.</b> The app has tibialis raise, but only with body weight.</li></ul></div></section>
<section id="copy"><div class="head"><div><h2>Your picks</h2></div></div>
<div style="display:grid;gap:18px"><div><label for="notes">Notes, or gear I missed</label><textarea id="notes" rows="3"></textarea></div><div><label for="text">Text to paste back in the chat</label><textarea id="text" rows="8" readonly></textarea></div><div><button id="undo">Clear all picks</button></div></div></section>
<div class="dock"><span id="tally" aria-live="polite"></span><button class="main" id="go">Copy picks</button></div>
<script>
{
const D=${JSON.stringify(D).replace(/</g, "\\u003c")};
const $=(i)=>document.getElementById(i),KEY="gear-model-picks";
const esc=(s)=>String(s).replace(/[&<>"]/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let S={p:{},n:""},before=null;
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{}
const li=([n,t])=>"<li>"+esc(n)+(t===2?" <small>common</small>":"")+"</li>";
const card=(m)=>{const a=m.lifts.slice(0,5),b=m.lifts.slice(5),top=m.now[0][0];
return '<article id="m-'+m.k+'"><div class="pic"><figure class="now">Today<img alt="'+esc(D.today[top].name)+'" src="'+D.today[top].src+'"><span></span></figure><img alt="New: '+esc(m.name)+'" src="'+m.src+'"></div><div class="txt"><h3>'+esc(m.name)+'</h3>'+(m.note?"<p>"+esc(m.note)+"</p>":"")+'<p class="soft">Drawn today as: '+m.now.map(([k,c])=>esc(D.today[k].name.toLowerCase())+(m.now.length>1?" ("+c+")":"")).join(", ")+'</p><p><b>'+m.lifts.length+(m.lifts.length===1?" lift":" lifts")+'</b></p><ul>'+a.map(li).join("")+"</ul>"+(b.length?"<details><summary>Show "+b.length+" more</summary><ul>"+b.map(li).join("")+"</ul></details>":"")+'</div><div class="pick"><button data-k="'+m.k+'" data-v="keep" aria-label="Keep '+esc(m.name)+'">Keep</button><button class="no" data-k="'+m.k+'" data-v="skip" aria-label="Skip '+esc(m.name)+'">Skip</button></div></article>'};
for(const t of["must","nice"])$("g-"+t).innerHTML=D.models.filter((m)=>m.tier===t).map(card).join("");
$("fix").innerHTML=D.fix.map((f)=>'<div class="row"><img alt="" src="'+D.today[f.k].src+'"><div><b>'+esc(D.today[f.k].name)+"</b>"+f.lifts.map(([n,w])=>esc(n)+' <span class="soft">(now '+esc(D.today[w].name.toLowerCase())+")</span>").join(", ")+"</div></div>").join("");
$("left").innerHTML=D.left.map((g)=>"<div><h3>"+esc(g.name)+"</h3><p>"+esc(g.why)+'</p><p class="soft">'+g.lifts.map(esc).join(", ")+"</p></div>").join("");
const text=()=>{const by=(v)=>D.models.filter((m)=>(S.p[m.k]||"")===v).map((m)=>m.name);const l=(t,a)=>t+" ("+a.length+"): "+(a.join(", ")||"none");
return["Gear model picks",l("Keep",by("keep")),l("Skip",by("skip")),l("Not marked",by("")),...(S.n.trim()?["Notes: "+S.n.trim()]:[])].join("\\n")};
const draw=()=>{let k=0,s=0;for(const m of D.models){const v=S.p[m.k]||"";k+=v==="keep";s+=v==="skip";const c=$("m-"+m.k);c.dataset.pick=v;for(const b of c.querySelectorAll("button"))b.setAttribute("aria-pressed",b.dataset.v===v)}
$("tally").textContent=k+" keep, "+s+" skip, "+(D.models.length-k-s)+" left";$("text").value=text();$("undo").textContent=before?"Undo clear":"Clear all picks";try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
document.addEventListener("click",(e)=>{const b=e.target.closest("button");if(!b)return;
if(b.dataset.k){before=null;const o=S.p[b.dataset.k];if(o===b.dataset.v)delete S.p[b.dataset.k];else S.p[b.dataset.k]=b.dataset.v;draw()}
else if(b.dataset.all){before=null;for(const m of D.models)if(m.tier===b.dataset.all)S.p[m.k]="keep";draw()}
else if(b.id==="undo"){if(before){S.p=before;before=null}else{before=S.p;S.p={}}draw()}
else if(b.id==="go"){const say=(t)=>{b.textContent=t;setTimeout(()=>{b.textContent="Copy picks"},1800)};const hand=()=>{$("text").focus();$("text").select();$("text").scrollIntoView({block:"center"});say("Copy it here")};
try{navigator.clipboard.writeText(text()).then(()=>say("Copied"),hand)}catch{hand()}}});
$("notes").addEventListener("input",(e)=>{S.n=e.target.value;$("text").value=text();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}});
const start=(d)=>{if(d&&d.p)S={p:d.p,n:d.n||""};$("notes").value=S.n;draw()};
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>S);
start(null);if(hot&&hot.ready)hot.ready(start);
}
</script></body></html>`);
console.log(n, must.length, nice.length, count(must), count(nice));
