/* Endorsements and claim revisions. Demo only: requests live in memory and reset on reload. */
import type {Claim, Employee, EnPerson, EnType, Endorsement, Member, Plan, PolId, RevItem, Revision} from '../api/schema';
import {POL, LIM, DET, CLAIMS, EMP, MEMBERS, notifs, benefits, poolOf, sum, fmt, pk, polName} from './seed';
/* a request being built in the form: an endorsement before it is sent */
export type Draft = Omit<Endorsement, 'id' | 'sent' | 'upd' | 'st'> & Partial<Pick<Endorsement, 'id' | 'sent' | 'upd' | 'st'>>;
/* what the endorsement form holds while HR fills it in */
export type FormState = {
  type: EnType, mode: 'online' | 'form', eff: string, pol: PolId, emp?: string, files: {name: string, size: number}[],
  who?: string, codes: string[], code?: string, toPlan: string, dir: 'up' | 'down', amt: string,
  self: Record<string, string>, deps: Record<string, string>[], v?: Record<string, string>, original?: Record<string, string>,
};
export const MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const TODAY = new Date(2026, 11, 8), YEAR_END = new Date(2027, 2, 31);
export const dd = (d: number, m: number) => new Date(2026, m, d);
export const fD = (d?: Date | null) => d ? `${d.getDate()} ${MS[d.getMonth()]} ${d.getFullYear()}` : '';
export const daysOpen = (d: Date) => Math.max(0, Math.round((+TODAY - +d) / 864e5));
export const empOf = (id: string) => EMP.find(e => e.id === id)!;
export const memOf = (e: Employee, code: string) => e.members.find(x => x.code === code)!;
export const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const polsFor = (rel: string): PolId[] => ['Father','Mother'].includes(rel) ? ['par'] : ['fam','opd'];
export const KIDS_REL = ['Son','Daughter'];
export const signed = (n: number | null | undefined) => n == null ? 'Insurer will quote' : n === 0 ? 'None' : (n > 0 ? '+ ' : '− ') + fmt(Math.abs(n));
/* ----- endorsements ----- */
export const EN_TYPES: Record<EnType, string> = {add:'Member addition', del:'Member deletion', mod:'Member modification', plan:'Change member plan', pool:'Change in corporate pool'};
export const EN_ST: Record<string, string> = {'Sent':'moving', 'Under review':'moving', 'Information needed':'waiting', 'Endorsed':'done', 'Rejected':'stopped', 'Withdrawn':''};
export const EN_OPEN: string[] = ['Sent','Under review','Information needed'];
export const POLICY_LEVEL: string[] = ['pool'];
export const PLAN_F: Record<Plan, number> = {A:.8, B:1, C:1.3};
export const perLife = (pol: PolId) => POL.find(p => p.id === pol)!.prem / Math.max(1, MEMBERS.filter(x => x.pols.includes(pol)).length);
export const rest = (d: Date) => Math.max(0, Math.min(1, (+YEAR_END - +d) / (365 * 864e5)));
export const r100 = (n: number) => Math.round(n / 100) * 100;
/* estimated premium for the rest of the policy year: + extra premium, − refund, null when the insurer has to quote */
export function premEffect(r: Draft): number | null {
  if (r.mode === 'form') return null;
  const k = rest(r.eff), e = r.emp ? empOf(r.emp) : null, plan = (r.plan || (e && e.plan)) as Plan;
  const lives = (people: {rel: string, pols?: PolId[]}[], pl: Plan, f = 1) => people.reduce((s, x) => s + (x.pols || polsFor(x.rel)).reduce((t, pol) => t + perLife(pol) * PLAN_F[pl] * f, 0), 0);
  if (r.type === 'add') return r100(lives(r.people!, plan) * k);
  if (r.type === 'del') return -r100(lives(r.codes!.map(c => memOf(e!, c)), e!.plan) * k);
  if (r.type === 'plan') return r100(e!.members.reduce((s, x) => s + x.pols.reduce((t, pol) => t + perLife(pol) * (PLAN_F[r.newPlan!] - PLAN_F[r.oldPlan!]), 0), 0) * k);
  if (r.type === 'pool') return r.poolAmt ?? null;
  if (r.type === 'mod') return 0;
  return null;
}
export const enWho = (r: Draft) => POLICY_LEVEL.includes(r.type) ? polName(r.pol!) : r.emp ? `${empOf(r.emp).name} · ${r.emp}` : r.newId ? `New employee ${r.newId}` : 'New employees, listed in the form';
export const enCount = (r: Draft) => r.mode === 'form' ? null : r.type === 'add' ? r.people!.length : r.type === 'del' ? r.codes!.length : r.type === 'plan' ? empOf(r.emp!).members.length : POLICY_LEVEL.includes(r.type) ? MEMBERS.filter(x => x.pols.includes(r.pol!)).length : 1;
export const enSummary = (r: Draft): string => {
  const e = r.emp ? empOf(r.emp) : null, m = r.code && e ? memOf(e, r.code) : null;
  if (r.mode === 'form') return `Completed form: ${r.files!.map(f => f.name).join(', ')}`;
  return ({add: () => r.people!.map(x => `${x.name} (${x.rel.toLowerCase()})`).join(', '),
    del: () => r.codes!.length === e!.members.length ? 'Employee and whole family' : r.codes!.map(c => `${memOf(e!, c).name} (${memOf(e!, c).rel.toLowerCase()})`).join(', '),
    plan: () => `Plan ${r.oldPlan} to plan ${r.newPlan}, whole family`,
    mod: () => r.changes!.length === 1 ? `${m!.name}: ${r.changes![0].f.toLowerCase()} to "${/identity|cnic/i.test(r.changes![0].f) ? maskC(r.changes![0].newV) : r.changes![0].newV}"` : `${m!.name}: ${r.changes!.map(c => c.f.toLowerCase()).join(', ')}`,
    pool: () => `${r.poolAmt! > 0 ? 'Top up' : 'Reduce'} by ${pk(Math.abs(r.poolAmt!))}`} as Record<EnType, () => string>)[r.type]();
};
export const withSpouse = EMP.filter(e => e.members.some(x => x.rel === 'Spouse'));
export const withKids = EMP.filter(e => e.members.length >= 3);
export const eMod = withSpouse[6] || EMP[6], eNew = withSpouse[2] || EMP[2];
export const ENDS: Endorsement[] = ([
  {id:'EN-26-0153', type:'del', emp:withKids[1].id, codes:withKids[1].members.map(x => x.code), who:'emp', reason:'Left the company', eff:dd(30, 10), sent:dd(1, 11), upd:dd(5, 11), st:'Information needed',
    ask:'Please confirm the last working day. The date given is after the final salary date in our records.'},
  {id:'EN-26-0151', type:'add', emp:'', newId:'0987', plan:'B', people:[{name:'Shahid R.', rel:'Self', gender:'Male', cnic:'42201-5523817-3', dob:'1994-03-12', desig:'Assistant Manager'}, {name:'Mariam S.', rel:'Spouse', gender:'Female', cnic:'42201-8834120-6', dob:'1996-08-02'}], reason:'New joiner', eff:dd(1, 11), sent:dd(2, 11), upd:dd(4, 11), st:'Under review'},
  {id:'EN-26-0150', type:'pool', pol:'fam', poolAmt:500000, reason:'The pool is heavily used by November; topping up for the winter months', eff:dd(1, 11), sent:dd(29, 10), upd:dd(3, 11), st:'Under review'},
  {id:'EN-26-0148', type:'add', emp:eNew.id, people:[{name:'Hania ' + eNew.name.split(' ')[0][0] + '.', rel:'Daughter', gender:'Female', cnic:'', dob:'2026-11-02', card:'HC-55' + eNew.id + String(eNew.members.length + 1).padStart(2, '0')}], reason:'Newborn', eff:dd(2, 10), sent:dd(18, 10), upd:dd(25, 10), st:'Endorsed', endNo:'END-FH-0412'},
  {id:'EN-26-0144', type:'mod', emp:eMod.id, code:eMod.members[0].code, who:'emp', changes:[{f:'Name', oldV:eMod.members[0].name, newV:eMod.members[0].name.replace('.', 'aqvi')}], reason:'Spelling on the health card is wrong', eff:dd(5, 10), sent:dd(5, 10), upd:dd(9, 10), st:'Endorsed', endNo:'END-FH-0398'},
  {id:'EN-26-0137', type:'del', mode:'form', emp:withKids[3].id, files:[{name:'Annexure-C-Deletions-Oct.xlsx', size:18432}], reason:'Daughter over the age limit', eff:dd(30, 9), sent:dd(2, 9), upd:dd(8, 9), st:'Endorsed', endNo:'END-FH-0387'}] as Partial<Endorsement>[]).map(r => ({...r, mode: r.mode || 'online'}) as Endorsement);
let enSeq = 156;

/* ----- claim revisions: a claim was rejected or cut because a benefit limit ran out. The employee asks HR, HR forwards the claims
   to the insurer (portal and email, one click) with the options HR agrees to, and the insurer decides each claim. ----- */
export const CL_ST: Record<string, string> = {'Sent to insurer':'moving', 'Documents required':'waiting', 'Approved':'done', 'Rejected':'stopped'};
export const BR_ST: Record<string, string> = {'Sent to insurer':'moving', 'Documents required':'waiting', 'Approved':'done', 'Rejected':'stopped', 'Decided':'done'};
export const BR_OPEN: string[] = ['Sent to insurer','Documents required'];
export type Opt = 'other' | 'pool' | 'exg';
export const OPTS: Record<string, string> = {other:'Other benefit within the policy', pool:'Corporate pool', exg:'Ex-gratia'};
export const INS_EMAIL = 'claims@sample-insurer.example', HR_EMAIL = 'hr@acmetextiles.example', HR_NAME = 'Sara Malik';
export const OVER = CLAIMS.filter(c => c.over > 0);
export const claimOf = (no: string) => CLAIMS.find(c => c.no === no)!;
export const patientOf = (c: Claim) => empOf(c.emp).members.find(x => x.code === c.code);
export const limitWhy = (c: Claim) => `the ${polName(c.pol).toLowerCase()} limit was used up${c.st === 'Rejected' ? ', so the claim was rejected' : ', so the claim was only partly paid'}`;
export const num = (s: string | number) => parseInt(String(s).replace(/,/g, '')) || 0;
/* benefits within a policy that have their own limit (not the main limit, not per-day room or ICU) */
export const otherBenefits = (pol: PolId, plan: Plan) => benefits(pol, plan).filter(b => /^\d/.test(b[2]) && b[1] !== 'Per day' && !['Hospitalisation','Doctor visits'].includes(b[0])).map(b => ({n: b[0], lim: b[2], basis: b[1].toLowerCase()}));
export const reqPols = (r: Revision) => [...new Set(r.items.map(i => claimOf(i.no).pol))];
export const famLimits = (e: Employee) => (Object.keys(LIM) as PolId[]).filter(k => e.members.some(x => x.pols.includes(k))).map(k => ({k, n: polName(k), lim: LIM[k][e.plan], used: e.used[k], left: Math.max(0, LIM[k][e.plan] - e.used[k])}));
export const BRQ: Revision[] = [];
export let brSeq = 201;
/* every claim HR sent for revision, with its request */
export const brItems = () => BRQ.flatMap(r => r.items.map(i => ({...i, r, c: claimOf(i.no)})));
export const brOf = (no: string) => BRQ.find(r => r.items.some(i => i.no === no));
export const brFree = (c: Claim) => c.over > 0 && !BRQ.some(r => r.items.some(i => i.no === c.no && i.st !== 'Rejected'));
export const brTotal = (r: Revision, k: 'amt' | 'appr' = 'amt') => r.items.reduce((s, i) => s + i[k], 0);
/* what claim revisions paid: from a benefit within the policy (counts against that benefit), the corporate pool or ex-gratia */
export const revApproved = (e: Employee) => brItems().filter(x => x.r.emp === e.id && x.st === 'Approved');
export const benefitUsed = (e: Employee, pol: PolId, n: string) => revApproved(e).filter(x => x.src === 'other' && x.c.pol === pol && x.ben === n).reduce((s, x) => s + x.appr, 0);
export const poolCommitted = (pol: PolId) => brItems().filter(x => x.st === 'Approved' && x.src === 'pool' && x.c.pol === pol).reduce((s, x) => s + x.appr, 0);
export const poolBal = (pol: PolId) => DET[pol].pool ? Math.max(0, DET[pol].pool - sum(poolOf(pol), 'appr') - poolCommitted(pol)) : 0;
/* person page: what claim revisions paid, per benefit, pool and ex-gratia */
export function revUseRows(e: Employee) {
  const A = revApproved(e), out: [string, string, number | string, number, number | string][] = [];
  [...new Set(A.filter(x => x.src === 'other').map(x => x.c.pol + '|' + x.ben))].forEach(k => { const [p, n] = k.split('|') as [PolId, string], lim = num(otherBenefits(p, e.plan).find(b => b.n === n)!.lim), u = benefitUsed(e, p, n);
    out.push([n + ' benefit', POL.find(x => x.id === p)!.short, lim, u, Math.max(0, lim - u)]); });
  [...new Set(A.filter(x => x.src === 'pool').map(x => x.c.pol))].forEach(p => out.push(['Corporate pool', POL.find(x => x.id === p)!.short, 'Company pool', A.filter(x => x.src === 'pool' && x.c.pol === p).reduce((s, x) => s + x.appr, 0), '']));
  const g = A.filter(x => x.src === 'exg'); if (g.length) out.push(['Ex-gratia', 'Outside the policy', 'No limit used', g.reduce((s, x) => s + x.appr, 0), '']);
  return out;
}
export function brSync(r: Revision) {
  const s = r.items.map(i => i.st);
  r.st = s.includes('Documents required') ? 'Documents required' : s.includes('Sent to insurer') ? 'Sent to insurer' : s.every(x => x === 'Approved') ? 'Approved' : s.every(x => x === 'Rejected') ? 'Rejected' : 'Decided';
}
export const srcLabel = (i: RevItem) => i.src === 'other' ? `${i.ben} benefit, ${POL.find(p => p.id === claimOf(i.no).pol)!.short} policy` : OPTS[i.src];

/* the email sent once, when HR forwards the request; the portal cannot send real email, so it shows what would go */
export function crEmail(r: Omit<Revision, 'email'>) {
  const e = empOf(r.emp);
  const lines = r.items.map((i, n) => { const c = claimOf(i.no), m = patientOf(c);
    return `${n + 1}. Claim ${c.no}: ${c.patient} (${c.rel}), health card ${m ? m.card : ''}, ${c.hosp}, received ${c.date} 2026, ${polName(c.pol)}. Billed PKR ${fmt(c.billed)}, approved PKR ${fmt(c.appr)}, not covered because the limit was used up PKR ${fmt(c.over)}. Requested PKR ${fmt(i.amt)}.`; });
  const body = [`Dear Claims Team,`, ``, `Acme Textiles Ltd asks you to revise the claims below. The family's benefit limit was used up, and the employee has asked us to have them paid another way.`, ``,
    `Request no.: ${r.id}`, `Employee: ${e.name}, employee ID ${e.id}, ${e.desig}, plan ${e.plan}`, ``, ...lines, ``,
    `Total requested: PKR ${fmt(r.items.reduce((s, i) => s + i.amt, 0))}`, `Options we agree to: ${r.opts.map(k => OPTS[k]).join('; ')}`, `Please decide each claim and, where you approve it, pay it from one of these options.`, `Note from HR: ${r.note || 'None'}`, ``,
    `Your decisions will show in the CrescentCare portal.`, ``, HR_NAME, `HR Department, Acme Textiles Ltd`];
  return {to: INS_EMAIL, cc: HR_EMAIL, subject: `Claim revision request ${r.id} · ${e.name} (${e.id}) · ${r.items.length} ${r.items.length === 1 ? 'claim' : 'claims'}`, body: body.join('\n')};
}
export function newBr(emp: string, items: {no: string, amt: number}[], opts: Opt[], note: string, at: Date) {
  const r: Revision = {id:'CR-26-0' + brSeq++, emp, items: items.map(i => ({no:i.no, amt:i.amt, st:'Sent to insurer', appr:0, src:'', ben:'', docs:'', reason:'', at:null})), opts, note, st:'Sent to insurer', created:at, upd:at, email: {to: '', cc: '', subject: '', body: ''}};
  r.email = crEmail(r); BRQ.unshift(r); return r;
}
/* demo of the insurer's decision on one claim. On approval it pays from an option HR agreed to that has room for the amount:
   another benefit within the policy (most room left), then the corporate pool, then ex-gratia. */
export function insDecide(r: Revision, no: string, kind: 'docs' | 'reject' | 'approve', at: Date) {
  const i = r.items.find(x => x.no === no)!, c = claimOf(no), e = empOf(r.emp);
  if (kind === 'docs') Object.assign(i, {st:'Documents required', docs:'Itemised final bill and discharge summary'});
  if (kind === 'reject') Object.assign(i, {st:'Rejected', reason:'The other benefits do not apply to this treatment, and ex-gratia was not approved'});
  if (kind === 'approve') {
    const ob = r.opts.includes('other') && otherBenefits(c.pol, e.plan).map(b => ({...b, room: num(b.lim) - benefitUsed(e, c.pol, b.n)})).filter(b => b.room >= i.amt).sort((a, b) => b.room - a.room)[0];
    const pick = ob ? {src:'other' as const, ben: ob.n} : r.opts.includes('pool') && poolBal(c.pol) >= i.amt ? {src:'pool' as const, ben:''} : r.opts.includes('exg') ? {src:'exg' as const, ben:''} : null;
    if (pick) Object.assign(i, pick, {st:'Approved', appr: i.amt, docs:''});
    else Object.assign(i, {st:'Rejected', reason:'None of the options you agreed to has room for this amount'});
  }
  i.at = at; r.upd = at; brSync(r);
}
/* seed: one request where the insurer asked for documents; the other limit-exhausted claims are left free to try */
(() => {
  const c = OVER.find(x => x.pol === 'opd') || OVER[OVER.length - 1]; if (!c) return;
  const r = newBr(c.emp, [{no:c.no, amt:c.over}], ['other','pool','exg'], 'The out patient limit ran out. The employee asks to use another benefit for the rest.', new Date(+TODAY - 4 * 864e5));
  insDecide(r, c.no, 'docs', new Date(+TODAY - 2 * 864e5));
})();

/* seed notifications for the new requests */
(() => {
  const w = BRQ.find(r => r.st === 'Documents required'), i = ENDS.find(r => r.st === 'Information needed');
  if (i) notifs.unshift({t:`The insurer needs information on endorsement ${i.id}`, go:'#/endorsement/' + i.id, read:false});
  if (w) notifs.unshift({t:`The insurer asked for documents on claim revision ${w.id}`, go:'#/benefit/' + w.id, read:false});
})();
export const itemDecision = (i: RevItem) => i.st === 'Approved' ? `PKR ${fmt(i.appr)} from ${srcLabel(i)}` : i.st === 'Documents required' ? `Send: ${i.docs.toLowerCase()}` : i.st === 'Rejected' ? i.reason : 'Waiting for the insurer';
export const RELS: string[] = ['Self','Spouse','Son','Daughter','Father','Mother'];
export const ageOf = (d: Date) => { let a = TODAY.getFullYear() - d.getFullYear(); if (TODAY < new Date(TODAY.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
export const dmy = (d?: Date | null) => d ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : '';
export const isoDate = (v: string) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
export const maskC = (c?: string) => c ? c.slice(0, 6) + '•••••••' + c.slice(-2) : '';
export const coverPeriod = (d: Date) => `${fD(d)} to ${fD(YEAR_END)}`;
export const CNIC_RE = /^\d{5}-\d{7}-\d$/;
export const FORM_NAME: Record<EnType, string> = {add:'Annexure A - Addition', del:'Annexure C - Deletions', mod:'Member modification', plan:'Endorsement - Plan Change', pool:'Change in corporate pool'};
export const FORM_COLS: Record<EnType, string[]> = {
  add: ['S. No.','Health Card ID','Member Name','Designation','CNIC Number','Relation','Gender','Plan','Dob DD/MM/YYYY','Age','Effective Date'],
  del: ['S. No.','Health Card ID','Member Name','Designation','CNIC Number','Relation','Gender','Plan','Dob DD/MM/YYYY','Age','Effective Date'],
  plan: ['S. No.','Health Card ID','Member Name','Designation','CNIC#','Relation','From Plan','To Plan','Dob DD/MM/YYYY','Age','Effective Date','Covered Period'],
  mod: ['S. No.','Health Card ID','Member Name','Relation','What to correct','Now','Change to','Effective Date'],
  pool: ['Policy','Policy number','Top up or reduce','Amount PKR','Effective Date']};
export function formRows(r: Draft): (string | number)[][] {
  const e = r.emp ? empOf(r.emp) : null, m = r.code && e ? memOf(e, r.code) : null, eff = dmy(r.eff), pol = r.pol ? POL.find(p => p.id === r.pol) : undefined;
  return ({
    add: () => r.people!.map((x, i) => { const d = isoDate(x.dob); return [i + 1, x.card || 'Issued after endorsement', x.name, x.desig || '', x.cnic || '', x.rel, x.gender || '', r.plan || e!.plan, dmy(d), ageOf(d), x.eff ? dmy(isoDate(x.eff)) : eff]; }),
    del: () => r.codes!.map(c => memOf(e!, c)).map((x, i) => [i + 1, x.card, x.name, x.rel === 'Self' ? e!.desig : '', x.cnic, x.rel, x.gender, e!.plan, dmy(x.dob), x.age, eff]),
    plan: () => e!.members.map((x, i) => [i + 1, x.card, x.name, x.rel === 'Self' ? e!.desig : '', x.cnic, x.rel, r.oldPlan!, r.newPlan!, dmy(x.dob), x.age, eff, coverPeriod(r.eff)]),
    mod: () => r.changes!.map((c, i) => [i + 1, m!.card, m!.name, m!.rel, c.f, c.oldV, c.newV, eff]),
    pool: () => [[pol!.name, pol!.no, r.poolAmt! > 0 ? 'Top up' : 'Reduce', Math.abs(r.poolAmt!), eff]]} as Record<EnType, () => (string | number)[][]>)[r.type]();
}
/* a blank form to fill in offline, with what the portal already knows filled in */
export function templateRows(type: EnType, empId?: string, polId?: PolId): (string | number)[][] {
  const e = empId ? empOf(empId) : null, pol = polId ? POL.find(p => p.id === polId)! : null, blank = (n: number) => Array(n).fill('');
  if (type === 'add') return Array.from({length:10}, (_, i) => [i + 1, '', '', '', '', '', '', e ? e.plan : '', '', '', '']);
  if (type === 'del') return e!.members.map((x, i) => [i + 1, x.card, x.name, x.rel === 'Self' ? e!.desig : '', x.cnic, x.rel, x.gender, e!.plan, dmy(x.dob), x.age, '']);
  if (type === 'plan') return e!.members.map((x, i) => [i + 1, x.card, x.name, x.rel === 'Self' ? e!.desig : '', x.cnic, x.rel, e!.plan, '', dmy(x.dob), x.age, '', '']);
  if (type === 'mod') return e!.members.map((x, i) => [i + 1, x.card, x.name, x.rel, '', '', '', '']);
  return [[pol!.name, pol!.no, ...blank(FORM_COLS[type].length - 2)]];
}
export const shortPols = (list: PolId[]) => list.map(k => POL.find(p => p.id === k)!.short).join(', ');
export const FILE_OK = /\.(pdf|xlsx|xls|csv|jpe?g|png)$/i, FILE_MAX = 10 * 1024 * 1024;
export const fSize = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
export const dupOf = (r: Draft) => { const d = ENDS.find(x => EN_OPEN.includes(x.st) && x.type === r.type && (POLICY_LEVEL.includes(r.type) ? x.pol === r.pol : !!r.emp && x.emp === r.emp));
  return d ? `${d.id} for the same ${POLICY_LEVEL.includes(r.type) ? 'policy' : 'employee'} is still open. Update that request instead.` : ''; };

/* online mode */
export function relOptions(e: Employee | null, taken: string[]) {
  const have: string[] = [...(e ? e.members.map(x => x.rel) : []), ...taken], n = (r: string) => have.filter(x => x === r).length;
  return RELS.filter(r => r === 'Self' ? !e && !n('Self') : r === 'Spouse' ? !n('Spouse') : KIDS_REL.includes(r) ? n('Son') + n('Daughter') < 4 : !n(r));
}
export const ID_TYPES = ['CNIC','NICOP','B-Form','Passport','Iqama','National ID','Employee Card','Other'], ID_FMT = ['CNIC','NICOP','B-Form'];
export const GENDERS = ['Male','Female','Prefer not to say'], MARITAL = ['Married','Unmarried'];
export const memInfo = (e: Employee, m: Member): Record<string, string> => { const i: Record<string, string> = m.info || {}, self = m.rel === 'Self', sp = m.name.indexOf(' ');
  return {first: i.first ?? (sp > 0 ? m.name.slice(0, sp) : m.name), last: i.last ?? (sp > 0 ? m.name.slice(sp + 1) : ''), rel: m.rel, gender: m.gender, dob: isoD(m.dob),
    idType: i.idType ?? (m.cnic ? (KIDS_REL.includes(m.rel) ? 'B-Form' : 'CNIC') : ''), idNo: m.cnic || '',
    ...(self ? {marital: i.marital || '', email: i.email || '', cell: i.cell || '', desig: e.desig || '', dept: i.dept || '', addr1: i.addr1 || '', addr2: i.addr2 || ''} : {})}; };
export const MOD_LABEL: Record<string, string> = {first:'First name', last:'Last name', rel:'Relation', gender:'Gender', dob:'Date of birth', marital:'Marital status', idType:'Identity type', idNo:'Identity number', email:'Email', cell:'Cell no', desig:'Designation', dept:'Department', addr1:'Address line 1', addr2:'Address line 2'};

/* ----- building and sending an endorsement from the form's state ----- */
export function sendEnd(r: Draft) {
  Object.assign(r, {id: 'EN-26-0' + enSeq++, sent: TODAY, upd: TODAY, st: 'Sent'});
  ENDS.unshift(r as Endorsement);
  return r as Endorsement;
}
export function endorse(r: Endorsement) {
  Object.assign(r, {st: 'Endorsed', upd: TODAY, endNo: `END-${({fam: 'FH', par: 'PH', opd: 'OP'} as Record<PolId, string>)[r.pol || 'fam']}-0${400 + enSeq}`});
  if (r.type === 'add' && r.people) {
    const id = r.emp || r.newId || '', base = r.emp ? empOf(r.emp).members.length : 0;
    r.people.forEach((x, i) => { x.card = 'HC-55' + id + String(base + i + 1).padStart(2, '0'); });
  }
}

const trimmed = (o: Record<string, unknown>): Record<string, string> => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : String(v ?? '')]));
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, CELL_RE = /^03\d{2}-?\d{7}$/;

export function modChanges(old: Record<string, unknown>, now: Record<string, unknown>) {
  const a = trimmed(old), b = trimmed(now), out: {k?: string, f: string, oldV: string, newV: string}[] = [];
  const name = (v: Record<string, string>) => [v.first, v.last].filter(Boolean).join(' ');
  if (a.first !== b.first || a.last !== b.last) out.push({f: 'Name', oldV: name(a), newV: name(b)});
  for (const k of ['rel', 'gender', 'dob', 'marital', 'idType', 'idNo', 'email', 'cell', 'empId', 'desig', 'dept', 'plan', 'addr1', 'addr2']) {
    if ((a[k] || '') === (b[k] || '')) continue;
    const show = (v: string) => !v ? v : k === 'dob' ? dmy(isoDate(v)) : k === 'plan' ? 'Plan ' + v : v;
    out.push({k, f: k === 'rel' ? 'Relation' : k === 'empId' ? 'Employee ID' : k === 'plan' ? 'Plan' : MOD_LABEL[k], oldV: show(a[k]) || 'Not on record', newV: show(b[k]) || 'Remove'});
  }
  return out;
}

function readPeople(s: FormState, e: Employee | null, r: Draft) {
  const rows = [...(e ? [] : [{...s.self, rel: 'Self'}]), ...s.deps].map(p => {
    const {key: _k, empId: _i, plan: _p, ...x} = trimmed(p);
    return {...x, cnic: x.cnic || '', name: [x.first, x.last].filter(Boolean).join(' ')} as Record<string, string>;
  });
  if (!rows.length) return 'Add at least one dependent.';
  for (const x of rows) {
    const who = x.rel === 'Self' ? 'New employee' : `New dependent${x.first ? ' ' + x.first : ''}`;
    if (!x.first) return `${who}: enter the first name.`;
    if (!x.rel) return `${who}: choose the relation.`;
    if (!x.gender || !x.dob) return `${who}: fill in the gender and date of birth.`;
    if (x.rel === 'Self' && !x.marital) return `${who}: choose the marital status.`;
    if (x.rel === 'Self' && (!x.idType || !x.cnic)) return `${who}: choose the identity type and enter the identity number.`;
    if (x.idType && !x.cnic) return `${who}: enter the ${x.idType} number, or set the identity type to None.`;
    if (!x.eff) return `${who}: choose the effective date.`;
    const d = isoDate(x.dob), age = ageOf(d);
    if (d > TODAY) return `${who}: the date of birth is in the future.`;
    if (KIDS_REL.includes(x.rel) && age > 25) return `${who}: children are covered up to age 25.`;
    if (['Self', 'Spouse'].includes(x.rel) && age < 18) return `${who}: an employee or spouse must be 18 or older.`;
    if (x.cnic && ID_FMT.includes(x.idType) && !CNIC_RE.test(x.cnic)) return `${who}: write the ${x.idType} number as 12345-1234567-1.`;
    if (x.cnic && MEMBERS.some(m => m.cnic === x.cnic)) return `${who}: this identity number is already on the policy.`;
    if (x.email && !EMAIL_RE.test(x.email)) return `${who}: check the email address.`;
    if (x.cell && !CELL_RE.test(x.cell)) return `${who}: write the cell number as 0300-1234567.`;
  }
  const ids = rows.filter(x => x.cnic).map(x => x.cnic);
  if (new Set(ids).size !== ids.length) return 'Two people have the same identity number.';
  if (!e) {
    r.newId = (s.self.empId || '').trim(); r.plan = s.self.plan as Plan;
    if (!/^\d{4}$/.test(r.newId)) return 'New employee: enter the 4-digit employee ID.';
    if (empOf(r.newId)) return `Employee ID ${r.newId} is already on the policy.`;
    if (!r.plan) return 'New employee: choose the plan.';
  }
  r.people = rows.map(({first: _f, last: _l, ...x}) => x as EnPerson);
  r.eff = rows.map(x => isoDate(x.eff)).sort((a, b) => +a - +b)[0];
  return '';
}

function checkMod(s: FormState, e: Employee, r: Draft) {
  const m = s.code && memOf(e, s.code);
  if (!m || !s.v) return s.who === 'emp' ? 'Choose the employee.' : 'Choose the dependent.';
  const v = trimmed(s.v);
  Object.assign(r, {code: m.code, who: s.who, changes: modChanges(s.original || {}, s.v)});
  if (v.eff) r.eff = isoDate(v.eff);
  if (!r.changes!.length) return 'Nothing has changed yet. Edit at least one field.';
  if (v.idNo && !v.idType) return 'Choose the identity type for the identity number.';
  if (v.idType && !v.idNo) return `Enter the ${v.idType} number, or clear the identity type.`;
  if (v.idNo && ID_FMT.includes(v.idType) && !CNIC_RE.test(v.idNo)) return `Write the ${v.idType} number as 12345-1234567-1.`;
  if (v.idNo && v.idNo !== m.cnic && MEMBERS.some(x => x.cnic === v.idNo)) return 'This identity number belongs to someone else on the policy.';
  if (v.email && !EMAIL_RE.test(v.email)) return 'Check the email address.';
  if (v.cell && !CELL_RE.test(v.cell)) return 'Write the cell number as 0300-1234567.';
  if (v.dob && isoDate(v.dob) > TODAY) return 'The date of birth is in the future.';
  if (v.empId && v.empId !== e.id) {
    if (!/^\d{4}$/.test(v.empId)) return 'Write the employee ID as 4 digits.';
    if (empOf(v.empId)) return `Employee ID ${v.empId} belongs to someone else.`;
  }
  if (v.rel && v.rel !== m.rel && ['Spouse', 'Father', 'Mother'].includes(v.rel) && e.members.some(x => x.code !== m.code && x.rel === v.rel)) return `${e.name} already has a ${v.rel.toLowerCase()} on the policy.`;
  return '';
}

/* the request to send, or the sentence saying what is wrong */
export function enBuild(s: FormState): Draft | string {
  if (!s.eff) return 'Choose the effective date.';
  const r: Draft = {type: s.type, mode: s.mode, eff: isoDate(s.eff)};
  if (POLICY_LEVEL.includes(s.type)) r.pol = s.pol; else r.emp = s.emp || '';
  const e = r.emp ? empOf(r.emp) : null, dup = dupOf(r);
  if (s.mode === 'form') {
    if (!s.files.length) return 'Attach the completed form.';
    r.files = s.files.slice();
    return dup || r;
  }
  if (dup) return dup;
  if (s.type === 'add') return readPeople(s, e, r) || r;
  if (s.type === 'mod') return checkMod(s, e!, r) || r;
  if (s.type === 'del') {
    r.who = s.who;
    if (s.who === 'emp') r.codes = e!.members.map(x => x.code);
    else if (!e!.members.some(x => x.rel !== 'Self')) return `${e!.name} has no dependents to remove. Choose Delete employee instead.`;
    else if (!s.codes.length) return 'Tick at least one dependent to remove.';
    else r.codes = s.codes.slice();
  }
  if (s.type === 'plan') {
    if (!s.toPlan) return 'Choose the new plan.';
    Object.assign(r, {oldPlan: e!.plan, newPlan: s.toPlan as Plan});
  }
  if (s.type === 'pool') {
    const amt = Number(String(s.amt).replace(/[, ]/g, ''));
    if (!(amt > 0)) return 'Enter the amount in PKR.';
    if (s.dir === 'down' && amt > poolBal(r.pol!)) return `The pool can be reduced by at most ${pk(poolBal(r.pol!))}: the rest is used or committed.`;
    r.poolAmt = s.dir === 'up' ? amt : -amt;
  }
  return r;
}
