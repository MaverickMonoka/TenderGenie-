import {handlePayfastNotification} from "@/lib/payfast-notify";
export const runtime="nodejs";
export async function POST(req:Request){
 return handlePayfastNotification(req,req.headers.get("x-vercel-forwarded-for"));
}
