/* node shot.cjs outdir name=path[:click selector][@scroll] ... */
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=process.env.ROOT||__dirname+'/app/dist';const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f.endsWith('/')?f+'index.html':f,(e,b)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/html'});r.end(b)})}).listen(0,async()=>{
 const port=srv.address().port;const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}:undefined});
 const jobs=process.argv.slice(3);
 await Promise.all(Array.from({length:3},async()=>{while(jobs.length){const j=jobs.shift();const i=j.indexOf('=');const name=j.slice(0,i);const [to,...steps]=j.slice(i+1).split('::');
  const cx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1.5,ignoreHTTPSErrors:true});const p=await cx.newPage();
  p.on('pageerror',e=>console.log(name,'ERR',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log(name,'CON',m.text().slice(0,200))});
  await p.addInitScript(()=>{try{localStorage.setItem('authToken','x')}catch{}});
  await p.goto(`http://127.0.0.1:${port}/index.html?at=${encodeURIComponent(to)}`);await p.waitForTimeout(3800);
  for(const s of steps){if(/^\d+$/.test(s)){await p.evaluate(y=>window.scrollTo(0,y),+s)}else if(s.startsWith('go '))await p.evaluate(x=>window.__go(x),s.slice(3));else await p.locator(s).first().click({timeout:4000}).catch(e=>console.log(name,'CLICK',e.message.slice(0,120)));await p.waitForTimeout(1500)}
  const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(w>0)console.log(name,'WIDER by',w);
  await p.screenshot({path:`${out}/${name}.png`});await cx.close()}}));await b.close();srv.close()});
