import {writeFileSync} from "fs"; import {execFile} from "child_process"; import {promisify} from "util";
const run=promisify(execFile); const S="https://workout-db-staging.onrender.com"; let tok="";
async function req(p,body){const a=["-s","-m","40",S+p,"-H","Content-Type: application/json"];if(tok)a.push("-H","Authorization: Bearer "+tok);if(body)a.push("-X","POST","-d",JSON.stringify(body));const {stdout}=await run("curl",a,{maxBuffer:1e8});try{return JSON.parse(stdout)}catch{return {__bad:stdout.slice(0,100)}}}
const login=await req("/auth/login",{login:process.env.PREVIEW_LOGIN,password:process.env.PREVIEW_PASSWORD});tok=login.token;if(!tok)throw JSON.stringify(login);
const F={};const paths=["/auth/me","/sessions/mine","/templates/mine","/block-templates/mine","/block-runs/active","/block-runs/left-off","/analytics/block-runs","/exercises/custom","/exercises/muscles","/sessions/next-targets","/analytics/exercises","/analytics/exercises?scope=regular","/analytics/exercises?scope=all","/ai/consent","/ai/set-changes","/coach/status","/coach/old-chats"];
const D=864e5;const mid=new Date();mid.setHours(0,0,0,0);
const range=(days,back=0)=>({from:new Date(+mid-(days-1+back)*D).toISOString(),to:new Date(+mid+D-1-back*D).toISOString()});
const jobs=paths.map(p=>[p,p]);
for(const w of [2,4,8,12])for(const sc of ["regular","all"]){const r=range(w*7);jobs.push([`summary:${w*7}:0:${sc}`,`/analytics/summary?from=${r.from}&to=${r.to}&scope=${sc}`])}
for(const back of [0,7]){const r=range(7,back);jobs.push([`summary:7:${back}:all`,`/analytics/summary?from=${r.from}&to=${r.to}`])}
async function pool(js){const q=[...js];await Promise.all(Array.from({length:4},async()=>{while(q.length){const [k,p]=q.shift();F[k]=await req(p);if(F[k].__bad||F[k].error)console.log("BAD",k,JSON.stringify(F[k]).slice(0,120))}}))}
await pool(jobs);
const more=[];const r=range(56);
for(const e of F["/analytics/exercises"].exercises){const id=e.identity;const q=id.userExerciseId!=null?`userExerciseId=${id.userExerciseId}`:`exerciseId=${encodeURIComponent(id.exerciseId)}`;more.push([`detail:${q}`,`/analytics/exercise?${q}&from=${r.from}&to=${r.to}&scope=all`])}
for(const x of F["/analytics/block-runs"].runs)more.push([`/analytics/block-run/${x.id}`,`/analytics/block-run/${x.id}`]);
for(const s of F["/sessions/mine"].sessions.slice(0,14))more.push([`/sessions/${s.id}`,`/sessions/${s.id}`]);
await pool(more);
delete F["/auth/me"].token;
writeFileSync(process.argv[2],JSON.stringify(F));for(const k in F)console.log(k,JSON.stringify(F[k]).length);
