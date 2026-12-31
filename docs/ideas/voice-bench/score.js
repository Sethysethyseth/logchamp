const {loadCatalog,searchCatalog}=require('../../../server/src/analytics');
const fs=require('fs'); const cat=loadCatalog();
const U={zero:0,oh:0,o:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
const T={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
// words -> [{n, gap}] numbers as said, plus lift words before the first number
function hear(text){
  let s=' '+text.toLowerCase().replace(/(\d)([a-z])/g,'$1 $2').replace(/([a-z])(\d)/g,'$1 $2').replace(/\b(or|our|are|r)[\s.]*p[\s.]*(e|a|i)?\b\.?/g,' rpe ').replace(/\brp\s*(?=\d)/g,' rpe ').replace(/\brp[a-z]?\b/g,' rpe ').replace(/(\d),(\d{3})\b/g,'$1$2').replace(/r\.?\s?p\.?\s?e\.?\b/g,' rpe ').replace(/\b(rp|rpee|arpee|rpg|rpa)\b/g,' rpe ').replace(/(\d)\.(?!\d)/g,'$1 ').replace(/[^a-z0-9.\s]/g,' ').replace(/(\d)([a-z])/g,'$1 $2').replace(/ point /g,' point ')+' ';
  const w=s.split(/\s+/).filter(Boolean).map(x=>x.replace(/\.+$/,'')).filter(Boolean); const items=[]; const lift=[];
  for(let k=0;k<w.length;k++){const x=w[k];
    if(/^\d+(\.\d+)?$/.test(x)) items.push({d:x,w:false});
    else if(x in U) items.push({d:String(U[x]),w:true,u:U[x]});
    else if(x in T){ if(U[w[k+1]]>0&&U[w[k+1]]<10){items.push({d:String(T[x]+U[w[k+1]]),w:true});k++;} else items.push({d:String(T[x]),w:true}); }
    else if(x==='hundred'&&items.length){items[items.length-1].d+='00';items[items.length-1].h=true;}
    else if(x==='point'&&items.length&&(w[k+1] in U||/^\d$/.test(w[k+1]||''))){items[items.length-1].d+='.'+(U[w[k+1]]??w[k+1]);k++;}
    else if(x==='and'&&items.length&&items[items.length-1].h){/* two hundred and */}
    else if(['for','times','x','by'].includes(x)) items.push({sep:'for'});
    else if(['rpe','at'].includes(x)) items.push({sep:'rpe'});
    else if(['pounds','lbs','lb','pound','kilos','kg','reps','rep','to','a','the'].includes(x)) {}
    else if(!items.some(i=>i.d)) lift.push(x);
  }
  return {items,lift:lift.join(' ')};
}
// every way to read the numbers as weight | reps | rpe; the likeliest wins, using last time's weight
// the lifts in today's workout (stand-in): closest by letters wins, or no answer
const TODAY=['deadlift','bench press','squat','incline dumbbell press','lat pulldown','romanian deadlift','overhead press','leg extension','hammer curl'];
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t;}}return d[b.length];}
function closest(lift){const a=lift.replace(/ /g,'');let best=null;for(const n of TODAY){const b=n.replace(/ /g,'');const s=1-lev(a,b)/Math.max(a.length,b.length);if(!best||s>best.s)best={n,s};}return best&&best.s>=0.45?best.n:null;}
function read(text,last){
  const {items,lift}=hear(text);
  // 200 + 25 -> 225
  const it=[]; for(const x of items){const p=it[it.length-1]; if(p&&p.h&&x.d&&+x.d<100){p.d=String(+p.d+ +x.d);p.h=false;} else it.push({...x});}
  const atoms=[]; let sep=null; for(const x of it){ if(x.sep){sep=x.sep;continue;} const parts=x.d.includes('.')?[x.d]:[...x.d]; parts.forEach((c,j)=>atoms.push({c,first:j===0,sep:j===0?sep:null})); sep=null; }
  const n=atoms.length; let best=null;
  const join=(a,b)=>atoms.slice(a,b).map(z=>z.c).join('');
  const cost=(a,b)=>{let c=0; for(let k=a+1;k<b;k++){ if(atoms[k].first) c+=atoms[k].sep?6:1;} if(a>0&&!atoms[a].first)c+=1.6; return c;};
  for(let i=1;i<n;i++) for(let j=i+1;j<=n;j++){
    const W=+join(0,i),R=+join(i,j),E=j<n?+join(j,n):null;
    if(!(W>=2.5&&W<=1000)||!Number.isInteger(R)||R<1||R>40||(E!=null&&!(E>=5&&E<=10&&(E*2)%1===0)))continue;
    let c=cost(0,i)+cost(i,j)+(E!=null?cost(j,n):0);
    if(W%2.5)c+=3; else if(W%5)c+=.4;
    if(last)c+=Math.min(6,Math.abs(Math.log(W/last))*8);
    if(R>20)c+=2.5; if(atoms[i].sep==='rpe')c+=5; if(E!=null&&atoms[j].sep==='for')c+=3;
    if(!best||c<best.c)best={c,weight:W,reps:R,rpe:E};
  }
  const ex=lift?closest(lift):null;
  return {...best,lift,ex};
}
module.exports={read};
if(require.main===module){
 const want=Object.fromEntries(['deadlift','bench press','squat','incline dumbbell press','lat pulldown','romanian deadlift','overhead press','leg extension','hammer curl'].map(n=>[n,searchCatalog(cat,new Map(),n,{limit:1}).results[0]?.name]));
 let bad=0; 
 for(const f of ['moonshine-tiny','moonshine-base','whisper-tiny.en','whisper-base.en','zipformer-20M']){ if(!fs.existsSync(f+'.json'))continue;
  const d=JSON.parse(fs.readFileSync(f+'.json')); const tab={}; const fails=[];
  for(const o of d.out){const p=d.P[o.i]; const g=read(o.text,p[5]); const nums=g.weight===p[2]&&g.reps===p[3]&&g.rpe===p[4]; const ex=!p[1]||g.ex===p[1];
   const k=o.snr==null?'quiet':o.snr===10?'gym':'loud gym'; const t=tab[k]??={n:0,nums:0,all:0,lift:0,liftOk:0,none:0}; t.n++; t.nums+=nums; t.all+=nums&&ex; if(p[1]){t.lift++;t.liftOk+=ex} if(g.weight==null)t.none++; if(!(nums&&ex))fails.push(`${k} | said "${p[0]}" | heard "${o.text}" | read ${g.weight}x${g.reps}@${g.rpe} ${g.ex??''}`);}
  console.log('\n'+f,'sec/clip',d.sec.toFixed(2)); for(const [k,t] of Object.entries(tab))console.log(' ',k.padEnd(9),`whole set right ${(100*t.all/t.n).toFixed(0)}%  numbers ${(100*t.nums/t.n).toFixed(0)}%  lift name ${(100*t.liftOk/t.lift).toFixed(0)}%  nothing read ${t.none}/${t.n}`);
  if(process.argv[2]){console.log(fails.filter(x=>x.startsWith(process.argv[2])).slice(0,14).join('\n'));}
 }}
