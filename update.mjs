import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {harvestShop} from './harvest.mjs';
import {browserShop} from './browser-listings.mjs';
import {publishFeed,pageFile as filename} from './feed.mjs';
async function update(){
 const results=await Promise.all(['Waitrose','Ocado','Morrisons','Iceland'].map(shop=>harvestShop(shop)));
 for(const shop of ['Tesco','ASDA'])results.push(await browserShop(shop));
 for(const r of results)console.log(r.coverage.shop,r.rows.length,r.coverage.status);
 return publishFeed(results)
}
if(process.argv.includes('--once')){try{await update()}catch(e){console.error(e.message);process.exitCode=1}}
else{let running=null;const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');let url=req.url.split('?')[0];if(!['127.0.0.1:8765','localhost:8765'].includes(req.headers.host)){res.writeHead(403).end();return}
 try{if(req.method==='GET'&&['/','/index.html'].includes(url)){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await readFile(filename));return}
 if(req.method==='GET'&&url==='/mode'){res.end('oxford-local');return}
 if(req.method==='POST'&&url==='/refresh'&&req.headers['x-deals']==='refresh'&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host)){running??=update().finally(()=>{running=null});let v=await running;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v));return}
 res.writeHead(404).end()}catch(e){console.error(e.message);res.writeHead(503).end('Refresh failed. Previous file kept.')}});server.listen(8765,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8765/ in your browser. Ctrl+C to stop.'))}

