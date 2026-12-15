import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const endpoint = "https://ocds-api.etenders.gov.za/api/OCDSReleases";
type Release = {ocid?:string;date?:string;buyer?:{name?:string};tender?:{id?:string;title?:string;description?:string;status?:string;mainProcurementCategory?:string;additionalProcurementCategories?:string[];tenderPeriod?:{endDate?:string};documents?:{title?:string;url?:string}[]}};
export async function GET(request: Request) {
 const page = Number(new URL(request.url).searchParams.get("page") || "1");
 if (!Number.isInteger(page) || page<1 || page>100) return NextResponse.json({error:"Invalid page"},{status:400});
 const lookbackDays=30;
 const end=new Date(), start=new Date(end.getTime()-lookbackDays*86400000);
 const url=new URL(endpoint);
 url.search=new URLSearchParams({PageNumber:String(page),PageSize:"50",dateFrom:start.toISOString().slice(0,10),dateTo:end.toISOString().slice(0,10)}).toString();
 try {
 let body: {releases?: Release[]; links?: {next?: string}} | undefined;
 for(let attempt=0;attempt<2;attempt++){
 try {const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000),next:{revalidate:300}}); if(!response.ok)throw new Error("Treasury HTTP "+response.status); const candidate=await response.json();if(!Array.isArray(candidate.releases))throw new Error("Unexpected Treasury response");body=candidate;break;} catch(e){console.warn("Treasury retrieval attempt",attempt+1,e instanceof Error?e.message:"Unknown error");}
 }
 if(!body)throw new Error("Treasury unavailable after retry");
 if(!Array.isArray(body.releases)) throw new Error("Unexpected source format");
 const latest=new Map<string,Release>();
 for(const r of body.releases as Release[]) if(r.ocid && (!latest.has(r.ocid)||String(r.date)>=String(latest.get(r.ocid)?.date))) latest.set(r.ocid,r);
 const removedIds=[...latest.values()].filter(r=>r.tender?.status&&r.tender.status!=="active" || r.tender?.tenderPeriod?.endDate&&Date.parse(r.tender.tenderPeriod.endDate)<=Date.now()).map(r=>r.ocid).filter(Boolean);
 const opportunities=[...latest.values()].flatMap(r=>{
 const t=r.tender, closing=t?.tenderPeriod?.endDate;
 if(!t||!closing||!(Date.parse(closing)>Date.now())||t.status!=="active")return [];
 return [{id:r.ocid,reference:t.id||t.title||r.ocid,title:t.description||t.title||"Untitled notice",buyer:r.buyer?.name||"",closing,categories:[t.mainProcurementCategory,...(t.additionalProcurementCategories||[])].filter(Boolean),documents:(t.documents||[]).filter(d=>{try{return new URL(d.url||"").protocol==="https:"}catch{return false}}),source:"National Treasury eTender",sourceUrl:"https://ocds-api.etenders.gov.za/api/OCDSReleases/release/"+encodeURIComponent(r.ocid||"")}];
 });
 return NextResponse.json({opportunities,removedIds,page,hasMore:Boolean(body.links?.next)||body.releases.length===50,source:"https://data.etenders.gov.za/",releaseCount:body.releases.length, coverage:"Recent 30-day releases; verify amendments and eligibility at source."});
 }catch(e){console.warn("Treasury discovery failed",e instanceof Error?e.message:"Unknown error");return NextResponse.json({error:"Treasury feed unavailable. Retry later or consult the official portal."},{status:502});}
}
