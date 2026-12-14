import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateEngineering} from '../lib/engineering-calculators.ts';
import {simulateCommercial} from '../lib/commercial-calculator.ts';
import {signature,validSignature,paymentString} from '../lib/payfast.ts';
const close=(a,b)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('eight engineering calculations',()=>{
 const cases=[[0,[10,2,1,20],24],[1,[100,5,40,2.4],48],[2,[10,2,.1,5],2.1],[3,[10,400,200,5],132],[4,[100,.6,.1,10],6.6],[5,[100,12,0],Math.PI*.012**2/4*7850*100],[6,[1000,25,8],5],[7,[100000,10000,5,20],138600]];
 for(const [index,inputs,want] of cases)close(calculateEngineering(index,inputs.map(String)),want);
});
test('invalid geometry, divisors, missing and nonfinite inputs',()=>{
 for(const [index,inputs] of [[3,['10','0','200','5']],[6,['100','0','8']],[1,['100','5','40','0']],[0,['10','','1','20']],[0,['-10','2','1','20']],[0,['Infinity','2','1','20']]])assert.equal(calculateEngineering(index,inputs),null);
});
test('commercial model and boundary conditions',()=>{
 const m=simulateCommercial(['100000','0','20','0','2','1','5']);assert.ok(m);
 close(m.price,120000);close(m.peak,100000);close(m.retention,6000);close(m.rows.at(-1).balance,14000);
 for(const v of [['1','0','20','0','0','1','5'],['1','0','20','0','2','1','101'],['1','0','20','0','2.5','1','5']])assert.equal(simulateCommercial(v),null);
});
test('PayFast deterministic canonical encoding and signature rejection',()=>{
 const e=[['merchant_id','10000100'],['item_name','Tender Genie'],['amount','299.00']];
 assert.equal(paymentString(e),'merchant_id=10000100&item_name=Tender+Genie&amount=299.00');
 const sig=signature(e,'test passphrase',true);
 assert.equal(validSignature(e,'test passphrase',sig),true);
 assert.equal(validSignature([...e.slice(0,2),['amount','1.00']],'test passphrase',sig),false);
 assert.equal(validSignature(e,'test passphrase','bad'),false);
});
