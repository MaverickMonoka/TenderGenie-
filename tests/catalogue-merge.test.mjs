import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeCatalogue} from '../scripts/catalogue-merge.mjs';
const checkedAt='2026-12-15T10:00:00Z';
const notice=id=>({id,title:id,closing:'2027-01-20T09:00:00Z',documents:[]});
const old={checkedAt:'2026-12-14T10:00:00Z',lastNewRecordsAt:'2026-12-14T10:00:00Z',opportunities:[notice('a')]};
test('duplicate retrieval does not falsely advance new-record freshness',()=>{
 const {snapshot,newRecords}=mergeCatalogue(old,[notice('a')],new Set(),[],checkedAt);
 assert.equal(newRecords,0);assert.equal(snapshot.lastNewRecordsAt,old.lastNewRecordsAt);assert.equal(snapshot.checkedAt,checkedAt);
});
test('genuine new open notice advances freshness; cancelled and invalid notices do not',()=>{
 const {snapshot,newRecords}=mergeCatalogue(old,[notice('b'),notice('c'),{...notice('d'),closing:'2026-12-01T09:00:00Z'},{...notice('e'),documents:[{url:'http://example.com'}]}],new Set(['a','c']),[],checkedAt);
 assert.equal(newRecords,1);assert.equal(snapshot.lastNewRecordsAt,checkedAt);assert.deepEqual(snapshot.opportunities.map(o=>o.id),['b']);
});
test('a failed or empty source refresh cannot extend last-seen time of retained notices',()=>{
 const {snapshot}=mergeCatalogue(old,[notice('b')],new Set(),[],checkedAt);
 assert.equal(snapshot.opportunities.find(o=>o.id==='a').lastSeenAt,old.checkedAt);
 assert.equal(snapshot.opportunities.find(o=>o.id==='b').lastSeenAt,checkedAt);
});
