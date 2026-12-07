import {readFile,writeFile,rename} from 'node:fs/promises';import http from 'node:http';import {fileURLToPath} from 'node:url';
import {launch,sleep} from './browser.mjs';import {offer,pack,extractCards,details} from './offers.mjs';
const filename=fileURLToPath(new URL('./public/index.html',import.meta.url)), marker=/<script type="application\/json" id="feed">([\s\S]*?)<\/script>/;
const sources=[
 ['Waitrose','https://www.waitrose.com/ecom/shop/browse/offers','^/ecom/products/'],
 ['Ocado','https://www.ocado.com/promotions','^/products/'],
 ['Tesco','https://www.tesco.com/shop/en-GB/promotions/all?superdepartment=Groceries+%26+Essentials','^/(?:groceries|shop)/en-GB/products/'],
 ['Morrisons','https://groceries.morrisons.com/promotions','^/products/'],
 ['Iceland','https://www.iceland.co.uk/offers','^/p/'],
 ['ASDA','https://www.asda.com/groceries/special-offers/all-offers','^/groceries/product/']
];
const same=(p1,p2)=>String(p1).split('?')[0].replace(/\/$/,'').split('/').pop()===String(p2).split('?')[0].replace(/\/$/,'').split('/').pop();
function iso(s){let [d,m,y]=s.split('/');return y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')}
async function collect(b,[shop,start,pat],prior){
 let tab=await b.tab(),out=[],host=new URL(start).hostname;
 try{await tab.go(start);let seen=new Map();for(let pass=0;pass<6;pass++){
 let cards=await tab.ev('('+extractCards.toString()+')('+JSON.stringify({host,pat})+')');
 for(let c of cards){let price=offer(c.raw,shop);if(!price)continue;
 let dates=c.raw.match(/valid for delivery from\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(?:until|to)\s+(\d{1,2}\/\d{1,2}\/\d{4})/i);let today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(new Date());if(dates&&(iso(dates[1])>today||iso(dates[2])<today))continue;
 seen.set(c.url,{...c,...price,shop,until:dates?iso(dates[2]):''})}
 if(seen.size>=30)break;await tab.ev('window.scrollBy(0,Math.max(innerHeight,1000))');await sleep(650)}
 let i=0;for(let c of [...seen.values()].slice(0,30)){let old=prior.find(r=>r.shop===shop&&same(r.url,c.url)),d={};
 try{await tab.go(c.url);d=await tab.ev('('+details.toString()+')()')}catch{}
 const text=[d.title||c.name,d.size].filter(Boolean).join(' ');let sz=pack(text);
 if(!sz){const sizeLine=c.raw.split('\n').map(s=>s.trim()).find(s=>/^(?:\d+\s*[x×]\s*)?\d+(\.\d+)?\s*(kg|g|ml|cl|l)\b/i.test(s)&&!s.includes('/'));if(sizeLine)sz=pack(sizeLine)}
 let p=d.p??null,kcal=d.kcal??null,packProtein=d.packProtein??null;
 if(packProtein==null&&p!=null&&sz&&sz.base===d.base&&!d.prepared)packProtein=p*sz.amount/100;
 if(old&&(!sz||old.size?.replace(/\s/g,'').toLowerCase()===sz.size.replace(/\s/g,'').toLowerCase())){p??=old.p;kcal??=old.kcal;packProtein??=old.packProtein}
 out.push({shop,url:c.url,name:d.title||c.name,size:sz?.size||old?.size||'',img:[d.img,c.img,old?.img].find(s=>s?.startsWith('https://'))||'',total:c.total,original:c.original,qty:c.qty,offer:c.offer,card:c.card,until:c.until,p,kcal,packProtein});
 if(++i%10===0)console.log(shop+' '+i+'/'+Math.min(seen.size,30));}
 return out
 }finally{await tab.close().catch(()=>{})}}
async function update(){let page=await readFile(filename,'utf8'),match=page.match(marker);if(!match)throw Error('Missing feed in index.html');let prior=JSON.parse(match[1]).rows,out=[],issues=[],b=await launch();
 try{let next=0;async function worker(){while(next<sources.length){let s=sources[next++];try{let rows=await collect(b,s,prior);if(!rows.length)throw Error('No supported offers found on the public page');out.push(...rows);console.log(s[0]+' '+rows.length+' deals')}catch(e){issues.push(s[0]);console.error(s[0]+': '+e.message)}}}await Promise.all([worker(),worker()])}finally{await b.close()}
 if(!out.length)throw Error('No shops returned verified offers. Previous page kept.');
 const feed={mode:'published',rows:out,issues};const json=JSON.stringify(feed).replace(/</g,'\\u003c');
 await writeFile(filename+'.tmp',page.replace(marker,()=>'<script type="application/json" id="feed">'+json+'</script>'));await rename(filename+'.tmp',filename);return feed}
if(process.argv.includes('--once')){try{await update()}catch(e){console.error(e.message);process.exitCode=1}}
else{let running=null;const server=http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');let url=req.url.split('?')[0];if(!['127.0.0.1:8765','localhost:8765'].includes(req.headers.host)){res.writeHead(403).end();return}
 try{if(req.method==='GET'&&['/','/index.html'].includes(url)){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await readFile(filename));return}
 if(req.method==='GET'&&url==='/mode'){res.end('oxford-local');return}
 if(req.method==='POST'&&url==='/refresh'&&req.headers['x-deals']==='refresh'&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host)){running??=update().finally(()=>{running=null});let v=await running;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v));return}
 res.writeHead(404).end()}catch(e){console.error(e.message);res.writeHead(503).end('Refresh failed. Previous file kept.')}});server.listen(8765,'127.0.0.1',()=>console.log('Open http://127.0.0.1:8765/ in your browser. Ctrl+C to stop.'))}

