"use client";
import {useState} from "react";
import Link from "next/link";
import {Calculator,ShieldCheck,ArrowRight,AlertTriangle,CheckCircle2} from "lucide-react";
import {assessRfq,parseRand,type RfqTerms,type SupplierOption} from "@/lib/contract-feasibility";
import {zar} from "@/lib/briefings";
const blankTerms={reference:"",bid:"",other:"",cash:"",margin:"15",window:"",order:""};
const blankQuote={supplier:"",reference:"",goods:"",freight:"",credit:"0",lead:"",expiry:"",stock:false,creditConfirmed:false};
type TermForm=typeof blankTerms;
type QuoteForm=typeof blankQuote;
const field="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm";
const label="block text-sm font-semibold";
const integer=(v:string)=>/^\d+$/.test(v.trim())?Number(v):NaN;
function termModel(t:TermForm):RfqTerms|null{
 const bidCents=parseRand(t.bid),otherCostsCents=parseRand(t.other),cashCents=parseRand(t.cash),minMarginBps=parseRand(t.margin);
 if(bidCents===null||otherCostsCents===null||cashCents===null||minMarginBps===null)return null;
 return {bidCents,otherCostsCents,cashCents,minMarginBps,deliveryDays:integer(t.window),orderDate:t.order};
}
function optionModel(q:QuoteForm):SupplierOption|null{
 const goodsCents=parseRand(q.goods),freightCents=parseRand(q.freight),deferredCreditCents=parseRand(q.credit);
 if(goodsCents===null||freightCents===null||deferredCreditCents===null)return null;
 return {supplier:q.supplier,reference:q.reference,goodsCents,freightCents,deferredCreditCents,leadDays:integer(q.lead),validThrough:q.expiry,stockConfirmed:q.stock,creditConfirmed:q.creditConfirmed};
}
export default function Feasibility(){
 const [terms,setTerms]=useState<TermForm>(blankTerms);
 const [quotes,setQuotes]=useState<QuoteForm[]>([{...blankQuote},{...blankQuote}]);
 const [example,setExample]=useState(false);
 const setTerm=(key:keyof TermForm,value:string)=>setTerms(t=>({...t,[key]:value}));
 const setQuote=(i:number,key:keyof QuoteForm,value:string|boolean)=>setQuotes(q=>q.map((x,j)=>i===j?{...x,[key]:value}:x));
 const model=termModel(terms);
 const results=quotes.map(q=>{const o=optionModel(q);if(!model||!o)return null;try{return assessRfq(model,o);}catch{return null;}});
 const eligible=results.flatMap((r,i)=>r?.readyForReview?[{r,i}]:[]).sort((a,b)=>b.r.profitCents-a.r.profitCents||a.r.upfrontCents-b.r.upfrontCents);
 function loadExample(){
  setExample(true);
  setTerms({reference:"Illustrative supply-and-delivery RFQ",bid:"100000",other:"8000",cash:"50000",margin:"15",window:"5",order:"2027-01-15"});
  setQuotes([{supplier:"Example A",reference:"DEMO-A — not a real quote",goods:"65000",freight:"11000",credit:"0",lead:"8",expiry:"2027-01-20",stock:true,creditConfirmed:false},{supplier:"Example B",reference:"DEMO-B — not a real quote",goods:"70000",freight:"2000",credit:"30000",lead:"4",expiry:"2027-01-20",stock:true,creditConfirmed:true}]);
 }
 return <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 md:px-10">
  <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="tg-eyebrow">TENDERGENIE · COMMERCIAL INTELLIGENCE</p><h1 className="mt-2 text-3xl font-black md:text-4xl">RFQ feasibility desk</h1><p className="mt-2 text-slate-400">Compare quote-backed landed cost, delivery feasibility, expected margin and upfront working capital before committing.</p></div><div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold" onClick={loadExample}>Load example</button><button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold" onClick={()=>{setTerms(blankTerms);setQuotes([{...blankQuote},{...blankQuote}]);setExample(false);}}>Clear</button></div></header>
  {example&&<p role="status" className="tg-notice">Illustrative data only. The suppliers, quotations and delivery confirmations below are fictional. Replace all fields with your own evidence for an actual assessment.</p>}
  <section className="tg-panel">
   <h2 className="flex items-center gap-2 text-xl font-bold"><Calculator size={20}/> Contract assumptions</h2>
   <p className="mt-2 text-sm text-slate-400">Single-delivery RFQ. All cost and revenue inputs are in rand, excluding VAT. Include finance costs, handling, contingency and other outflows in additional costs.</p>
   <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <label className={label}>RFQ reference<input className={field} value={terms.reference} onChange={e=>setTerm("reference",e.target.value)} placeholder="Optional reference"/></label>
    {([{key:"bid",name:"Proposed selling price (R)"},{key:"other",name:"Additional costs (R)"},{key:"cash",name:"Available working capital (R)"},{key:"margin",name:"Minimum margin (%)"},{key:"window",name:"Required delivery window (days after order)"}] as const).map(({key,name})=><label key={key} className={label}>{name}<input type="number" min="0" max={key==="margin"?"100":key==="window"?"365":undefined} step={key==="window"?"1":".01"} className={field} value={terms[key]} onChange={e=>setTerm(key,e.target.value)}/></label>)}
    <label className={label}>Planned supplier order date<input className={field} type="date" value={terms.order} onChange={e=>setTerm("order",e.target.value)}/></label>
   </div>
  </section>
  <section className="grid gap-4 xl:grid-cols-2">
   {quotes.map((q,i)=>{const r=results[i];return <article className="tg-panel" key={i}>
    <h2 className="text-xl font-bold">Supplier option {i+1}</h2>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <label className={label}>Supplier name<input className={field} value={q.supplier} onChange={e=>setQuote(i,"supplier",e.target.value)} placeholder="Actual supplier"/></label>
      <label className={label}>Quotation reference<input className={field} value={q.reference} onChange={e=>setQuote(i,"reference",e.target.value)} placeholder="Quote number / source"/></label>
      {([{key:"goods",name:"Quoted goods total (R)"},{key:"freight",name:"Confirmed freight to delivery point (R)"},{key:"lead",name:"Lead time (days from order)"},{key:"credit",name:"Supplier credit due after buyer payment (R)"}] as const).map(({key,name})=><label className={label} key={key}>{name}<input type="number" min="0" step={key==="lead"?"1":".01"} className={field} value={q[key]} onChange={e=>setQuote(i,key,e.target.value)}/></label>)}
      <label className={label}>Quotation valid through<input type="date" className={field} value={q.expiry} onChange={e=>setQuote(i,"expiry",e.target.value)}/></label>
    </div>
    <div className="mt-5 space-y-3 text-sm"><label className="flex gap-2 items-start"><input type="checkbox" checked={q.stock} onChange={e=>setQuote(i,"stock",e.target.checked)}/>I have confirmed stock, specifications, quotation and delivery terms with this supplier.</label><label className="flex gap-2 items-start"><input type="checkbox" checked={q.creditConfirmed} onChange={e=>setQuote(i,"creditConfirmed",e.target.checked)}/>The declared supplier credit is confirmed in writing and repayable after expected buyer payment.</label></div>
    {r?<div className="mt-6 space-y-3 border-t border-slate-200 pt-4"><div className="grid grid-cols-2 gap-3 text-sm">{[["Landed goods cost",zar(r.landedCents)],["Total expected cost",zar(r.totalCents)],["Estimated profit",zar(r.profitCents)],["Margin",(r.marginBps/100).toFixed(1)+"%"],["Upfront cash needed",zar(r.upfrontCents)],["Capital shortfall",zar(r.shortfallCents)]].map(([name,value])=><div className="rounded-lg border border-slate-200 p-3" key={name}><p className="text-slate-500">{name}</p><p className="mt-1 text-lg font-bold tabular-nums">{value}</p></div>)}</div>
    <div className={"rounded-lg p-3 "+(r.readyForReview?"bg-emerald-50 text-emerald-900":"bg-amber-50 text-amber-900")}><p className="flex items-center gap-2 font-bold">{r.readyForReview?<CheckCircle2 size={18}/>:<AlertTriangle size={18}/>} {r.readyForReview?"Commercial checks passed — review required":"Resolve before committing"}</p>{r.blockers.length>0&&<ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{r.blockers.map(b=><li key={b}>{b}</li>)}</ul>}</div></div>:<p className="mt-5 rounded-lg bg-slate-100 p-3 text-sm text-slate-600">Complete valid contract and supplier amounts, delivery timing and order date to calculate.</p>}
   </article>})}
  </section>
  <section className="tg-panel"><h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck size={20}/> Recommended next decision</h2>
   {eligible.length?<p className="mt-3 text-sm">Option {eligible[0].i+1} has the highest estimated profit among the options with commercial checks passed. Confirm tender eligibility, deadlines, buyer payment terms, VAT cash impact and actual supplier availability before proceeding.</p>:<p className="mt-3 text-sm">No option is ready for commercial review yet. Resolve missing evidence, funding, margin or delivery conflicts.</p>}
   <div className="mt-4 flex flex-wrap gap-3"><Link href="/dashboard/tenders" className="tg-primary">Tender Radar <ArrowRight size={17}/></Link><Link href="/dashboard/commercial" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold">Detailed project cash-flow model</Link><Link href="/dashboard/estimating" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold">BOQ & estimating</Link></div>
   <p className="mt-4 text-xs text-slate-500">This is an indicative calculation, not a verified quotation or approval to bid. It assumes all modelled costs are paid before buyer receipts except explicitly confirmed deferred supplier credit; VAT and payment timing beyond that assumption are not modelled. No data is saved or transmitted by this desk.</p>
  </section>
 </main>;
}
