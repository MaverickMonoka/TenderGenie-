import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
 const url = process.env.DATABASE_URL;
 if (!url) return NextResponse.json({error:"Tender database is not configured"},{status:503});
 const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0,200);
 try {
 const sql = neon(url);
 const rows = await sql`SELECT id,title,buyer,province,category,notice_url,closes_at,source FROM tender_opportunities WHERE status='open' AND closes_at > now() AND (${q}='' OR title ILIKE '%' || ${q} || '%' OR buyer ILIKE '%' || ${q} || '%') ORDER BY closes_at ASC LIMIT 100`;
 return NextResponse.json({opportunities:rows},{headers:{"Cache-Control":"no-store"}});
 } catch { return NextResponse.json({error:"Tender database unavailable"},{status:503}); }
}
