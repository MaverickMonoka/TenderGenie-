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
test('a service match never overrides a missing or inadequate CIDB class or grade',()=>{
 const now=Date.parse('2026-12-20T00:00Z');
 assert.equal(screenOpportunity(notice('Road maintenance 6CE'),company,now).relevant,false);
 assert.equal(screenOpportunity(notice('Construction 4ME'),company,now).relevant,false);
 assert.equal(screenOpportunity({...notice('Road rehabilitation'),requirementsText:'CIDB 6CE'},company,now).relevant,false);
 assert.equal(screenOpportunity(notice('Construction 5GB PE'),company,now).relevant,false);
 assert.equal(screenOpportunity(notice('Construction 4CE PE'),company,now).relevant,true);
 assert.equal(screenOpportunity(notice('Construction materials supply'),company,now).relevant,false);
});
test('only actual profile matches, future deadlines and stated eligible regions are shown',()=>{
 const now=Date.parse('2026-12-20T00:00Z'), c={...company,province:'Limpopo'};
 const open={...notice('Road maintenance 4CE'),closing:'2027-01-20T00:00Z',province:'Limpopo'};
 assert.equal(screenOpportunity(open,c,now).relevant,true);
 assert.equal(screenOpportunity({...open,province:'Gauteng'},c,now).relevant,false);
 assert.equal(screenOpportunity({...open,closing:'2026-12-20T00:00Z'},c,now).relevant,false);
 assert.equal(screenOpportunity({...open,closing:'invalid'},c,now).relevant,false);
 assert.equal(screenOpportunity(open,undefined,now).relevant,false);
});
test('one-off goods filter rejects complex contracts and short deadlines, RAM is not CIDB',()=>{
 const now=Date.parse('2026-12-20T00:00Z'), supplier={...company,service_categories:['IT hardware','stationery'],cidb_categories:[],cidb_grade:null};
 const good={...notice('Supply and delivery of laptops with 8GB RAM'),closing:'2027-01-20T09:00Z'};
 const options={supplyOnly:true,minDays:7};
 assert.equal(screenOpportunity(good,supplier,now,options).relevant,true);
 assert.equal(screenOpportunity({...good,title:'Supply laptops and installation'},supplier,now,options).relevant,false);
 assert.equal(screenOpportunity({...good,requirementsText:'Mandatory minimum experience and staff CVs'},supplier,now,options).relevant,false);
 assert.equal(screenOpportunity({...good,closing:'2026-12-25T00:00Z'},supplier,now,options).relevant,false);
 assert.equal(screenOpportunity({...good,title:'Supply stationery for 36 months'},supplier,now,options).relevant,false);
});
test('explicit CSD requirements and capacity-like hardware specifications are handled conservatively',()=>{
 const supplier={...company,service_categories:['IT hardware'],cidb_categories:[],cidb_grade:null,csd_number:null};
 assert.equal(screenOpportunity(notice('Supply laptops 8GB, 256GB SSD'),supplier).relevant,true);
 assert.equal(screenOpportunity({...notice('Supply laptops'),requirementsText:'Suppliers must be registered on CSD'},supplier).relevant,false);
});
