import test from "node:test";
import assert from "node:assert/strict";
import { lookupDrivingRoute, validRoutePoint, RouteLookupError } from "../lib/briefing-routing.ts";
const origin={lat:-33.9249,lon:18.4241},venue={lat:-33.951,lon:18.478};
const key="mock-secret";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status});
const expectError=(status)=>(err)=>err instanceof RouteLookupError&&err.status===status;
test("requests driving distance with public coordinates and does not expose the key", async()=>{
 let count=0;
 const r=await lookupDrivingRoute(key,origin,venue,async(url,options)=>{
   count++;
   assert.equal(url.origin,"https://api.geoapify.com");
   assert.equal(url.pathname,"/v1/routing");
   assert.equal(url.searchParams.get("waypoints"),"-33.924900,18.424100|-33.951000,18.478000");
   assert.equal(url.searchParams.get("mode"),"drive");
   assert.equal(url.searchParams.get("apiKey"),key);
   assert.equal(options.cache,"no-store");
   assert.equal(options.redirect,"error");
   return json({features:[{properties:{distance:8132.7,time:721.2}}]});
 });
 assert.equal(count,1);
 assert.equal(r.oneWayMetres,8133);
 assert.equal(r.durationSeconds,722);
 assert.ok(r.source.startsWith("Geoapify / OpenStreetMap"));
 assert.ok(!JSON.stringify(r).includes(key));
});
test("unconfigured, invalid coordinates never call provider",async()=>{
 const denied=async()=>assert.fail("Unexpected external call");
 await assert.rejects(lookupDrivingRoute(undefined,origin,venue,denied),expectError(503));
 await assert.rejects(lookupDrivingRoute(key,{lat:NaN,lon:18},venue,denied),expectError(400));
 assert.equal(validRoutePoint({lat:"-33",lon:18}),false);
 assert.equal(validRoutePoint({lat:91,lon:18}),false);
});
test("free-quota exhaustion and provider failures allow manual fallback",async()=>{
 await assert.rejects(lookupDrivingRoute(key,origin,venue,async()=>json({},429)),expectError(429));
 await assert.rejects(lookupDrivingRoute(key,origin,venue,async()=>json({},401)),expectError(502));
 await assert.rejects(lookupDrivingRoute(key,origin,venue,async()=>{throw Error("mock-secret URL")}),err=>expectError(502)(err)&&!err.message.includes(key));
});
test("empty, malformed, nonnumeric or negative routes are never priced",async()=>{
 for(const data of [null,{}, {features:[]},{features:[{properties:{distance:-1,time:5}}]},{features:[{properties:{distance:100,time:"5"}}]}]){
  await assert.rejects(lookupDrivingRoute(key,origin,venue,async()=>json(data)),expectError(502));
 }
 await assert.rejects(lookupDrivingRoute(key,origin,venue,async()=>new Response("not json")),expectError(502));
});
