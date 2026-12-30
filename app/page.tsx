import Link from "next/link";
import {ArrowRight, Radar, ShieldCheck, Calculator, FileCheck2, Check, Clock3} from "lucide-react";
import Brand, {TenderGenieMark} from "@/components/Brand";

const tools = [
  {icon:Radar,title:"Tender Radar",text:"Explore relevant opportunities and review closing dates and source details."},
  {icon:ShieldCheck,title:"Compliance",text:"Review requirements and organise supporting evidence."},
  {icon:Calculator,title:"QS & BOQ",text:"Build quantities and cost estimates using traceable rates."},
  {icon:FileCheck2,title:"Bid workspace",text:"Prepare proposals, manage approvals and record submissions."},
];

export default function Home() {
  return <main className="tg-public">
    <header className="tg-public-nav"><div className="tg-public-width">
      <Brand slogan/><nav aria-label="Main navigation"><a href="#tools">Tools</a><Link href="/auth" className="tg-public-signin">Sign in</Link></nav>
    </div></header>
    <section className="tg-public-hero"><div className="tg-public-width tg-public-hero-grid">
      <div><p className="tg-public-kicker">SOUTH AFRICAN TENDER WORKSPACE</p>
        <h1>Bid Smart.<br/><span>Bid Sharp.</span><br/>Bid Early.</h1>
        <p className="tg-public-intro">Find relevant opportunities, review requirements and prepare your bid in one workspace built for South African businesses.</p>
        <div className="tg-public-actions"><Link href="/auth" className="tg-public-cta">Create an account <ArrowRight size={19}/></Link><a href="#tools" className="tg-public-secondary">Explore tools</a></div>
        <p className="tg-public-note">For suppliers, contractors and bid teams.</p>
      </div>
      <div className="tg-public-preview" aria-label="Illustration of the bid preparation workflow">
        <div className="tg-preview-heading"><TenderGenieMark className="tg-preview-mark"/><div><strong>Bid workspace</strong><small>Preparation checklist</small></div></div>
        {["Review opportunity","Check requirements","Prepare pricing","Record approval"].map((label,i)=><div className="tg-preview-row" key={label}>
          <span className="tg-preview-number">{String(i+1).padStart(2,"0")}</span><span>{label}</span>{i===0?<Check size={18}/>:<Clock3 size={18}/>}
        </div>)}
        <p>Illustrative workflow · Final checks remain with your team.</p>
      </div>
    </div></section>
    <section id="tools" className="tg-public-tools"><div className="tg-public-width"><p className="tg-public-kicker">THE WORKSPACE</p>
      <h2>From opportunity to submission</h2>
      <div className="tg-public-tool-grid">{tools.map(({icon:Icon,title,text})=><article key={title}><Icon size={26}/><h3>{title}</h3><p>{text}</p></article>)}</div>
    </div></section>
    <footer className="tg-public-footer"><div className="tg-public-width"><span>TenderGenie · A Mobicom Business Solutions product</span><span>Independent bid preparation software</span></div></footer>
  </main>;
}
