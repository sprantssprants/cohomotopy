// Read only the product data and links in publicly served shop pages.
import {pack,offer} from './offers.mjs';
export const sources = {
 Waitrose:'https://www.waitrose.com/ecom/shop/browse/offers',
 Ocado:'https://www.ocado.com/promotions', Morrisons:'https://groceries.morrisons.com/promotions',
 Iceland:'https://www.iceland.co.uk/offers',
 Tesco:'https://www.tesco.com/shop/en-GB/promotions/all?superdepartment=Groceries+%26+Essentials',
 ASDA:'https://www.asda.com/groceries/special-offers/all-offers'
};
const val=x=>{const n=Number(String(x??'').replace(/^[£\s]+/,'').trim());return Number.isFinite(n)&&n>0?Math.round(n*100):null};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const clean=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
function links(html,base) {
 const set=new Set(); for(const [,raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi)){
  try{const url=new URL(raw.replace(/&amp;/g,'&'),base);if(url.origin===base.origin){url.hash='';set.add(url.href)}}catch{}
 }return [...set];
}
const script=(html,id)=>{const m=html.match(new RegExp('<script[^>]*\\bid="'+id+'"[^>]*>([\\s\\S]*?)</script>'));if(!m)throw Error('Retailer listing data missing');return JSON.parse(m[1])};
// Decode the string literal wrapping Waitrose JSON without executing page JavaScript.
function waitState(html){const m=html.match(/window\.__PRELOADED_STATE__\s*=\s*JSON\.parse\('((?:[^'\\]|\\.)*)'\)/s);if(!m)throw Error('Waitrose listing data missing');
 return JSON.parse(m[1].replace(/\\(u[0-9a-f]{4}|x[0-9a-f]{2}|[\s\S])/gi,(_,e)=>e[0]==='u'||e[0]==='x'?String.fromCharCode(parseInt(e.slice(1),16)):({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',v:'\v'}[e]??e)))}
function basis(shop,url,name,size,img,total,original,terms,card='',until='') {
 if(!name||!url||!(total>0))return null;
 return {shop,url,name:clean(name),size:clean(size),img:img||'',total,original:original>total?original:null,qty:1,offer:clean(terms),card,until,p:null,kcal:null,packProtein:null};
}
function matchLinks(all,re){const m=new Map();for(const u of all){let id=new URL(u).pathname.match(re)?.[1];if(id)m.set(id,u.split('?')[0])}return m}
function waitrose(html,base,all){
 const state=waitState(html),s=state.searchAndBrowse;if(!Array.isArray(s?.products))throw Error('No Waitrose product list');
 const products=state.entities.products, urls=matchLinks(all,/\/ecom\/products\/[^/]+\/([^/]+)\/?$/),rows=[];
 for(const item of s.products){const p=products[item.searchProduct];if(!p)continue;
 const promo=p.promotion||state.entities.promotions?.[p.promotions?.[0]];if(!promo)continue;
 const total=val(p.displayPrice)||val(p.currentSaleUnitPrice?.price?.amount),was=val(promo.wasDisplayPrice)||val(p.previousPricing?.[promo.promotionId]),terms=promo.promotionDescription||promo.promotionName;
 const r=basis('Waitrose',urls.get(p.id)||new URL('/ecom/products/'+slug(p.name)+'/'+p.id,base).href,p.name,p.size,p.productImageUrls?.large||p.thumbnail,total,was,terms,promo.myWaitrosePromotion?'myWaitrose':'',promo.promotionExpiryDate?.slice(0,10));if(!r)continue;
 // Buy X for Y (cheapest free) is calculable for X identical packs. Fixed-price mixed baskets are not.
 if(!r.original){const v=offer((terms||'')+'\n£'+(total/100).toFixed(2),'Waitrose');if(v?.qty>1)Object.assign(r,{original:v.original,total:v.total,qty:v.qty})}
 rows.push(r)}
 const cat=all.filter(u=>{let v=new URL(u);return v.pathname.startsWith('/ecom/shop/browse/offers/')&&v.searchParams.has('categoryId')});
 return {rows,links:s.hasMore?cat:[],more:!!s.hasMore,reported:s.totalMatches};
}
function osp(html,base,all,shop){
 const m=html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/);if(!m)throw Error('Retailer listing data missing');
 const prod=JSON.parse(m[1]).data.products, catalog=prod.catalogue.data, urls=matchLinks(all,/\/products\/[^/]+\/(\d+)\/?$/),rows=[];
 const groups=catalog.productGroups||[], ids=new Set(groups.flatMap(g=>g.products||[]));
 for(const id of ids){const p=prod.productEntities[id];if(!p||p.available===false)continue;
 const offers=p.offers?.length?p.offers:p.offer?[p.offer]:[],terms=offers.map(o=>o.description).filter(Boolean).join(' · ');
 const price=val(p.price?.current?.amount),original=val(p.price?.original?.amount);if(!terms&&!(original>price))continue;
 const loyalty=terms.match(/(?:£\s*(\d+(?:\.\d+)?)\s*[-–]?\s*(?:More Card|Clubcard) Price)/i),member=loyalty&&val(loyalty[1]);const r=basis(shop,urls.get(p.retailerProductId)||new URL('/products/'+slug(p.name)+'/'+p.retailerProductId,base).href,p.name,p.size?.value,p.image?.src,member||price,member&&member<price?price:original,terms,/more card/i.test(terms)?'More Card':'');if(!r)continue;
 if(!r.original){const v=offer(terms+'\n£'+(price/100).toFixed(2),shop);if(v?.qty>1)Object.assign(r,{qty:v.qty,total:v.total,original:v.original})}
 rows.push(r)}
 const categories=new Set(catalog.categories?.flatMap(x=>[x.id,x.retailerCategoryId])),cats=all.filter(u=>{let v=new URL(u);return v.pathname.startsWith('/promotions/')&&categories.has(v.pathname.split('/').pop())});
 return {rows,links:cats,more:ids.size>Object.keys(prod.productEntities).length||!!catalog.nextPageToken,reported:catalog.totalProducts,seenIds:Object.keys(prod.productEntities),missing:[...ids].filter(id=>!prod.productEntities[id])};
}
export function nutrition(table,size){
 if(!Array.isArray(table?.headings)||!Array.isArray(table.nutrients))return {};
 const heads=table.headings,cols=heads.map((h,i)=>/\b100\s*(g|ml)\b/i.test(h)?i:-1).filter(i=>i>=0);
 if(cols.length!==1)return {};const c=cols[0],pr=table.nutrients.find(n=>/^protein\b/i.test(n.name)),en=table.nutrients.filter(n=>/^energy|kcal/i.test(n.name));if(!pr||pr.values?.length!==heads.length)return {};
 const num=(s)=>{let m=String(s??'').trim().match(/^(\d+(?:\.\d+)?)\s*g?$/i);return m?+m[1]:null};
 const p=num(pr.values[c]);if(p===null||p>100)return {};let kcal=null;
 for(const e of en){if(e.values?.length!==heads.length)continue;let v=String(e.values[c]);let m=v.match(/(\d+(?:\.\d+)?)\s*kcal/i);if(m)kcal=+m[1];else if(/kcal/i.test(e.name)&&/^[\d.]+$/.test(v))kcal=+v}
 const sz=pack(size);let packProtein=null;
 const portion=heads.findIndex(h=>/\bper\s+(?:(1)\s*\/\s*(\d+)\s+)?pack\b/i.test(h));if(portion>=0){let x=num(pr.values[portion]),den=heads[portion].match(/1\s*\/\s*(\d+)/);if(x!==null)packProtein=x*(den?+den[1]:1)}
 if(packProtein==null&&sz&&sz.base===heads[c].match(/100\s*(g|ml)/i)[1].toLowerCase()&&!/cook|bak(?:e|ed)|prepared|drained|grill|made.up|fried/i.test(heads[c]))packProtein=p*sz.amount/100;
 return {p,kcal,packProtein};
}
function ice(html,base,all){
 const site=script(html,'mobify-data').__PRELOADED_STATE__, indices=site.pageProps?.serverState?.initialResults;
 const result=Object.values(indices||{}).flatMap(x=>x.results||[]).find(x=>Array.isArray(x.hits));if(!result)throw Error('No Iceland product listing');
 const urls=matchLinks(all,/\/p\/[^/]+\/(\d+)\.html$/),rows=[];
 for(const p of result.hits){if(!p.in_stock)continue;const promos=p.productPromotions?.nearPromos||[],single=val(p.price?.GBP),was=val(p.priceInfo?.wasPrice);
 const terms=promos.map(v=>v.msg||v.t).filter(Boolean).join(' · ');if(!terms&&!(single&&was>single))continue;
 const direct=promos.find(o=>o.promotionPrice>0&&o.promotionPrice*100<single&&/^(now|only|half price)|online exclusive/i.test((o.msg||'')+' '+(o.t||'')));
 const text=direct&&direct.t==='Online Exclusive'?'Online exclusive · '+(terms||'Offer'):terms;
 const sz=pack(p.name)?.size||'',r=basis('Iceland',urls.get(p.id)||new URL(p.url,base).href,p.name,sz,p.image_groups?.[0]?.images?.[0]?.dis_base_link?.replace(/^http:/,'https:'),direct?val(direct.promotionPrice):single,direct?single:was,text,/bonus card/i.test(text)?'Bonus Card':'');if(!r)continue;
 Object.assign(r,nutrition(p.nutritionInformation,sz));rows.push(r)}
 const map=site.__STATE_MANAGEMENT_LIBRARY?.store?.contentStore?.routeMap||{};
 const cats=base.pathname==='/offers'?Object.keys(map).filter(u=>u.startsWith('/offers/')&&String(map[u]).includes('|CATEGORY|')).map(u=>new URL(u,base).href):[];
 return {rows,links:cats,more:result.nbPages>1,reported:result.nbHits};
}
export function parseListing(shop,url,html){const base=new URL(url),all=links(html,base);const result=shop==='Waitrose'?waitrose(html,base,all):shop==='Iceland'?ice(html,base,all):osp(html,base,all,shop);
 // Follow genuine pagination URLs in addition to the shop's offer categories.
 for(const m of html.matchAll(/<(?:a|link)\b[^>]*>/gi)){if(!/\brel=["']next["']/i.test(m[0]))continue;const href=m[0].match(/\bhref=["']([^"']+)/i)?.[1];if(href){const n=new URL(href.replace(/&amp;/g,'&'),base);if(n.origin===base.origin)result.links.push(n.href)}}
 return result;
}
