"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Radar,Calculator,ShieldCheck,FolderLock,Building2,BookOpen,FileCheck2,ArrowRight,CalendarClock,ArrowUpRight,HardHat,ChartNoAxesCombined,CreditCard,BadgeCheck} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

const modules=[
 {title:"Contractor hub",description:"Review matched bids, readiness, project progress and BOQ risks.",href:"/dashboard/contractor",icon:Building2},
 {title:"Tender Radar",description:"Discover, qualify and track bid deadlines.",href:"/dashboard/tenders",icon:Radar},
 {title:"Compliance",description:"Check mandatory returnables and evidence.",href:"/dashboard/compliance",icon:ShieldCheck},
 {title:"BOQ & Estimating",description:"Build measured quantities and cost estimates.",href:"/dashboard/estimating",icon:Calculator},
 {title:"Engineering Toolkit",description:"Estimate civil and building quantities, reinforcement and plant productivity.",href:"/dashboard/engineering",icon:HardHat},
 {title:"Commercial Risk",description:"Model cash flow, retention and peak working capital.",href:"/dashboard/commercial",icon:ChartNoAxesCombined},
 {title:"Rate Library",description:"Manage sourced ZAR rates and assumptions.",href:"/dashboard/rates",icon:BookOpen},
 {title:"Proposals & Submission",description:"Control approvals and submission records.",href:"/dashboard/proposals",icon:FileCheck2},
 {title:"Document Vault",description:"Keep tender documents and company evidence private.",href:"/dashboard/documents",icon:FolderLock},
 {title:"Preference Points",description:"Calculate applicable bid preference points.",href:"/dashboard/preference",icon:BadgeCheck},
 {title:"Company Profile",description:"Maintain CIDB, CSD and registration details.",href:"/dashboard/company",icon:Building2},
 {title:"Subscription Billing",description:"Manage your subscription and PayFast checkout.",href:"/dashboard/billing",icon:CreditCard}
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
 return <main className="tg-dashboard"><div className="mx-auto max-w-7xl">
 <section className="tg-dashboard-hero"><div><p className="tg-dashboard-kicker"><span/> Procurement control centre</p><h1>Your bid workspace</h1><p>Discover, qualify, estimate and submit with confidence.</p></div><div className="tg-dashboard-actions"><Link href="/dashboard/tenders" className="tg-primary">Open Tender Radar <ArrowRight size={17}/></Link><Link href="/dashboard/documents" className="tg-secondary"><FolderLock size={17}/> Document Vault</Link></div></section>
 {error&&<p role="alert" className="tg-notice">{error}</p>}
 {loading?<p role="status" className="mt-6 text-slate-400">Loading your workspace…</p>:companies.length===0&&!error?<section className="tg-panel tg-onboard mt-6"><span className="tg-module-icon"><Building2 size={26}/></span><div><h2 className="text-lg font-bold">Create your company workspace</h2><p className="mt-2 text-slate-400">Add your registration, CIDB and CSD information before creating a bid.</p></div><Link className="tg-primary" href="/dashboard/company">Set up company <ArrowRight size={17}/></Link></section>:<>
 <label className="tg-company-select"><span><Building2 size={17}/> Company workspace</span><select className="rounded-lg border border-slate-600 bg-slate-950 px-3 py-2" value={companyId} onChange={e=>{setSummary(null);setError("");setCompanyId(e.target.value);}}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <section aria-label="Workspace metrics" className="tg-metrics">{[{label:"Active bids",value:summary?.active,Icon:Radar},{label:"Due in 7 days",value:summary?.due,Icon:CalendarClock},{label:"Private documents",value:summary?.documents,Icon:FolderLock},{label:"BOQ projects",value:summary?.estimates,Icon:Calculator}].map(({label,value,Icon})=><div key={label} className="tg-panel tg-metric"><div className="tg-metric-head"><span>{label}</span><span className="tg-metric-icon"><Icon size={19}/></span></div><p className="tg-metric-number">{value??"—"}</p></div>)}</section>
 <div className="tg-dashboard-grid"><section className="tg-panel"><div className="tg-section-head"><div><h2>Upcoming deadlines</h2><p>Next five active tender deadlines</p></div><Link href="/dashboard/tenders" className="tg-inline-link">View radar <ArrowUpRight size={15}/></Link></div>{!summary?<p className="mt-4 text-sm text-slate-400">{error?"Unavailable":"Loading deadlines…"}</p>:summary.deadlines.length===0?<div className="tg-empty"><CalendarClock size={26}/><p>No upcoming deadlines in your tender register.</p><Link href="/dashboard/tenders" className="tg-inline-link">Discover opportunities <ArrowRight size={16}/></Link></div>:<div className="tg-deadline-list">{summary.deadlines.map(t=><Link key={t.id} href="/dashboard/tenders"><span className="tg-deadline-icon"><CalendarClock size={18}/></span><span className="tg-deadline-title">{t.title}<time dateTime={t.closing_at}>{new Date(t.closing_at).toLocaleString("en-ZA",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Johannesburg"})} SAST</time></span><ArrowUpRight size={17}/></Link>)}</div>}</section>
 <section className="tg-panel"><div className="tg-section-head"><div><h2>Bid actions</h2><p>Move your next tender forward</p></div></div><div className="tg-quick-actions">{[{label:"Discover tenders",href:"/dashboard/tenders",Icon:Radar},{label:"Check compliance",href:"/dashboard/compliance",Icon:ShieldCheck},{label:"Build a BOQ",href:"/dashboard/estimating",Icon:Calculator},{label:"Prepare a proposal",href:"/dashboard/proposals",Icon:FileCheck2}].map(({label,href,Icon})=><Link key={href} href={href}><span className="tg-module-icon"><Icon size={19}/></span><span>{label}</span><ArrowRight size={16}/></Link>)}</div></section></div></>}
 <div className="tg-section-head tg-tools-title"><div><h2>Your tools</h2><p>Manage every part of the tender process.</p></div></div><div className="tg-tool-grid">{modules.map(({title,description,href,icon:Icon})=><Link key={href} href={href==="/dashboard/contractor" && companyId ? href+"?company="+companyId : href} className="tg-panel tg-module"><div className="tg-feature-head"><span className="tg-module-icon"><Icon size={22}/></span><ArrowUpRight size={18}/></div><h3>{title}</h3><p>{description}</p></Link>)}</div>
 <p className="mt-7 text-xs text-slate-400">Verify source notices and eligibility before bidding. AI extraction requires human review.</p>
 </div></main>;
}
