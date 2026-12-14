import {createClient} from "@supabase/supabase-js";
import {lookup} from "node:dns/promises";
import {payfastConfig,verifyNotification} from "./payfast";
export async function handlePayfastNotification(req:Request,trustedIp:string|null){
 try{
 const cfg=payfastConfig();
 const raw=await req.text();
 const result=await verifyNotification(raw,cfg,trustedIp?.trim()||null,{
  async originValid(ip,mode){
   const hosts=mode==="sandbox"?["sandbox.payfast.co.za"]:["www.payfast.co.za","w1w.payfast.co.za","w2w.payfast.co.za"];
   const resolved=await Promise.allSettled(hosts.map(h=>lookup(h,{all:true})));
   const normalized=ip.replace(/^::ffff:/i,"");
   return resolved.some(r=>r.status==="fulfilled"&&r.value.some(a=>a.address===normalized));
  },
  async providerValid(host,body){
   const response=await fetch(host+"/eng/query/validate",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body,redirect:"error",signal:AbortSignal.timeout(10000)});
   return response.ok&&(await response.text()).trim()==="VALID";
  },
  async reconcile(args){
   const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
   const {error}=await db.rpc("reconcile_payfast",args);
   return !error;
  }
 });
 return new Response(result.message,{status:result.status,headers:{"Cache-Control":"no-store"}});
 }catch{return new Response("Notification unavailable",{status:503});}
}
