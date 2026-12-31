import test from "node:test";
import assert from "node:assert/strict";
import {aerialKm,roadDistanceQuote} from "../lib/briefing-network.ts";
test("distance tariff uses a round trip and integer cents",()=>{
 assert.deepEqual(roadDistanceQuote(0),{totalCents:45000,platformCents:9000,representativeCents:36000,oneWayKm:0,roundTripKm:0});
 assert.deepEqual(roadDistanceQuote(30000),{totalCents:75000,platformCents:15000,representativeCents:60000,oneWayKm:30,roundTripKm:60});
 assert.equal(roadDistanceQuote(5421).totalCents,50421);
 assert.throws(()=>roadDistanceQuote(-1));assert.throws(()=>roadDistanceQuote(300001));assert.throws(()=>roadDistanceQuote(1.2));
});
test("straight-line screening uses great-circle distance",()=>{
 assert.equal(aerialKm({lat:-33.92,lon:18.42},{lat:-33.92,lon:18.42}),0);
 const km=aerialKm({lat:-33.92,lon:18.42},{lat:-33.925,lon:18.50});
 assert.ok(km>7&&km<8);
});
