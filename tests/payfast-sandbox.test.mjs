import test from 'node:test';
import assert from 'node:assert/strict';
import {payfastConfig,payfastUrls,checkoutFields,signature,parseNotification,verifyNotification,nextBillingDate} from '../lib/payfast.ts';
const env={PAYFAST_MODE:'sandbox',PAYFAST_LIVE_ENABLED:'false',PAYFAST_SANDBOX_MERCHANT_ID:'99999999',PAYFAST_SANDBOX_MERCHANT_KEY:'fixture-key',PAYFAST_SANDBOX_PASSPHRASE:'fixture passphrase',PAYFAST_APP_URL:'https://example.test',PAYFAST_NOTIFY_URL:'https://example.test/.netlify/functions/payfast-notify'};
const cfg=payfastConfig(env),urls=payfastUrls(env),order='44f47b7e-8278-4f88-a340-fdd415995a6a';
const fields=[['merchant_id',cfg.merchantId],['m_payment_id',order],['pf_payment_id','fixture-payment'],['payment_status','COMPLETE'],['amount_gross','899.00'],['token','fixture-token']];
const signed=(entries=fields)=>new URLSearchParams([...entries,['signature',signature(entries,cfg.passphrase,true)]]).toString();
test('sandbox cannot silently use live credentials; live is disabled by default',()=>{
 assert.equal(cfg.host,'https://sandbox.payfast.co.za');
 assert.throws(()=>payfastConfig({PAYFAST_MODE:'sandbox',PAYFAST_MERCHANT_ID:'live',PAYFAST_MERCHANT_KEY:'live',PAYFAST_PASSPHRASE:'live'}));
 assert.throws(()=>payfastConfig({...env,PAYFAST_MODE:'live'}),/disabled/);
 assert.throws(()=>payfastConfig({...env,PAYFAST_MODE:'typo'}));
 assert.throws(()=>payfastConfig({...env,PAYFAST_SANDBOX_PASSPHRASE:''}));
});
test('signed subscription checkout uses sandbox, official route, ZAR decimal and calendar date',()=>{
 const p=Object.fromEntries(checkoutFields(cfg,urls,order,'Professional',89900,Date.parse('2027-01-31T10:00:00Z')));
 assert.equal(p.amount,'899.00');assert.equal(p.recurring_amount,'899.00');assert.equal(p.subscription_type,'1');assert.equal(p.billing_date,'2027-02-28');assert.equal(p.frequency,'3');assert.equal(p.notify_url,env.PAYFAST_NOTIFY_URL);assert.equal(p.signature.length,32);assert.ok(!Object.values(p).includes(cfg.passphrase));
 assert.equal(nextBillingDate(Date.parse('2028-01-31T10:00:00Z')),'2028-02-29');
 assert.throws(()=>checkoutFields(cfg,urls,order,'Professional',499));
 assert.throws(()=>payfastUrls({...env,PAYFAST_NOTIFY_URL:'https://other.test/api/payfast/notify'}));
 assert.throws(()=>payfastUrls({...env,PAYFAST_NOTIFY_URL:'https://example.test/api/payfast/notify?bad=1'}));
});
test('verified callback pipeline calls provider and reconciles sandbox only',async()=>{
 let calls=[];
 const deps={originValid:async(ip,mode)=>{calls.push(['ip',mode]);return ip==='192.0.2.1';},providerValid:async(host,body)=>{calls.push(['provider',host]);assert.ok(body.includes('amount_gross=899.00'));return true;},reconcile:async(args)=>{calls.push(['db',args]);return true;}};
 const r=await verifyNotification(signed(),cfg,'192.0.2.1',deps);
 assert.equal(r.status,200);assert.equal(calls[2][1].p_mode,'sandbox');assert.equal(calls[2][1].p_cents,89900);assert.equal(calls[2][1].p_order,order);
 for(const body of [signed().replace('899.00','1.00'),signed([...fields,['merchant_id',cfg.merchantId]]),signed(fields.filter(([k])=>k!=='token')),signed(fields.filter(([k])=>k!=='pf_payment_id'))]){
  calls=[];assert.equal((await verifyNotification(body,cfg,'192.0.2.1',deps)).status,400);assert.equal(calls.length,0);
 }
 assert.equal((await verifyNotification(signed(),cfg,null,deps)).status,403);
 assert.equal((await verifyNotification(signed(),cfg,'192.0.2.2',deps)).status,403);
 assert.equal((await verifyNotification(signed(),cfg,'192.0.2.1',{...deps,providerValid:async()=>false})).status,400);
 assert.equal((await verifyNotification(signed(),cfg,'192.0.2.1',{...deps,reconcile:async()=>false})).status,409);
 assert.equal((await verifyNotification(signed(),cfg,'192.0.2.1',{...deps,providerValid:async()=>{throw Error('timeout')}})).status,503);
});
test('signed cancellation carries correct sandbox mode and token',()=>{
 const entries=fields.map(([k,v])=>[k,k==='payment_status'?'CANCELLED':v]);const p=parseNotification(signed(entries),cfg);assert.equal(p.args.p_status,'CANCELLED');assert.equal(p.args.p_mode,'sandbox');
});
