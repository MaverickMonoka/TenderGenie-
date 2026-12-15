import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {payfastConfig,payfastUrls,checkoutFields,UUID_PATTERN} from "@/lib/payfast";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
 const cfg=payfastConfig(), mode=cfg.mode, urls=payfastUrls();
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer "))return NextResponse.json({error:"Sign in required"},{status:401});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!, key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
 const client=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error:userError}=await client.auth.getUser(auth.slice(7));
 if(userError||!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const payload=await req.json().catch(()=>null);
 const subscriptionId=payload?.subscriptionId;
 if(typeof subscriptionId!=="string"||!UUID_PATTERN.test(subscriptionId))return NextResponse.json({error:"Invalid subscription"},{status:400});
 const {data:s,error}=await client.from("subscriptions").select("id,company_id,plan_code,price_cents,currency,billing_interval,status,provider_subscription_id").eq("id",subscriptionId).is("deleted_at",null).single();
 if(error||!s)return NextResponse.json({error:"Subscription unavailable"},{status:403});
 const {data:m}=await client.from("company_members").select("role").eq("company_id",s.company_id).eq("user_id",user.id).eq("status","active").is("deleted_at",null).in("role",["owner","admin"]).maybeSingle();
 if(!m)return NextResponse.json({error:"Billing administrator required"},{status:403});
 if(s.status!=="trialing"||s.provider_subscription_id||s.currency!=="ZAR"||s.billing_interval!=="monthly"||!Number.isSafeInteger(s.price_cents)||s.price_cents<500)return NextResponse.json({error:"Subscription not eligible for initial checkout"},{status:409});
 const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
 const {data:plan}=await db.from("plan_catalog").select("name,price_cents,currency,billing_interval").eq("code",s.plan_code).eq("is_active",true).single();
 if(!plan||plan.price_cents!==s.price_cents||plan.currency!=="ZAR"||plan.billing_interval!=="monthly")return NextResponse.json({error:"Plan price requires review"},{status:409});
 const {data:order,error:orderError}=await db.from("payfast_orders").insert({subscription_id:s.id,company_id:s.company_id,mode,amount_cents:s.price_cents}).select("id").single();
 if(orderError||!order)return NextResponse.json({error:"Checkout already pending or unavailable. Contact billing support before retrying."},{status:409});
 const fields=checkoutFields(cfg,urls,order.id,plan.name,s.price_cents);
 return NextResponse.json({action:cfg.host+"/eng/process",mode,fields},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Billing configuration unavailable"},{status:503});}
}
