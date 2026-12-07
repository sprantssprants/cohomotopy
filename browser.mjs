// A small Chrome DevTools Protocol client. No npm packages are needed.
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
const paths=[process.env.DEALS_BROWSER,...['ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA'].flatMap(k=>['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].map(x=>join(process.env[k]||'/',x))),'/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].filter(Boolean);
export const sleep=t=>new Promise(r=>setTimeout(r,t));
export async function launch(){
 const exe=paths.find(existsSync);if(!exe)throw Error('Install Edge or Chrome, or set DEALS_BROWSER to its executable.');
 const dir=mkdtempSync(join(tmpdir(),'oxford-deals-')), child=spawn(exe,['--headless=new','--disable-gpu','--disable-extensions','--no-first-run','--disable-background-networking','--disable-dev-shm-usage','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
 let id=0,closed=false,ws; const pending=new Map();let launchError;child.on('error',e=>{launchError=e});
 try{let discovery;for(let i=0;i<100;i++){if(launchError)throw launchError;if(child.exitCode!==null)throw Error('Browser exited on startup');try{discovery=readFileSync(join(dir,'DevToolsActivePort'),'utf8').trim().split(/\r?\n/);if(discovery[1])break}catch{}await sleep(150)}
 if(!discovery?.[1])throw Error('Browser startup timed out');ws=new WebSocket('ws://127.0.0.1:'+discovery[0]+discovery[1]);await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Browser connection timed out')),8000);ws.onopen=()=>{clearTimeout(t);resolve()};ws.onerror=()=>{clearTimeout(t);reject(Error('Browser connection failed'))}})}catch(e){child.kill();try{rmSync(dir,{recursive:true,force:true,maxRetries:2,retryDelay:100})}catch{}throw e}
 ws.onmessage=e=>{let m=JSON.parse(e.data);if(pending.has(m.id)){const {ok,no}=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}};
 const dead=()=>{closed=true;for(const f of pending.values())f.no(Error('Browser closed'));pending.clear()};child.on('exit',dead);ws.onclose=dead;
 function call(method,params={},sessionId){if(closed)return Promise.reject(Error('Browser closed'));return new Promise((resolve,reject)=>{const n=++id;const t=setTimeout(()=>{pending.delete(n);reject(Error('Browser timed out'))},16000);pending.set(n,{ok:v=>{clearTimeout(t);resolve(v)},no:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id:n,method,params,sessionId}))})}
 async function close(){try{await call('Browser.close')}catch{}if(child.exitCode===null){await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1000)]);if(child.exitCode===null)child.kill()}try{rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:150})}catch{}}
 async function tab(){const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId:s}=await call('Target.attachToTarget',{targetId,flatten:true});const ev=async expression=>{let z=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},s);if(z.exceptionDetails)throw Error(z.exceptionDetails.exception?.description||'Page script failed');return z.result.value};
 return {ev,command:(method,params={})=>call(method,params,s),go:async url=>{let r=await call('Page.navigate',{url},s);if(r.errorText)throw Error(r.errorText);for(let i=0;i<24;i++){if(await ev('document.readyState!=="loading" && document.body?.innerText.length>100'))return;await sleep(250)}},close:()=>call('Target.closeTarget',{targetId})}}
 try{await call('Browser.getVersion')}catch(e){await close();throw e}return {tab,close}
}
