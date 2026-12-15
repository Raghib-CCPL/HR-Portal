/* the figures Home and Reports share: the filtered claims, the period and the CSV export */
import * as S from '../../data/seed';
import * as R from '../../data/requests';
import {csv} from '../../lib/store';
import type {Claim, MemberRow, Plan, PolId, Policy} from '../../api/schema';

/* the filters for the whole page, shared by Home and Reports */
export type Period = 'ytd' | 'quarter' | 'mtd' | 'all' | 'custom';
export type DashF = {pol: PolId | '', plan: Plan | '', period: Period, from: number, to: number};

export const {POL, CLAIMS, EMP, MEMBERS, MONTHS, DET, HIST, PYEARS, CARE, HOSP, PROC, fmt, sh, ax, sum} = S;
export const yr = (m: string) => m + ' 2026';
export const joinM = (x: MemberRow) => MONTHS.indexOf(x.e.from.split(' ')[1]);
export const pct = (a: number, b: number) => b ? Math.round(a / b * 100) + '%' : '–';
export const empOf = R.empOf;
export const polLives = (p: Policy) => MEMBERS.filter(x => x.pols.includes(p.id));

/* a policy's premium; with a plan chosen, the share of the plan's lives on it */
export const premOf = (p: Policy, plan: Plan | '') => { const all = polLives(p); return plan ? p.prem * all.filter(x => x.e.plan === plan).length / Math.max(1, all.length) : p.prem; };

export const rangeOf = (f: DashF): [number, number] => {
  const last = S.MLAST;
  return f.period === 'quarter' ? [Math.floor(last / 3) * 3, last] : f.period === 'mtd' ? [last, last] : f.period === 'custom' ? [Math.min(f.from, f.to), Math.max(f.from, f.to)] : [0, last];
};
export const periodLabel = (f: DashF) => { const [a, b] = rangeOf(f); return {ytd: 'Policy year to date', quarter: `This quarter, ${MONTHS[a]} to ${MONTHS[b]}`, mtd: 'Month to date', all: 'All time', custom: a === b ? yr(MONTHS[a]) : `${MONTHS[a]} to ${MONTHS[b]} 2026`}[f.period]; };

/* the period in a few letters, for the small labels */
export const periodShort = (f: DashF) => { const [a, b] = rangeOf(f); return {ytd: 'YTD', quarter: 'QTD', mtd: 'MTD', all: 'All time', custom: a === b ? MONTHS[a] : `${MONTHS[a]} to ${MONTHS[b]}`}[f.period]; };

/* the claims data is fixed, so the figures for a set of filters are worked out once and kept */
const dashCache = new Map<string, ReturnType<typeof makeDash>>();
export function dashData(f: DashF) {
  const key = [f.pol, f.plan, f.period, f.from, f.to].join('|');
  let d = dashCache.get(key);
  if (!d) { d = makeDash(f); if (dashCache.size > 40) dashCache.clear(); dashCache.set(key, d); }
  return d;
}
function makeDash(f: DashF) {
  const [first, last] = rangeOf(f), pols = POL.filter(p => !f.pol || p.id === f.pol);
  const inScope = (c: Claim) => (!f.pol || c.pol === f.pol) && (!f.plan || empOf(c.emp).plan === f.plan);
  const inPeriod = (c: Claim) => inScope(c) && c.m >= first && c.m <= last;
  const L = CLAIMS.filter(inPeriod);
  const months = MONTHS.slice(first, last + 1), byM = months.map((_, i) => L.filter(c => c.m === first + i));
  const isDec = (c: Claim) => ['Approved', 'Paid'].includes(c.st);
  const lives = MEMBERS.filter(x => (!f.pol || x.pols.includes(f.pol)) && (!f.plan || x.e.plan === f.plan));
  return {first, last, pols, inScope, inPeriod, L, months, byM, isDec, dec: L.filter(isDec), lives};
}

export function exportCsv(f: DashF) {
  const {L, months, byM, isDec} = dashData(f), pol = f.pol ? POL.find(p => p.id === f.pol)!.short : 'All policies';
  const row = (l: string, a: Claim[]) => [l, a.length, a.filter(c => c.type === 'Pre-auth').length, a.filter(c => c.type === 'Reimbursement').length, a.filter(c => c.st === 'Paid').length, sum(a, 'billed'), sum(a.filter(isDec), 'appr'), sum(a, 'paid')];
  csv(`Dashboard-${pol}-${f.plan ? 'Plan-' + f.plan : 'All-plans'}-${periodLabel(f)}`.replace(/[ ,]+/g, '-'),
    [['Month', 'Claims intimated', 'Pre-auth', 'Reimbursement', 'Claims paid', 'Billed (PKR)', 'Approved (PKR)', 'Paid (PKR)'], ...months.map((m, i) => row(yr(m), byM[i])), row('Total', L)]);
}
/* the last month of a range is still running when it is the current month */
export const soFarOf = (last: number) => last === S.MLAST ? 'so far' : '';
export const lower = (t: string) => t[0].toLowerCase() + t.slice(1);
