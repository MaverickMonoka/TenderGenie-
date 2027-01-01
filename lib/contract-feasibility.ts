// Single-delivery, ex-VAT RFQ assessment. All arithmetic uses integer cents.
// Enter only credit confirmed to fall due after the buyer's expected payment.
export type RfqTerms={bidCents:number;otherCostsCents:number;cashCents:number;minMarginBps:number;deliveryDays:number;orderDate:string};
export type SupplierOption={supplier:string;reference:string;goodsCents:number;freightCents:number;deferredCreditCents:number;leadDays:number;validThrough:string;stockConfirmed:boolean;creditConfirmed:boolean};
const max=10000000000;
function cents(n:number){return Number.isSafeInteger(n)&&n>=0&&n<=max;}
function day(s:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const t=Date.parse(s+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s;}
export function parseRand(s:string):number|null{
 const v=s.trim();
 if(!/^\d+(\.\d{1,2})?$/.test(v))return null;
 const [whole,fraction=""]=v.split(".");
 const n=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 return cents(n)?n:null;
}
export function assessRfq(terms:RfqTerms,option:SupplierOption){
 const {bidCents,otherCostsCents,cashCents,minMarginBps,deliveryDays,orderDate}=terms;
 const {goodsCents,freightCents,deferredCreditCents,leadDays,validThrough}=option;
 if(![bidCents,otherCostsCents,cashCents,goodsCents,freightCents,deferredCreditCents].every(cents)||bidCents===0||goodsCents===0||
   !Number.isInteger(minMarginBps)||minMarginBps<0||minMarginBps>10000||!Number.isInteger(deliveryDays)||deliveryDays<0||deliveryDays>365||
   !Number.isInteger(leadDays)||leadDays<0||leadDays>365||!day(orderDate)||deferredCreditCents>goodsCents)throw new Error("Enter valid amounts, dates, delivery days and credit no greater than the goods cost.");
 const landedCents=goodsCents+freightCents,totalCents=landedCents+otherCostsCents;
 const profitCents=bidCents-totalCents;
 const marginBps=profitCents/bidCents*10000;
 const usableCreditCents=option.creditConfirmed?deferredCreditCents:0;
 const upfrontCents=totalCents-usableCreditCents;
 const shortfallCents=Math.max(0,upfrontCents-cashCents);
 const blockers:string[]=[];
 if(!option.supplier.trim()||!option.reference.trim())blockers.push("Record the supplier and quotation reference.");
 if(!day(validThrough)||validThrough<orderDate)blockers.push("Quote validity does not cover the planned order date.");
 if(!option.stockConfirmed)blockers.push("Confirm stock, product specification and delivery terms with the supplier.");
 if(leadDays>deliveryDays)blockers.push("Supplier lead time exceeds the delivery window.");
 if(deferredCreditCents>0&&!option.creditConfirmed)blockers.push("Deferred credit is unconfirmed; excluded from funding.");
 if(shortfallCents>0)blockers.push("Upfront capital shortfall.");
 if(marginBps<minMarginBps)blockers.push("Estimated margin is below your minimum.");
 return {landedCents,totalCents,profitCents,marginBps,upfrontCents,shortfallCents,usableCreditCents,blockers,readyForReview:blockers.length===0};
}
