import assert from 'node:assert/strict';import {launch,sleep} from './browser.mjs';import {writeFile} from 'node:fs/promises';import {join} from 'node:path';
const b=await launch();try{const t=await b.tab();for(const width of [1440,820,390,320]){
 await t.command('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
 await t.go(new URL('./public/index.html',import.meta.url).href);
 for(let i=0;i<50&&!await t.ev("document.querySelectorAll('#list tr').length>0");i++)await sleep(100);
 let v=await t.ev("(()=>{let t=document.querySelector('table'),p=document.querySelector('.photo img,.photo .noimg');return {w:innerWidth,pageWidth:document.documentElement.scrollWidth,table:t.getBoundingClientRect().width,photo:p?.getBoundingClientRect().width,rows:document.querySelectorAll('#list tr').length,count:document.getElementById('count').textContent,border:getComputedStyle(document.querySelector('.num.discount')).borderTopWidth}})()");
 assert.ok(v.pageWidth<=width+1,JSON.stringify(v));assert.ok(v.table>=v.pageWidth-Math.max(26,v.pageWidth*.048),JSON.stringify(v));assert.ok(v.photo>=72,JSON.stringify(v));assert.equal(v.rows,48);assert.equal(v.border,'1px');console.log(width+'px',v);
 if(process.env.DEALS_SCREENSHOTS&&[1440,390].includes(width)){await sleep(1000);const img=await t.command('Page.captureScreenshot',{format:'jpeg',quality:70});await writeFile(join(process.env.DEALS_SCREENSHOTS,'deals-'+width+'.jpg'),Buffer.from(img.data,'base64'))}
 }
 const run=s=>t.ev(s);await run("document.querySelector('#pager button:last-child').click()");assert.match(await run("document.getElementById('count').textContent"),/49–96/);
 await run("let q=document.getElementById('query');q.value='zzzzz-no-such-item';q.dispatchEvent(new Event('input'))");assert.equal(await run("document.getElementById('none').hidden"),false);
 await run("document.getElementById('query').value='';document.getElementById('query').dispatchEvent(new Event('input'));document.querySelector('[data-sort=discount]').click()");assert.equal(await run("document.querySelector('[data-sort=discount]').parentElement.getAttribute('aria-sort')"),'descending');
 await run("let first=document.querySelector('.name').href;document.querySelector('.cross').click();window.__hiddenURL=first");assert.ok(await run("document.querySelector('.name').href!==window.__hiddenURL"));
 await run("document.querySelectorAll('#stores input').forEach(n=>{n.checked=false;n.dispatchEvent(new Event('change'))})");assert.equal(await run("document.querySelectorAll('#list tr').length"),0);
 await t.close();console.log('Browser layout, paging, search, sorting, hiding and shop filters passed.');
}finally{await b.close()}

