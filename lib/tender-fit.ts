type CompanyFit={service_categories:string[]|null;cidb_categories:string[]|null;cidb_grade:string|null;csd_number:string|null;bbbee_level?:number|null;bbbee_expiry_date?:string|null;province?:string|null};
type NoticeFit={title:string;categories:string[];closing?:string|null;province?:string|null;requirementsText?:string|null};
type MatchOptions={supplyOnly?:boolean;minDays?:number};
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const aliases:Record<string,string[]>={
 construction:["refurbishment","renovation","building works","building construction","fire station construction","construction"],
 "civil engineering":["roadworks","road maintenance","roads","road rehabilitation","earthworks","stormwater","water infrastructure","road construction"],
 "it hardware":["laptop","laptops","computer","computers","printers","printer","computer equipment","it equipment","it hardware","desktop computers","monitors"],
 stationery:["office supplies","stationery","stationary supplies"],furniture:["office furniture","desks","chairs","furniture"],
 "plant hire":["hiring of trucks and plant","plant hire","equipment hire"],"cleaning services":["cleaning","hygiene services"],
 "laboratory equipment":["laboratory equipment","mass spectrometry","bioreactor","bioreactor systems","incubator","incubators"],
 "branded items":["branded items","promotional items","corporate gifts","branded clothing"],consumables:["consumables","toner","ink cartridges"],
 "building materials":["building materials","construction materials","cement","bricks","aggregates"],"safetywear":["safety wear","safety shoes","personal protective equipment","ppe","protective clothing"]
};
const classes="CE|GB|EB|EP|ME|SB|SC|SD|SE|SF|SG|SH|SI|SJ|SK|SL|SM|SN|SO|SQ";
function grades(s:string){
 // RAM/storage capacities are not CIDB grades.
 const cleaned=s.toUpperCase().replace(/\b\d+\s*GB\s*(?:RAM|DDR\d*|MEMORY|SSD|STORAGE|EMMC|VRAM)\b/g,"");
 return [...cleaned.matchAll(new RegExp("\\b([1-9])\\s*("+classes+")(?:\\s*(PE))?\\b","g"))].map(m=>({grade:Number(m[1]),category:m[2],pe:!!m[3]}));
}
const has=(text:string,term:string)=>(" "+text+" ").includes(" "+term+" ");
export function screenOpportunity(o:NoticeFit,company?:CompanyFit,now=Date.now(),options:MatchOptions={}){
 const scope=normalize([o.title,...o.categories].join(" "));
 const evidence=[o.title,o.requirementsText||""].join(" ");
 const terms=[...new Set((company?.service_categories||[]).map(normalize).filter(t=>t.length>2))];
 let matches=terms.filter(t=>[t,...(aliases[t]||[])].some(k=>has(scope,k)));
 // A supply of construction materials is not necessarily construction work.
 if(/\b(supply|purchase|procurement|delivery)\b/i.test(o.title)&&/\b(construction materials|building materials|construction equipment)\b/i.test(o.title)&&!/\b(installation|construction of|building works|civil works)\b/i.test(o.title)){
   matches=matches.filter(t=>t!=="construction"&&t!=="civil engineering");
 }
 const hardwareScope=/\b(laptops?|computers?|servers?|tablets?|memory|ram|storage|ssd|hard drives?)\b/i.test(o.title);
 const required=grades(evidence).filter(r=>!(hardwareScope&&r.category==="GB"&&!/\bcidb\b|\bgrade\b/i.test(evidence)));
 const explicit=grades([...(company?.cidb_categories||[]),company?.cidb_grade||""].join(" "));
 const covers=required.length>0&&required.every(r=>explicit.some(h=>h.category===r.category&&h.grade>=r.grade&&(!r.pe||h.pe)));
 const cidbStatus=required.length===0?"not_stated":!explicit.length?"missing":covers?"covered":"review";
 const cidb=cidbStatus==="not_stated"?"Not stated in captured notice":cidbStatus==="missing"?"Record CIDB grades":cidbStatus==="covered"?"Recorded grades cover captured indicators":"Required CIDB grade or class not covered; review alternatives";
 const validCsd=!!company?.csd_number?.trim();
 const expiry=company?.bbbee_expiry_date;
 const bee=company?.bbbee_level==null?"B-BBEE level not recorded":expiry&&expiry<new Date(now+7200000).toISOString().slice(0,10)?"B-BBEE evidence expired":expiry?"B-BBEE level recorded; confirm evidence":"B-BBEE expiry not recorded";
 const reasons:string[]=[];
 if(!company)reasons.push("Complete your company profile");
 if(!matches.length&&!covers)reasons.push("No service or CIDB match");
 if(required.length&&!covers)reasons.push("Captured CIDB requirement not covered");
 if(!validCsd&&/\b(?:must|required|mandatory)\b.{0,80}\b(?:csd|central supplier database)\b|\b(?:csd|central supplier database)\b.{0,80}\b(?:required|mandatory)\b/i.test(evidence))reasons.push("Required CSD registration not recorded");
 if(o.closing!==undefined&&(!o.closing||!Number.isFinite(Date.parse(o.closing))||Date.parse(o.closing)<=now+(options.minDays||0)*86400000))reasons.push("Deadline passed, missing or too soon");
 const region=normalize(o.province||""),preferred=normalize(company?.province||"");
 if(region&&preferred&&region!=="national"&&preferred!=="national"&&region!==preferred)reasons.push("Different province");
 if(/\b(cancell?ed|withdrawn|awarded|intention to award)\b/i.test(o.title))reasons.push("Notice not open");
 if(options.supplyOnly){
   if(!/\b(supply|purchase|procurement|delivery|goods)\b/i.test(o.title))reasons.push("Not a clear goods supply");
   if(/\b(installation|commissioning|maintenance|training|implementation|integration|managed services|sla|consulting|consultancy|panel|framework agreement|lease|rental|professional services|project management|project manager|staff cvs?|prior experience|minimum experience|years? of experience|track record|case studies|portfolio)\b/i.test(evidence)||/\b\d+\s*[- ]?\s*(months?|years?)\b/i.test(o.title))reasons.push("Complex or recurring requirement");
 }
 const relevant=reasons.length===0;
 return {matches,cidb,cidbStatus,score:matches.length*2+(covers?3:0),relevant,reasons,csd:validCsd?"CSD recorded":"CSD not recorded",bee};
}
