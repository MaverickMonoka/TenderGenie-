import { NextResponse } from "next/server";
import catalogue from "../../../../data/procurement-catalogue.json";
export async function GET(){
 const opportunities=(catalogue.opportunities as {closing:string}[]).filter(o=>Date.parse(o.closing)>Date.now());
 return NextResponse.json({opportunities,checkedAt:catalogue.checkedAt});
}
