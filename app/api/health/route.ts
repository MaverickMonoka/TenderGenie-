import {payfastConfig,payfastUrls} from "@/lib/payfast";
import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export function GET(){
 const present=(key:string)=>Boolean(process.env[key]?.trim());
 const supabase=present("NEXT_PUBLIC_SUPABASE_URL")&&present("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
 let paymentConfigured=false;
 try{payfastConfig();payfastUrls();paymentConfigured=supabase&&present("SUPABASE_SERVICE_ROLE_KEY");}catch{}
 return NextResponse.json({application:"TenderGenie",brand:"TenderBoss",status:"running",supabaseConfigured:supabase,paymentConfigured,paymentMode:process.env.PAYFAST_MODE==="live"?"live":"sandbox",livePaymentsEnabled:process.env.PAYFAST_MODE==="live"&&process.env.PAYFAST_LIVE_ENABLED==="true"},{headers:{"Cache-Control":"no-store"}});
}
