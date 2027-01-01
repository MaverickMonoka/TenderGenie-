import test from "node:test";
import assert from "node:assert/strict";
import {rankCoverageCandidates} from "../lib/briefing-network.ts";
const venue={lat:-33.9249,lon:18.4241};
const rep=(id,lat,lon,radius,verification_status="verified")=>({id,base_latitude:lat,base_longitude:lon,service_radius_km:radius,verification_status});
test("nearest eligible verified representative is ranked first",()=>{
 const rows=[rep("far",-34,18.5,30),rep("close",-33.925,18.425,30),rep("outside",-34,18.5,1),rep("pending",-33.925,18.425,30,"pending")];
 const result=rankCoverageCandidates(rows,venue);
 assert.deepEqual(result.map(x=>x.r.id),["close","far"]);
 assert.ok(result[0].d < result[1].d);
 assert.equal(rows.length,4);
});
test("incomplete, unverified or invalid service points cannot enter shortlist",()=>{
 const rows=[rep("missing",null,18,30),rep("invalid",100,18,30),rep("suspended",-33.9,18.4,30,"suspended"),rep("bad-radius",-33.9,18.4,0),rep("ok",-33.9,18.4,30)];
 assert.deepEqual(rankCoverageCandidates(rows,venue).map(x=>x.r.id),["ok"]);
 assert.deepEqual(rankCoverageCandidates(rows,{lat:NaN,lon:18}),[]);
 assert.equal(rankCoverageCandidates(rows,null)[0].d,null);
});
