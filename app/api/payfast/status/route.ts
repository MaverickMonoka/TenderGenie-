import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {payfastConfig,payfastUrls,UUID_PATTERN} from "@/lib/payfast";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 try{
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer "))return reply({error:"Sign in required"},401);
 const id=req.nextUrl.searchParams.get("subscriptionId")||"";
 if(!UUID_PATTERN.test(id))return reply({error:"Invalid subscription"},400);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
 const client=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error:userError}=await client.auth.getUser(auth.slice(7));
 if(userError||!user)return reply({error:"Sign in required"},401);
 const {data:s,error:subError}=await client.from("subscriptions").select("id,company_id").eq("id",id).is("deleted_at",null).single();
 if(subError||!s)return reply({error:"Subscription unavailable"},403);
 const {data:m}=await client.from("company_members").select("role").eq("company_id",s.company_id).eq("user_id",user.id).eq("status","active").is("deleted_at",null).in("role",["owner","admin"]).maybeSingle();
 if(!m)return reply({error:"Billing administrator required"},403);
 let configured=false;const mode=process.env.PAYFAST_MODE==="live"?"live":"sandbox";
 try{payfastConfig();payfastUrls();configured=!!process.env.SUPABASE_SERVICE_ROLE_KEY;}catch{}
 if(!configured)return reply({mode,configured:false,state:"unconfigured"});
 const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
 const {data:order,error}=await db.from("payfast_orders").select("id,created_at,token,cancelled").eq("subscription_id",id).eq("company_id",s.company_id).eq("mode",mode).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(error)return reply({error:"Billing status unavailable"},503);
 if(!order)return reply({mode,configured:true,state:"ready"});
 if(order.cancelled)return reply({mode,configured:true,state:"cancelled"});
 const {count,error:eventError}=await db.from("payfast_events").select("order_id",{count:"exact",head:true}).eq("mode",mode).eq("order_id",order.id);
 if(eventError)return reply({error:"Payment verification unavailable"},503);
 const verified=!!order.token&&(count||0)>0;
 return reply({mode,configured:true,state:verified?"verified":"pending",verified});
 }catch{return reply({error:"Billing status unavailable"},503);}
}
