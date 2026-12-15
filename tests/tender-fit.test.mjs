import test from 'node:test';
import assert from 'node:assert/strict';
import {screenOpportunity} from '../lib/tender-fit.ts';
const company={service_categories:['Construction','Civil Engineering'],cidb_categories:['5CEPE','5GB'],cidb_grade:null,csd_number:'MAAA123',bbbee_level:1,bbbee_expiry_date:'2026-12-01'};
const notice=(title,categories=[])=>({title,categories});
test('service aliases and CIDB fit',()=>{
 const m=screenOpportunity(notice('Road maintenance 4CE'),company);
 assert.equal(m.cidbStatus,'covered');assert.equal(m.relevant,true);assert.ok(m.matches.includes('civil engineering'));
 assert.equal(screenOpportunity(notice('Road maintenance 6CE'),company).cidbStatus,'review');
 assert.equal(screenOpportunity(notice('Supply stationery'),company).relevant,false);
 assert.equal(screenOpportunity(notice('5GB project'),company).relevant,true);
});
test('missing or expired evidence is not an eligibility guarantee',()=>{
 const m=screenOpportunity(notice('3GB refurbishment'),{...company,cidb_categories:[],csd_number:null},Date.parse('2026-12-14T00:00:00Z'));
 assert.equal(m.cidbStatus,'missing');assert.equal(m.csd,'CSD not recorded');assert.equal(m.bee,'B-BBEE evidence expired');
 assert.equal(screenOpportunity(notice('Refurbishment'),company).cidbStatus,'not_stated');
});
