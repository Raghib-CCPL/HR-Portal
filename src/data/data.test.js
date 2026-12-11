import test from 'node:test';
import assert from 'node:assert/strict';
import {CLAIMS, EMP, MEMBERS, LIM} from './seed.js';
import * as R from './requests.js';
import {wbHits} from './wellbeing.js';

const base = {mode: 'online', eff: '2026-12-08', files: [], codes: [], deps: [], self: {}, toPlan: '', dir: 'up', amt: '', pol: 'fam'};
const free = EMP.find(e => !R.ENDS.some(r => r.emp === e.id));

test('demo data is stable and within limits', () => {
  assert.equal(CLAIMS.length, 168);
  assert.equal(MEMBERS.length, 184);
  assert.ok(EMP.every(e => Object.entries(e.used).every(([k, v]) => v <= LIM[k][e.plan])));
  assert.equal(R.ENDS.length, 6);
  assert.equal(R.BRQ.length, 1);
  assert.equal(wbHits().length, 2);
});

test('endorsement validation', () => {
  assert.equal(R.enBuild({...base, type: 'pool'}), `${R.ENDS.find(r => r.type === 'pool').id} for the same policy is still open. Update that request instead.`);
  assert.equal(R.enBuild({...base, type: 'pool', pol: 'par'}), 'Enter the amount in PKR.');
  assert.equal(R.enBuild({...base, type: 'plan', emp: free.id}), 'Choose the new plan.');
  assert.equal(R.enBuild({...base, type: 'add', who: 'new', emp: '', self: {eff: '2026-12-08'}}), 'New employee: enter the first name.');
  const self = {first: 'Ali', last: 'K.', gender: 'Male', dob: '1990-01-01', marital: 'Unmarried', idType: 'CNIC', cnic: '1234', empId: '0001', plan: 'A', eff: '2026-12-08'};
  assert.match(R.enBuild({...base, type: 'add', who: 'new', emp: '', self}), /12345-1234567-1/);
  const ok = R.enBuild({...base, type: 'add', who: 'new', emp: '', self: {...self, cnic: '12345-1234567-1'}});
  assert.equal(ok.people[0].name, 'Ali K.');
  assert.equal(ok.newId, '0001');
});

test('a sent request gets an id and joins the list', () => {
  const r = R.sendEnd(R.enBuild({...base, type: 'del', who: 'emp', emp: free.id}));
  assert.equal(R.ENDS[0], r);
  assert.equal(r.st, 'Sent');
  assert.ok(R.premEffect(r) < 0);
  assert.match(R.enBuild({...base, type: 'del', who: 'emp', emp: free.id}), /still open/);
});

test('a record correction lists only what changed', () => {
  const v = {first: 'A', last: 'B', gender: 'Male', dob: '1990-01-01'};
  assert.deepEqual(R.modChanges(v, {...v}), []);
  assert.deepEqual(R.modChanges(v, {...v, last: 'C'}), [{f: 'Name', oldV: 'A B', newV: 'A C'}]);
});
