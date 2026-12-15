import {createHash,timingSafeEqual} from "node:crypto";
export function encodePayfast(value:string){return encodeURIComponent(value.trim()).replace(/[!'()*~]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g,"+");}
export function paymentString(entries:[string,string][],includeEmpty=false){return entries.filter(([k,v])=>k!=="signature"&&(includeEmpty||v.trim()!=="")).map(([k,v])=>k+"="+encodePayfast(v)).join("&");}
export function signature(entries:[string,string][],passphrase:string,includeEmpty=false){return createHash("md5").update(paymentString(entries,includeEmpty)+"&passphrase="+encodePayfast(passphrase)).digest("hex");}
export function validSignature(entries:[string,string][],passphrase:string,provided:string){if(!/^[a-f0-9]{32}$/.test(provided))return false;return timingSafeEqual(Buffer.from(signature(entries,passphrase,true)),Buffer.from(provided));}

type Env=Record<string,string|undefined>;
export function payfastConfig(env:Env=process.env){
 const mode=env.PAYFAST_MODE?.trim()||"sandbox";
 if(mode!=="sandbox"&&mode!=="live")throw Error("Invalid PayFast mode");
 if(mode==="live"&&env.PAYFAST_LIVE_ENABLED!=="true")throw Error("Live payments disabled");
 const prefix=mode==="sandbox"?"PAYFAST_SANDBOX_":"PAYFAST_";
 const merchantId=env[prefix+"MERCHANT_ID"]?.trim(),merchantKey=env[prefix+"MERCHANT_KEY"]?.trim(),passphrase=env[prefix+"PASSPHRASE"]?.trim();
 if(!merchantId||!merchantKey||!passphrase)throw Error("PayFast "+mode+" credentials missing");
 const host=mode==="sandbox"?"https://sandbox.payfast.co.za":"https://www.payfast.co.za";
 return {mode,merchantId,merchantKey,passphrase,host} as const;
}
export function payfastUrls(env:Env=process.env){
 const origin=env.PAYFAST_APP_URL?.trim();
 if(!origin||new URL(origin).protocol!=="https:"||new URL(origin).origin!==origin)throw Error("Invalid return URL");
 const notifyUrl=env.PAYFAST_NOTIFY_URL?.trim()||origin+"/api/payfast/notify";
 const u=new URL(notifyUrl);
 if(u.origin!==origin||u.username||u.password||u.search||u.hash||!["/api/payfast/notify","/.netlify/functions/payfast-notify"].includes(u.pathname))throw Error("Invalid notification URL");
 return {origin,notifyUrl};
}
export const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function nextBillingDate(now=Date.now()){
 const today=new Date(now+7200000),next=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()+1,1));
 next.setUTCDate(Math.min(today.getUTCDate(),new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0)).getUTCDate()));
 return next.toISOString().slice(0,10);
}
export function checkoutFields(cfg:ReturnType<typeof payfastConfig>,urls:ReturnType<typeof payfastUrls>,orderId:string,planName:string,cents:number,now=Date.now()):[string,string][]{
 if(!UUID_PATTERN.test(orderId)||!Number.isSafeInteger(cents)||cents<500||!planName.trim()||planName.length>75)throw Error("Invalid payment order");
 const amount=(cents/100).toFixed(2);
 const fields:[string,string][]=[["merchant_id",cfg.merchantId],["merchant_key",cfg.merchantKey],["return_url",urls.origin+"/dashboard/billing?returned=1"],["cancel_url",urls.origin+"/dashboard/billing?cancelled=1"],["notify_url",urls.notifyUrl],["m_payment_id",orderId],["amount",amount],["item_name","TenderGenie "+planName],["subscription_type","1"],["billing_date",nextBillingDate(now)],["recurring_amount",amount],["frequency","3"],["cycles","0"]];
 return [...fields,["signature",signature(fields,cfg.passphrase)]];
}
export function parseNotification(raw:string,cfg:ReturnType<typeof payfastConfig>){
 if(Buffer.byteLength(raw,"utf8")>32768)throw Error("Invalid payload");
 const entries=[...new URLSearchParams(raw).entries()];
 const data=Object.fromEntries(entries);
 if(new Set(entries.map(([k])=>k)).size!==entries.length||data.merchant_id!==cfg.merchantId||!validSignature(entries,cfg.passphrase,data.signature||""))throw Error("Invalid notification");
 if(!UUID_PATTERN.test(data.m_payment_id||"")||!["COMPLETE","CANCELLED"].includes(data.payment_status))throw Error("Unsupported notification");
 const token=data.token||"",payment=data.pf_payment_id||"",amount=data.amount_gross||"";
 if(!token||token.length>128||payment.length>128||data.payment_status==="COMPLETE"&&(!payment||!/^\d{1,10}\.\d{2}$/.test(amount)))throw Error("Invalid payment data");
 if(amount&&!/^\d{1,10}\.\d{2}$/.test(amount))throw Error("Invalid amount");
 const cents=amount?Number(amount.replace(".","")):0;
 return {entries,args:{p_order:data.m_payment_id,p_mode:cfg.mode,p_payment:payment,p_cents:cents,p_token:token,p_status:data.payment_status}};
}
export async function verifyNotification(raw:string,cfg:ReturnType<typeof payfastConfig>,ip:string|null,deps:{
 originValid:(ip:string,mode:"sandbox"|"live")=>Promise<boolean>;
 providerValid:(host:string,body:string)=>Promise<boolean>;
 reconcile:(args:ReturnType<typeof parseNotification>["args"])=>Promise<boolean>;
}):Promise<{status:number;message:string}>{
 let parsed:ReturnType<typeof parseNotification>;
 try{parsed=parseNotification(raw,cfg);}catch{return {status:400,message:"Invalid notification"};}
 try{
 if(!ip||!await deps.originValid(ip,cfg.mode))return {status:403,message:"Unverified origin"};
 if(!await deps.providerValid(cfg.host,paymentString(parsed.entries,true)))return {status:400,message:"Provider validation failed"};
 if(!await deps.reconcile(parsed.args))return {status:409,message:"Reconciliation rejected"};
 return {status:200,message:"OK"};
 }catch{return {status:503,message:"Notification unavailable"};}
}
