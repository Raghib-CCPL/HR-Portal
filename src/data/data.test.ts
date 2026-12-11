import {test, expect} from 'vitest';
import type {Draft, FormState} from './requests';
import type {PolId} from '../api/schema';
import {CLAIMS, EMP, MEMBERS, LIM} from './seed';
import * as R from './requests';
import {wbHits} from './wellbeing';

const base: FormState = {type: 'add', mode: 'online', eff: '2026-12-08', files: [], codes: [], deps: [], self: {}, toPlan: '', dir: 'up', amt: '', pol: 'fam'};
const draft = (x: string | Draft) => { if (typeof x === 'string') throw new Error(x); return x; };
const free = EMP.find(e => !R.ENDS.some(r => r.emp === e.id))!;

test('demo data is stable and within limits', () => {
  expect(CLAIMS.length).toBe(168);
  expect(MEMBERS.length).toBe(184);
  expect(EMP.every(e => (Object.entries(e.used) as [PolId, number][]).every(([k, v]) => v <= LIM[k][e.plan]))).toBe(true);
  expect(R.ENDS.length).toBe(6);
  expect(R.BRQ.length).toBe(1);
  expect(wbHits().length).toBe(2);
});

test('endorsement validation', () => {
  expect(R.enBuild({...base, type: 'pool'})).toBe(`${R.ENDS.find(r => r.type === 'pool')!.id} for the same policy is still open. Update that request instead.`);
  expect(R.enBuild({...base, type: 'pool', pol: 'par'})).toBe('Enter the amount in PKR.');
  expect(R.enBuild({...base, type: 'plan', emp: free.id})).toBe('Choose the new plan.');
  expect(R.enBuild({...base, type: 'add', who: 'new', emp: '', self: {eff: '2026-12-08'}})).toBe('New employee: enter the first name.');
  const self = {first: 'Ali', last: 'K.', gender: 'Male', dob: '1990-01-01', marital: 'Unmarried', idType: 'CNIC', cnic: '1234', empId: '0001', plan: 'A', eff: '2026-12-08'};
  expect(R.enBuild({...base, type: 'add', who: 'new', emp: '', self})).toMatch(/12345-1234567-1/);
  const ok = draft(R.enBuild({...base, type: 'add', who: 'new', emp: '', self: {...self, cnic: '12345-1234567-1'}}));
  expect(ok.people![0].name).toBe('Ali K.');
  expect(ok.newId).toBe('0001');
});

test('a sent request gets an id and joins the list', () => {
  const r = R.sendEnd(draft(R.enBuild({...base, type: 'del', who: 'emp', emp: free.id})));
  expect(R.ENDS[0]).toBe(r);
  expect(r.st).toBe('Sent');
  expect(R.premEffect(r)! < 0).toBe(true);
  expect(R.enBuild({...base, type: 'del', who: 'emp', emp: free.id})).toMatch(/still open/);
});

test('a record correction lists only what changed', () => {
  const v = {first: 'A', last: 'B', gender: 'Male', dob: '1990-01-01'};
  expect(R.modChanges(v, {...v})).toEqual([]);
  expect(R.modChanges(v, {...v, last: 'C'})).toEqual([{f: 'Name', oldV: 'A B', newV: 'A C'}]);
});
