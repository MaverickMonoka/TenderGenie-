export const tools = [
{ name:"Earthworks", fields:["Length (m)","Width (m)","Depth (m)","Bulking (%)"], units:"m³ loose", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Asphalt", fields:["Length (m)","Width (m)","Thickness (mm)","Density (t/m³)"], units:"tonnes", calc:(a:number[])=>a[0]*a[1]*a[2]/1000*a[3]},
{ name:"Concrete", fields:["Length (m)","Width (m)","Depth (m)","Waste (%)"], units:"m³", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Masonry", fields:["Net wall area (m²)","Nominal block length (mm)","Nominal block height (mm)","Waste (%)"], units:"blocks", calc:(a:number[])=>Math.ceil(a[0]/(a[1]*a[2]/1000000)*(1+a[3]/100))},
{ name:"Pipe bedding", fields:["Length (m)","Trench width (m)","Bedding depth (m)","Waste (%)"], units:"m³", calc:(a:number[])=>a[0]*a[1]*a[2]*(1+a[3]/100)},
{ name:"Reinforcement", fields:["Total bar length (m)","Diameter (mm)","Waste (%)"], units:"kg", calc:(a:number[])=>a[0]*Math.PI*(a[1]/1000)**2/4*7850*(1+a[2]/100)},
{ name:"Plant productivity", fields:["Quantity","Production per hour","Hours per day"], units:"working days", calc:(a:number[])=>a[0]/a[1]/a[2]},
{ name:"Tender price", fields:["Direct costs (R)","Preliminaries (R)","Risk allowance (%)","Markup (%)"], units:"ZAR excl. VAT", calc:(a:number[])=>(a[0]+a[1])*(1+a[2]/100)*(1+a[3]/100)}
];

export function calculateEngineering(index:number, values:string[]):number|null {
 const tool=tools[index]; if(!tool || values.length!==tool.fields.length || values.some(v=>!v.trim()||!Number.isFinite(Number(v))||Number(v)<0))return null;
 const a=values.map(Number); if(index===3&&(a[1]<=0||a[2]<=0)||index===5&&a[1]<=0||index===6&&(a[1]<=0||a[2]<=0)||index===1&&a[3]<=0)return null;
 const result=tool.calc(a);return Number.isFinite(result)?result:null;
}
