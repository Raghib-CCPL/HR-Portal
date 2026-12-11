/* Demo data and the pure rules over it. The data is generated from a fixed seed, so every load is identical. */
import type {Claim, ClaimStatus, Employee, Member, MemberRow, Notif, Plan, PolId, Policy} from '../api/schema';
/* ---------- dummy data ---------- */
export let seed = 11; const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
export const POL: Policy[] = [
  {id:'fam', name:'Family hospitalisation', short:'Family', no:'AC-FH-2026-01', prem:11.2e6},
  {id:'par', name:'Parents hospitalisation', short:'Parents', no:'AC-PH-2026-02', prem:7.4e6},
  {id:'opd', name:'Out patient', short:'Out patient', no:'AC-OP-2026-03', prem:4.1e6}];
export const LIM: Record<PolId, Record<Plan, number>> = {fam:{A:300000,B:500000,C:800000}, par:{A:200000,B:300000,C:400000}, opd:{A:25000,B:40000,C:60000}};
export const MONTHS = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const FIRST = ['Ahmed','Maria','Usman','Hina','Bilal','Sadia','Kamran','Ayesha','Imran','Zubair','Nadia','Faisal','Omar','Sana','Tariq','Rabia','Hamza','Mehwish','Adnan','Fatima','Saad','Iqra','Hassan','Mahnoor','Danish','Areeba','Junaid','Komal','Waqas','Sobia'];
export const LAST = 'ABCFHJKLMNPQRSTYZ';
export const SPOUSE = ['Amna','Saima','Rizwan','Fahad','Nida','Asma','Shoaib','Hira','Kashif','Bushra'];
export const KIDS = ['Ali','Zoya','Zain','Hoorain','Ibrahim','Anaya','Rayan','Eman','Musa','Aleena'];
export const PARENTS: [string, 'Mother' | 'Father'][] = [['Rashida','Mother'],['Javed','Father'],['Shamim','Mother'],['Aslam','Father']];
export const EMP: Employee[] = [];
for (let i = 0; i < 60; i++) {
  const first = FIRST[i % FIRST.length], init = LAST[Math.floor(rnd() * LAST.length)] + '.';
  let id = String(100 + Math.floor(rnd() * 900) + i * 7).padStart(4, '0').slice(-4);
  while (EMP.some(x => x.id === id)) id = String((+id + 1) % 10000).padStart(4, '0'); /* employee IDs are unique */
  const plan = pick<Plan>(['A','A','B','B','C']); const name = first + ' ' + init;
  const m = [{name, rel:'Self', age: 24 + Math.floor(rnd() * 30), pols:['fam','opd']} as Member];
  if (rnd() < .75) m.push({name: pick(SPOUSE) + ' ' + first[0] + '.', rel:'Spouse', age: 22 + Math.floor(rnd() * 28), pols:['fam','opd']} as Member);
  const k = m.length === 2 ? Math.floor(rnd() * 3) : 0;
  for (let j = 0; j < k; j++) m.push({name: pick(KIDS) + ' ' + first[0] + '.', rel: rnd() < .5 ? 'Son' : 'Daughter', age: 1 + Math.floor(rnd() * 16), pols:['fam','opd']} as Member);
  if (rnd() < .45) { const p = pick(PARENTS); m.push({name: p[0] + ' ' + init, rel: p[1], age: 58 + Math.floor(rnd() * 20), pols:['par']} as Member); }
  m.forEach((x, j) => { x.code = `M-${id}-${String(j + 1).padStart(2, '0')}`; x.card = 'HC-55' + id + String(j + 1).padStart(2, '0'); });
  EMP.push({id, name, plan, from: rnd() < .85 ? '1 Apr 2026' : `${1 + Math.floor(rnd() * 27)} ${pick(['May','Jun','Jul'])} 2026`, members: m, used: {fam:0, par:0, opd:0}} as Employee);
}
/* details the insurer's forms need (designation, gender, date of birth, CNIC). Derived from the code, with no extra random draws, so the other dummy data does not change. */
export const hsh = (s: string) => { let x = 17; for (const ch of s) x = (x * 33 + ch.charCodeAt(0)) >>> 0; return x; };
export const FEMALE = new Set(['Maria','Hina','Sadia','Ayesha','Nadia','Sana','Rabia','Mehwish','Fatima','Iqra','Mahnoor','Areeba','Komal','Sobia','Amna','Saima','Nida','Asma','Hira','Bushra','Zoya','Hoorain','Anaya','Eman','Aleena','Rashida','Shamim']);
export const DESIG: Record<Plan, string[]> = {A:['Officer','Assistant','Supervisor'], B:['Assistant Manager','Manager','Senior Officer'], C:['Senior Manager','General Manager','Head of Department']};
EMP.forEach(e => {
  e.desig = DESIG[e.plan][hsh(e.id) % 3];
  e.members.forEach(x => {
    const h = hsh(x.code);
    x.gender = ['Son','Father'].includes(x.rel) ? 'Male' : ['Daughter','Mother'].includes(x.rel) ? 'Female' : FEMALE.has(x.name.split(' ')[0]) ? 'Female' : 'Male';
    if (['Self','Spouse'].includes(x.rel) && h % 13 === 0) x.gender = 'Prefer not to say'; /* a few adults chose not to state it */
    x.dob = new Date(2026 - x.age, h % 11, 1 + (h >>> 4) % 28);
    x.cnic = `42101-${String(1000000 + (h >>> 3) % 9000000)}-${(h % 4) * 2 + (x.gender === 'Male' ? 1 : 2)}`;
  });
});
export const HOSP = ['Liaquat National Hospital','Aga Khan University Hospital','National Medical Centre','Dr. Ziauddin Hospital','South City Hospital','Memon Medical Institute','Non-panel clinic'];
export const CARE: [string, number][] = [['Doctor visits and medicines',.55],['Hospital stays',.18],['Day-care procedures',.1],['Births',.08],['Other maternity care',.05],['Accidents',.04]];
export const draw = <T,>(arr: [T, number][]): T => { let r = rnd(), a = 0; for (const [n, p] of arr) { a += p; if (r < a) return n; } return arr[0][0]; };
export const STAT: [ClaimStatus, number][] = [['Paid',.66],['Approved',.08],['Processing',.09],['Documents pending',.05],['Intimated',.04],['Rejected',.08]];
export const REASONS = ['This treatment is excluded under the policy','Treatment started before the policy began','Cosmetic treatment is not covered'];
export const PERM = [15,18,17,21,19,24,22,24,8]; /* December so far (to 8 Dec) is appended last, so the 160 earlier claims are drawn exactly as before */ const MOF: number[] = []; PERM.forEach((n, m) => { for (let k = 0; k < n; k++) MOF.push(m); });
export const CLAIMS: Claim[] = [];
for (let i = 0; i < MOF.length; i++) {
  const m = MOF[i], d0 = 1 + Math.floor(rnd() * 27), day = m === 8 ? 1 + d0 % 8 : d0;
  let care = draw(CARE); const e = pick(EMP);
  let cands = e.members.filter(x => care === 'Doctor visits and medicines' ? x.pols.includes('opd') : care === 'Births' || care === 'Other maternity care' ? ['Self','Spouse'].includes(x.rel) : true);
  if (!cands.length) { care = 'Hospital stays'; cands = e.members; }
  const p = pick(cands); const opd = care === 'Doctor visits and medicines';
  const pol: PolId = p.pols.includes('par') ? 'par' : opd ? 'opd' : 'fam';
  let billed = opd ? 1500 + Math.round(rnd() * 9000) : care === 'Births' ? 60000 + Math.round(rnd() * 70000) : 30000 + Math.round(rnd() * 220000);
  billed = Math.round(billed / 50) * 50;
  let st = draw(STAT); if (m < 5 && ['Processing','Documents pending','Intimated'].includes(st)) st = 'Paid';
  if (m === 8 && st === 'Paid') st = 'Processing'; /* December claims are too recent to be paid */
  let appr = st === 'Rejected' ? 0 : Math.round(billed * (0.72 + rnd() * 0.24) / 50) * 50;
  let reason = st === 'Rejected' ? pick(REASONS) : '';
  const lim = LIM[pol][e.plan];
  const want = appr;
  if (appr && e.used[pol] + appr > lim) { appr = Math.max(0, lim - e.used[pol]); if (!appr) { st = 'Rejected'; reason = "The yearly limit for this family was already used"; } }
  e.used[pol] += appr;
  const paid = st === 'Paid' ? appr : 0;
  const preauth = !opd && rnd() < .62;
  CLAIMS.push({no:'C-26-' + String(4000 + i * 7).padStart(5, '0'), m, day, date: day + ' ' + MONTHS[m], name: e.name, emp: e.id, patient: p.name, code: p.code, rel: p.rel, age: p.age, pol, care,
    hosp: opd ? (rnd() < .5 ? 'Doctor visit' : 'Medicine and lab tests') : pick(HOSP), type: preauth ? 'Pre-auth' : 'Reimbursement',
    billed, appr, paid, st, reason, over: want - appr, doc: st === 'Documents pending' ? pick(['Discharge summary','Original pharmacy bill','Lab report']) : '', fund: ''});
}
CLAIMS.sort((a, b) => b.m - a.m || b.day - a.day);
/* paid from: approved money comes from the family limit, or (agreed case by case) from the corporate pool */
CLAIMS.forEach(c => c.fund = c.appr > 0 && ['Approved','Paid'].includes(c.st) ? 'limit' : '');
export const famPct = (e: Employee) => Math.max(...(Object.keys(LIM) as PolId[]).filter(k => e.members.some(x => x.pols.includes(k))).map(k => e.used[k] / LIM[k][e.plan]));
export const MEMBERS: MemberRow[] = EMP.flatMap(e => e.members.map(x => ({...x, e})));
([['fam', 3], ['par', 2]] as [PolId, number][]).forEach(([pol, n]) => CLAIMS.filter(c => c.pol === pol && c.st === 'Paid' && c.type === 'Pre-auth')
  .sort((a, b) => famPct(EMP.find(e => e.id === b.emp)!) - famPct(EMP.find(e => e.id === a.emp)!)).slice(0, n).forEach(c => c.fund = 'pool'));
export const FUND: Record<string, string> = {limit:'Family limit', pool:'Corporate pool'};
export const LIMITS: Record<PolId, string[][]> = {
  fam: [['Hospitalisation','300,000','500,000','800,000','Yes'],['Room, per day','6,000 (shared)','9,000 (private)','14,000 (private)',''],['Normal delivery','60,000','80,000','100,000','Yes'],['C-section','100,000','130,000','150,000','Yes'],['Day-care procedures','Within hospital limit','Within hospital limit','Within hospital limit','Yes']],
  par: [['Hospitalisation','200,000','300,000','400,000','Yes'],['Room, per day','5,000 (shared)','7,000 (shared)','10,000 (private)',''],['Day-care procedures','Within hospital limit','Within hospital limit','Within hospital limit','Yes']],
  opd: [['Doctor visits and medicines','25,000','40,000','60,000','Reimbursement only'],['Lab tests','Within the limit above','Within the limit above','Within the limit above','Reimbursement only']]};
export const poolOf = (pol: PolId) => CLAIMS.filter(c => c.pol === pol && c.fund === 'pool');
export const PLANINFO: Record<Plan, {grades: string}> = {A:{grades:'1 to 3'}, B:{grades:'4 to 6'}, C:{grades:'7 and above'}};
export const ROOM: Partial<Record<PolId, Record<Plan, [string, number]>>> = {fam:{A:['Shared',6000],B:['Private',9000],C:['Private',14000]}, par:{A:['Shared',5000],B:['Shared',7000],C:['Private',10000]}};
export const DET: Record<PolId, {ref: string, pool: number, family: string, who: [string, string][]}> = {
  fam:{ref:'ACME-FH-2026', pool:2000000, family:'Spouse and up to 4 children',
    who:[['Employees','All permanent staff, from their joining date'],['Spouse','One spouse'],['Children','Up to 4, from birth to age 25'],['Parents','Covered under the Parents policy'],['Age limit','Employees and spouses up to 60'],['Leavers','Cover ends on the last working day']]},
  par:{ref:'ACME-PH-2026', pool:1000000, family:'Up to 2 parents',
    who:[['Parents','Mother and father of the employee'],['Age limit','Up to 80 at enrolment'],['Parents-in-law','Not covered'],['Leavers','Cover ends with the employee\'s cover']]},
  opd:{ref:'ACME-OP-2026', pool:0, family:'Spouse and children',
    who:[['Employees','All permanent staff'],['Spouse','One spouse'],['Children','Up to 4, up to age 25'],['Parents','Not covered for out patient care']]}};
export function benefits(pol: PolId, plan: Plan): string[][] {
  const L = LIM[pol][plan], k = ({A:1, B:1.4, C:2} as Record<Plan, number>)[plan], r = (n: number) => Math.round(n / 1000) * 1000;
  if (pol === 'opd') return [['Doctor visits','Per family', fmt(L), fmt(r(L * .8)), 'None', 'Reimbursement only', 'GP and specialist consultations'], ['Medicines','Per family','Within the limit above','Within the limit above','None','Reimbursement only','On a doctor\'s prescription'], ['Lab tests and X-rays','Per family','Within the limit above','Within the limit above','None','Reimbursement only','Ordered by a doctor'], ['Dental','Per member', fmt(r(5000 * k)), fmt(r(4000 * k)), 'None', 'Reimbursement only', 'Treatment of pain and infection']];
  const room = ROOM[pol]![plan], cp = pol === 'par' ? '10% of each claim' : 'None';
  const rows = [['Hospitalisation','Per family', fmt(L), fmt(r(L * .8)), cp, 'Yes', '30 days before and 30 days after admission'],
    ['Room and board','Per day', fmt(room[1]), fmt(r(room[1] * .8)), cp, 'Yes', room[0] + ' room'],
    ['ICU','Per day', fmt(r(18000 * k)), fmt(r(14000 * k)), cp, 'Yes', 'Within the hospitalisation limit'],
    ['Day-care procedures','Per family','Within hospitalisation','Within hospitalisation', cp, 'Yes', 'Dialysis, chemotherapy, endoscopy']];
  if (pol === 'fam') rows.push(['Normal delivery','Per delivery', fmt(r(60000 * k)), fmt(r(45000 * k)), 'None', 'Yes', 'Married employees and spouses'], ['C-section','Per delivery', fmt(r(100000 * k)), fmt(r(75000 * k)), 'None', 'Yes', 'Married employees and spouses']);
  rows.push(['Accident emergency','Per admission','Within hospitalisation','Within hospitalisation', cp, 'After admission', 'Emergency room within 24 hours'], ['Ambulance','Per admission', '5,000', '3,000', 'None', 'Reimbursement only', 'Within city']);
  return rows;
}
export function sublimits(pol: PolId, plan: Plan): string[][] {
  const L = LIM[pol][plan], r = (n: number) => Math.round(n / 1000) * 1000;
  return {fam:[['Each family member', fmt(r(L * .5)), 'Per member, within the family limit'], ['Children', fmt(r(L * .3)), 'Per child'], ['Cataract surgery','60,000','Per eye'], ['Congenital conditions (newborns)','100,000','Per child, first year']],
    par:[['Each parent', fmt(r(L * .6)), 'Per parent, within the family limit'], ['Cataract surgery','50,000','Per eye'], ['Knee or hip replacement', fmt(r(L * .5)), 'Per joint']],
    opd:[['Each family member', fmt(r(L * .5)), 'Per member, within the family limit'], ['Dental', fmt(r(L * .2)), 'Per member']]}[pol];
}
export const firstPaid = CLAIMS.find(c => c.st === 'Paid')!, firstDoc = CLAIMS.find(c => c.st === 'Documents pending') || CLAIMS[1], firstPre = CLAIMS.find(c => c.type === 'Pre-auth' && c.st === 'Approved') || CLAIMS[2], firstNew = CLAIMS.find(c => c.st === 'Intimated') || CLAIMS[3];
export const notifs: Notif[] = [
  {t:'Claim ' + firstPaid.no + ' was paid', c: firstPaid.no, read:false},
  {t:'A document is needed for claim ' + firstDoc.no, c: firstDoc.no, read:false},
  {t:'New claim intimated: ' + firstNew.no + ' for ' + firstNew.patient, c: firstNew.no, read:false},
  {t:'Pre-auth approved for claim ' + firstPre.no, c: firstPre.no, read:true}];
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const fmtM = (n: number) => Number(n).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export const pk = (n: number) => n >= 1e6 ? 'PKR ' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? 'PKR ' + Math.round(n / 1e3) + 'K' : 'PKR ' + n;
export const polName = (id: PolId) => POL.find(p => p.id === id)!.name;
export const sum = <T,>(a: T[], k: keyof T) => a.reduce((s, c) => s + (c[k] as number), 0);
export const PROC: ClaimStatus[] = ['Approved','Processing','Documents pending','Intimated'];
export const TONE: Record<string, string> = {done: 'ok', approved: 'teal', moving: 'info', waiting: 'warn', stopped: 'err'};
export const nextStep = (c: Claim) => ({Paid: c.type === 'Pre-auth' ? 'Paid to the hospital' : "Paid to the employee's bank",
  Approved: c.type === 'Pre-auth' ? 'Payment to the hospital in process' : "Payment to the employee's bank in process",
  'Processing':'Our medical team is reviewing the bill', 'Documents pending':`Waiting for the ${c.doc.toLowerCase()} from the employee`,
  Intimated:'Claim intimated; review starts shortly', 'Rejected': c.reason} as Record<ClaimStatus, string>)[c.st];
export const patientLabel = (c: Claim) => c.rel === 'Self' ? c.name : `${c.name}'s ${c.rel.toLowerCase()}`;
export const sh = (v: number) => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(2) + 'K' : fmt(v);
export const ax = (v: number) => v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? +(v / 1e3).toFixed(1) + 'K' : String(+v.toFixed(1));
export const niceStep = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
export const MLAST = MONTHS.length - 1;
/* Dummy history for the two multi-year charts only: earlier policy years as a share of this year's premium,
   and claims paid as a share of each year's premium. The current year (2026-27) comes from the live data. */
export const PYEARS = ['2022-23', '2023-24', '2024-25', '2025-26', '2026-27'];
export const HIST: Record<PolId, {prem: number[], paid: number[]}> = {fam: {prem: [.71, .78, .85, .93], paid: [.62, .68, .71, .66]}, par: {prem: [.74, .80, .87, .94], paid: [.58, .73, .69, .75]}, opd: {prem: [.72, .79, .86, .92], paid: [.70, .64, .72, .68]}};
export const DPERIODS: [string, string][] = [['ytd', 'Policy year to date'], ['quarter', 'Quarter'], ['mtd', 'Month to date'], ['all', 'All time'], ['custom', 'Custom']];
export const SGROUPS: [string, string, ClaimStatus[], ClaimStatus][] = [['Paid', 'var(--st-paid)', ['Paid'], 'Paid'], ['Approved, not yet paid', 'var(--st-appr)', ['Approved'], 'Approved'], ['Being processed', 'var(--st-proc)', ['Processing', 'Intimated'], 'Processing'], ['Documents pending', 'var(--st-docs)', ['Documents pending'], 'Documents pending'], ['Rejected', 'var(--st-rej)', ['Rejected'], 'Rejected']];
export const EN_GROUPS: [string, string, string[]][] = [['Endorsed', 'var(--st-paid)', ['Endorsed']], ['Being reviewed', 'var(--st-proc)', ['Sent', 'Under review']], ['Information needed', 'var(--st-docs)', ['Information needed']], ['Rejected or withdrawn', 'var(--st-rej)', ['Rejected', 'Withdrawn']]];
export const DBANDS = ['0-17', '18-29', '30-39', '40-49', '50-59', '60+'], dBand = (a: number) => a <= 17 ? 0 : a <= 29 ? 1 : a <= 39 ? 2 : a <= 49 ? 3 : a <= 59 ? 4 : 5;
export const MEMBY = Object.fromEntries(MEMBERS.map(x => [x.code, x]));
/* 'processing' is every claim not yet paid or rejected; 'moving' is only the ones with the insurer (being processed) */
export const matchSt = (c: Claim, st?: string | null) => !st || (st === 'processing' ? PROC.includes(c.st) : st === 'moving' ? ['Processing', 'Intimated'].includes(c.st) : c.st === st);
export const decided = (c: Claim) => ['Approved','Paid','Rejected'].includes(c.st);
export const apprM = (c: Claim) => decided(c) ? fmtM(c.appr) : '–';
export const claimCsvRows = (list: Claim[]): (string | number)[][] => [['Claim','Received','Employee','Employee ID','Patient','Relation','Policy','Hospital or service','Type','Billed PKR','Approved PKR','Paid PKR','Paid from','Status'], ...list.map(c => [c.no, c.date + ' 2026', c.name, c.emp, c.patient, c.rel, polName(c.pol), c.hosp, c.type, c.billed, c.appr, c.paid, FUND[c.fund] || '', c.st])];
export type Step = [string, string, 'done' | 'todo' | 'stop' | 'now', number?];
export function stepsFor(c: Claim): Step[] {
  const d = (o: number) => `${Math.min(28, c.day + o)} ${MONTHS[c.m]}`, rej = c.st === 'Rejected', docs = c.st === 'Documents pending';
  const s: [string, string][] = [['Claim received', d(0)], ['Under review', d(2)],
    ...(docs ? [['Documents required: ' + c.doc.toLowerCase(), d(3) + ' · waiting for the employee'] as [string, string]] : []),
    ...(rej ? [['Rejected', d(6)] as [string, string]] : [['Approved', d(6) + (c.st === 'Approved' ? ' · payment in process' : '')] as [string, string], ['Paid', d(12) + ' · ref IBFT-' + c.no.slice(-5)] as [string, string]])];
  const [i, note] = ({Intimated: [0, d(0) + ' · review starts shortly'], Processing: [1, 'In progress'], 'Documents pending': [2], Approved: [2], Paid: [3], Rejected: [2]} as Record<ClaimStatus, [number, string?]>)[c.st];
  if (note) s[i][1] = note;
  return s.map(([t, dt], j): Step => j < i ? [t, dt, 'done'] : j > i ? [t, 'Not yet', 'todo'] : [t, dt, rej ? 'stop' : c.st === 'Paid' ? 'done' : 'now', 1]);
}
export const claimsOf = (id: string) => CLAIMS.filter(c => c.emp === id);
export const claimsOfMember = (x: Member) => CLAIMS.filter(c => c.code === x.code);
export const personHref = (x: MemberRow) => x.rel === 'Self' ? '#/person/' + x.e.id : '#/member/' + x.code;
export const PERIOD = 'Annual, ends 31 Mar 2027';
export const initials = (n: string) => n.replace(/\./g, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
export const famPols = (e: Employee) => (Object.keys(LIM) as PolId[]).filter(k => e.members.some(x => x.pols.includes(k)));
export const memberUsed = (x: Member, k: PolId) => claimsOfMember(x).filter(c => c.pol === k).reduce((s, c) => s + c.appr, 0);
export const famUtil = (e: Employee): [string, number, number, number, number][] => famPols(e).map(k => { const lim = LIM[k][e.plan], u = e.used[k]; return [polName(k), lim, u, lim - u, u / lim]; });
