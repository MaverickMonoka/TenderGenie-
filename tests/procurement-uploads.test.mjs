import test from 'node:test';
import assert from 'node:assert/strict';
import {procurementUploads} from '../lib/procurement-uploads.ts';
test('finds uploaded documents outside tables and resolves redirected page relative links',()=>{
 const rows=procurementUploads('<div><a href="../files/RFQ.pdf">RFQ document</a><a href=../files/BOQ.xlsx>BOQ</a><a href="../files/RFQ.pdf#page=2">duplicate</a></div>','https://example.gov.za/tenders/current/','Department');
 assert.equal(rows.length,2);assert.equal(rows[0].url,'https://example.gov.za/tenders/files/RFQ.pdf');assert.equal(rows[1].source,'Department');
});
test('excludes unsafe and clearly cancelled or awarded links; no invented deadlines',()=>{
 const rows=procurementUploads('<a href="javascript:alert(1)">RFQ</a><a href="http://example.gov.za/a.pdf">Tender</a><a href="award-notice.pdf">Award notice</a><a href="tender.pdf">Tender</a>','https://example.gov.za/','Department');
 assert.equal(rows.length,1);assert.equal(rows[0].url,'https://example.gov.za/tender.pdf');assert.equal('closing' in rows[0],false);
});
