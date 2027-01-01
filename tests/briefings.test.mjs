import test from "node:test";
import assert from "node:assert/strict";
import {sastToIso,splitIndicativeFee,briefingCalendar} from "../lib/briefings.ts";
test("R750 indicative price splits 80/20 in integer cents",()=>{
 assert.deepEqual(splitIndicativeFee(75000),{totalCents:75000,platformCents:15000,representativeCents:60000});
 assert.equal(splitIndicativeFee(79999).platformCents+splitIndicativeFee(79999).representativeCents,79999);
 assert.throws(()=>splitIndicativeFee(-1));assert.throws(()=>splitIndicativeFee(3.5));
});
test("SAST is stored as UTC regardless of browser timezone",()=>{
 assert.equal(sastToIso("2027-01-12T10:30"),"2027-01-12T08:30:00.000Z");
 assert.throws(()=>sastToIso("2027-02-30T10:30"));
 assert.throws(()=>sastToIso("2027-01-12T10:30Z"));
});
test("calendar exports UTC start/end, escaped fields and reminders",()=>{
 const cal=briefingCalendar({id:"demo",tender_title:"Site, visit",starts_at:"2027-01-12T08:30:00Z",duration_minutes:60,venue:"Room; A",city:"Cape Town",tender_reference:"A\nB"});
 assert.ok(cal.includes("DTSTART:20270112T083000Z"));
 assert.ok(cal.includes("DTEND:20270112T093000Z"));
 assert.ok(cal.includes("SUMMARY:Site\\, visit"));
 assert.ok(cal.includes("LOCATION:Room\\; A\\, Cape Town"));
 assert.ok(cal.includes("DESCRIPTION:Tender reference: A\\nB"));
 assert.ok(cal.includes("TRIGGER:-PT24H"));assert.ok(cal.includes("TRIGGER:-PT2H"));
});
