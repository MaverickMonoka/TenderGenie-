"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {CalendarDays, MapPin, Download, ShieldCheck, Users} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import {briefingCalendar,sastToIso,splitIndicativeFee,zar} from "@/lib/briefings";

type Company={id:string;name:string};
type Briefing={id:string;company_id:string;tender_title:string;tender_reference:string;starts_at:string;duration_minutes:number;city:string;venue:string;compulsory:boolean;attendance_mode:"self"|"representative";status:"scheduled"|"representation_draft"|"cancelled";indicative_total_cents:number;source_url:string;permission_evidence:string;questions:string;representation_permission:string};
const field="mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm font-normal text-white";
const label="block text-sm font-semibold text-slate-200";
const fmt=(s:string)=>new Date(s).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"})+" SAST";
const empty={title:"",reference:"",start:"",duration:"60",city:"",venue:"",source:"",questions:"",permission:"unknown",evidence:"",budget:"750"};

export default function BriefingsPage(){
 const [companies,setCompanies]=useState<Company[]>([]),[companyId,setCompanyId]=useState("");
 const [rows,setRows]=useState<Briefing[]>([]),[loading,setLoading]=useState(true),[listLoading,setListLoading]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [form,setForm]=useState(empty),[mode,setMode]=useState<"self"|"representative">("self"),[compulsory,setCompulsory]=useState(true);
 const change=(key:keyof typeof empty,value:string)=>setForm(s=>({...s,[key]:value}));
 const budget=Number(form.budget);
 const validBudget=Number.isFinite(budget)&&budget>0&&budget<=10000&&Number.isSafeInteger(Math.round(budget*100));
 const quote=splitIndicativeFee(validBudget?Math.round(budget*100):0);
 useEffect(()=>{
  let live=true;
  (async()=>{try{
   const {data,error}=await getSupabaseBrowserClient().from("companies").select("id,name").order("created_at");
   if(error)throw error;
   if(live){const list=(data||[]) as Company[];setCompanies(list);setCompanyId(list[0]?.id||"");}
  }catch{if(live)setError("Unable to load your companies.");}finally{if(live)setLoading(false);}})();
  return ()=>{live=false;};
 },[]);
 useEffect(()=>{
  if(!companyId)return;
  let live=true;
  setListLoading(true);
  getSupabaseBrowserClient().from("briefing_session_requests").select("*").eq("company_id",companyId).order("starts_at").then(({data,error})=>{
   if(!live)return;
   if(error)setError("Briefing records could not be loaded. Check that the briefing database migration is installed.");
   else setRows((data||[]) as Briefing[]);
   setListLoading(false);
  });
  return ()=>{live=false;};
 },[companyId]);
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!companyId||busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   const start=sastToIso(form.start);
   if(Date.parse(start)<=Date.now())throw new Error("Choose a future briefing time.");
   const duration=Number(form.duration);
   if(!Number.isInteger(duration)||duration<15||duration>480)throw new Error("Duration must be between 15 and 480 minutes.");
   if(!form.title.trim()||!form.city.trim()||!form.venue.trim())throw new Error("Enter the tender, city and venue.");
   if(form.source.trim()){const url=new URL(form.source.trim());if(!["http:","https:"].includes(url.protocol))throw new Error("Use a valid official notice URL.");}
   if(mode==="representative"&&(form.permission!=="permitted"||!form.evidence.trim()||!form.source.trim()||!validBudget))throw new Error("Confirm representation is permitted, cite the specific rule and official notice, and enter an indicative budget.");
   const supabase=getSupabaseBrowserClient();
   const {data:{user}}=await supabase.auth.getUser();
   if(!user)throw new Error("Please sign in again.");
   const {data,error}=await supabase.from("briefing_session_requests").insert({
    company_id:companyId,created_by:user.id,tender_title:form.title.trim(),tender_reference:form.reference.trim(),starts_at:start,duration_minutes:duration,city:form.city.trim(),venue:form.venue.trim(),compulsory,
    attendance_mode:mode,representation_permission:mode==="representative"?form.permission:"unknown",permission_evidence:mode==="representative"?form.evidence.trim():"",source_url:form.source.trim(),questions:form.questions.trim(),indicative_total_cents:mode==="representative"?quote.totalCents:0,status:mode==="representative"?"representation_draft":"scheduled"
   }).select("*").single();
   if(error||!data)throw new Error("Could not save this briefing. Check your company access and briefing database configuration.");
   setRows(prev=>[...prev,data as Briefing].sort((a,b)=>a.starts_at.localeCompare(b.starts_at)));
   setForm(empty);
   setNotice(mode==="representative"?"Representation request draft saved. No representative has been assigned, booked or paid.":"Briefing scheduled. Download its calendar invitation to enable reminders in your own calendar.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to save briefing.");}finally{setBusy(false);}
 }
 async function cancel(id:string){
  if(busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   const {data,error}=await getSupabaseBrowserClient().from("briefing_session_requests").update({status:"cancelled"}).eq("id",id).eq("company_id",companyId).select("id,status").single();
   if(error||!data)throw new Error("Could not cancel this record.");
   setRows(prev=>prev.map(x=>x.id===id?{...x,status:"cancelled"}:x));setNotice("Cancelled in your workspace. Remove it separately from any external calendar.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to cancel briefing.");}finally{setBusy(false);}
 }
 function download(row:Briefing){
  const blob=new Blob([briefingCalendar(row)],{type:"text/calendar;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="briefing-"+row.id+".ics";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const current=rows.filter(r=>r.company_id===companyId);
 return <main className="px-5 py-8 md:px-10"><div className="mx-auto max-w-7xl">
  <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="tg-eyebrow">FIELD NETWORK</p><h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">Briefing desk</h1><p className="mt-2 max-w-2xl text-slate-400">Plan every compulsory session. Prepare a request for a local representative when the tender permits it.</p></div><Link href="/dashboard/tenders" className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-bold">Tender Radar</Link></div>
  <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">{[["Scheduled",current.filter(r=>r.status==="scheduled").length],["Representation drafts",current.filter(r=>r.status==="representation_draft").length],["Cancelled",current.filter(r=>r.status==="cancelled").length]].map(([name,n])=><div className="tg-panel" key={name}><p className="text-sm text-slate-400">{name}</p><p className="mt-2 text-3xl font-black">{n}</p></div>)}</div>
  {error&&<p className="tg-notice mt-4" role="alert">{error}</p>}{notice&&<p className="mt-4 rounded-lg border border-sky-800 bg-sky-950 p-3 text-sm text-sky-100" role="status">{notice}</p>}
  {loading?<p className="mt-5 text-slate-400" role="status">Loading your workspace…</p>:companies.length===0?<div className="tg-panel mt-5"><p>Create a company before scheduling a briefing.</p><Link className="tg-primary mt-3" href="/dashboard/company">Company profile</Link></div>:<>
  <label className="mt-6 flex flex-wrap items-center gap-3 text-sm font-semibold">Company <select className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2" value={companyId} disabled={busy} onChange={e=>{setRows([]);setError("");setNotice("");setForm(empty);setCompanyId(e.target.value);}}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
  <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]">
   <section className="tg-panel"><h2 className="flex items-center gap-2 text-xl font-bold"><CalendarDays size={22}/> Add a briefing</h2>
   <form onSubmit={save} className="mt-5 space-y-4">
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Attendance mode">{([{id:"self",name:"Attend yourself",Icon:CalendarDays},{id:"representative",name:"Local representative",Icon:Users}] as const).map(({id,name,Icon})=><button type="button" aria-pressed={mode===id} key={id} onClick={()=>setMode(id)} className={"flex flex-col gap-2 rounded-xl border p-3 text-left text-sm font-bold "+(mode===id?"border-sky-400 bg-sky-950 text-sky-100":"border-slate-700 bg-slate-950 text-slate-300")}><Icon size={20}/>{name}</button>)}</div>
    <label className={label}>Tender title<input className={field} required maxLength={200} value={form.title} onChange={e=>change("title",e.target.value)}/></label>
    <label className={label}>Tender reference<input className={field} maxLength={160} value={form.reference} onChange={e=>change("reference",e.target.value)}/></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className={label}>Date and time (SAST)<input className={field} type="datetime-local" required value={form.start} onChange={e=>change("start",e.target.value)}/></label><label className={label}>Duration (minutes)<input className={field} type="number" min={15} max={480} step={15} required value={form.duration} onChange={e=>change("duration",e.target.value)}/></label></div>
    <label className={label}>City or town<input className={field} required maxLength={120} placeholder="e.g. Cape Town" value={form.city} onChange={e=>change("city",e.target.value)}/></label>
    <label className={label}>Venue or online meeting details<input className={field} required maxLength={300} value={form.venue} onChange={e=>change("venue",e.target.value)}/></label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={compulsory} onChange={e=>setCompulsory(e.target.checked)}/>Compulsory briefing</label>
    <label className={label}>Official tender notice URL {mode==="representative"?"(required)":"(optional)"}<input className={field} type="url" maxLength={1200} required={mode==="representative"} value={form.source} onChange={e=>change("source",e.target.value)}/></label>
    <label className={label}>Questions and observations<textarea className={field} rows={3} maxLength={2000} value={form.questions} onChange={e=>change("questions",e.target.value)}/></label>
    {mode==="representative"&&<div className="space-y-4 rounded-xl border border-sky-800 bg-sky-950/25 p-4">
     <h3 className="flex items-center gap-2 font-bold text-sky-100"><ShieldCheck size={19}/> Representation eligibility</h3><p className="text-sm text-slate-300">This pilot saves a private request draft only. Check the original notice or written buyer clarification. Some briefings require specific personnel or limit representatives to one bidder.</p>
     <label className={label}>Does the tender allow external representation?<select className={field} value={form.permission} onChange={e=>change("permission",e.target.value)}><option value="unknown">Not confirmed</option><option value="permitted">Permitted by the tender or written clarification</option><option value="prohibited">Not permitted</option></select></label>
     <label className={label}>Permission evidence (clause/page or written buyer confirmation)<textarea className={field} required maxLength={1500} rows={3} value={form.evidence} onChange={e=>change("evidence",e.target.value)}/></label>
     <label className={label}>Illustrative attendance budget (ZAR)<input className={field} required type="number" min="1" max="10000" step=".01" value={form.budget} onChange={e=>change("budget",e.target.value)}/></label>
     <div className="rounded-lg bg-slate-950 p-3 text-sm"><div className="flex justify-between"><span>Indicative customer fee</span><strong>{zar(quote.totalCents)}</strong></div><div className="mt-2 flex justify-between text-slate-400"><span>Representative share (80%)</span><span>{zar(quote.representativeCents)}</span></div><div className="mt-2 flex justify-between text-sky-300"><span>Platform commission (20%)</span><span>{zar(quote.platformCents)}</span></div><p className="mt-3 text-xs text-slate-400">Proposed split, not a binding quote. No payments are enabled. Travel, processing charges and applicable taxes are not included.</p></div>
     <p className="text-xs text-slate-400">A real booking will require independently verified permission, an authorised representative, conflict checks and agreed proof of attendance.</p>
    </div>}
    <button type="submit" className="tg-primary w-full justify-center" disabled={busy||(mode==="representative"&&form.permission!=="permitted")}>{busy?"Saving…":mode==="self"?"Schedule briefing":"Save request draft"}</button>
   </form></section>
   <section className="tg-panel"><h2 className="text-xl font-bold">Your briefing schedule</h2><p className="mt-2 text-sm text-slate-400">Your private records, ordered by briefing date. Calendar downloads include suggested 24-hour and 2-hour reminders; alerts depend on your calendar app.</p>
    {listLoading?<p className="mt-5 text-sm text-slate-400" role="status">Loading briefings…</p>:current.length===0?<div className="mt-5 rounded-xl border border-dashed border-slate-600 p-6 text-center text-sm text-slate-400">No briefings recorded. Schedule one or create a representation draft.</div>:<div className="mt-4 space-y-3">{current.map(r=><article key={r.id} className="rounded-xl border border-slate-700 bg-slate-950/70 p-4">
     <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-bold">{r.tender_title}</h3><span className="rounded-full border border-slate-600 px-2 py-1 text-xs font-semibold">{r.status==="scheduled"?"Scheduled":r.status==="representation_draft"?"Request draft":"Cancelled"}</span></div>
     <p className="mt-1 text-xs text-slate-400">{r.tender_reference||"No reference entered"} · {r.compulsory?"Compulsory":"Optional"}</p>
     <p className="mt-3 flex items-center gap-2 text-sm"><CalendarDays size={16}/><time dateTime={r.starts_at}>{fmt(r.starts_at)}</time></p>
     <p className="mt-2 flex items-start gap-2 text-sm"><MapPin size={16} className="shrink-0"/>{r.venue}, {r.city}</p>
     {r.attendance_mode==="representative"&&<p className="mt-3 text-sm text-sky-300">Indicative fee {zar(r.indicative_total_cents)} · no booking confirmed</p>}
     {r.status!=="cancelled"&&<div className="mt-4 flex flex-wrap gap-2"><button type="button" className="flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm font-bold" onClick={()=>download(r)}><Download size={16}/> Calendar (.ics)</button><button type="button" disabled={busy} className="rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-300" onClick={()=>cancel(r.id)}>Cancel record</button></div>}
    </article>)}</div>}
   </section>
  </div></>}
 </div></main>;
}
