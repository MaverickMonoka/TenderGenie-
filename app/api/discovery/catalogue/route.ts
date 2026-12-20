import { NextResponse } from "next/server";
import catalogue from "../../../../data/procurement-catalogue.json";
export const dynamic="force-dynamic";
export async function GET(){
 const now=Date.now();
 const opportunities=(catalogue.opportunities as {closing:string;lastSeenAt?:string}[]).filter(o=>Date.parse(o.closing)>now&&Date.parse(o.lastSeenAt||catalogue.checkedAt)>=now-72*3600000).map(o=>({...o,lastSeenAt:o.lastSeenAt||catalogue.checkedAt}));
 const snapshot=catalogue as typeof catalogue & {lastNewRecordsAt?:string;sourceStatus?:unknown[]};
 return NextResponse.json({opportunities,checkedAt:snapshot.checkedAt,lastNewRecordsAt:snapshot.lastNewRecordsAt||snapshot.checkedAt,sourceStatus:snapshot.sourceStatus||[],isSnapshot:true,requiresSourceReview:true},{headers:{"Cache-Control":"no-store"}});
}
