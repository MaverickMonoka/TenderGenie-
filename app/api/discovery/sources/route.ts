import { NextResponse } from "next/server";
import sources from "../../../../scripts/procurement-sources.json";
export const dynamic="force-dynamic";
export async function GET(){
 return NextResponse.json({sources:sources.map(s=>({name:s.name,url:s.url,mode:s.mode,requiresReview:s.requiresReview})),notice:"Official source directory; automated extraction is not yet verified."});
}
