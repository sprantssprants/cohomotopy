import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {sources,parseListing} from './catalogue.mjs';
export async function getText(url){
 const r=await fetch(url,{headers:{'User-Agent':'Oxford Grocery Deals (public offer listings)','Accept':'text/html, application/json'},signal:AbortSignal.timeout(30000)});
 if(!r.ok){await r.body?.cancel();throw Object.assign(Error('HTTP '+r.status),{status:r.status})}return r.text()
}
function queueKey(shop,url){const u=new URL(url);if(shop==='Waitrose'&&u.searchParams.has('categoryId'))return 'cat:'+u.searchParams.get('categoryId')+':'+(u.searchParams.get('page')||'');
 if(['Ocado','Morrisons'].includes(shop)&&u.pathname.startsWith('/promotions/'))return u.pathname.split('/').pop()+':'+(u.searchParams.get('page')||'');return u.href}
export async function harvestShop(shop,{cache,load=getText,delay=450,onPage}={}){
 const root=sources[shop],queue=[root],queued=new Set([queueKey(shop,root)]),rows=new Map(),unread=new Set(),known=new Set();
 let pages=0,errors=[],incomplete=false,rootCount=0;
 if(cache)await mkdir(cache,{recursive:true});
 for(let i=0;i<queue.length;i++){const url=queue[i],key=createHash('sha256').update(url).digest('hex'),file=cache&&join(cache,key+'.json');let page;
 try{if(file)try{page=JSON.parse(await readFile(file,'utf8'))}catch{}
 if(!page){if(i)await pause(delay);page=parseListing(shop,url,await load(url));if(file)await writeFile(file,JSON.stringify(page))}
 if(!i)rootCount=page.reported||0;
 for(const row of page.rows){rows.set(row.url,row)}
 for(const id of page.missing||[])unread.add(id);for(const id of page.seenIds||[])known.add(id);
 for(const link of page.links){if(new URL(link).origin!==new URL(root).origin)continue;let q=queueKey(shop,link);if(!queued.has(q)){queued.add(q);queue.push(link)}}
 if(page.more&&!page.links.length)incomplete=true;pages++;
 if(i%20===0)console.log(shop+': '+pages+' listings read, '+rows.size+' unique offers, '+(queue.length-i-1)+' listings queued');
 onPage?.({shop,pages,count:rows.size});
 }catch(e){errors.push(url+' — '+e.message);if(i===0||[401,403,429].includes(e.status))break}
 }
 return {rows:[...rows.values()],coverage:{shop,pages,count:rows.size,reported:rootCount,status:!rows.size?'unavailable':(incomplete||errors.length||[...unread].some(id=>!known.has(id))||rows.size<rootCount)?'partial':'checked',failures:errors.length,firstError:errors[0]||''}}
}

