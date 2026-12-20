export function mergeCatalogue(old,fresh,removed,status,checkedAt){
 const now=Date.parse(checkedAt);
 function valid(o){return o&&typeof o.id==='string'&&o.id&&typeof o.title==='string'&&o.title&&Date.parse(o.closing)>now&&Array.isArray(o.documents)&&o.documents.every(d=>{try{return new URL(d.url).protocol==='https:'}catch{return false}});}
 const known=new Set(old.opportunities.map(o=>o.id));
 const opportunities=[...new Map([...old.opportunities.map(o=>({...o,lastSeenAt:o.lastSeenAt||old.checkedAt})),...fresh.map(o=>({...o,lastSeenAt:checkedAt}))].filter(o=>valid(o)&&!removed.has(o.id)).map(o=>[o.id,o])).values()].sort((a,b)=>Date.parse(a.closing)-Date.parse(b.closing));
 const newRecords=opportunities.filter(o=>!known.has(o.id)).length;
 return {newRecords,snapshot:{checkedAt,lastNewRecordsAt:newRecords?checkedAt:(old.lastNewRecordsAt||old.checkedAt),sourceStatus:status,opportunities}};
}
