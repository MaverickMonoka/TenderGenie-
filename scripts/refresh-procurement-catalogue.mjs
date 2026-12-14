import fs from 'node:fs/promises';
const path='data/procurement-catalogue.json', base=process.env.TENDERGENIE_LOCAL_URL||'http://localhost:3100';
const old=JSON.parse(await fs.readFile(path,'utf8'));
const status=[], fresh=[], removed=new Set();
async function read(route,timeout=90000){
 const r=await fetch(base+'/api/discovery/'+route,{signal:AbortSignal.timeout(timeout)});
 if(!r.ok)throw new Error('HTTP '+r.status);
 const d=await r.json();if(!Array.isArray(d.opportunities))throw new Error('Invalid feed response');return d;
}
const jobs=await Promise.allSettled([
 (async()=>{let pages=0,more=true;try{for(let page=1;page<=10&&more;page++){const d=await read('treasury?page='+page,45000);pages++;fresh.push(...d.opportunities);for(const id of d.removedIds||[])removed.add(id);more=Boolean(d.hasMore);}status.push({source:'Treasury',status:more?'partial':'parsed',pages});}catch(e){status.push({source:'Treasury',status:pages?'partial':'unavailable',pages,error:String(e)});}})(),
 (async()=>{try{const d=await read('network');fresh.push(...d.opportunities);status.push(...(d.sources||[]));}catch(e){status.push({source:'Network',status:'unavailable',error:String(e)});}})()
]);
const available=status.some(s=>s.status==='parsed'||s.status==='partial');
if(!available)throw Error('No source successfully parsed; preserve last catalogue and freshness timestamp');
function valid(o){return o&&typeof o.id==='string'&&o.id&&typeof o.title==='string'&&o.title&&Date.parse(o.closing)>Date.now()&&Array.isArray(o.documents)&&o.documents.every(d=>{try{return new URL(d.url).protocol==='https:'}catch{return false}});}
const opportunities=[...new Map([...old.opportunities,...fresh].filter(o=>valid(o)&&!removed.has(o.id)).map(o=>[o.id,o])).values()].sort((a,b)=>Date.parse(a.closing)-Date.parse(b.closing));
const checkedAt=new Date().toISOString();
await fs.writeFile(path,JSON.stringify({checkedAt,lastNewRecordsAt:fresh.length?checkedAt:(old.lastNewRecordsAt||old.checkedAt),sourceStatus:status,opportunities},null,2)+'\n');
console.log(JSON.stringify({retained:opportunities.length,retrieved:fresh.length,removed:removed.size,status},null,2));
if(!fresh.length)console.warn('No new open records: retained previously collected records are not newly verified.');
