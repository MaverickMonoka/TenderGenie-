import {closingDate} from "@/lib/procurement-date";
import {parseProcurementPage} from "@/lib/procurement-parser";
import { NextResponse } from "next/server";
import sources from "../../../../scripts/procurement-sources.json";
export const dynamic="force-dynamic";
export const maxDuration=60;
async function collect(s:{name:string;url:string;mode?:string}){
 try{
 const response=await fetch(s.url,{signal:AbortSignal.timeout(12000),redirect:"follow",headers:{Accept:"text/html"},next:{revalidate:900}});
 if(!response.ok)throw Error("HTTP "+response.status);
 if(new URL(response.url).protocol!=="https:")throw Error("Insecure redirect");
 const result=parseProcurementPage(await response.text(),{...s,url:response.url},closingDate);
 return {source:s.name,...result};
 }catch(e){return {source:s.name,status:"unavailable",opportunities:[],removedIds:[],error:e instanceof Error?e.message:"Unknown error"};}
}
export async function GET(){
 const results: Awaited<ReturnType<typeof collect>>[]=[];
 for(let i=0;i<sources.length;i+=10) results.push(...await Promise.all(sources.slice(i,i+10).map(collect)));
 return NextResponse.json({opportunities:results.flatMap(r=>r.opportunities),removedIds:[...new Set(results.flatMap(r=>r.removedIds))],sources:results.map(({source,status})=>({source,status})),coverage:"Public HTML tables and explicitly labelled notice cards; unsupported layouts are not empty feeds."});
}
