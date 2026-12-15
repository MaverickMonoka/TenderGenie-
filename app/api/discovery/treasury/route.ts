import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
// Retain the API contract for existing clients without contacting Treasury.
export async function GET(request: Request) {
 const page=Number(new URL(request.url).searchParams.get("page")||"1");
 if(!Number.isInteger(page)||page<1||page>100)return NextResponse.json({error:"Invalid page"},{status:400});
 return NextResponse.json({opportunities:[],removedIds:[],page,hasMore:false,releaseCount:0,liveEnabled:false,source:"National Treasury eTender",coverage:"Live Treasury retrieval disabled. Consult the official source or stored catalogue."},{headers:{"Cache-Control":"no-store"}});
}
