"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {LayoutDashboard, Radar, Calculator, BookOpen, ShieldCheck, FolderLock, Building2, FileCheck2, Menu, X, ArrowUpRight, CreditCard, HardHat, ChartNoAxesCombined, BadgeCheck} from "lucide-react";
import Brand from "@/components/Brand";
import SignOutButton from "@/components/SignOutButton";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

const nav = [
 {href:"/dashboard",label:"Overview",icon:LayoutDashboard},
 {href:"/dashboard/tenders",label:"Tender Radar",icon:Radar},
 {href:"/dashboard/compliance",label:"Compliance",icon:ShieldCheck},
 {href:"/dashboard/estimating",label:"BOQ & Estimating",icon:Calculator},
 {href:"/dashboard/contractor",label:"Contractor Hub",icon:Building2},
 {href:"/dashboard/documents",label:"Document Vault",icon:FolderLock},
 {href:"/dashboard/proposals",label:"Proposals",icon:FileCheck2},
 {href:"/dashboard/engineering",label:"Engineering",icon:HardHat},
 {href:"/dashboard/commercial",label:"Commercial Risk",icon:ChartNoAxesCombined},
 {href:"/dashboard/rates",label:"Rate Library",icon:BookOpen},
 {href:"/dashboard/preference",label:"Preference Points",icon:BadgeCheck},
 {href:"/dashboard/company",label:"Company Profile",icon:Building2},
 {href:"/dashboard/billing",label:"Billing",icon:CreditCard},
];
export default function WorkspaceLayout({children}:{children:React.ReactNode}){
 const pathname=usePathname(),router=useRouter();
 const [expanded,setExpanded]=useState(false);
 const activeTab=useRef<HTMLAnchorElement>(null);
 const [auth,setAuth]=useState<"loading"|"ready"|"error">("loading");
 const [account,setAccount]=useState("");
 useEffect(()=>{
   let active=true;
   try {
     const client=getSupabaseBrowserClient();
     client.auth.getUser().then(({data,error})=>{
       if(!active)return;
       if(!data.user){if(error && error.name!=="AuthSessionMissingError"){setAuth("error");return;}router.replace("/auth");return;}
       setAccount(data.user.email || (data.user.phone ? ("+" + data.user.phone.replace(/^\+/, "")) : ""));setAuth("ready");
     }).catch(()=>{if(active)setAuth("error");});
     const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT")router.replace("/auth");});
     return ()=>{active=false;subscription.unsubscribe();};
   }catch{void Promise.resolve().then(()=>{if(active)setAuth("error");});}
   return ()=>{active=false;};
 },[router]);
 useEffect(()=>{
   if(auth==="ready")activeTab.current?.scrollIntoView({block:"nearest",inline:"nearest",behavior:"auto"});
 },[pathname,auth]);
 if(auth!=="ready")return <main className="tg-auth-loading"><section className="tg-panel"><Brand className="mb-5"/><h1 className="text-xl font-bold">{auth==="loading"?"Opening your workspace":"Unable to connect"}</h1><p role="status" className="mt-3 text-slate-600">{auth==="loading"?"Checking your secure session…":"Check your connection or application configuration, then sign in again."}</p>{auth==="error"&&<Link href="/auth" className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">Return to sign in</Link>}</section></main>;
 const current=nav.find(n=>n.href===pathname);
 return <div className="tg-workspace">
   <a className="tg-skip" href="#workspace-content">Skip to content</a>
   <div className="tg-workspace-header">
     <header className="tg-topbar">
       <Brand href="/dashboard"/>
       <div className="tg-header-controls">
         <Link href="/dashboard/company" className="tg-account" title={account}><span className="tg-avatar">{account.includes("@") ? account[0].toUpperCase() : "U"}</span><span>{account||"Company profile"}</span></Link>
         <button className="tg-tools-toggle" type="button" aria-label={expanded?"Close tools menu":"Open tools menu"} aria-expanded={expanded} aria-controls="workspace-nav" onClick={()=>setExpanded(v=>!v)}>{expanded?<X size={21}/>:<Menu size={21}/>}<span>All tools</span></button>
       </div>
     </header>
     <nav className="tg-top-tabs" aria-label="Workspace navigation">{nav.map(({href,label,icon:Icon})=><Link key={href} ref={pathname===href?activeTab:undefined} href={href} aria-current={pathname===href?"page":undefined} onClick={()=>setExpanded(false)}><Icon size={18} aria-hidden="true"/><span>{label}</span></Link>)}</nav>
     {expanded&&<aside id="workspace-nav" className="tg-tools-menu" aria-label="All workspace tools"><nav>{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} className="tg-nav-link" onClick={()=>setExpanded(false)}><Icon size={19} aria-hidden="true"/><span>{label}</span></Link>)}</nav><div className="tg-menu-footer"><Link href="/" className="tg-nav-link"><ArrowUpRight size={17}/> Main website</Link><SignOutButton/></div></aside>}
   </div>
   <div className="tg-main"><div className="tg-path" aria-label="Current workspace section"><Link href="/dashboard">Workspace</Link><span aria-hidden="true">/</span><span>{current?.label||"Dashboard"}</span></div><div id="workspace-content" tabIndex={-1}>{children}</div></div>
 </div>;
}
