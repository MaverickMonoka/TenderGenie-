type Source={name:string;url:string;mode?:string};
type ClosingDate=(text:string,usDate?:boolean,now?:number)=>string|null;
const clean=(s:string)=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi," ").replace(/<[^>]*>/g," ").replace(/&(?:amp|#0*38|#x26);/gi,"&").replace(/&(?:nbsp|#160);/gi," ").replace(/\s+/g," ").trim();
const closed=/\b(cancell?ed|withdrawn|awarded|closed)\b|intention to (?:award|enter into a contract)/i;
const isOpen=/^(open|active|advertised|current)$/i;
const provinces=["Eastern Cape","Free State","Gauteng","KwaZulu-Natal","Limpopo","Mpumalanga","North West","Northern Cape","Western Cape","National"];
function province(value:string){return provinces.find(p=>p.toLowerCase()===clean(value).toLowerCase())||null;}
function documents(markup:string,base:string){
 const out=new Map<string,{url:string;title:string}>();
 for(const a of markup.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
   try{
    const u=new URL(a[1].replace(/&(?:amp|#0*38|#x26);/gi,"&"),base);
    if(u.protocol!=="https:"||u.username||u.password||/\bbriefing\b|teams\.microsoft/i.test(u.href))continue;
    const label=clean(a[2]);
    if(!/\.(pdf|docx?|xlsx?|zip)(?:$|[?#])/i.test(u.href)&&!/\b(download|bid document|tender document|rfq document|view document)\b/i.test(label))continue;
    out.set(u.href,{url:u.href,title:label});
   }catch{}
 }
 return [...out.values()];
}
export function parseProcurementPage(html:string,s:Source,closingDate:ClosingDate,now=Date.now()){
 const opportunities=new Map<string,{id:string;reference:string;title:string;buyer:string;closing:string;categories:string[];documents:{url:string;title:string}[];source:string;sourceUrl:string;province:string|null;requirementsText:string;requiresSourceReview:boolean}>();
 const removed=new Set<string>();
 let recognized=false;
 const pageTitle=clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"");
 const currentPage=s.mode==="advertised-table"||(/\b(advertised|current|open|available)\b/i.test(pageTitle)&&!closed.test(pageTitle));
 function add(reference:string,description:string,close:string,status:string,markup:string,region:string,requirements:string){
   if(!reference)return;
   const id=s.name+":"+reference;
   // Explicit closure evidence supersedes retained positive records, even without a deadline.
   if(closed.test(status)||/^(?:cancell?ed|withdrawn|awarded|closed)\s*[:–-]/i.test(description)){removed.add(id);opportunities.delete(id);return;}
   if(removed.has(id))return;
   const closing=closingDate(close,s.name==="Department of Forestry, Fisheries and the Environment",now);
   if(!description||!closing||closed.test(description+" "+reference)||(!status&&!currentPage)||(status&&!isOpen.test(status)))return;
   const title=description.split(/Where bid documents|Briefing Session:|Compulsory Site Visit:|Delivery of Bids:/i)[0].trim().slice(0,300);
   if(!title)return;
   opportunities.set(id,{id,reference,title,buyer:s.name,closing,categories:[],documents:documents(markup,s.url),source:s.name,sourceUrl:s.url,province:province(region),requirementsText:requirements.slice(0,6000),requiresSourceReview:true});
 }
 for(const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
   const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>c[1]));
   const headerIndex=rows.findIndex(row=>row.some(c=>/closing|deadline/i.test(clean(c)))&&row.some(c=>/description|scope|title/i.test(clean(c))));
   if(headerIndex<0)continue;
   const headers=rows[headerIndex].map(c=>clean(c).toLowerCase());
   const ref=headers.findIndex(h=>/reference|tender\s*(no|number|#)|bid\s*(no|number|#)|rfq\s*(no|number|#)|^number$/.test(h));
   const title=headers.findIndex(h=>/description|scope|title/.test(h)),close=headers.findIndex(h=>/closing|deadline/.test(h)&&!/^closing\s*time$/.test(h)),time=headers.findIndex(h=>/^(?:closing\s+)?time$/.test(h)),status=headers.findIndex(h=>/status/.test(h)),region=headers.findIndex(h=>/^province$/.test(h));
   if([ref,title,close].some(i=>i<0)||(status<0&&!currentPage))continue;
   recognized=true;
   for(const row of rows.slice(headerIndex+1)){
     const req=row.map((c,i)=>headers[i]+": "+clean(c)).join(" | ");
     add(clean(row[ref]||""),clean(row[title]||""),clean(row[close]||"")+(time>=0&&time!==close?" "+clean(row[time]||""):""),status>=0?clean(row[status]||""):"",row.join(" "),region>=0?row[region]||"":"",req);
   }
 }
 // Conservative support for individually labelled public notice cards. Never infer a deadline from an unrelated link.
 for(const article of html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)){
   const body=article[1];
   const lines=body.replace(/<\/(?:p|div|li|h[1-6]|dt|dd)>|<br\s*\/?\s*>/gi,"\n").split("\n").map(clean).filter(Boolean);
   const field=(pattern:RegExp)=>lines.find(x=>pattern.test(x))?.replace(pattern,"").trim()||"";
   const ref=field(/^(?:tender|bid|rfq)\s*(?:no\.?|number|reference|#)\s*:\s*/i);
   const close=field(/^closing\s*(?:date(?:\s*(?:and|&)\s*time)?|deadline|time)?\s*:\s*/i);
   const title=field(/^(?:title|description|scope)\s*:\s*/i);
   const status=field(/^status\s*:\s*/i);
   if(!ref||(!closed.test(status)&&(!close||!title||(!currentPage&&!isOpen.test(status)))))continue;
   recognized=true;
   add(ref,title,close,status,body,field(/^province\s*:\s*/i),lines.join(" | "));
 }
 return {status:recognized?"parsed":"unsupported_layout",opportunities:[...opportunities.values()],removedIds:[...removed]};
}
