import Link from "next/link";
import { ArrowRight, ArrowUpRight, Radar, Calculator, ShieldCheck, FolderLock, Building2, FileCheck2, CheckCircle2 } from "lucide-react";
import Brand from "@/components/Brand";

const features = [
  {title:"Tender Radar",description:"Discover relevant opportunities and manage bid deadlines.",href:"/dashboard/tenders",icon:Radar},
  {title:"QS & BOQ",description:"Measure quantities and build traceable cost estimates.",href:"/dashboard/estimating",icon:Calculator},
  {title:"Compliance Vault",description:"Manage returnables and private tender evidence.",href:"/dashboard/compliance",icon:ShieldCheck},
  {title:"Contractor Hub",description:"Review bid readiness and manage project handover.",href:"/dashboard/contractor",icon:Building2},
];
const stages=[{label:"Discover & qualify",Icon:Radar,detail:"Tender Radar"},{label:"Validate requirements",Icon:ShieldCheck,detail:"Compliance review"},{label:"Build your estimate",Icon:Calculator,detail:"Quantity surveying"},{label:"Prepare & approve",Icon:FileCheck2,detail:"Proposal governance"}];

export default function Home() {
  return <main className="tg-home">
    <header className="tg-public-header"><div className="tg-public-inner"><Brand/><nav aria-label="Public navigation"><Link href="#tools" className="tg-public-link">Explore tools</Link><Link href="/auth" className="tg-public-link">Sign in</Link><Link href="/dashboard" className="tg-primary tg-header-action">Workspace <ArrowUpRight size={15}/></Link></nav></div></header>
    <section className="tg-home-hero"><div className="tg-home-grid">
      <div className="tg-hero-copy"><div className="tg-hero-kicker"><span/> Construction tender intelligence</div>
        <h1>Win the work.<br/><span>Control every bid.</span></h1>
        <p>Find relevant opportunities, assess eligibility, price your BOQs and manage submissions in one connected workspace.</p>
        <div className="tg-home-actions"><Link className="tg-primary" href="/dashboard">Open workspace <ArrowRight size={18}/></Link><Link className="tg-secondary" href="/dashboard/estimating">Explore QS estimator</Link></div>
        <p className="tg-hero-note"><ShieldCheck size={17}/> Company-scoped records. Human-reviewed decisions.</p>
      </div>
      <div className="tg-flow-panel">
        <div className="tg-flow-head"><div className="tg-flow-icon"><Radar size={25}/></div><div><h2>Bid workflow</h2><p>Opportunity to submission</p></div><CheckCircle2 className="tg-flow-check" size={23}/></div>
        <div className="tg-flow-steps">{stages.map(({label,Icon,detail})=><div className="tg-flow-step" key={label}><span className="tg-flow-step-icon"><Icon size={21}/></span><div><h3>{label}</h3><p>{detail}</p></div><ArrowRight size={17} className="tg-flow-arrow"/></div>)}</div>
        <div className="tg-flow-foot"><FolderLock size={16}/> Your evidence and approvals stay connected.</div>
      </div>
    </div></section>
    <section className="tg-home-tools" id="tools"><div className="tg-public-inner tg-tools-inner"><div className="tg-tools-heading"><h2>Everything you need to bid.</h2><p>Built for contractors, estimators and tender teams.</p></div><div className="tg-home-feature-grid">{features.map(({title,description,href,icon:Icon})=><Link key={href} href={href} className="tg-panel tg-module"><div className="tg-feature-head"><span className="tg-module-icon"><Icon size={24}/></span><ArrowUpRight size={19}/></div><h3>{title}</h3><p>{description}</p></Link>)}</div></div></section>
    <footer className="tg-public-footer"><div className="tg-public-inner"><Brand/><span>AI assistance requires human review. Submission remains under your control.</span></div></footer>
  </main>;
}
