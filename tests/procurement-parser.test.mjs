import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProcurementPage} from '../lib/procurement-parser.ts';
import {closingDate} from '../lib/procurement-date.ts';
const src={name:'Test municipality',url:'https://example.gov.za/tenders'};
const now=Date.parse('2026-12-20T00:00Z');
test('table extraction retains requirements, region, date and official file URL',()=>{
 const html='<title>Tenders</title><table><tr><th>Bid number</th><th>Description</th><th>Closing date</th><th>Status</th><th>Province</th><th>Requirements</th><th>Document</th></tr><tr><td>RFQ 1</td><td>Supply stationery</td><td>12 January 2027 11:00</td><td>Open</td><td>Limpopo</td><td>Minimum experience 3 years</td><td><a href="/files/rfq.pdf">RFQ</a></td></tr><tr><td>RFQ 2</td><td>Supply laptops</td><td>12 January 2027 11:00</td><td>Cancelled</td><td>Limpopo</td><td></td><td></td></tr></table>';
 const d=parseProcurementPage(html,src,closingDate,now);assert.equal(d.status,'parsed');assert.equal(d.opportunities.length,1);const o=d.opportunities[0];
 assert.equal(o.province,'Limpopo');assert.equal(o.closing,'2027-01-12T09:00:00.000Z');assert.match(o.requirementsText,/Minimum experience/);assert.equal(o.documents[0].url,'https://example.gov.za/files/rfq.pdf');
});
test('labelled card discovery excludes unlabelled links, closed and undated notices',()=>{
 const card=(status,date='12 January 2027 11:00')=>'<article><p>Tender number: ABC1</p><p>Description: Road rehabilitation</p><p>Closing date: '+date+'</p><p>Status: '+status+'</p><p>CIDB 5CE</p><a href="/bid.pdf">Bid</a></article>';
 const html=card('Open')+card('Cancelled').replace('ABC1','ABC2')+card('Open','Not provided').replace('ABC1','ABC3')+'<a href="/old.pdf">Tender</a>';
 const d=parseProcurementPage(html,src,closingDate,now);assert.equal(d.opportunities.length,1);assert.match(d.opportunities[0].requirementsText,/CIDB 5CE/);
 assert.equal(parseProcurementPage('<a href="/old.pdf">Tender</a>',src,closingDate,now).status,'unsupported_layout');
});

test('closure evidence removes a retained reference without a deadline, even after an open duplicate',()=>{
 const row=(status,date)=>'<tr><td>RFQ 1</td><td>Supply stationery</td><td>'+date+'</td><td>'+status+'</td></tr>';
 const html='<table><tr><th>Bid number</th><th>Description</th><th>Closing date</th><th>Status</th></tr>'+row('Open','12 January 2027 11:00')+row('Cancelled','')+row('Open','12 January 2027 11:00')+'</table>';
 const d=parseProcurementPage(html,src,closingDate,now);
 assert.equal(d.opportunities.length,0); assert.deepEqual(d.removedIds,['Test municipality:RFQ 1']);
 const card='<article><p>Tender number: RFQ 2</p><p>Status: Withdrawn</p></article>';
 assert.deepEqual(parseProcurementPage(card,src,closingDate,now).removedIds,['Test municipality:RFQ 2']);
});
test('extracts dates and times from separate labelled table columns, without inventing a closing time',()=>{
 const html='<title>Advertised tenders</title><table><tr><th>Bid number</th><th>Description</th><th>Closing date</th><th>Closing time</th></tr><tr><td>RFQ 1</td><td>Supply stationery</td><td>12 January 2027</td><td>11:00</td></tr><tr><td>RFQ 2</td><td>Supply laptops</td><td>12 January 2027</td><td></td></tr></table>';
 const d=parseProcurementPage(html,src,closingDate,now);assert.equal(d.opportunities.length,1);assert.equal(d.opportunities[0].closing,'2027-01-12T09:00:00.000Z');
});
