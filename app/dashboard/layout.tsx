"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {LayoutDashboard, Radar, Calculator, BookOpen, ShieldCheck, FolderLock, Building2, FileCheck2, Menu, X, ArrowUpRight, CalendarDays, Users} from "lucide-react";
import SignOutButton from "@/components/SignOutButton";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

const nav = [
 {href:"/dashboard",label:"Overview",icon:LayoutDashboard},
 {href:"/dashboard/contractor",label:"Contractor hub",icon:Building2},
 {href:"/dashboard/tenders",label:"Tender Radar",icon:Radar},
 {href:"/dashboard/feasibility",label:"RFQ Feasibility",icon:Calculator},
 {href:"/dashboard/briefings",label:"Briefing Calendar",icon:CalendarDays},
 {href:"/dashboard/field-network",label:"MOCA Connect",icon:Users},
 {href:"/dashboard/compliance",label:"Compliance",icon:ShieldCheck},
 {href:"/dashboard/estimating",label:"BOQ & Estimating",icon:Calculator},
 {href:"/dashboard/engineering",label:"Engineering",icon:Calculator},
 {href:"/dashboard/commercial",label:"Commercial Risk",icon:Calculator},
 {href:"/dashboard/billing",label:"Billing",icon:ShieldCheck},
 {href:"/dashboard/rates",label:"Rate Library",icon:BookOpen},
 {href:"/dashboard/proposals",label:"Proposals",icon:FileCheck2},
 {href:"/dashboard/documents",label:"Document Vault",icon:FolderLock},
 {href:"/dashboard/company",label:"Company Profile",icon:Building2},
];
export default function WorkspaceLayout({children}:{children:React.ReactNode}){
 const pathname=usePathname(),router=useRouter();
 const [expanded,setExpanded]=useState(false);
 const [auth,setAuth]=useState<"loading"|"ready"|"error">("loading");
 const [email,setEmail]=useState("");
 useEffect(()=>{
   let active=true;
   try {
     const client=getSupabaseBrowserClient();
     client.auth.getUser().then(({data,error})=>{
       if(!active)return;
       if(!data.user){if(error && error.name!=="AuthSessionMissingError"){setAuth("error");return;}router.replace("/auth");return;}
       setEmail(data.user.email||"");setAuth("ready");
     }).catch(()=>{if(active)setAuth("error");});
     const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT")router.replace("/auth");});
     return ()=>{active=false;subscription.unsubscribe();};
   }catch{void Promise.resolve().then(()=>{if(active)setAuth("error");});}
   return ()=>{active=false;};
 },[router]);
 if(auth!=="ready")return <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900"><section className="max-w-md rounded-2xl border bg-white p-6 shadow-sm"><h1 className="text-xl font-bold">{auth==="loading"?"Opening your workspace":"Unable to connect"}</h1><p role="status" className="mt-3 text-slate-600">{auth==="loading"?"Checking your secure session…":"Check your connection or application configuration, then sign in again."}</p>{auth==="error"&&<Link href="/auth" className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">Return to sign in</Link>}</section></main>;
 const current=nav.find(n=>n.href===pathname);
 return <div className="tg-workspace">
   <a className="tg-skip" href="#workspace-content">Skip to content</a>
   <header className="tg-mobile-header"><Link href="/dashboard" className="tg-brand">MOCABIZ<span>.AI</span></Link><button type="button" aria-label={expanded?"Close navigation":"Open navigation"} aria-expanded={expanded} aria-controls="workspace-nav" onClick={()=>setExpanded(v=>!v)}>{expanded?<X/>:<Menu/>}</button></header>
   <aside id="workspace-nav" className={`tg-sidebar ${expanded?"tg-sidebar-open":""}`}>
     <Link href="/dashboard" className="tg-brand tg-desktop-brand">MOCABIZ<span>.AI</span></Link>
     <p className="tg-nav-heading">TENDERGENIE WORKSPACE</p>
     <nav aria-label="Workspace navigation">{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} className="tg-nav-link" onClick={()=>setExpanded(false)}><Icon size={19} aria-hidden="true"/><span>{label}</span></Link>)}</nav>
     <div className="tg-sidebar-footer"><Link className="tg-nav-link" href="/"><ArrowUpRight size={17}/> Main website</Link><SignOutButton/></div>
   </aside>
   <div className="tg-main"><header className="tg-topbar"><span>Workspace <span className="tg-breadcrumb">/ {current?.label||"Dashboard"}</span></span><span className="tg-account" title={email}>{email}</span></header><nav className="tg-mobile-tabs" aria-label="Quick workspace tabs">{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={pathname===href?"page":undefined}><Icon size={16} aria-hidden="true"/><span>{label}</span></Link>)}</nav><div id="workspace-content" tabIndex={-1}>{children}</div></div>
 </div>;
}
