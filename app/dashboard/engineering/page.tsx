"use client";
import { useState } from "react";
const tools = [
{ name:"Earthworks", fields:["Length (m)","Width (m)","Depth (m)","Bulking (%)"], units:"m³ loose", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Asphalt", fields:["Length (m)","Width (m)","Thickness (mm)","Density (t/m³)"], units:"tonnes", calc:(a:number[])=>a[0]*a[1]*a[2]/1000*a[3]},
{ name:"Concrete", fields:["Length (m)","Width (m)","Depth (m)","Waste (%)"], units:"m³", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Masonry", fields:["Net wall area (m²)","Nominal block length (mm)","Nominal block height (mm)","Waste (%)"], units:"blocks", calc:(a:number[])=>Math.ceil(a[0]/(a[1]*a[2]/1000000)*(1+a[3]/100))},
{ name:"Pipe bedding", fields:["Length (m)","Trench width (m)","Bedding depth (m)","Waste (%)"], units:"m³", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Reinforcement", fields:["Total bar length (m)","Diameter (mm)","Waste (%)"], units:"kg", calc:(a:number[])=>a[0]*Math.PI*(a[1]/1000)**2/4*7850*(1+a[2]/100)},
{ name:"Plant productivity", fields:["Quantity","Production per hour","Hours per day"], units:"working days", calc:(a:number[])=>a[0]/a[1]/a[2]},
{ name:"Tender price", fields:["Direct costs (R)","Preliminaries (R)","Risk allowance (%)","Markup (%)"], units:"ZAR excl. VAT", calc:(a:number[])=>(a[0]+a[1])*(1+a[2]/100)*(1+a[3]/100)}
];
export default function Engineering(){
 const [selected,setSelected]=useState(0); const [values,setValues]=useState<string[]>([]); const t=tools[selected];
 const valid=t.fields.every((_,i)=>values[i]!==undefined&&values[i].trim()!==""&&Number.isFinite(Number(values[i]))&&Number(values[i])>=0);
 const result=valid?t.calc(values.map(Number)):NaN;
 return <main className="mx-auto max-w-5xl p-5"><h1 className="text-3xl font-bold">Engineering toolkit</h1><p className="my-3 text-slate-400">Preliminary quantity and commercial estimates. Verify dimensions, specifications and assumptions before tender submission.</p><div className="my-5 flex flex-wrap gap-2">{tools.map((x,i)=><button key={x.name} onClick={()=>{setSelected(i);setValues([])}} className={i===selected?"rounded-lg bg-blue-600 p-3":"rounded-lg border border-slate-600 p-3"}>{x.name}</button>)}</div><section className="rounded-xl border border-slate-700 p-5"><h2 className="mb-4 text-xl font-bold">{t.name}</h2><div className="grid gap-4 sm:grid-cols-2">{t.fields.map((f,i)=><label key={f}>{f}<input type="number" min="0" step="any" value={values[i]??""} onChange={e=>setValues(old=>{const next=[...old];next[i]=e.target.value;return next})} className="mt-1 block w-full rounded border border-slate-600 bg-slate-900 p-3"/></label>)}</div><div aria-live="polite" className="mt-6 text-2xl font-bold text-sky-300">{Number.isFinite(result)?result.toLocaleString("en-ZA",{maximumFractionDigits:3})+" "+t.units:"Enter valid quantities and non-zero divisors"}</div><p className="mt-3 text-sm text-slate-400">Rectangular geometry only where applicable. Masonry dimensions include joints; net area excludes openings. Reinforcement uses assumed steel density 7,850 kg/m³. No structural design or certification is provided.</p></section></main>
}
