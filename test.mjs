import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {offer,pack} from './offers.mjs';
const cases=[
 ['Buy one get one free\n£3.00',2,300],['2 for 1\n£3.00',2,300],['Buy 1, get 1 free\n£3',2,300],['Any 4 for 3 Cheapest Item Free Mix & Match\nItem price\n£3.75\n£15/kg',4,1125],['3 for 2\n£1.50',3,300],['Half price. Was £3\n£1.50',1,150],['Now £2.75, Was £3.75\n350g £7.86/kg',1,275],['£6.25 Clubcard Price (£6.25/kg)\n£7.00\n£7.00/kg',1,625],['£1.50\nWas£2.00\n£15.00/1kg',1,150],['Was £1.65, now £1.52',1,152],['Buy 2 identical packs: 2 for £5\n£3.00',2,500]];
for(const [s,q,p] of cases){let v=offer(s,'Waitrose');assert.ok(v,s);assert.equal(v.qty,q,s);assert.equal(v.total,p,s)}
for(const s of ['Buy any 3 for £8\n£3.99','2 for £5\n£3.00','Meal deal £10\n£4','£3.00\n£12.00/kg','50% off selected items','Buy one get one half price\n£3','Now £3, Was £2','introductory price £1.50 will be £2.50','buy paste and protein for £10','2 for £8\nWas £10'])assert.equal(offer(s,'Ocado'),null,s);
assert.equal(pack('4 x 125 g').amount,500);assert.equal(pack('2 × 1.5L').amount,3000);assert.equal(pack('12 eggs'),null);
const html=readFileSync(new URL('./public/index.html',import.meta.url),'utf8'), feed=html.match(/id="feed">([\s\S]*?)<\/script>/)[1], data=JSON.parse(feed),script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
class E{constructor(tag){Object.assign(this,{tag,children:[],dataset:{},style:{},attributes:{},textContent:''})}append(...n){this.children.push(...n);for(let x of n)if(typeof x==='object')x.parentElement=this}replaceChildren(...n){this.children=[];this.append(...n)}insertBefore(n,b){this.children.splice(this.children.indexOf(b),0,n)}setAttribute(k,v){this.attributes[k]=v}}
let db=new Map();function page(initial=feed){let nodes=Object.fromEntries(['feed','list','stores','none','notice','refresh'].map(k=>[k,new E(k)]));nodes.feed.textContent=initial;nodes.stores.append(nodes.refresh);let btn=['pound','cal','discount'].map(k=>{let b=new E('button');b.dataset.sort=k;b.textContent=k;b.parentElement=new E('th');return b});
 const sandbox={URL,Intl,Date,document:{getElementById:k=>nodes[k],createElement:t=>new E(t),createTextNode:t=>t,querySelectorAll:()=>btn},localStorage:{setItem:(k,v)=>db.set(k,v),getItem:k=>db.get(k)}};vm.runInNewContext(script,sandbox);return {nodes,btn}}
const demo={...data.rows[0],name:'PB',qty:3,original:300,total:600,until:'',card:''};
const bundle=page(JSON.stringify({rows:[demo]})).nodes.list.children[0];
assert.equal(bundle.children[1].children[0].textContent,'3x PB');
assert.deepEqual(bundle.children[2].children.map(v=>typeof v==='string'?v:v.textContent),['\u00a36.00',' ','\u00a39.00']);
const single=page(JSON.stringify({rows:[{...demo,qty:1,total:150}]})).nodes.list.children[0];
assert.equal(single.children[1].children[0].textContent,'PB');
assert.doesNotMatch(html,/Westgate|OX1 1PE|Home delivery|<header>/i);
const {nodes,btn}=page(),rows=()=>nodes.list.children;
assert.ok(rows().length>=2);for(let b of btn){b.onclick();b.onclick();assert.ok(b.parentElement.attributes['aria-sort']!=='none')}
let n=rows().length,x=rows()[0].children.at(-1).children[0];x.onclick();assert.equal(rows().length,n-1);assert.equal(page().nodes.list.children.length,n-1);for(let l of nodes.stores.children.filter(e=>e.tag==='label')){l.children[0].checked=false;l.children[0].onchange()}assert.equal(rows().length,0);assert.equal(nodes.none.hidden,false);
console.log('Passed price, multibuy, pack-size, sort controls, store selection and hide persistence checks.');
