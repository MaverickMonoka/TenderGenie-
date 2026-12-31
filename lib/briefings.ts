export const PILOT_COMMISSION_BPS = 2000;
export function splitIndicativeFee(totalCents: number) {
  if (!Number.isSafeInteger(totalCents) || totalCents < 0 || totalCents > 1000000) throw new Error("Invalid quote amount.");
  const platformCents = Math.round(totalCents * PILOT_COMMISSION_BPS / 10000);
  return { totalCents, platformCents, representativeCents: totalCents - platformCents };
}
export function sastToIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error("Enter a valid briefing date and time (SAST).");
  const date = new Date(value + ":00+02:00");
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid briefing date.");
  const roundtrip = new Date(date.getTime() + 7200000).toISOString().slice(0,16);
  if (roundtrip !== value) throw new Error("Invalid briefing date.");
  return date.toISOString();
}
export const zar = (cents:number) => new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(cents/100);
export function briefingCalendar(event: {id:string; tender_title:string; starts_at:string; duration_minutes:number; venue:string; city:string; tender_reference:string}) {
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
  const escape=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
  const start=Date.parse(event.starts_at);
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Tender Workspace//Briefing Calendar//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT",
    "UID:"+event.id+"@briefing-calendar","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(start),"DTEND:"+stamp(start+event.duration_minutes*60000),
    "SUMMARY:"+escape(event.tender_title),"LOCATION:"+escape(event.venue+", "+event.city),"DESCRIPTION:"+escape("Tender reference: "+event.tender_reference),
    "BEGIN:VALARM","TRIGGER:-PT24H","ACTION:DISPLAY","DESCRIPTION:Tender briefing tomorrow","END:VALARM",
    "BEGIN:VALARM","TRIGGER:-PT2H","ACTION:DISPLAY","DESCRIPTION:Tender briefing in two hours","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
