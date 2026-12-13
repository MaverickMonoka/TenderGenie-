import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const endpoint = "https://ocds-api.etenders.gov.za/api/OCDSReleases";
type Release = {ocid?:string;date?:string;buyer?:{name?:string};tender?:{id?:string;title?:string;description?:string;status?:string;mainProcurementCategory?:string;additionalProcurementCategories?:string[];tenderPeriod?:{endDate?:string};documents?:{title?:string;url?:string}[]}};
export async function GET(request: Request) {
 const page = Number(new URL(request.url).searchParams.get("page") || "1");
 if (!Number.isInteger(page) || page<1 || page>100) return NextResponse.json({error:"Invalid page"},{status:400});
 const end=new Date(), start=new Date(end.getTime()-30*86400000);
 const url=new URL(endpoint);
 url.search=new URLSearchParams({PageNumber:String(page),PageSize:"50",dateFrom:start.toISOString().slice(0,10),dateTo:end.toISOString().slice(0,10)}).toString();
 try {
 const response=await fetch(url,{signal:AbortSignal.timeout(12000),next:{revalidate:300}});
 if(!response.ok) throw new Error("Upstream unavailable");
 const body=await response.json();
 if(!Array.isArray(body.releases)) throw new Error("Unexpected source format");
 const latest=new Map<string,Release>();
 for(const r of body.releases as Release[]) if(r.ocid && (!latest.has(r.ocid)||String(r.date)>=String(latest.get(r.ocid)?.date))) latest.set(r.ocid,r);
 const opportunities=[...latest.values()].flatMap(r=>{
 const t=r.tender, closing=t?.tenderPeriod?.endDate;
 if(!t||!closing||!(Date.parse(closing)>Date.now())||t.status!=="active")return [];
 return [{id:r.ocid,reference:t.id||t.title||r.ocid,title:t.description||t.title||"Untitled notice",buyer:r.buyer?.name||"",closing,categories:[t.mainProcurementCategory,...(t.additionalProcurementCategories||[])].filter(Boolean),documents:(t.documents||[]).filter(d=>{try{return new URL(d.url||"").protocol==="https:"}catch{return false}}),source:"National Treasury eTender",sourceUrl:"https://ocds-api.etenders.gov.za/api/OCDSReleases/release/"+encodeURIComponent(r.ocid||"")}];
 });
 return NextResponse.json({opportunities,page,hasMore:body.releases.length===50,source:"https://data.etenders.gov.za/",coverage:"Recent 30-day releases; verify amendments and eligibility at source."});
 }catch{return NextResponse.json({error:"Treasury feed unavailable. Retry later or consult the official portal."},{status:502});}
}
