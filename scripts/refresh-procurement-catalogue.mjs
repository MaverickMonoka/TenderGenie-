import fs from 'node:fs/promises';
import {mergeCatalogue} from './catalogue-merge.mjs';
const path='data/procurement-catalogue.json', base=process.env.TENDERGENIE_LOCAL_URL||'http://localhost:3100';
const old=JSON.parse(await fs.readFile(path,'utf8'));
const status=[], fresh=[], removed=new Set();
async function read(route,timeout=90000){
 const r=await fetch(base+'/api/discovery/'+route,{signal:AbortSignal.timeout(timeout)});
 if(!r.ok)throw new Error('HTTP '+r.status);
 const d=await r.json();if(!Array.isArray(d.opportunities))throw new Error('Invalid feed response');return d;
}
await Promise.allSettled([
 (async()=>{let pages=0,more=true,retrieved=0;try{for(let page=1;page<=10&&more;page++){const d=await read('treasury?page='+page,45000);pages++;retrieved+=d.opportunities.length;fresh.push(...d.opportunities);for(const id of d.removedIds||[])removed.add(id);more=Boolean(d.hasMore);}status.push({source:'Treasury',status:more?'partial':'parsed',pages,retrieved,empty:retrieved===0});}catch(e){status.push({source:'Treasury',status:pages?'partial':'unavailable',pages,error:String(e)});}})(),
 (async()=>{try{const d=await read('network');fresh.push(...d.opportunities);status.push(...(d.sources||[]));}catch(e){status.push({source:'Network',status:'unavailable',error:String(e)});}})()
]);
const available=status.some(s=>s.status==='parsed'||s.status==='partial');
if(!available)throw Error('No source successfully parsed; preserve last catalogue and freshness timestamp');
const checkedAt=new Date().toISOString();
const {snapshot,newRecords}=mergeCatalogue(old,fresh,removed,status,checkedAt);
await fs.writeFile(path,JSON.stringify(snapshot,null,2)+'\n');
console.log(JSON.stringify({retained:snapshot.opportunities.length,retrieved:fresh.length,newRecords,removed:removed.size,status},null,2));
if(!newRecords)console.warn('No new open records: retained records are not newly discovered.');
