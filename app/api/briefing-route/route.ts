import { createClient } from "@supabase/supabase-js";
import { aerialKm } from "@/lib/briefing-network";
import { lookupDrivingRoute, RouteLookupError, validRoutePoint } from "@/lib/briefing-routing";

export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return reply({ error: "Sign in to calculate a route." }, 401);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return reply({ error: "Workspace unavailable. Verify the distance manually." }, 503);
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { headers: { Authorization: "Bearer " + token } } });
    const { data: { user }, error: authError } = await db.auth.getUser(token);
    if (authError || !user) return reply({ error: "Sign in to calculate a route." }, 401);
    const operator = await db.from("briefing_network_operators").select("user_id").eq("user_id", user.id).maybeSingle();
    if (operator.error || !operator.data) return reply({ error: "Only authorised briefing-network operators may retrieve routes." }, 403);
    let body: unknown;
    try { body = await req.json(); } catch { return reply({ error: "Invalid route request." }, 400); }
    if (!body || typeof body !== "object") return reply({ error: "Invalid route request." }, 400);
    const { reviewId, candidateId, venue } = body as { reviewId?: unknown; candidateId?: unknown; venue?: unknown };
    if (typeof reviewId !== "string" || !uuid.test(reviewId) || typeof candidateId !== "string" || !uuid.test(candidateId) || !validRoutePoint(venue)) return reply({ error: "Select a valid review, candidate and public venue coordinates." }, 400);
    const [review, rep] = await Promise.all([
      db.from("briefing_booking_reviews").select("briefing_id,starts_at").eq("id", reviewId).maybeSingle(),
      db.from("briefing_field_representatives").select("base_latitude,base_longitude,service_radius_km,verification_status").eq("id", candidateId).maybeSingle()
    ]);
    if (review.error || rep.error) return reply({ error: "Unable to verify the review and representative." }, 503);
    if (!review.data || !rep.data || rep.data.verification_status !== "verified" || Date.parse(review.data.starts_at) <= Date.now()) return reply({ error: "An active submitted review and verified representative are required." }, 400);
    const session = await db.from("briefing_session_requests").select("status").eq("id", review.data.briefing_id).maybeSingle();
    if (session.error || session.data?.status !== "representation_draft") return reply({ error: "The original briefing is no longer active." }, 400);
    const origin = { lat: rep.data.base_latitude, lon: rep.data.base_longitude };
    if (!validRoutePoint(origin)) return reply({ error: "The representative needs a verified public service-area coordinate." }, 400);
    // Cheap local pre-screen: no external call for a candidate clearly outside their coverage.
    if (aerialKm(origin, venue) > rep.data.service_radius_km) return reply({ error: "Outside this representative's service radius even before driving distance is calculated." }, 400);
    const result = await lookupDrivingRoute(process.env.GEOAPIFY_API_KEY, origin, venue);
    return reply(result);
  } catch (err) {
    if (err instanceof RouteLookupError) return reply({ error: err.message }, err.status);
    return reply({ error: "Route lookup failed. Verify the distance manually." }, 502);
  }
}
