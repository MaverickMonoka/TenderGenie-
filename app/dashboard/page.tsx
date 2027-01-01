"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Radar,Calculator,ShieldCheck,FolderLock,Building2,BookOpen,FileCheck2,ArrowRight,CalendarClock} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

const modules=[
 {title:"Contractor hub",description:"Review matched bids, readiness, project progress and BOQ risks.",href:"/dashboard/contractor",icon:Building2},
 {title:"Tender Radar",description:"Discover, qualify and track bid deadlines.",href:"/dashboard/tenders",icon:Radar},
 {title:"RFQ Feasibility",description:"Compare actual supplier quotations, delivered cost, margin and funding gaps.",href:"/dashboard/feasibility",icon:Calculator},
 {title:"Briefing Calendar",description:"Schedule sessions, export calendar reminders and prepare representation request drafts.",href:"/dashboard/briefings",icon:CalendarClock},
 {title:"MOCA Connect",description:"Request local representation with distance-based pricing and service-area matching.",href:"/dashboard/field-network",icon:Building2},
 {title:"Compliance",description:"Check mandatory returnables and evidence.",href:"/dashboard/compliance",icon:ShieldCheck},
 {title:"BOQ & Estimating",description:"Build measured quantities and cost estimates.",href:"/dashboard/estimating",icon:Calculator},
 {title:"Engineering Toolkit",description:"Estimate civil and building quantities, reinforcement and plant productivity.",href:"/dashboard/engineering",icon:Calculator},
 {title:"Commercial Risk",description:"Model cash flow, retention and peak working capital.",href:"/dashboard/commercial",icon:Calculator},
 {title:"Rate Library",description:"Manage sourced ZAR rates and assumptions.",href:"/dashboard/rates",icon:BookOpen},
 {title:"Proposals & Submission",description:"Control approvals and submission records.",href:"/dashboard/proposals",icon:FileCheck2},
 {title:"Document Vault",description:"Keep tender documents and company evidence private.",href:"/dashboard/documents",icon:FolderLock},
 {title:"Company Profile",description:"Maintain CIDB, CSD and registration details.",href:"/dashboard/company",icon:Building2},
 {title:"Subscription Billing",description:"Manage your subscription; payment availability depends on configured provider.",href:"/dashboard/billing",icon:ShieldCheck}
];
type Company={id:string;name:string};
type Deadline={id:string;title:string;closing_at:string;status:string};
type Summary={active:number;due:number;documents:number;estimates:number;deadlines:Deadline[]};
export default function Dashboard(){
 const [companies,setCompanies]=useState<Company[]>([]),[companyId,setCompanyId]=useState("");
 const [summary,setSummary]=useState<Summary|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let live=true;(async()=>{try{const {data,error}=await getSupabaseBrowserClient().from("companies").select("id,name").order("created_at");if(error)throw error;if(live){setCompanies(data||[]);setCompanyId(data?.[0]?.id||"");}}catch{if(live)setError("Could not load your companies.");}finally{if(live)setLoading(false);}})();return()=>{live=false;};},[]);
 useEffect(()=>{if(!companyId)return;let live=true;const s=getSupabaseBrowserClient(),start=new Date(),end=new Date(start.getTime()+7*86400000);
 const inactive='(awarded,unsuccessful,cancelled,closed,no_bid,submitted)';
 const active=()=>s.from("tenders").select("id",{count:"exact",head:true}).eq("company_id",companyId).not("status","in",inactive);
 Promise.all([active(),active().gte("closing_at",start.toISOString()).lte("closing_at",end.toISOString()),s.from("documents").select("id",{count:"exact",head:true}).eq("company_id",companyId),s.from("boq_projects").select("id",{count:"exact",head:true}).eq("company_id",companyId),s.from("tenders").select("id,title,closing_at,status").eq("company_id",companyId).not("status","in",inactive).gte("closing_at",start.toISOString()).order("closing_at").limit(5)]).then(([a,b,c,d,e])=>{if(!live)return;if([a,b,c,d,e].some(x=>x.error)){setError("Some workspace data could not be loaded.");return;}setSummary({active:a.count??0,due:b.count??0,documents:c.count??0,estimates:d.count??0,deadlines:(e.data||[]) as Deadline[]});}).catch(()=>{if(live)setError("Could not load workspace metrics.");});return()=>{live=false;};},[companyId]);
 return <main className="px-5 py-8 md:px-10"><div className="mx-auto max-w-7xl">
 <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="tg-eyebrow">YOUR COMMERCIAL WORKSPACE</p><h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">TenderGenie by MOCABIZ.AI</h1><p className="mt-2 text-slate-400">Find the right contract, prove its feasibility and keep every tender decision traceable.</p></div><Link href="/dashboard/tenders" className="tg-primary">Open Tender Radar <ArrowRight size={17}/></Link></div>
 {error&&<p role="alert" className="tg-notice">{error}</p>}
 {loading?<p role="status" className="mt-6 text-slate-400">Loading your workspace…</p>:companies.length===0&&!error?<section className="tg-panel mt-7"><h2 className="text-lg font-bold">Create your company workspace</h2><p className="mt-2 text-slate-400">Add your registration, CIDB and CSD information before creating a bid.</p><Link className="tg-primary mt-4" href="/dashboard/company">Set up company <ArrowRight size={17}/></Link></section>:<><label className="mt-7 flex flex-wrap items-center gap-3 text-sm font-semibold">Company <select className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2" value={companyId} onChange={e=>{setSummary(null);setError("");setCompanyId(e.target.value);}}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <section aria-label="Workspace metrics" className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">{[["Active bids",summary?.active],["Due in 7 days",summary?.due],["Private documents",summary?.documents],["BOQ projects",summary?.estimates]].map(([label,value])=><div key={label} className="tg-panel"><p className="text-sm font-semibold text-slate-400">{label}</p><p className="mt-3 text-3xl font-black tabular-nums">{value??"—"}</p></div>)}</section>
 <section className="tg-panel mt-5"><div className="flex items-center gap-2"><CalendarClock size={20}/><h2 className="font-bold">Upcoming deadlines</h2></div>{!summary?<p className="mt-4 text-sm text-slate-400">{error?"Unavailable":"Loading deadlines…"}</p>:summary.deadlines.length===0?<p className="mt-4 text-sm text-slate-400">No upcoming deadlines in your tender register.</p>:<div className="mt-3 divide-y divide-slate-800">{summary.deadlines.map(t=><Link key={t.id} href="/dashboard/tenders" className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-semibold">{t.title}</span><time className="text-slate-400" dateTime={t.closing_at}>{new Date(t.closing_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"})} SAST</time></Link>)}</div>}</section></>}
 <h2 className="mt-9 text-xl font-bold">Your tools</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{modules.map(({title,description,href,icon:Icon})=><Link key={href} href={href==="/dashboard/contractor" && companyId ? href+"?company="+companyId : href} className="tg-panel tg-module"><div className="flex items-center justify-between"><span className="tg-module-icon"><Icon size={22}/></span><ArrowRight size={17}/></div><h3 className="mt-4 font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{description}</p></Link>)}</div>
 <p className="mt-7 text-xs text-slate-400">Tender records are manually registered unless a verified source connector is configured. AI extraction requires human review.</p>
 </div></main>;
}