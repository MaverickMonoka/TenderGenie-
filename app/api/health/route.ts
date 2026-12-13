import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){
 const present=(key:string)=>Boolean(process.env[key]?.trim());
 const supabase=present("NEXT_PUBLIC_SUPABASE_URL")&&present("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
 const paymentConfigured=["PAYFAST_MERCHANT_ID","PAYFAST_MERCHANT_KEY","PAYFAST_PASSPHRASE","PAYFAST_APP_URL","SUPABASE_SERVICE_ROLE_KEY"].every(present);
 return NextResponse.json({application:"TenderGenie",status:"running",supabaseConfigured:supabase,paymentConfigured,paymentMode:process.env.PAYFAST_MODE==="live"?"live":"sandbox",livePaymentsEnabled:process.env.PAYFAST_MODE==="live"&&process.env.PAYFAST_LIVE_ENABLED==="true"},{headers:{"Cache-Control":"no-store"}});
}
