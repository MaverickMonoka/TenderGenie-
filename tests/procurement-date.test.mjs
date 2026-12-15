import test from 'node:test';
import assert from 'node:assert/strict';
import {closingDate} from '../lib/procurement-date.ts';
const now=Date.parse('2026-12-14T00:00:00Z');
test('official listing deadline variants use SAST',()=>{
 for(const [input,us,want] of [
 ['12 January 2027 at 11:00 am',false,'2027-01-12T09:00:00.000Z'],
 ['14 JANUARY 2027 @ 11h00am',false,'2027-01-14T09:00:00.000Z'],
 ['19 January 2027, 12:00',false,'2027-01-19T10:00:00.000Z'],
 ['15/01/2027 11:00',false,'2027-01-15T09:00:00.000Z'],
 ['02/10/2027 - 11:00',true,'2027-02-10T09:00:00.000Z'],
 ['11 Jan 2027 at 12:00 am',false,'2027-01-10T22:00:00.000Z']
 ])assert.equal(closingDate(input,us,now),want,input);
});
test('reject invalid, expired or incomplete closing dates',()=>{
 for(const input of ['31 February 2027 11:00','15 January 2027','11 January 2027 13:00 pm','13 December 2026 11:00','32/01/2027 11:00','15 January 2027 25:00'])assert.equal(closingDate(input,false,now),null,input);
});
