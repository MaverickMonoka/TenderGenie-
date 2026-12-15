type CompanyFit={service_categories:string[]|null;cidb_categories:string[]|null;cidb_grade:string|null;csd_number:string|null;bbbee_level?:number|null;bbbee_expiry_date?:string|null};
type NoticeFit={title:string;categories:string[]};
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const aliases:Record<string,string[]>={
 construction:["refurbishment","renovation","building works","building construction","fire station construction","construction"],
 "civil engineering":["roadworks","road maintenance","roads","earthworks","stormwater","water infrastructure"],
 "it hardware":["laptops","computers","printers","computer equipment","vr software and hardware","it hardware"],
 stationery:["office supplies","stationery"],furniture:["office furniture","desks","chairs"],
 "plant hire":["hiring of trucks and plant","plant hire","equipment hire"],
 "cleaning services":["cleaning","hygiene services"],"laboratory equipment":["laboratory equipment","mass spectrometry","bioreactor","incubator"]
};
const classes="CE|GB|EB|EP|ME|SB|SC|SD|SE|SF|SG|SH|SI|SJ|SK|SL|SM|SN|SO|SQ";
function grades(s:string){return [...s.toUpperCase().matchAll(new RegExp("\\b([1-9])\\s*("+classes+")(?:\\s*(PE))?\\b","g"))].map(m=>({grade:Number(m[1]),category:m[2],pe:!!m[3]}));}
export function screenOpportunity(o:NoticeFit,company?:CompanyFit,now=Date.now()){
 const text=normalize([o.title,...o.categories].join(" "));
 const terms=[...new Set((company?.service_categories||[]).map(normalize).filter(t=>t.length>2))];
 const matches=terms.filter(t=>[t,...(aliases[t]||[])].some(k=>(" "+text+" ").includes(" "+k+" ")));
 const required=grades(o.title);
 const explicit=grades([...(company?.cidb_categories||[]),company?.cidb_grade||""].join(" "));
 const covers=required.length>0&&required.every(r=>explicit.some(h=>h.category===r.category&&h.grade>=r.grade));
 const cidbStatus=required.length===0?"not_stated":!explicit.length?"missing":covers?"covered":"review";
 const cidb=cidbStatus==="not_stated"?"Not stated in title":cidbStatus==="missing"?"Record CIDB grades":cidbStatus==="covered"?"Recorded grades cover title indicators":"Review required grades or PE/alternative eligibility";
 const validCsd=!!company?.csd_number?.trim();
 const expiry=company?.bbbee_expiry_date;
 const bee=company?.bbbee_level==null?"B-BBEE level not recorded":expiry&&expiry<new Date(now+7200000).toISOString().slice(0,10)?"B-BBEE evidence expired":expiry?"B-BBEE level recorded; confirm evidence":"B-BBEE expiry not recorded";
 const relevant=matches.length>0||covers;
 return {matches,cidb,cidbStatus,score:matches.length*2+(covers?3:0),relevant,csd:validCsd?"CSD recorded":"CSD not recorded",bee};
}
