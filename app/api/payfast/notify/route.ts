import {NextRequest,NextResponse} from "next/server";
import {lookup} from "node:dns/promises";
import {payfastConfig,paymentString,validSignature} from "@/lib/payfast";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
 const cfg=payfastConfig();
 const raw=await req.text();
 if(raw.length>32768)return new NextResponse("Invalid payload",{status:400});
 const entries=[...new URLSearchParams(raw).entries()];
 const data=Object.fromEntries(entries);
 if(new Set(entries.map(([k])=>k)).size!==entries.length||data.merchant_id!==cfg.merchantId||!validSignature(entries,cfg.passphrase,data.signature||""))return new NextResponse("Invalid notification",{status:400});
 const ip=req.headers.get("x-vercel-forwarded-for")?.trim();
 const hosts=["www.payfast.co.za","w1w.payfast.co.za","w2w.payfast.co.za","sandbox.payfast.co.za"];
 const resolved=await Promise.allSettled(hosts.map(h=>lookup(h,{all:true})));
 if(!ip||!resolved.some(r=>r.status==="fulfilled"&&r.value.some(a=>a.address===ip)))return new NextResponse("Unverified origin",{status:403});
 const result=await fetch(cfg.host+"/eng/query/validate",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:paymentString(entries,true),redirect:"error",signal:AbortSignal.timeout(10000)});
 if(!result.ok||(await result.text()).trim()!=="VALID")return new NextResponse("Provider validation failed",{status:400});
 // Do not acknowledge or activate until an atomic order/amount/idempotency check is installed.
 return new NextResponse("Billing reconciliation not configured",{status:503});
 }catch{return new NextResponse("Notification unavailable",{status:503});}
}
