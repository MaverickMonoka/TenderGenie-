import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {payfastConfig,signature} from "@/lib/payfast";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 try{
 const missing=["PAYFAST_MERCHANT_ID","PAYFAST_MERCHANT_KEY","PAYFAST_PASSPHRASE"].filter(k=>!process.env[k]?.trim());
 if(missing.length)return NextResponse.json({error:"PayFast is not configured. Contact the billing administrator."},{status:503});
 const cfg=payfastConfig();const mode=cfg.host.includes("sandbox")?"sandbox":"live";
 if(mode==="live"&&process.env.PAYFAST_LIVE_ENABLED!=="true")return NextResponse.json({error:"Live payments disabled"},{status:503});
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer "))return NextResponse.json({error:"Sign in required"},{status:401});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!, key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
 const client=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error:userError}=await client.auth.getUser(auth.slice(7));
 if(userError||!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const {subscriptionId}=await req.json();
 if(typeof subscriptionId!=="string"||!(/^[0-9a-f-]{36}$/i.test(subscriptionId)))return NextResponse.json({error:"Invalid subscription"},{status:400});
 const {data:s,error}=await client.from("subscriptions").select("id,company_id,plan_code,price_cents,currency,billing_interval,status,provider_subscription_id").eq("id",subscriptionId).is("deleted_at",null).single();
 if(error||!s)return NextResponse.json({error:"Subscription unavailable"},{status:403});
 const {data:m}=await client.from("company_members").select("role").eq("company_id",s.company_id).eq("user_id",user.id).eq("status","active").is("deleted_at",null).in("role",["owner","admin"]).maybeSingle();
 if(!m)return NextResponse.json({error:"Billing administrator required"},{status:403});
 if(s.status!=="trialing"||s.provider_subscription_id||s.currency!=="ZAR"||s.billing_interval!=="monthly"||!Number.isSafeInteger(s.price_cents)||s.price_cents<=0)return NextResponse.json({error:"Subscription not eligible for initial checkout"},{status:409});
 const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
 const {data:plan}=await db.from("plan_catalog").select("name,price_cents,currency,billing_interval").eq("code",s.plan_code).eq("is_active",true).single();
 if(!plan||plan.price_cents!==s.price_cents||plan.currency!=="ZAR"||plan.billing_interval!=="monthly")return NextResponse.json({error:"Plan price requires review"},{status:409});
 const origin=process.env.PAYFAST_APP_URL;
 if(!origin||new URL(origin).protocol!=="https:"||new URL(origin).origin!==origin)throw Error("Invalid return URL");
 const notifyUrl=process.env.PAYFAST_NOTIFY_URL||origin+"/api/payfast/notify";
 if(new URL(notifyUrl).origin!==origin||!["/api/payfast/notify","/.netlify/functions/payfast-notify"].includes(new URL(notifyUrl).pathname))throw Error("Invalid notification URL");
 // Initial payment is collected now; the next recurring charge is one calendar month later.
 const today=new Date(Date.now()+2*60*60*1000);
 const next=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()+1,1));
 const last=new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0)).getUTCDate();
 next.setUTCDate(Math.min(today.getUTCDate(),last));
 const billingDate=next.toISOString().slice(0,10);
 const {data:order,error:orderError}=await db.from("payfast_orders").insert({subscription_id:s.id,company_id:s.company_id,mode,amount_cents:s.price_cents}).select("id").single();
 if(orderError||!order)return NextResponse.json({error:"Checkout already pending or unavailable. Contact billing support before retrying."},{status:409});
 const amount=(s.price_cents/100).toFixed(2);
 const fields:[string,string][]=[["merchant_id",cfg.merchantId],["merchant_key",cfg.merchantKey],["return_url",origin+"/dashboard/billing?returned=1"],["cancel_url",origin+"/dashboard/billing?cancelled=1"],["notify_url",notifyUrl],["m_payment_id",order.id],["amount",amount],["item_name","TenderGenie "+plan.name],["subscription_type","1"],["billing_date",billingDate],["recurring_amount",amount],["frequency","3"],["cycles","0"]];
 return NextResponse.json({action:cfg.host+"/eng/process",fields:[...fields,["signature",signature(fields,cfg.passphrase)]]});
 }catch{return NextResponse.json({error:"Billing configuration unavailable"},{status:503});}
}
