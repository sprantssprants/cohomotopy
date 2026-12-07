import {readFile,rename,writeFile} from 'node:fs/promises';
export const marker=/<script type="application\/json" id="feed">([\s\S]*?)<\/script>/;
export const pageFile=new URL('./public/index.html',import.meta.url);
const identity=r=>r.shop+'|'+(new URL(r.url).pathname.split('/').filter(Boolean).at(-1)||r.url);
const sizeKey=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
export function composeFeed(results,prior={rows:[]},when=new Date()){
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/London'}).format(when),rows=[],coverage=[],old=new Map(prior.rows.map(r=>[identity(r),r]));
 let current=0;
 for(const {rows:incoming,coverage:report} of results){const shop=report.shop,unique=new Map();
 for(const raw of incoming){if(!raw.name||!(raw.total>0)||!raw.url?.startsWith('https://')||(raw.until&&raw.until<day))continue;
 const r={...raw};const prev=old.get(identity(r));if(prev&&r.size&&sizeKey(prev.size)===sizeKey(r.size)){for(const k of ['p','kcal','packProtein'])r[k]??=prev[k]??null}
 // Some offers describe a mixed basket. Show the individual shelf price and the shop's full terms.
 if(r.qty===1&&!r.original&&/buy |for £|\b\d+\s+for\s+\d|mix [&a-z ]*match|meal deal|multibuy|cheapest|spend/i.test(r.offer))r.conditional=true;
 if(r.p!=null&&(!Number.isFinite(r.p)||r.p<0||r.p>100))r.p=r.packProtein=null;
 if(r.kcal!=null&&(!Number.isFinite(r.kcal)||r.kcal<0||r.kcal>1000))r.kcal=null;
 unique.set(identity(r),r)}
 current+=unique.size;let retained=0;
 if(!unique.size){for(const r of prior.rows.filter(r=>r.shop===shop)){// Retain only a dated, still-valid cached offer after a failed collection.
 if(!r.until||r.until<day)continue;unique.set(identity(r),{...r,cached:true});retained++}}
 rows.push(...unique.values());coverage.push({shop,status:report.status,count:unique.size,pages:report.pages||0,retained,failures:report.failures||0})}
 if(!current)throw Error('No shops supplied current offers. Previous snapshot kept.');
 rows.sort((a,b)=>a.shop.localeCompare(b.shop)||a.url.localeCompare(b.url));
 return {mode:'published',updatedAt:when.toISOString(),coverage,rows}
}
export function readFeed(html){const m=html.match(marker);if(!m)throw Error('Missing catalogue');return JSON.parse(m[1])}
export function insertFeed(html,feed){if(!marker.test(html))throw Error('Missing catalogue');return html.replace(marker,()=>'<script type="application/json" id="feed">'+JSON.stringify(feed).replace(/</g,'\\u003c')+'</script>')}
export async function publishFeed(results){const html=await readFile(pageFile,'utf8'),feed=composeFeed(results,readFeed(html));const tmp=new URL('./public/index.html.tmp',import.meta.url);await writeFile(tmp,insertFeed(html,feed));await rename(tmp,pageFile);return feed}

