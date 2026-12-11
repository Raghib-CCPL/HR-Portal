/* The portal's API. Today it answers from the demo data in memory; when the backend is ready, each function becomes a fetch
   to its endpoint and keeps the same Zod check, so the pages do not change. Every answer is checked against its schema. */
import {z} from 'zod';
import * as S from './schema';
import {POL, EMP, MEMBERS, CLAIMS, notifs} from '../data/seed';
import * as R from '../data/requests';
import type {Draft, Opt} from '../data/requests';

const MemberRow = S.Member.extend({e: S.Employee});
/* check the answer, then hand out a new list (so React Query sees a change) of the same records (so the demo can update them in place) */
const answer = <T,>(schema: z.ZodType<T>, list: T[]): Promise<T[]> => { z.array(schema).parse(list); return Promise.resolve([...list]); };
const one = <T,>(schema: z.ZodType<T>, item: T): Promise<T> => { schema.parse(item); return Promise.resolve(item); };
const notify = (t: string, go: string) => { notifs.unshift({t, go, read: false}); };
const endorsement = (id: string) => { const r = R.ENDS.find(x => x.id === id); if (!r) throw new Error(`No endorsement ${id}`); return r; };
const revision = (id: string) => { const r = R.BRQ.find(x => x.id === id); if (!r) throw new Error(`No claim revision ${id}`); return r; };

export const api = {
  policies: () => answer(S.Policy, POL),
  employees: () => answer(S.Employee, EMP),
  members: () => answer(MemberRow, MEMBERS),
  claims: () => answer(S.Claim, CLAIMS),
  endorsements: () => answer(S.Endorsement, R.ENDS),
  revisions: () => answer(S.Revision, R.BRQ),
  notifications: () => answer(S.Notif, notifs),

  sendEndorsement: async (d: Draft) => one(S.Endorsement, R.sendEnd(d)),
  replyEndorsement: async (id: string, reply: string) => one(S.Endorsement, Object.assign(endorsement(id), {reply, st: 'Under review' as const, upd: R.TODAY})),
  withdrawEndorsement: async (id: string) => one(S.Endorsement, Object.assign(endorsement(id), {st: 'Withdrawn' as const, upd: R.TODAY})),
  /* demo only: the insurer's next step on an endorsement */
  insurerStep: async (id: string) => {
    const r = endorsement(id);
    if (r.st === 'Sent') { Object.assign(r, {st: 'Under review', upd: R.TODAY}); notify(`The insurer is reviewing endorsement ${r.id}`, '#/endorsement/' + r.id); }
    else { R.endorse(r); notify(`Endorsement ${r.id} was endorsed by the insurer`, '#/endorsement/' + r.id); }
    return one(S.Endorsement, r);
  },
  sendRevision: async (emp: string, items: {no: string, amt: number}[], opts: Opt[], note: string) => one(S.Revision, R.newBr(emp, items, opts, note, R.TODAY)),
  /* demo only: the insurer's decision on one claim of a revision */
  insurerDecide: async (id: string, no: string, kind: 'docs' | 'reject' | 'approve') => {
    const r = revision(id); R.insDecide(r, no, kind, R.TODAY);
    const st = r.items.find(i => i.no === no)!.st;
    notify(st === 'Approved' ? `The insurer approved claim ${no} on claim revision ${r.id}` : st === 'Documents required' ? `The insurer asked for documents for claim ${no} on claim revision ${r.id}` : `The insurer rejected claim ${no} on claim revision ${r.id}`, '#/benefit/' + r.id);
    return one(S.Revision, r);
  },
  readNotifications: async (which: number | 'all') => { notifs.forEach((n, i) => { if (which === 'all' || which === i) n.read = true; }); return answer(S.Notif, notifs); },
};
