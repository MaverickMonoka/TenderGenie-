"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowUpRight,ArrowRight,MapPin,CalendarDays,Radar,Calculator,ShieldCheck,BriefcaseBusiness,Route} from "lucide-react";
import {roadDistanceQuote} from "@/lib/briefing-network";
import {zar} from "@/lib/briefings";
const tools=[
 {title:"Intelligence",description:"Find and qualify relevant tenders, assess eligibility and commercial risk.",href:"/dashboard/tenders",icon:Radar},
 {title:"Cost",description:"Build BOQs, measured rates and margin-aware estimates before bidding.",href:"/dashboard/estimating",icon:Calculator},
 {title:"Compliance",description:"Organise returnables, company documents and submission approvals.",href:"/dashboard/compliance",icon:ShieldCheck},
 {title:"Calendar",description:"Schedule briefings, track deadlines and export reminders.",href:"/dashboard/briefings",icon:CalendarDays},
];
const brand=<span className="font-black tracking-[-.07em]">BIDEALS<span className="text-[#36e0a1]">.</span></span>;
export default function Home(){
 const [km,setKm]=useState(30);const quote=roadDistanceQuote(km*1000);
 return <main className="min-h-screen bg-[#081426] text-slate-100">
  <div className="mx-auto max-w-7xl px-5 md:px-12">
    <nav className="flex flex-wrap items-center justify-between gap-5 border-b border-slate-800 py-6">
      <Link href="/" className="text-3xl" aria-label="BIDEALS home">{brand}</Link>
      <div className="flex items-center gap-5 text-sm font-semibold"><a href="#connect" className="hidden text-slate-300 hover:text-white sm:block">Connect</a><a href="#platform" className="hidden text-slate-300 hover:text-white sm:block">Platform</a><Link href="/auth" className="rounded-lg border border-slate-600 px-4 py-2.5 text-white hover:border-[#36e0a1]">Sign in</Link></div>
    </nav>
    <section className="grid gap-10 py-14 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:py-24">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[.15em] text-[#36e0a1]">Tender intelligence & local representation</p>
        <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-[-.055em] sm:text-6xl lg:text-7xl">Bid with<br/><span className="text-[#36e0a1]">an edge.</span></h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">Find the right work. Price for profit. Prepare compliant bids and connect with local representatives for eligible briefing sessions.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/auth" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#36e0a1] px-6 py-3 font-bold text-[#081426] hover:bg-emerald-300">Open bid workspace <ArrowRight size={18}/></Link><Link href="/auth?next=field-network" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-slate-600 px-5 py-3 font-bold hover:border-[#36e0a1]">Become a representative <ArrowUpRight size={17}/></Link></div>
        <p className="mt-4 text-sm text-slate-400">Pilot access · South African contractor and representative onboarding</p>
      </div>
      <section className="rounded-2xl border border-slate-700 bg-[#101e35] p-6 sm:p-8" aria-label="Bid workflow">
        <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">From opportunity to submission</h2><BriefcaseBusiness size={23} className="shrink-0 text-[#36e0a1]"/></div>
        <div className="mt-7 space-y-5">{[{title:"Discover & qualify",desc:"Find work that matches your company.",Icon:Radar},{title:"Plan the briefing",desc:"Arrange attendance only where permitted.",Icon:MapPin},{title:"Price & prepare",desc:"Review costs, returnables and risk.",Icon:Calculator},{title:"Review & submit",desc:"Keep human approval and submission evidence.",Icon:ShieldCheck}].map(({title,desc,Icon})=><div key={title} className="flex items-start gap-4"><div className="rounded-xl bg-[#18364a] p-3 text-[#36e0a1]"><Icon size={22}/></div><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm text-slate-400">{desc}</p></div></div>)}</div>
      </section>
    </section>
    <section id="connect" className="grid gap-7 rounded-2xl border border-slate-700 bg-[#0e1c30] p-6 sm:p-8 lg:grid-cols-2 lg:p-10">
      <div className="self-center"><p className="font-bold text-[#36e0a1]">BIDEALS Connect</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Opportunity without distance.</h2><p className="mt-4 max-w-xl leading-7 text-slate-300">Working in Gauteng with a compulsory briefing in Cape Town? Request a verified local representative where the tender rules allow it. We match by service radius, driving distance and capability, with operator review before any shortlist.</p><div className="mt-6 flex flex-wrap gap-3"><Link className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#36e0a1] px-5 py-3 font-bold text-[#081426]" href="/auth?next=briefings">Plan a briefing <CalendarDays size={18}/></Link><Link href="/auth?next=field-network" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-slate-600 px-5 py-3 font-bold">Join the field network <ArrowUpRight size={17}/></Link></div></div>
      <div className="rounded-xl border border-slate-700 bg-[#081426] p-5">
        <div className="flex items-center justify-between"><h3 className="font-bold">Attendance estimate</h3><Route className="text-[#36e0a1]" size={20}/></div>
        <label htmlFor="attendance-distance" className="mt-5 flex items-center justify-between text-sm text-slate-300">One-way driving distance <strong className="text-xl text-white">{km} km</strong></label>
        <input id="attendance-distance" type="range" min={1} max={300} step={1} value={km} onChange={e=>setKm(Number(e.target.value))} className="mt-3 w-full accent-[#36e0a1]"/>
        <div className="mt-4 flex items-center justify-between border-t border-slate-700 pt-4"><span className="text-sm text-slate-300">Estimated total</span><strong className="text-3xl text-[#36e0a1]">{zar(quote.totalCents)}</strong></div>
        <p className="mt-3 text-sm text-slate-400">R450 proposed base + R5/km driven, including estimated return travel ({quote.roundTripKm} km). Illustrative pilot rate; not a confirmed booking or price. Extras and tax excluded.</p>
      </div>
    </section>
    <section id="platform" className="py-14"><h2 className="text-3xl font-black tracking-tight">One platform for every bid.</h2><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{tools.map(({title,description,href,icon:Icon})=><Link href={href} key={title} className="group rounded-xl border border-slate-700 bg-[#101e35] p-5 hover:border-[#36e0a1]"><div className="flex items-center justify-between"><Icon size={23} className="text-[#36e0a1]"/><ArrowUpRight size={18} className="text-slate-400 group-hover:text-white"/></div><h3 className="mt-4 font-bold">BIDEALS {title}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{description}</p></Link>)}</div></section>
    <footer className="flex flex-wrap justify-between gap-3 border-t border-slate-800 py-6 text-sm text-slate-400"><span>{brand} · Bid with an edge.</span><span>Development preview · Not a live booking or payment service.</span></footer>
  </div>
 </main>;
}
