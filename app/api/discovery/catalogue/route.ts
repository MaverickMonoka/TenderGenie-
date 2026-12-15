import { NextResponse } from "next/server";
import catalogue from "../../../../data/procurement-catalogue.json";
export const dynamic="force-dynamic";
export async function GET(){
 const opportunities=(catalogue.opportunities as {closing:string}[]).filter(o=>Date.parse(o.closing)>Date.now());
 const snapshot=catalogue as typeof catalogue & {lastNewRecordsAt?:string;sourceStatus?:unknown[];uploads?:unknown[];uploadsCheckedAt?:string};
 return NextResponse.json({opportunities,checkedAt:snapshot.checkedAt,lastNewRecordsAt:snapshot.lastNewRecordsAt||snapshot.checkedAt,sourceStatus:snapshot.sourceStatus||[],uploads:snapshot.uploads||[],uploadsCheckedAt:snapshot.uploadsCheckedAt||null,isSnapshot:true,requiresSourceReview:true},{headers:{"Cache-Control":"no-store"}});
}
