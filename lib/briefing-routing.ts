// Server-side Geoapify adapter. Never expose the key or request URL to the client.
export type RoutePoint = { lat: number; lon: number };
export function validRoutePoint(value: unknown): value is RoutePoint {
  if (!value || typeof value !== "object") return false;
  const { lat, lon } = value as Partial<RoutePoint>;
  return typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    typeof lon === "number" && Number.isFinite(lon) && lon >= -180 && lon <= 180;
}
export class RouteLookupError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
export async function lookupDrivingRoute(key: string | undefined, origin: RoutePoint, venue: RoutePoint, request: typeof fetch = fetch) {
  if (!key?.trim()) throw new RouteLookupError(503, "Automatic routing is not configured. Record a manually verified route instead.");
  if (!validRoutePoint(origin) || !validRoutePoint(venue)) throw new RouteLookupError(400, "Valid public service-area and venue coordinates are required.");
  const url = new URL("https://api.geoapify.com/v1/routing");
  const point = (p: RoutePoint) => p.lat.toFixed(6) + "," + p.lon.toFixed(6);
  url.search = new URLSearchParams({ waypoints: point(origin)+"|"+point(venue), mode: "drive", units: "metric", format: "geojson", apiKey: key.trim() }).toString();
  let res: Response;
  try {
    res = await request(url, { cache: "no-store", signal: AbortSignal.timeout(10000), redirect: "error" });
  } catch {
    throw new RouteLookupError(502, "Routing is temporarily unavailable. Verify the distance manually.");
  }
  if (res.status === 429) throw new RouteLookupError(429, "Free routing allowance or rate limit reached. Verify the distance manually.");
  if (!res.ok) throw new RouteLookupError(502, "A driving route could not be retrieved. Verify the distance manually.");
  let data: { features?: Array<{ properties?: { distance?: unknown; time?: unknown } }> };
  try { data = await res.json(); } catch { throw new RouteLookupError(502, "Invalid routing response. Verify the distance manually."); }
  const properties = data?.features?.[0]?.properties;
  const distance = properties?.distance, time = properties?.time;
  if (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0 ||
      typeof time !== "number" || !Number.isFinite(time) || time < 0 ||
      !Number.isSafeInteger(Math.round(distance)) || !Number.isSafeInteger(Math.ceil(time))) {
    throw new RouteLookupError(502, "No valid driving distance returned. Verify the distance manually.");
  }
  return { oneWayMetres: Math.round(distance), durationSeconds: Math.ceil(time),
    source: "Geoapify / OpenStreetMap • driving • " + new Date().toISOString() + " • " + point(origin) + " → " + point(venue) };
}
