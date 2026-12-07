import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composeFeed,readFeed,pageFile} from './feed.mjs';
import {nutrition,parseListing,sources} from './catalogue.mjs';
const html=readFileSync(pageFile,'utf8'),feed=readFeed(html);
assert.ok(feed.rows.length>=100);assert.ok(!html.includes('<footer>'));assert.ok(html.includes('site')||html.includes('Search products'));
const ids=new Set();for(const r of feed.rows){assert.ok(Object.hasOwn(sources,r.shop));assert.equal(new URL(r.url).origin,new URL(sources[r.shop]).origin,r.url);assert.ok(Number.isSafeInteger(r.total)&&r.total>0&&Number.isInteger(r.qty)&&r.qty>0);assert.ok(r.original==null||r.original*r.qty>r.total);const key=r.shop+'|'+new URL(r.url).pathname.split('/').at(-1);assert.ok(!ids.has(key),key);ids.add(key)}
assert.deepEqual(nutrition({headings:['Per 100g as sold'],nutrients:[{name:'Protein',values:['20g']},{name:'Energy',values:['432kJ / 103kcal']}]},'250g'),{p:20,kcal:103,packProtein:50});
assert.equal(nutrition({headings:['Per 100g cooked'],nutrients:[{name:'Protein',values:['20g']}]},'250g').packProtein,null);
assert.deepEqual(nutrition({headings:['100 g','Per 100 g'],nutrients:[]},'100g'),{});
const root=sources.Morrisons,prod={productId:'pid',retailerProductId:'123',available:true,name:'Test Beans',size:{value:'400g'},image:{src:'https://example.org/img.jpg'},price:{current:{amount:'2.00'}},offers:[{description:'Buy any 3 for £5'}]};
const state={data:{products:{productEntities:{pid:prod},catalogue:{data:{categories:[{id:'a',retailerCategoryId:'17'}],productGroups:[{products:['pid']}],totalProducts:1}}}}};
const fixture='<a href="/products/test-beans/123">Beans</a><a href="/promotions/food/17">Food</a><script>window.__INITIAL_STATE__='+JSON.stringify(state)+'</script>';
const list=parseListing('Morrisons',root,fixture);assert.equal(list.rows[0].total,200);assert.equal(list.rows[0].original,null);assert.ok(list.links.some(u=>u.endsWith('/17')));
const row={...list.rows[0],until:''},one={rows:[row,row,{...row,url:row.url+'4',until:'2000-01-01'}],coverage:{shop:'Morrisons',status:'partial'}};
const built=composeFeed([one]);assert.equal(built.rows.length,1);assert.equal(built.rows[0].conditional,true);
assert.throws(()=>composeFeed([{rows:[],coverage:{shop:'Tesco',status:'unavailable'}}]),/kept/);assert.equal(feed.coverage.reduce((n,r)=>n+r.count,0),feed.rows.length);
console.log('Verified',feed.rows.length,'unique store products, prices, retail URLs, expiry, conditional offers and nutrition checks.');

