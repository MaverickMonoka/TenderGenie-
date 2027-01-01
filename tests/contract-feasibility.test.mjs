import test from "node:test";
import assert from "node:assert/strict";
import {parseRand,assessRfq} from "../lib/contract-feasibility.ts";
const terms={bidCents:10000000,otherCostsCents:800000,cashCents:5000000,minMarginBps:1500,deliveryDays:5,orderDate:"2027-01-15"};
const quote={supplier:"Example B",reference:"DEMO-B",goodsCents:7000000,freightCents:200000,deferredCreditCents:3000000,leadDays:4,validThrough:"2027-01-20",stockConfirmed:true,creditConfirmed:true};
test("cents parsing is exact; blank, negative and excess precision are rejected",()=>{
 assert.equal(parseRand("70000.01"),7000001);assert.equal(parseRand("0"),0);
 for(const v of ["","-1","NaN","1.001","1e5"])assert.equal(parseRand(v),null);
});
test("landed cost, margin and actual upfront cash with confirmed credit",()=>{
 const r=assessRfq(terms,quote);
 assert.equal(r.landedCents,7200000);assert.equal(r.totalCents,8000000);
 assert.equal(r.profitCents,2000000);assert.equal(r.marginBps,2000);assert.equal(r.upfrontCents,5000000);assert.equal(r.shortfallCents,0);
 assert.equal(r.readyForReview,true);
});
test("unconfirmed credit never lowers the funding requirement",()=>{
 const r=assessRfq(terms,{...quote,creditConfirmed:false});
 assert.equal(r.usableCreditCents,0);assert.equal(r.upfrontCents,8000000);assert.equal(r.shortfallCents,3000000);assert.equal(r.readyForReview,false);
});
test("evidence, expiry, delivery and margin gates prevent premature readiness",()=>{
 const r=assessRfq({...terms,minMarginBps:2500},{...quote,reference:"",stockConfirmed:false,validThrough:"2027-01-14",leadDays:6});
 assert.equal(r.readyForReview,false);assert.equal(r.blockers.length,5);
});
test("invalid credit, impossible calendar dates and zero bid are rejected",()=>{
 assert.throws(()=>assessRfq(terms,{...quote,deferredCreditCents:8000000}));
 assert.throws(()=>assessRfq({...terms,orderDate:"2027-02-30"},quote));
 assert.throws(()=>assessRfq({...terms,bidCents:0},quote));
});
