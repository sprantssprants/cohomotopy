import {launch,sleep} from './browser.mjs';
import {offer,pack,extractCards} from './offers.mjs';
import {sources} from './catalogue.mjs';
const patterns={Tesco:'^/(?:groceries|shop)/en-GB/products/',ASDA:'^/groceries/product/'};
export async function browserShop(shop){
 const start=sources[shop],host=new URL(start).hostname,rows=new Map(),walked=new Set();let b,tab,pages=0,status='partial',failure='';
 try{b=await launch();tab=await b.tab();await tab.go(start);let unchanged=0;
 while(true){
 const info=await tab.ev("({url:location.href,denied:/access denied|you have been blocked|verify you are human|attention required/i.test(document.title+' '+document.body.innerText.slice(0,400)),height:document.documentElement.scrollHeight,top:scrollY,viewport:innerHeight})");
 if(info.denied)throw Error('Retailer did not allow catalogue access');walked.add(info.url);
 const cards=await tab.ev('('+extractCards.toString()+')('+JSON.stringify({host,pat:patterns[shop]})+')'),before=rows.size;
 for(const c of cards){const p=offer(c.raw,shop);if(!p)continue;
 const match=c.raw.match(/valid for delivery from\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(?:until|to)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
 const date=(d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(new Date());
 if(match&&(date(...match.slice(1,4))>day||date(...match.slice(4,7))<day))continue;
 rows.set(c.url,{shop,name:c.name,url:c.url,img:c.img?.startsWith('https://')?c.img:'',size:pack(c.name)?.size||'',...p,until:match?date(...match.slice(4,7)):'',p:null,kcal:null,packProtein:null})}
 if(info.top+info.viewport+8<info.height){await tab.ev('window.scrollBy(0,Math.max(500,innerHeight*0.9))');await sleep(270);continue}
 const next=await tab.ev("(()=>{let links=[...document.querySelectorAll('a[href]')];let n=links.find(a=>a.origin===location.origin&&(a.rel==='next'||/^(?:go to )?next(?: page)?$/i.test(a.ariaLabel||a.innerText.trim())));return n?.href})()");
 if(next&&!walked.has(next)&&new URL(next).hostname===host){await tab.go(next);unchanged=0;continue}
 if(rows.size>before)unchanged=0;else unchanged++;
 if(unchanged>=3)break;
 await tab.ev("(()=>{let b=[...document.querySelectorAll('button')].find(b=>!b.disabled&&/^(?:load|show) more(?: products| results| offers)?[. …]*$/i.test((b.innerText||b.ariaLabel||'').trim()));b?.click();window.scrollTo(0,document.body.scrollHeight)})()");await sleep(1050);
 }
 }catch(e){failure=e.message}finally{await tab?.close().catch(()=>{});await b?.close().catch(()=>{})}
 pages=walked.size;if(!rows.size)status='unavailable';return {rows:[...rows.values()],coverage:{shop,pages,count:rows.size,status,failures:failure?1:0,firstError:failure}}
}

