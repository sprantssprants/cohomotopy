// All money is in pence. No inferred RRP or price history.
const money=s=>Math.round(Number(s)*100);
export function offer(raw,shop){
 const lines=raw.replace(/\u00a0/g,' ').split(/\n/).map(s=>s.trim()).filter(Boolean);
 const s=lines.join(' ').replace(/ +/g,' '),card=/clubcard/i.test(s)?'Clubcard':/\bmore card\b|\bmore points price\b/i.test(s)?'More Card':/\bbonus card (?:price|required)\b/i.test(s)?'Bonus Card':/\bmywaitrose (?:price|offer)\b/i.test(s)?'myWaitrose':'';
 if(/\b(?:meal deal|bundle|will be|introductory|selected combinations|dine in|your first|subscribe|when you spend|cheapest (?:one|item) half price|extra points|out of stock|currently unavailable)\b/i.test(s))return null;
 // Only a whole pack price, never a unit price like £4.20/kg.
 const re=/£\s*(\d+(?:\.\d{1,2})?)(?![\d.])|(?<![\d.])(\d{1,3})p\b/gi;
 const amounts=t=>Array.from(t.matchAll(re)).filter(m=>!(/^\s*(?:\/|per\b)/i.test(t.slice(m.index+m[0].length))||/\(\s*$/.test(t.slice(0,m.index)))).map(m=>m[1]!==undefined?money(m[1]):+m[2]);
 const standalone=lines.filter(l=>/^(?:(?:item |offer |current |actual |selling )?price\s*:?\s*)?(?:£|\d+p\b)/i.test(l)&&!/(?:clubcard|was |now |previous|save |for £|off\b)/i.test(l)).flatMap(amounts);
 const reg=s.match(/\b(?:was|previous price|regular price|usual price|original price|non[- ]member price)\s*:?\s*£\s*(\d+(?:\.\d{1,2})?)/i);
 const bogof=/\b(?:buy (?:one|1)[ ,]+(?:and )?get (?:one|1) free|bogof)\b/i.test(s);
 let free=s.match(/\bbuy (\d+) (?:and )?get (\d+) free\b/i);
 let mp=s.replace(/for the price of/gi,'for').match(/\b(?:any\s+|buy\s+)?(\d+)\s+for\s+(\d+)\b(?!\s*(?:p\b|%))/i), paid,qty;
 if(bogof){qty=2;paid=1}else if(free){paid=+free[1];qty=paid+(+free[2])}else if(mp){qty=+mp[1];paid=+mp[2]}
 if(qty){if(qty<2||paid<=0||paid>=qty||qty>24)return null;const original=standalone[0]||(reg?money(reg[1]):null);if(!original)return null;return {original,total:original*paid,qty,offer:qty+' for '+paid,card}}
 // Never assign a mix-and-match cash bundle price to a single pack.
 const cash=s.match(/\b(?:any |buy )?(\d+)\s+for\s+£\s*(\d+(?:\.\d{1,2})?)/i);
 if(cash){if(shop==='Ocado'||!/identical|same (?:item|product|packs?)/i.test(s))return null;
 const qty=+cash[1],total=money(cash[2]),original=standalone[0];if(qty<2||!original||total>=qty*original)return null;return {original,total,qty,card,offer:qty+' for £'+(total/100).toFixed(2)}}
 if(/\b(?:mix (?:and|&) match|when you buy|buy (?:any |one|two|\d)|get one|second (?:one |item )?half|free with|multibuy|buy more)\b/i.test(s))return null;
 const now=s.match(/\bnow\s*:?\s*£\s*(\d+(?:\.\d{1,2})?)/i);
 const member=s.match(/£\s*(\d+(?:\.\d{1,2})?)\s*(?:save\s+[^£]{1,15}\s*)?(?:clubcard|more card|bonus card) price/i);
 let original=reg?money(reg[1]):null,total=now?money(now[1]):member?money(member[1]):null;
 if(member&&!original)original=standalone.find(v=>v>total);
 if(original&&!total)total=standalone.find(v=>v>0&&v<original);
 // A printed previous / current pair can also be represented by strike-through markup.
 if(!original||!total||total>=original)return null;
 return {original,total,qty:1,card,offer:''}
}
export function extractCards({host,pat}){
 const re=new RegExp(pat),products=n=>[...n.querySelectorAll('a[href]')].filter(a=>a.hostname===host&&re.test(a.pathname)),seen=new Map();
 for(const a of products(document)){let box=a.parentElement;
 for(let d=0;box&&d<10;d++,box=box.parentElement){let text=box.innerText?.trim()||'';if(text.length>2600)break;if(!/£|\d+p\b/.test(text))continue;if(new Set(products(box).map(b=>b.pathname)).size!==1)break;
 let urls=products(box),image=box.querySelector('img'),name=box.querySelector('h2,h3,h4')?.innerText||urls.map(u=>u.innerText.trim()).filter(t=>t.length>4).sort((a,b)=>b.length-a.length)[0]||image?.alt;
 if(!name)continue;name=name.replace(/^(view product details for|image of)\s*/i,'').replace(/\s+/g,' ').trim();
 let extra=[...box.querySelectorAll('del,s,[data-testid*="previous-price"],[data-test*="previous-price"]')].map(e=>'Was '+e.innerText);
 let labels=[...box.querySelectorAll('img[alt],a[aria-label]')].map(e=>e.alt||e.ariaLabel||'').filter(x=>x.length<150&&/\boffer|for £|for \d|clubcard|price|half.price|save \d|more card/i.test(x));
 let obj={url:a.origin+a.pathname.replace(/\/$/,''),name,raw:[text,...extra,...labels].join('\n'),img:image?.currentSrc||image?.src||''};
 if(!seen.has(obj.url)||seen.get(obj.url).raw.length<obj.raw.length)seen.set(obj.url,obj);
 if(d>5)break;
 }}
 return [...seen.values()]
}
export function details(){
 let h=document.querySelector('h1')?.innerText||'';
 let p=null,kcal=null,base='',prepared=false,packProtein=null;
 for(const t of document.querySelectorAll('table')){const rows=[...t.rows].map(r=>[...r.cells].map(c=>c.innerText.trim()));const head=rows.find(r=>r.some(c=>/\b100\s*(g|ml)\b/i.test(c)));if(!head)continue;
 let i=head.findIndex(c=>/\b100\s*(g|ml)\b/i.test(c)),prot=rows.find(r=>/^protein\b/i.test(r[0]));if(!prot||!i)continue;
 const proteinVal=prot[i]?.match(/^(\d+(?:\.\d+)?)\s*g?\s*$/i);if(!proteinVal)continue;p=+proteinVal[1];base=head[i].match(/100\s*(g|ml)\b/i)[1].toLowerCase();
 for(const r of rows.filter(r=>/^energy|^kcal/i.test(r[0]))){const v=r[i]||'',m=v.match(/(\d+(?:\.\d+)?)\s*kcal/i);if(m)kcal=+m[1];else if(/kcal/i.test(r[0])&&/^\d+(\.\d+)?$/.test(v))kcal=+v}
 prepared=/as (?:cooked|prepared)|when (?:cooked|prepared)|oven.?baked|after cooking|drained|as consumed|made up/i.test(t.innerText+' '+(t.previousElementSibling?.innerText||''));
 for(let j=1;j<head.length;j++){let f=head[j].match(/1\s*\/\s*(\d+)\s*(?:of (?:a |the )?)?pack/i),v=prot[j]?.match(/^(\d+(?:\.\d+)?)\s*g?$/i);if(f&&v)packProtein=+f[1]*+v[1]}break}
 const size=document.querySelector('[data-testid="pack-size"],[data-testid="size"],[data-test="product-size"]')?.innerText||'';
 return {p,kcal,base,prepared,packProtein,title:h,size,img:document.querySelector('meta[property="og:image"]')?.content||''}
}
export function pack(text){const m=text.match(/(?:^|[^\d.])(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l)\b/i);if(!m)return null;const u=m[3].toLowerCase();return {size:m[0].trim().replace(/^[^\d]+/,''),amount:(+m[1]||1)*+m[2]*({kg:1000,l:1000,cl:10}[u]||1),base:['g','kg'].includes(u)?'g':'ml'}}

