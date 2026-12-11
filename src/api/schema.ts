/* The shapes the API returns, checked with Zod at the boundary. The page types come from these schemas. */
import {z} from 'zod';

export const PolId = z.enum(['fam', 'par', 'opd']);
export const Plan = z.enum(['A', 'B', 'C']);
export const Rel = z.enum(['Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother']);
export const Gender = z.enum(['Male', 'Female', 'Prefer not to say']);

export const Policy = z.object({id: PolId, name: z.string(), short: z.string(), no: z.string(), prem: z.number()});

export const Member = z.object({
  name: z.string(), rel: Rel, age: z.number().int(), pols: z.array(PolId),
  code: z.string(), card: z.string(), gender: Gender, dob: z.date(), cnic: z.string(),
  info: z.record(z.string(), z.string()).optional(),
});

export const Employee = z.object({
  id: z.string().regex(/^\d{4}$/), name: z.string(), plan: Plan, from: z.string(), desig: z.string(),
  members: z.array(Member), used: z.record(PolId, z.number()),
});

export const ClaimStatus = z.enum(['Paid', 'Approved', 'Processing', 'Documents pending', 'Intimated', 'Rejected']);
export const Claim = z.object({
  no: z.string(), m: z.number().int(), day: z.number().int(), date: z.string(),
  name: z.string(), emp: z.string(), patient: z.string(), code: z.string(), rel: Rel, age: z.number(),
  pol: PolId, care: z.string(), hosp: z.string(), type: z.enum(['Pre-auth', 'Reimbursement']),
  billed: z.number(), appr: z.number(), paid: z.number(), st: ClaimStatus, reason: z.string(),
  over: z.number(), doc: z.string(), fund: z.enum(['limit', 'pool', '']),
  wb: z.object({g: z.string(), code: z.string(), name: z.string()}).optional(),
});

export const Notif = z.object({t: z.string(), c: z.string().optional(), go: z.string().optional(), read: z.boolean()});

export const EnStatus = z.enum(['Sent', 'Under review', 'Information needed', 'Endorsed', 'Rejected', 'Withdrawn']);
export const EnType = z.enum(['add', 'del', 'mod', 'plan', 'pool']);
export const EnPerson = z.object({
  name: z.string(), rel: z.string(), gender: z.string().optional(), cnic: z.string(), dob: z.string(),
  desig: z.string().optional(), card: z.string().optional(), eff: z.string().optional(), idType: z.string().optional(),
  marital: z.string().optional(), email: z.string().optional(), cell: z.string().optional(),
});
export const EnChange = z.object({k: z.string().optional(), f: z.string(), oldV: z.string(), newV: z.string()});
export const Endorsement = z.object({
  id: z.string(), type: EnType, mode: z.enum(['online', 'form']), eff: z.date(),
  sent: z.date(), upd: z.date(), st: EnStatus,
  emp: z.string().optional(), newId: z.string().optional(), plan: Plan.optional(), pol: PolId.optional(),
  people: z.array(EnPerson).optional(), codes: z.array(z.string()).optional(), code: z.string().optional(),
  who: z.string().optional(), changes: z.array(EnChange).optional(), oldPlan: Plan.optional(), newPlan: Plan.optional(),
  poolAmt: z.number().optional(), files: z.array(z.object({name: z.string(), size: z.number()})).optional(),
  reason: z.string().optional(), ask: z.string().optional(), reply: z.string().optional(), endNo: z.string().optional(),
});

export const RevItemStatus = z.enum(['Sent to insurer', 'Documents required', 'Approved', 'Rejected']);
export const RevItem = z.object({
  no: z.string(), amt: z.number(), st: RevItemStatus, appr: z.number(), src: z.enum(['other', 'pool', 'exg', '']),
  ben: z.string(), docs: z.string(), reason: z.string(), at: z.date().nullable(),
});
export const Revision = z.object({
  id: z.string(), emp: z.string(), items: z.array(RevItem), opts: z.array(z.enum(['other', 'pool', 'exg'])), note: z.string(),
  st: z.enum(['Sent to insurer', 'Documents required', 'Approved', 'Rejected', 'Decided']), created: z.date(), upd: z.date(),
  email: z.object({to: z.string(), cc: z.string(), subject: z.string(), body: z.string()}),
});

export type PolId = z.infer<typeof PolId>;
export type Plan = z.infer<typeof Plan>;
export type Rel = z.infer<typeof Rel>;
export type Policy = z.infer<typeof Policy>;
export type Member = z.infer<typeof Member>;
export type Employee = z.infer<typeof Employee>;
export type Claim = z.infer<typeof Claim>;
export type ClaimStatus = z.infer<typeof ClaimStatus>;
export type Notif = z.infer<typeof Notif>;
export type Endorsement = z.infer<typeof Endorsement>;
export type EnType = z.infer<typeof EnType>;
export type EnPerson = z.infer<typeof EnPerson>;
export type Revision = z.infer<typeof Revision>;
export type RevItem = z.infer<typeof RevItem>;
/* a member with their employee, as the lists show them */
export type MemberRow = Member & {e: Employee};
