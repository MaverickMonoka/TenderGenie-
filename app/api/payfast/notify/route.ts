import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {lookup} from "node:dns/promises";
import {payfastConfig,paymentString,validSignature} from "@/lib/payfast";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
 const cfg=payfastConfig();
 const mode=cfg.host.includes("sandbox")?"sandbox":"live";
 if(mode==="live"&&process.env.PAYFAST_LIVE_ENABLED!=="true")return new NextResponse("Live billing disabled",{status:503});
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
 if(!/^[0-9a-f-]{36}$/i.test(data.m_payment_id||"")||!["COMPLETE","CANCELLED"].includes(data.payment_status))return new NextResponse("Unsupported notification",{status:400});
 const amount=data.amount_gross||"";
 if(data.payment_status==="COMPLETE"&&!/^\d{1,10}\.\d{2}$/.test(amount))return new NextResponse("Invalid amount",{status:400});
 const cents=amount?Number(amount.replace(".","")):0;
 const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
 const {error}=await db.rpc("reconcile_payfast",{p_order:data.m_payment_id,p_mode:mode,p_payment:data.pf_payment_id||"",p_cents:cents,p_token:data.token||"",p_status:data.payment_status});
 if(error)return new NextResponse("Reconciliation rejected",{status:409});
 return new NextResponse("OK",{status:200});
 }catch{return new NextResponse("Notification unavailable",{status:503});}
}
