import { chromium, webkit, devices } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const srv=http.createServer((q,r)=>{const f=path.join(process.cwd(),q.url==='/'?'index.html':q.url.split('?')[0]);
 const ty={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2'}[path.extname(f)]||'application/octet-stream';
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':ty});r.end(d)}})}).listen(8765);
for (const [name,bt,dev] of [['chromium (Pixel 7 emulation)',chromium,devices['Pixel 7']],['webkit (iPhone 14 emulation)',webkit,devices['iPhone 14']]]){
  const b=await bt.launch(); const p=await b.newPage({...dev}); p.on('console',m=>console.log('console:',m.text())); p.on('pageerror',e=>console.log('pageerror:',e.message));
  await p.goto('http://localhost:8765/'); await p.click('#run'); await p.waitForFunction(()=>window.__done,null,{timeout:60000}).catch(async e=>console.log('TIMEOUT', await p.textContent('#out')));
  console.log(`\n=== ${name}\n`+await p.textContent('#out'));
  const imgs=await p.evaluate(()=>window.__imgs);for(const [k,v] of Object.entries(imgs))fs.writeFileSync(`out-${bt.name()}-${k.split(' ')[0]}.png`,Buffer.from(v.split(',')[1],'base64'));await p.screenshot({path:`shot-${bt.name()}.png`,fullPage:false}); await b.close();
}
srv.close();
