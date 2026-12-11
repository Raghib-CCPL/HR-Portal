import {test, expect} from 'vitest';
import {api} from './client';
import * as S from './schema';
import {CLAIMS} from '../data/seed';

test('every list the API returns passes its schema', async () => {
  expect(await api.claims()).toHaveLength(168);
  expect(await api.employees()).toHaveLength(60);
  expect(await api.members()).toHaveLength(184);
  expect(await api.policies()).toHaveLength(3);
  expect((await api.endorsements()).length).toBeGreaterThan(0);
  expect((await api.notifications()).length).toBeGreaterThan(0);
});

test('a list is a new array of the same records, so React Query sees the change', async () => {
  const a = await api.claims(), b = await api.claims();
  expect(a).not.toBe(b);
  expect(a[0]).toBe(b[0]);
});

test('a record with a wrong shape is refused', () => {
  expect(() => S.Claim.parse({...CLAIMS[0], st: 'Lost'})).toThrow();
  expect(() => S.Employee.parse({id: '12', name: 'X'})).toThrow();
});

test('withdrawing an endorsement changes its status', async () => {
  const open = (await api.endorsements()).find(r => r.st === 'Information needed')!;
  const r = await api.withdrawEndorsement(open.id);
  expect(r.st).toBe('Withdrawn');
  await expect(api.withdrawEndorsement('EN-00-0000')).rejects.toThrow();
});

test('marking notifications read', async () => {
  const list = await api.readNotifications('all');
  expect(list.every(n => n.read)).toBe(true);
});
