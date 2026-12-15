import {closingDate} from "@/lib/procurement-date";
import { NextResponse } from "next/server";
import sources from "../../../../scripts/procurement-sources.json";
export const dynamic="force-dynamic";
export const maxDuration=60;
const clean=(s:string)=>s.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
async function collect(s:{name:string;url:string;mode?:string}){
 try{
 const response=await fetch(s.url,{signal:AbortSignal.timeout(12000),redirect:"follow",headers:{Accept:"text/html"},next:{revalidate:900}});
 if(!response.ok)throw Error("HTTP "+response.status);
 if(new URL(response.url).protocol!=="https:")throw Error("Insecure redirect");
 const html=await response.text();
 const opportunities=[];
 let recognized=false;
 for(const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
 const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>c[1]));
 const headerIndex=rows.findIndex(row=>row.some(c=>/closing|deadline/i.test(clean(c)))&&row.some(c=>/description|scope|title/i.test(clean(c))));
 if(headerIndex<0)continue;
 const headers=rows[headerIndex].map(c=>clean(c).toLowerCase());
 const ref=headers.findIndex(h=>/reference|tender\s*(no|number|#)|bid\s*(no|number|#)|rfq\s*(no|number|#)|^number$/.test(h));
 const title=headers.findIndex(h=>/description|scope|title/.test(h));
 const close=headers.findIndex(h=>/closing|deadline/.test(h));
 const status=headers.findIndex(h=>/status/.test(h));
 const docs=headers.findIndex(h=>/document|download/.test(h));
 if([ref,title,close].some(i=>i<0))continue;
 if(status<0&&s.mode!=="advertised-table"&&!/advertised|current|open|available/i.test(clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"")))continue;
 recognized=true;
 for(const row of rows.slice(headerIndex+1)){
 const reference=clean(row[ref]||""),description=clean(row[title]||""),closing=closingDate(clean(row[close]||""),s.name==="Department of Forestry, Fisheries and the Environment");
 if(!reference||!description||!closing||/\bcancell?ed\b|\bwithdrawn\b|\bawarded\b|intention to enter into a contract/i.test(description+" "+reference)||(status>=0&&!/^(open|active|advertised)$/i.test(clean(row[status]||""))))continue;
 const documents=[];
 for(const a of (docs>=0?(row[docs]||""):row.join(" ")).matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){try{const u=new URL(a[1].replace(/&(?:amp|#0*38|#x26);/gi,"&"),s.url);if(u.protocol==="https:"&&!/\bbriefing\b|teams\.microsoft/i.test(u.href))documents.push({url:u.href,title:clean(a[2])});}catch{}}
 opportunities.push({id:s.name+":"+reference,reference,title:description.split(/Where bid documents|Briefing Session:|Compulsory Site Visit:|Delivery of Bids:/i)[0].trim().slice(0,300),buyer:s.name,closing,categories:[],documents,source:s.name,sourceUrl:s.url});
 }
 }
 return {source:s.name,status:recognized?"parsed":"unsupported_layout",opportunities};
 }catch(e){return {source:s.name,status:"unavailable",opportunities:[],error:e instanceof Error?e.message:"Unknown error"};}
}
export async function GET(){
 const results: Awaited<ReturnType<typeof collect>>[]=[];
 for(let i=0;i<sources.length;i+=10) results.push(...await Promise.all(sources.slice(i,i+10).map(collect)));
 return NextResponse.json({opportunities:results.flatMap(r=>r.opportunities),sources:results.map(({source,status})=>({source,status})),coverage:"Structured public HTML tables only; unsupported layouts are not empty feeds."});
}
