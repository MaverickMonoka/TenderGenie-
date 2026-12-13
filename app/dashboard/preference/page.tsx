"use client";
import {useEffect,useState} from "react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import Link from "next/link";
export default function Preference(){
 const [system,setSystem]=useState("80");
 const [bid,setBid]=useState("");
 const [lowest,setLowest]=useState("");
 const [goals,setGoals]=useState("");
 const [level,setLevel]=useState("");
 const [companies,setCompanies]=useState<{id:string;name:string;bbbee_level:number|null;bbbee_expiry_date:string|null}[]>([]);
 const [companyId,setCompanyId]=useState("");
 const [profileNotice,setProfileNotice]=useState("");
 useEffect(()=>{let active=true;async function load(){try{const db=getSupabaseBrowserClient();const {data:{user}}=await db.auth.getUser();if(!user){if(active)setProfileNotice("Sign in to load company credentials.");return;}const {data,error}=await db.from("companies").select("id,name,bbbee_level,bbbee_expiry_date").order("created_at");if(error)throw error;if(active){setCompanies(data||[]);setCompanyId(data?.[0]?.id||"");}}catch{if(active)setProfileNotice("Company credentials unavailable.");}}void load();return()=>{active=false;};},[]);
 useEffect(()=>{const company=companies.find(c=>c.id===companyId);setLevel(company?.bbbee_level==null?"":String(company.bbbee_level));setGoals("");},[companies,companyId]);
 const selected=companies.find(c=>c.id===companyId);
 const max=100-Number(system);
 const valid=Number(bid)>0&&Number(lowest)>0&&Number(bid)>=Number(lowest)&&goals!==""&&Number(goals)>=0&&Number(goals)<=max;
 const price=Number(system)*(1-(Number(bid)-Number(lowest))/Number(lowest));
 return <main className="mx-auto max-w-3xl p-6"><Link href="/dashboard/tenders">← Tender Radar</Link><h1 className="mt-6 text-3xl font-bold">Preference points calculator</h1><p className="mt-3">For price-based procurement. Enter the system and specific goals published in the tender. B-BBEE level alone does not establish preference points.</p><div className="mt-6 grid gap-4"><label>Company<select className="block w-full rounded border p-3 text-black" value={companyId} onChange={e=>setCompanyId(e.target.value)}><option value="">Manual calculation</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{profileNotice&&<p>{profileNotice}</p>}{selected&&<p>Recorded evidence expiry: {selected.bbbee_expiry_date||"Not recorded"}. {selected.bbbee_expiry_date&&selected.bbbee_expiry_date<new Date().toISOString().slice(0,10)?"Evidence expired; obtain updated proof.":"Confirm evidence validity against tender requirements."}</p>}{[["Preference system",system,setSystem],["B-BBEE level (recorded, optional)",level,setLevel]].map(([label,value,set])=><label key={String(label)}>{String(label)}<select className="block w-full rounded border p-3 text-black" value={String(value)} onChange={e=>(set as (v:string)=>void)(e.target.value)}>{(label==="Preference system"?["80","90"]:["","1","2","3","4","5","6","7","8","Non-compliant"]).map(v=><option key={v} value={v}>{v||"Not recorded"}</option>)}</select></label>)}{[["Your evaluated bid (R)",bid,setBid],["Lowest acceptable bid (R)",lowest,setLowest],["Documented specific-goal points (maximum "+max+")",goals,setGoals]].map(([label,value,set])=><label key={String(label)}>{String(label)}<input className="block w-full rounded border p-3 text-black" type="number" min="0" step="any" value={String(value)} onChange={e=>(set as (v:string)=>void)(e.target.value)}/></label>)}<section className="rounded border p-4" aria-live="polite">{valid?<><p>Price points: {price.toFixed(2)} / {system}</p><p>Specific goals: {Number(goals).toFixed(2)} / {max}</p><p className="text-2xl font-bold">Estimated total: {(price+Number(goals)).toFixed(2)} / 100</p></>:<p>Enter valid bid prices and documented goal points.</p>}</section><p>Indicative calculation only. Confirm the applicable procurement rules, evidence and rounding in the tender documents. The lowest acceptable bid is not known before evaluation.</p></div></main>
}
