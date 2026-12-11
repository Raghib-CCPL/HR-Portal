import {useEffect, useState} from 'react';
import Icon from '../components/Icon.jsx';
import {Card, Table, Row, Tag, Person, InHeader, ChipSelect, CountUp, DownloadMenu, useSlidePill} from '../components/ui.jsx';
import {Combo, Spark, HBars, Legend, TickGauge} from '../components/charts.jsx';
import EndorsementForm from '../forms/EndorsementForm.jsx';
import RevisionForm from '../forms/RevisionForm.jsx';
import * as S from '../data/seed.js';
import * as R from '../data/requests.js';
import {wbAttn} from '../data/wellbeing.js';
import {useFilters, csv, openModal, go} from '../lib/store.js';

const {POL, CLAIMS, EMP, MEMBERS, MONTHS, DET, HIST, PYEARS, CARE, HOSP, PROC, fmt, sh, ax, sum} = S;
const yr = m => m + ' 2026';
const joinM = x => MONTHS.indexOf(x.e.from.split(' ')[1]);
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
const empOf = R.empOf;
const polLives = p => MEMBERS.filter(x => x.pols.includes(p.id));

const rangeOf = f => {
  const last = S.MLAST;
  return f.period === 'quarter' ? [Math.floor(last / 3) * 3, last] : f.period === 'mtd' ? [last, last] : f.period === 'custom' ? [Math.min(f.from, f.to), Math.max(f.from, f.to)] : [0, last];
};
const periodLabel = f => { const [a, b] = rangeOf(f); return {ytd: 'Policy year to date', quarter: `This quarter, ${MONTHS[a]} to ${MONTHS[b]}`, mtd: 'Month to date', all: 'All time', custom: a === b ? yr(MONTHS[a]) : `${MONTHS[a]} to ${MONTHS[b]} 2026`}[f.period]; };

function dashData(f) {
  const [first, last] = rangeOf(f), pols = POL.filter(p => !f.pol || p.id === f.pol);
  const inScope = c => (!f.pol || c.pol === f.pol) && (!f.plan || empOf(c.emp).plan === f.plan);
  const inPeriod = c => inScope(c) && c.m >= first && c.m <= last;
  const L = CLAIMS.filter(inPeriod);
  const months = MONTHS.slice(first, last + 1), byM = months.map((_, i) => L.filter(c => c.m === first + i));
  const isDec = c => ['Approved', 'Paid'].includes(c.st);
  const lives = MEMBERS.filter(x => (!f.pol || x.pols.includes(f.pol)) && (!f.plan || x.e.plan === f.plan));
  return {first, last, pols, inScope, inPeriod, L, months, byM, isDec, dec: L.filter(isDec), lives};
}

function exportCsv(f) {
  const {L, months, byM, isDec} = dashData(f), pol = f.pol ? POL.find(p => p.id === f.pol).short : 'All policies';
  const row = (l, a) => [l, a.length, a.filter(c => c.type === 'Pre-auth').length, a.filter(c => c.type === 'Reimbursement').length, a.filter(c => c.st === 'Paid').length, sum(a, 'billed'), sum(a.filter(isDec), 'appr'), sum(a, 'paid')];
  csv(`Dashboard-${pol}-${f.plan ? 'Plan-' + f.plan : 'All-plans'}-${periodLabel(f)}`.replace(/[ ,]+/g, '-'),
    [['Month', 'Claims intimated', 'Pre-auth', 'Reimbursement', 'Claims paid', 'Billed (PKR)', 'Approved (PKR)', 'Paid (PKR)'], ...months.map((m, i) => row(yr(m), byM[i])), row('Total', L)]);
}

/* the greeting and the live date in Karachi; it sits in the top bar beside the search */
function Greeting() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const h = now.getHours();
  const stamp = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Karachi', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(now);
  return <InHeader><div className="page-head__text">
    <h1 className="cc-page-title">{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, Sara</h1>
    <p className="cc-sub db-live"><i className="cc-dot" aria-hidden="true" />Live · {stamp} PKT · Acme Textiles</p>
  </div></InHeader>;
}

/* the things HR does most, as five tiles with a one-line hint: the first is blue, the rest white */
function QuickActions() {
  const end = type => () => openModal('New endorsement', <EndorsementForm type={type} />, true);
  const actions = [['userPlus', 'Add employee', 'or a dependent', end('add'), 'main'], ['userMinus', 'Remove from cover', 'Employee or family', end('del'), 'red'],
    ['swap', 'Change a plan', 'After a grade change', end('plan'), 'teal'], ['claim', 'Claim revision', 'Ask the insurer again', () => openModal('Claim revision request', <RevisionForm />, true), 'amber'],
    ['download', 'Forms and lists', 'PDF downloads', () => go('#/downloads'), 'blue']];
  const [main, ...rest] = actions;
  return <section className="qa3" aria-label="Quick actions">
    <button type="button" className="qa3__main" title={main[2]} onClick={main[3]}><span className="qa3__ic" aria-hidden="true"><Icon name={main[0]} /></span>{main[1]}</button>
    <div className="qa3__bar">{rest.map(([icon, label, hint, run, tone]) => <button type="button" key={label} className={`qa3__b qa3__b--${tone}`} title={hint} onClick={run}>
      <span className="qa3__ic" aria-hidden="true"><Icon name={icon} /></span>{label}</button>)}</div>
  </section>;
}
/* a ring that shows what share of a figure something is; the words beside it say what the share means */
function Ring({value, total, text, tone}) {
  const r = 34, c = 2 * Math.PI * r, p = total ? Math.min(1, value / total) : 0;
  return <svg className={`ring8 ring8--${tone}`} viewBox="0 0 84 84" aria-hidden="true">
    <circle className="ring8__track" cx="42" cy="42" r={r} />
    <circle className="ring8__val" cx="42" cy="42" r={r} strokeDasharray={`${(c * p).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 42 42)" />
    <text x="42" y="47" textAnchor="middle">{text}</text>
  </svg>;
}

/* a filter that looks like a small chip: its name, then the chosen value */
const FilterChip = ChipSelect;

/* the company-wide to-do list; the filters do not apply to it */
function attention() {
  const docs = CLAIMS.filter(c => c.st === 'Documents pending').sort((a, b) => a.m - b.m || a.day - b.day);
  return [
    ...(docs.length ? [[true, 'Claims waiting for documents', `Oldest: ${docs[0].doc.toLowerCase()} for ${docs[0].name}, claim received ${docs[0].date}`, docs.length, '#/claims?st=Documents pending']] : []),
    ...wbAttn().map(([, t, s, v, h]) => [true, t, s, v, h]),
    [true, 'Families close to their yearly limit', 'Over 90% of a limit used', EMP.filter(e => S.famPct(e) >= .9).length, '#/insured?near=1'],
    [true, 'Claim revisions needing documents', 'The insurer asked for documents before deciding', R.BRQ.filter(r => r.st === 'Documents required').length, '#/requests?sec=benefit&st=Documents required'],
    [false, 'Endorsements that need information', 'The insurer asked a question before endorsing', R.ENDS.filter(r => r.st === 'Information needed').length, '#/requests?sec=endorse&st=Information needed'],
  ];
}

const ATTN_ICON = [['Claims waiting', 'file'], ['Workplace', 'heart'], ['Families', 'users'], ['Claim revisions', 'claim'], ['Endorsements', 'swap']];
const LC_TABS = [['', 'All', 'var(--accent)'], ['Processing', 'Processing', 'var(--st-proc)'], ['Documents pending', 'Docs pending', 'var(--st-docs)'], ['Approved', 'Approved', 'var(--st-appr)'], ['Paid', 'Paid', 'var(--st-paid)'], ['Rejected', 'Rejected', 'var(--st-rej)']];

/* Home: the latest claims, with a status filter and an amount that is never just a dash */
function LatestClaims({L}) {
  const [st, setSt] = useState('');
  const list = st ? L.filter(c => c.st === st) : L, rows = list.slice(0, 5);
  const amount = c => S.apprM(c) !== '–' ? [fmt(c.appr), c.st === 'Paid' ? 'paid' : 'approved'] : c.st === 'Rejected' ? ['–', 'not covered'] : [fmt(c.billed), 'billed'];
  return <Card className="lc-card" title="Latest claim updates" actions={<ChipSelect label="Status" value={st} onChange={setSt} options={LC_TABS.map(([v, l]) => [v, `${l} · ${v ? L.filter(x => x.st === v).length : L.length}`])} />}>
    {rows.length ? <div className="lc-feed">{rows.map(c => { const [amt, what] = amount(c); return <a className="lc-row" key={c.no} href={'#/claim/' + c.no}>
      <Person name={c.name} sub={`${c.no} · ${c.rel}`} /><Tag st={c.st} /><span className="lc-amt"><b>{amt}</b><small>{what}</small></span></a>; })}</div>
      : <p className="cc-empty">No claims with this status in this period.</p>}
    <div className="lc-foot"><span>{rows.length} of {fmt(list.length)} {st ? st.toLowerCase() + ' ' : ''}{list.length === 1 ? 'claim' : 'claims'}</span>
      <a href={'#/claims' + (st ? '?st=' + st : '')}>See all <Icon name="arrowRight" /></a></div>
  </Card>;
}

/* Policy analytics: one card shape and one bar chart for every figure; the highest bar is the coloured one */
function AnSeg({label, value, onChange, options}) {
  const ref = useSlidePill(value);
  return <div className="an-seg" role="group" aria-label={label} ref={ref}><span className="slide-pill" aria-hidden="true" />
    {options.map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
function ViewSwitch({value, onChange}) {
  const ref = useSlidePill(value);
  return <div className="mf-view" role="group" aria-label="Chart style" ref={ref}><span className="slide-pill" aria-hidden="true" />
    {[['line', 'Lines'], ['bar', 'Bars']].map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
function AnShell({eyebrow, title, chip, seg, note, children}) {
  return <Card className="an-card" eyebrow={eyebrow} title={title} actions={chip}>
    {seg}<div className="an-body">{children}</div>
    {note && <span className="an-note">{note}</span>}
  </Card>;
}
function AnCard({eyebrow, title, chip, seg, labels, values, int, axis, tt, unit, what, note}) {
  const top = values.lastIndexOf(Math.max(...values));
  return <Card className="an-card" eyebrow={eyebrow} title={title} actions={chip}>
    {seg}
    <Combo key={values.join()} int={int} height={170} label={eyebrow} labels={labels} axis={axis} title={tt || (i => labels[i])}
      bars={[{color: 'var(--series-b)', values: values.map((v, i) => i === top ? v : 0)}, {color: 'var(--bar-dim)', values: values.map((v, i) => i === top ? 0 : v)}]}
      rows={i => [[i === top ? 'var(--series-b)' : 'var(--bar-dim)', what, unit(values[i])]]} />
    {note && <span className="an-note">{note}</span>}
  </Card>;
}

const Arrow = ({href, label}) => <a className="arrow-btn" href={href} aria-label={label}><Icon name="arrowUpRight" /></a>;
const lower = t => t[0].toLowerCase() + t.slice(1);


export default function Home() {
  const [f, set] = useFilters('home', {pol: '', plan: '', period: 'ytd', from: 0, to: MONTHS.length - 1});
  const {first, last, pols, inScope, inPeriod, L, months, byM, isDec, dec, lives} = dashData(f);
  const dClaims = q => { const s = [q, f.pol && 'pol=' + f.pol].filter(Boolean).join('&'); return '#/claims' + (s ? '?' + s : ''); };
  const paid = L.filter(c => c.st === 'Paid'), rej = L.filter(c => c.st === 'Rejected'), pre = L.filter(c => c.type === 'Pre-auth'), rei = L.filter(c => c.type === 'Reimbursement');
  const outC = L.filter(c => c.st === 'Approved'), apprAmt = sum(dec, 'appr'), docsL = L.filter(c => c.st === 'Documents pending').sort((a, b) => a.m - b.m || a.day - b.day);
  const attn = attention(), openItems = attn.reduce((t, r) => t + r[3], 0), most = attn.find(r => r[0] && r[3] > 0);
  const monthOpts = MONTHS.map((m, i) => [i, yr(m)]);

  /* premium: with a plan chosen, a policy's premium is shared by the plan's lives on it */
  const premOf = p => f.plan ? p.prem * polLives(p).filter(x => x.e.plan === f.plan).length / Math.max(1, polLives(p).length) : p.prem;
  const prem = pols.reduce((s, p) => s + premOf(p), 0);
  /* by policy year: past years from the dummy history, the current year live */
  const share = p => premOf(p) / p.prem, r1k = n => Math.round(n / 1000) * 1000;
  const premY = pols.map(p => [...HIST[p.id].prem.map(x => r1k(p.prem * x * share(p))), premOf(p)]);
  const paidY = pols.map(p => [...HIST[p.id].prem.map((x, k) => r1k(p.prem * x * HIST[p.id].paid[k] * share(p))), sum(CLAIMS.filter(c => inScope(c) && c.pol === p.id && c.st === 'Paid'), 'paid')]);
  const pv = PYEARS.map((_, i) => premY.reduce((s, y) => s + y[i], 0)), pd = PYEARS.map((_, i) => paidY.reduce((s, y) => s + y[i], 0));
  const yTitle = i => 'Policy year ' + PYEARS[i] + (i === PYEARS.length - 1 ? ' (to date)' : '');

  const pools = pols.filter(p => DET[p.id].pool).map(p => ({
    p, size: DET[p.id].pool, used: sum(S.poolOf(p.id).filter(inPeriod), 'appr'),
    com: R.brItems().filter(x => x.st === 'Approved' && x.src === 'pool' && x.c.pol === p.id && inPeriod(x.c)).reduce((s, x) => s + x.appr, 0),
  }));
  const pSize = pools.reduce((s, x) => s + x.size, 0), pUsed = pools.reduce((s, x) => s + x.used + x.com, 0);

  // money chart's own filters: claim type, who the patient is, which lines, lines or bars
  const [cf, setCf] = useState({type: '', who: '', show: ['appr', 'paid'], view: 'line'});
  const cOk = c => (!cf.type || c.type === cf.type) && (!cf.who || (cf.who === 'emp') === (c.rel === 'Self'));
  const cL = L.filter(cOk), cBy = byM.map(a => a.filter(cOk));
  const SERIES = [['bill', 'Billed', 'var(--series-a)', a => sum(a, 'billed')], ['appr', 'Approved', 'var(--st-appr)', a => sum(a.filter(isDec), 'appr')], ['paid', 'Paid', 'var(--st-paid)', a => sum(a, 'paid')]];
  const shown = SERIES.filter(s => cf.show.includes(s[0])).map(([, name, color, get]) => ({name, color, values: cBy.map(get)}));
  const toggle = k => setCf(c => ({...c, show: c.show.includes(k) ? (c.show.length > 1 ? c.show.filter(x => x !== k) : c.show) : [...c.show, k]}));
  // Policy analytics: the same bar chart in all three cards, each with its own filter
  const [af, setAf] = useState({prem: '', who: '', type: ''});
  const premPick = af.prem && pols.some(p => p.id === af.prem) ? pols.filter(p => p.id === af.prem) : pols;
  const premV = PYEARS.map((_, i) => premPick.reduce((t, p) => t + premY[pols.indexOf(p)][i], 0));
  const livePick = lives.filter(x => !af.who || (af.who === 'emp') === (x.rel === 'Self'));
  const liveV = months.map((_, i) => livePick.filter(x => joinM(x) <= first + i).length);
  const liveJoin = months.reduce((b, _, i) => { const n = livePick.filter(x => joinM(x) === first + i && first + i > 0).length; return n > b.max ? {max: n, i} : b; }, {max: 0, i: 0});
  const clmV = byM.map(a => a.filter(c => !af.type || c.type === af.type).length);

  const GEN = [['Men', 'var(--g-men)', 'Male'], ['Women', 'var(--g-women)', 'Female'], ['Prefer not to say', 'var(--g-other)', 'Prefer not to say']];
  const ages = GEN.map(g => S.DBANDS.map((_, k) => dec.filter(c => S.dBand(c.age) === k && S.MEMBY[c.code].gender === g[2])));

  const hosp = dec.filter(c => HOSP.includes(c.hosp)), ht = sum(hosp, 'appr');
  const panel = ht ? Math.round((ht - sum(hosp.filter(c => c.hosp === 'Non-panel clinic'), 'appr')) / ht * 100) : 0;
  const top = [...new Set(L.map(c => c.emp))].map(id => { const a = L.filter(c => c.emp === id); return {id, n: a.length, amt: sum(a.filter(isDec), 'appr')}; }).sort((a, b) => b.n - a.n || b.amt - a.amt).slice(0, 5);

  const polsOfEnd = r => r.pol ? [r.pol] : [...new Set((r.emp ? empOf(r.emp).members : r.people || []).flatMap(x => x.pols || R.polsFor(x.rel)))];
  const endPlan = r => r.plan || (r.emp ? empOf(r.emp).plan : ''), endM = r => (r.sent.getFullYear() - 2026) * 12 + r.sent.getMonth() - 3;
  // the other analytics cards: each has its own small filter
  const [bf, setBf] = useState({pol: '', age: 'amt', rel: '', care: 'amt', prov: 'amt', emp: 'n'});
  const LY = PYEARS.length - 1, pPick = bf.pol && pols.some(p => p.id === bf.pol) ? pols.filter(p => p.id === bf.pol) : pols;
  const pv2 = PYEARS.map((_, i) => pPick.reduce((t, p) => t + premY[pols.indexOf(p)][i], 0)), pd2 = PYEARS.map((_, i) => pPick.reduce((t, p) => t + paidY[pols.indexOf(p)][i], 0));
  const ageV = ages.map(row => row.map(a => bf.age === 'amt' ? sum(a, 'appr') : a.length));
  const ageTop = ageV.reduce((b, row, j) => row.reduce((bb, v, k) => v > bb.v ? {v, j, k} : bb, b), {v: 0, j: 0, k: 0});
  const REL = [['Employees', ['Self']], ['Spouses', ['Spouse']], ['Children', ['Son', 'Daughter']], ['Parents', ['Father', 'Mother']]];
  const relV = REL.map(([, r]) => { const lv = lives.filter(x => r.includes(x.rel)).length, cl = L.filter(c => r.includes(c.rel) && (!bf.rel || c.type === bf.rel)).length; return lv ? Math.round(cl / lv * 100) : 0; });
  const relTop = {v: Math.max(...relV), n: REL[relV.lastIndexOf(Math.max(...relV))][0]};
  const careI = CARE.map(([n]) => { const a = L.filter(c => c.care === n), amt = sum(a.filter(isDec), 'appr'); return [n, bf.care === 'amt' ? amt : a.length, '', '']; }).sort((x, y) => y[1] - x[1]);
  const careTot = careI.reduce((t, x) => t + x[1], 0);
  const provI = HOSP.map(h => { const a = dec.filter(c => c.hosp === h), amt = sum(a, 'appr'); return [h === 'Non-panel clinic' ? 'Non-panel hospitals and clinics' : h, bf.prov === 'amt' ? amt : a.length, h === 'Non-panel clinic' ? 'var(--warn)' : '', '']; }).sort((x, y) => y[1] - x[1]).slice(0, 5);
  const empAll = [...new Set(L.map(c => c.emp))].map(id => { const a = L.filter(c => c.emp === id); return {id, n: a.length, amt: sum(a.filter(isDec), 'appr')}; });
  const empN = empAll.length, topE = [...empAll].sort((x, y) => bf.emp === 'n' ? y.n - x.n || y.amt - x.amt : y.amt - x.amt || y.n - x.n).slice(0, 5);
  const EN = R.ENDS.filter(r => (!f.pol || polsOfEnd(r).includes(f.pol)) && (!f.plan || !endPlan(r) || endPlan(r) === f.plan) && endM(r) >= first && endM(r) <= last);
  const effects = EN.map(R.premEffect).filter(v => v != null);
  const types = Object.keys(R.EN_TYPES).map(t => [t, EN.filter(r => r.type === t)]).filter(x => x[1].length), emax = Math.max(1, ...types.map(x => x[1].length));

  /* the six key figures, each with its month-by-month line */
  const spark = (vals, color, label, show) => months.map((m, i) => ({v: vals[i], label: m, title: yr(m), rows: [[color, label, show(vals[i])]]}));
  const cnt = test => byM.map(a => a.filter(test).length);
  const preProc = pre.filter(c => PROC.includes(c.st)).length;
  const kfig = [
    {l: 'Paid claims', v: fmt(paid.length), chip: ['ok', 'Settled and paid'], c: 'var(--st-paid)', vals: cnt(c => c.st === 'Paid'), g: 'Claims', note: `PKR ${sh(sum(paid, 'paid'))} paid`, href: dClaims('st=Paid'), show: fmt},
    {l: 'Approved, not yet paid (PKR)', v: sh(sum(outC, 'appr')), chip: ['warn', `${outC.length} ${outC.length === 1 ? 'claim' : 'claims'}`], c: 'var(--st-docs)', vals: byM.map(a => sum(a.filter(c => c.st === 'Approved'), 'appr')), g: 'Money', note: 'Waiting for payment', href: dClaims('st=Approved'), show: v => 'PKR ' + fmt(v)},
    {l: 'Average approved (PKR)', v: sh(dec.length ? apprAmt / dec.length : 0), chip: ['', 'per claim'], c: 'var(--st-appr)', vals: byM.map(a => { const d = a.filter(isDec); return d.length ? Math.round(sum(d, 'appr') / d.length) : 0; }), g: 'Money', note: 'Approved or paid claims', href: dClaims(''), show: v => 'PKR ' + fmt(v)},
    {l: 'Pre-auth (cashless)', v: fmt(pre.length), chip: ['', `${preProc} being processed`, dClaims('type=Pre-auth&st=processing')], c: 'var(--st-proc)', vals: cnt(c => c.type === 'Pre-auth'), g: 'Claims', note: 'Paid directly to the hospital', href: dClaims('type=Pre-auth'), show: fmt},
    {l: 'Reimbursement claims', v: fmt(rei.length), chip: ['teal', pct(rei.length, L.length) + ' of claims'], c: 'var(--series-b)', vals: cnt(c => c.type === 'Reimbursement'), g: 'Claims', note: 'Employee paid, claimed back', href: dClaims('type=Reimbursement'), show: fmt},
    {l: 'Rejected claims', v: fmt(rej.length), chip: ['err', pct(rej.length, L.length) + ' of claims'], c: 'var(--st-rej)', vals: cnt(c => c.st === 'Rejected'), g: 'Claims', note: 'Declined after review', href: dClaims('st=Rejected'), show: fmt},
  ];
  const groups = S.SGROUPS.map(g => [g, L.filter(c => g[2].includes(c.st)).length]), gmax = Math.max(1, ...groups.map(x => x[1]));
  const settled = L.length ? Math.round(paid.length / L.length * 100) : 0;
  const emps = lives.filter(x => x.rel === 'Self').length, paidAmt = sum(paid, 'paid');
  const fkey = [f.period, f.pol, f.plan, f.from, f.to].join('|');

  return <>
    <Greeting />

    <div className="r8-bar" role="group" aria-label="Filters for the whole page">
      <FilterChip label="Period" value={f.period} onChange={period => set({period})} options={S.DPERIODS} />
      <FilterChip label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...POL.map(p => [p.id, p.name])]} />
      <FilterChip label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
      {f.period === 'custom' && <><FilterChip label="From" value={f.from} onChange={v => set({from: +v})} options={monthOpts} /><FilterChip label="To" value={f.to} onChange={v => set({to: +v})} options={monthOpts} /></>}
      <span className="cc-spacer" />
      <DownloadMenu items={[['CSV', 'This page\'s figures as a spreadsheet', () => exportCsv(f), 'csv']]} />
    </div>

    <section className="r8-cards" aria-label={`Summary, ${lower(periodLabel(f))}`}>
      <a className="rcard" href="#/insured"><Ring tone="blue" value={emps} total={lives.length} text={pct(emps, lives.length)} />
        <span className="rcard__t"><span className="rcard__l">Lives covered</span><b><CountUp value={lives.length} format={fmt} /></b><small>{fmt(emps)} employees · {fmt(lives.length - emps)} family</small></span></a>
      <a className="rcard" href={dClaims('')}><Ring tone="teal" value={paid.length} total={L.length} text={settled + '%'} />
        <span className="rcard__t"><span className="rcard__l">Claims intimated</span><b><CountUp value={L.length} format={fmt} /></b><small>{settled}% already paid</small></span></a>
      <a className="rcard" href={dClaims('st=Paid')}><Ring tone="green" value={paidAmt} total={apprAmt} text={pct(paidAmt, apprAmt)} />
        <span className="rcard__t"><span className="rcard__l">Paid amount (PKR)</span><b><CountUp value={paidAmt} format={sh} /></b><small>{pct(paidAmt, apprAmt)} of {sh(apprAmt)} approved</small></span></a>
      <a className="rcard" href={dClaims('st=Documents pending')}><Ring tone="amber" value={docsL.length} total={openItems} text={`${docsL.length}/${openItems}`} />
        <span className="rcard__t"><span className="rcard__l">Documents pending</span><b><CountUp value={docsL.length} /></b><small>{docsL.length ? `of ${openItems} open items · oldest ${docsL[0].date}` : 'Nothing waiting'}</small></span></a>
    </section>

    <QuickActions />

    <div className="home-trio">
      <Card title="Claims settled" sub={`Paid out of all claims, ${lower(periodLabel(f))}`} actions={<Arrow href={dClaims('st=Paid')} label="See paid claims" />}>
        <div className="gauge-wrap"><TickGauge pct={settled} color="var(--st-paid)" label={`${settled}% of claims paid`} />
          <div className="gauge-wrap__mid"><b>{settled}<small>%</small></b><span className="cc-sub">{paid.length} of {L.length} claims</span></div></div>
        <div className="gauge-ends"><span>0%</span><span>100%</span></div>
      </Card>
      <Card title="Where claims stand" sub={`${fmt(L.length)} claims, by status`}>
        <div className="cols" key={fkey}>{groups.map(([g, v]) => { const on = v ? Math.max(1, Math.round(v / gmax * 14)) : 0;
          return <a key={g[0]} href={dClaims('st=' + g[3])} aria-label={`${g[0]}: ${v} claims`}><b>{v}</b>
            <span className="cols__stack" aria-hidden="true">{Array.from({length: 14}, (_, k) => <i key={k} style={k < on ? {background: g[1], animationDelay: `${k * 28}ms`} : undefined} className={k < on ? 'is-on' : undefined} />)}</span>
            <span className="cols__l">{g[0]}</span></a>; })}</div>
      </Card>
      {most ? <Card className="urgent">
        <svg viewBox="0 0 80 80" width="76" height="76" aria-hidden="true"><circle cx="40" cy="40" r="32" fill="none" stroke="var(--track)" strokeWidth="7" />
          <circle className="urgent__val" cx="40" cy="40" r="32" fill="none" stroke="var(--warn)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${Math.max(4, most[3] / openItems * 201)} 201`} transform="rotate(-90 40 40)" />
          <text x="40" y="47" textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--ink)">{openItems}</text></svg>
        <span className="cc-label">Most urgent of {openItems} open items</span>
        <h3>{most[3]} {lower(most[1])}</h3>
        <p>{most[2]}.</p>
        <a className="cc-btn cc-btn--primary" href={most[4]}>Open these <Icon name="arrowRight" /></a>
      </Card> : <Card className="urgent urgent--calm"><span className="cc-label">Needs your attention</span><h3>Nothing is waiting on you</h3><p>New items show here as soon as they come in.</p></Card>}
    </div>

    <div className="sec-head"><h2>Key figures</h2><span className="cc-sub">Each small line is the figure month by month, {lower(periodLabel(f))}</span></div>
    <div className="kgrid">{kfig.map(k => <Card key={k.l} className="kcard">
      <div className="kcard__top"><span className="cc-label">{k.l}</span><Arrow href={k.href} label={'See ' + k.l.toLowerCase()} /></div>
      <div className="kcard__v"><span className="big-num">{k.v}</span>{k.chip[2] ? <a className="chip" href={k.chip[2]}>{k.chip[1]}</a> : <span className={`chip${k.chip[0] ? ' chip--' + k.chip[0] : ''}`}>{k.chip[1]}</span>}</div>
      <Spark bare color={k.c} items={spark(k.vals, k.c, k.l, k.show)} />
      <div className="kcard__foot"><span><i className="key-dot" style={{background: k.c}} />{k.g}</span><span aria-hidden="true">·</span><span>{k.note}</span></div>
    </Card>)}</div>

    <Card className="money-card" eyebrow="Claims money · by month" title="Approved and paid" actions={<div className="legend-vals">
      {SERIES.map(([k, name, color, get]) => <button type="button" key={k} className="lgt" aria-pressed={cf.show.includes(k)} onClick={() => toggle(k)} title={(cf.show.includes(k) ? 'Hide ' : 'Show ') + name.toLowerCase()}>
        <i className="key-dot" style={{background: color}} />{name} <b>{sh(get(cL))}</b></button>)}
      <span><i className="key-dot" style={{background: 'var(--warn)'}} />Not yet paid <b className="db-warn">{sh(sum(cL.filter(c => c.st === 'Approved'), 'appr'))}</b></span></div>}>
      <div className="mf-bar">
        <ChipSelect label="Claim type" value={cf.type} onChange={type => setCf(c => ({...c, type}))} options={[['', 'All claims'], ['Pre-auth', 'Pre-auth (cashless)'], ['Reimbursement', 'Reimbursement']]} />
        <ChipSelect label="Patient" value={cf.who} onChange={who => setCf(c => ({...c, who}))} options={[['', 'Everyone'], ['emp', 'Employees'], ['fam', 'Family']]} />
        <span className="mf-note">{fmt(cL.length)} {cL.length === 1 ? 'claim' : 'claims'}</span>
        <ViewSwitch value={cf.view} onChange={view => setCf(c => ({...c, view}))} />
      </div>
      <Combo key={cf.view + cf.type + cf.who + cf.show.join()} label="Claims money by month" labels={months} axis={ax} title={i => yr(months[i])} height={260}
        lines={cf.view === 'line' ? shown : []} bars={cf.view === 'bar' ? shown : []} group
        rows={i => [...SERIES.map(([, name, color, get]) => [color, name, 'PKR ' + fmt(get(cBy[i]))]), ['', 'Claims', fmt(cBy[i].length)]]} />
    </Card>

    {pSize > 0 && <section className="pool-strip" aria-label="Corporate pool">
      <span className="pool-strip__ic" aria-hidden="true"><Icon name="money" /></span>
      <span className="pool-strip__t"><b>Corporate pool</b><small>PKR {sh(pUsed)} used of {sh(pSize)}{f.plan ? ', plan ' + f.plan : ''}</small></span>
      <div className="pool-strip__bars">{pools.map(x => { const left = Math.max(0, x.size - x.used - x.com), used = Math.round((x.used + x.com) / x.size * 100);
        return <div key={x.p.id} title={`PKR ${fmt(left)} left`}><span className="pool-strip__l">{x.p.short} · {used}%<em>PKR {sh(left)} left</em></span>
          <div className="cc-bar" role="img" aria-label={`${x.p.short} pool: PKR ${fmt(x.used)} paid on claims, ${fmt(x.com)} agreed on claim revisions, of ${fmt(x.size)}`}><span style={{width: x.used / x.size * 100 + '%'}} /><span className="warn" style={{width: x.com / x.size * 100 + '%'}} /></div></div>; })}</div>
      <span className="chip chip--teal">{Math.round(pUsed / pSize * 100)}% used</span>
    </section>}

    <div className="home-two">
      <Card className="attn-card" title="Needs your attention" actions={<span className={`chip${openItems ? ' chip--warn' : ''}`}>{openItems} open</span>}>
        {openItems ? <div className="attn">{attn.filter(x => x[3]).map(([warn, t, s, v, h], i) => <a className={`attn-row${warn ? ' attn-row--warn' : ''}${i === 0 ? ' attn-row--top' : ''}`} href={h} key={t}>
          <span className="attn-ic" aria-hidden="true"><Icon name={ATTN_ICON.find(([k]) => t.startsWith(k))?.[1] || 'info'} /></span>
          <span className="attn-t"><b>{t}</b><small>{s}</small></span><span className="attn-n">{v}</span><Icon name="chevron" className="cc-chev" />
        </a>)}</div> : <p className="cc-empty">Nothing needs you right now.</p>}
      </Card>
      <LatestClaims L={L} />
    </div>

    <div className="sec-head"><h2>Policy analytics</h2><span className="cc-sub">{periodLabel(f)}{f.pol ? ' · ' + POL.find(p => p.id === f.pol).short : ''}{f.plan ? ' · plan ' + f.plan : ''}</span></div>
    <div className="cc-row3 an-row">
      <AnCard eyebrow="Premium (PKR) · by policy year" title={sh(premV[premV.length - 1])} chip={<a className="chip" href="#/policy">{premPick.length} {premPick.length === 1 ? 'policy' : 'policies'}</a>}
        seg={<AnSeg label="Policy" value={af.prem} onChange={prem => setAf(x => ({...x, prem}))} options={[['', 'All'], ...pols.map(p => [p.id, p.short])]} />}
        labels={PYEARS.map(y => 'FY' + y.slice(-2))} values={premV} axis={ax} tt={yTitle} unit={v => 'PKR ' + fmt(v)} what="Premium"
        note={premV.length > 1 && premV[premV.length - 2] ? `${premV[premV.length - 1] >= premV[premV.length - 2] ? 'Up' : 'Down'} ${pct(Math.abs(premV[premV.length - 1] - premV[premV.length - 2]), premV[premV.length - 2])} on last policy year.` : ''} />
      <AnCard eyebrow="Lives covered · by month end" title={fmt(liveV[liveV.length - 1] ?? 0)} chip={<span className="chip chip--ok">+{fmt(livePick.filter(x => joinM(x) > 0).length)} after 1 Apr</span>}
        seg={<AnSeg label="Who" value={af.who} onChange={who => setAf(x => ({...x, who}))} options={[['', 'Everyone'], ['emp', 'Employees'], ['fam', 'Family']]} />}
        labels={months} values={liveV} int axis={ax} tt={i => yr(months[i])} unit={fmt} what="Covered by month end"
        note={liveJoin.max ? `Most joined in ${yr(months[liveJoin.i])}: ${liveJoin.max} ${liveJoin.max === 1 ? 'person' : 'people'}.` : 'Nobody new joined after the start of the year.'} />
      <AnCard eyebrow="Claims · by month" title={fmt(clmV.reduce((t, v) => t + v, 0))} chip={<span className="chip">claims intimated</span>}
        seg={<AnSeg label="Claim type" value={af.type} onChange={type => setAf(x => ({...x, type}))} options={[['', 'All'], ['Pre-auth', 'Pre-auth'], ['Reimbursement', 'Reimbursement']]} />}
        labels={months} values={clmV} int axis={ax} tt={i => yr(months[i])} unit={fmt} what="Claims intimated"
        note={clmV.some(Boolean) ? `Busiest month: ${yr(months[clmV.lastIndexOf(Math.max(...clmV))])}, ${Math.max(...clmV)} claims.` : 'No claims in this period.'} />
    </div>

    <div className="cc-row3 an-row">
      <AnShell eyebrow="Premium and claims paid · by year" title={pct(pd2[LY], pv2[LY]) + ' paid'} chip={<span className="chip">this year</span>}
        seg={<AnSeg label="Policy" value={bf.pol} onChange={pol => setBf(x => ({...x, pol}))} options={[['', 'All'], ...pols.map(p => [p.id, p.short])]} />}
        note={LY ? `Last policy year, claims paid ${pct(pd2[LY - 1], pv2[LY - 1])} of premium. This year is to date.` : ''}>
        <Legend items={[['Premium', 'var(--st-proc)'], ['Claims paid', 'var(--st-paid)']]} />
        <Combo key={'pp' + bf.pol} group height={170} label="Premium against claims paid, by policy year" labels={PYEARS.map(y => 'FY' + y.slice(-2))} axis={ax} title={yTitle}
          bars={[{color: 'var(--st-proc)', values: pv2}, {color: 'var(--st-paid)', values: pd2}]}
          rows={i => [['var(--st-proc)', 'Premium' + (f.plan ? ', plan ' + f.plan : ''), 'PKR ' + fmt(pv2[i])], ['var(--st-paid)', 'Claims paid', 'PKR ' + fmt(pd2[i])], ['', 'Paid out of premium', pct(pd2[i], pv2[i])]]} />
      </AnShell>
      <AnShell eyebrow="Claims · by patient age and gender" title={ageTop.v ? 'Age ' + S.DBANDS[ageTop.k] : '–'} chip={ageTop.v ? <span className="chip">{GEN[ageTop.j][0]}</span> : null}
        seg={<AnSeg label="Measure" value={bf.age} onChange={age => setBf(x => ({...x, age}))} options={[['amt', 'Approved amount'], ['n', 'Claims']]} />}
        note={ageTop.v ? `Highest: ${GEN[ageTop.j][0].toLowerCase()} aged ${S.DBANDS[ageTop.k]}, ${bf.age === 'amt' ? 'PKR ' + sh(ageTop.v) : ageTop.v + ' claims'}.` : 'No decided claims in this period.'}>
        <Legend items={GEN.map(g => [g[0], g[1]])} />
        <Combo key={'ag' + bf.age} group int={bf.age === 'n'} height={170} label="Claims by age group and gender" labels={S.DBANDS} axis={bf.age === 'amt' ? ax : String} title={i => 'Age ' + S.DBANDS[i]}
          bars={GEN.map((g, j) => ({color: g[1], values: ageV[j]}))}
          rows={i => GEN.map((g, j) => [g[1], g[0], `PKR ${fmt(sum(ages[j][i], 'appr'))} · ${ages[j][i].length} claims`])} />
      </AnShell>
      <AnCard eyebrow="Claims per 100 lives · by relation" title={relTop.v + ' per 100'} chip={<span className="chip">{relTop.n}</span>}
        seg={<AnSeg label="Claim type" value={bf.rel} onChange={rel => setBf(x => ({...x, rel}))} options={[['', 'All'], ['Pre-auth', 'Pre-auth'], ['Reimbursement', 'Reimbursement']]} />}
        labels={REL.map(r => r[0])} values={relV} int axis={String} tt={i => REL[i][0]} unit={v => v + ' per 100 lives'} what="Claims"
        note={`${relTop.n} claim most often: ${relTop.v} claims for every 100 lives covered.`} />
    </div>

    <div className="cc-row3 an-row">
      <AnShell eyebrow="Claims · by type of care" title={bf.care === 'amt' ? 'PKR ' + sh(careTot) : fmt(careTot)} chip={<span className="chip">{bf.care === 'amt' ? 'approved' : 'claims'}</span>}
        seg={<AnSeg label="Measure" value={bf.care} onChange={care => setBf(x => ({...x, care}))} options={[['amt', 'Approved amount'], ['n', 'Claims']]} />}
        note={careI[0] && careI[0][1] ? `${careI[0][0]}: ${pct(careI[0][1], careTot)} of the ${bf.care === 'amt' ? 'approved amount' : 'claims'}.` : ''}>
        <HBars key={'cr' + bf.care} format={bf.care === 'amt' ? v => 'PKR ' + sh(v) : v => v + (v === 1 ? ' claim' : ' claims')} items={careI} />
      </AnShell>
      <AnShell eyebrow="Providers · top 5" title={ht ? panel + '%' : '–'} chip={<span className="chip">at panel hospitals</span>}
        seg={<AnSeg label="Measure" value={bf.prov} onChange={prov => setBf(x => ({...x, prov}))} options={[['amt', 'Approved amount'], ['n', 'Claims']]} />}
        note={provI[0] ? `Top provider: ${provI[0][0]}, ${bf.prov === 'amt' ? 'PKR ' + sh(provI[0][1]) : provI[0][1] + ' claims'}.` : ''}>
        {ht > 0 && <div className="an-split"><div className="cc-bar" role="img" aria-label={`Panel ${panel}%, non-panel ${100 - panel}%`}><span style={{width: panel + '%', background: 'var(--series-b)'}} /><span style={{width: 100 - panel + '%', background: 'var(--warn)'}} /></div>
          <Legend items={[[`Panel ${panel}%`, 'var(--series-b)'], [`Non-panel ${100 - panel}%`, 'var(--warn)']]} /></div>}
        <HBars key={'pv' + bf.prov} format={bf.prov === 'amt' ? v => 'PKR ' + sh(v) : v => v + (v === 1 ? ' claim' : ' claims')} items={provI} />
      </AnShell>
      <AnShell eyebrow="Employees · top 5" title={fmt(empN)} chip={<span className="chip">employees claimed</span>}
        seg={<AnSeg label="Rank by" value={bf.emp} onChange={emp => setBf(x => ({...x, emp}))} options={[['n', 'Claims'], ['amt', 'Approved amount']]} />}
        note={topE[0] ? `${empOf(topE[0].id).name} leads, with ${bf.emp === 'n' ? topE[0].n + ' claims' : 'PKR ' + sh(topE[0].amt) + ' approved'} for the family.` : ''}>
        <HBars key={'em' + bf.emp} format={bf.emp === 'n' ? v => v + (v === 1 ? ' claim' : ' claims') : v => 'PKR ' + sh(v)} onPick={i => go('#/person/' + topE[i].id)}
          items={topE.map(x => [`${empOf(x.id).name} · ${x.id}`, bf.emp === 'n' ? x.n : x.amt, '', ''])} />
      </AnShell>
    </div>

    <div className="home-split">
      <Card flush className="pw-card" title="Policy-wise claims" eyebrow="Claims · by policy" sub="Select a policy to see its claims">
        <Table heads={['Policy', '#Claims', '#Pre-auth', '#Reimb.', '#Rejected', '#Approved (PKR)', '#Paid (PKR)']}>
          {pols.map(p => { const a = L.filter(c => c.pol === p.id); return <Row key={p.id} href={'#/claims?pol=' + p.id}>
            <td className="strong"><a href={'#/claims?pol=' + p.id}><i className="key-dot" style={{background: `var(--pol-${p.id})`}} />{p.short}</a></td><td className="num">{a.length}</td><td className="num">{a.filter(c => c.type === 'Pre-auth').length}</td><td className="num">{a.filter(c => c.type === 'Reimbursement').length}</td><td className="num">{a.filter(c => c.st === 'Rejected').length}</td><td className="num">{fmt(sum(a.filter(isDec), 'appr'))}</td><td className="num strong">{fmt(sum(a, 'paid'))}</td>
          </Row>; })}
          <tr className="pw-total"><td>Total</td><td className="num">{L.length}</td><td className="num">{L.filter(c => c.type === 'Pre-auth').length}</td><td className="num">{L.filter(c => c.type === 'Reimbursement').length}</td><td className="num">{L.filter(c => c.st === 'Rejected').length}</td><td className="num">{fmt(sum(dec, 'appr'))}</td><td className="num">{fmt(sum(L, 'paid'))}</td></tr>
        </Table>
        <div className="pw-share"><span className="cc-label">Share of the approved amount</span>
          <div className="cc-bar cc-bar--lg" role="img" aria-label={pols.map(p => `${p.short} ${pct(sum(dec.filter(c => c.pol === p.id), 'appr'), sum(dec, 'appr'))}`).join(', ')}>{pols.map(p => <span key={p.id} style={{width: (sum(dec, 'appr') ? sum(dec.filter(c => c.pol === p.id), 'appr') / sum(dec, 'appr') * 100 : 0) + '%', background: `var(--pol-${p.id})`}} />)}</div>
          <Legend items={pols.map(p => [`${p.short} ${pct(sum(dec.filter(c => c.pol === p.id), 'appr'), sum(dec, 'appr'))}`, `var(--pol-${p.id})`])} /></div>
      </Card>
      <div>
        <Card eyebrow="Endorsements · by type and status" title="Endorsements sent" actions={<a className="cc-btn cc-btn--secondary cc-btn--sm" href="#/requests?sec=endorse">All endorsements</a>}>
          <div className="db-figs">{[['Sent', fmt(EN.length)], ['Open', fmt(EN.filter(r => R.EN_OPEN.includes(r.st)).length)], ['Premium added (PKR)', sh(effects.filter(v => v > 0).reduce((s, v) => s + v, 0))], ['Premium saved (PKR)', sh(Math.abs(effects.filter(v => v < 0).reduce((s, v) => s + v, 0)))]]
            .map(([l, v]) => <div key={l}><span className="cc-label">{l}</span><span className="cc-stat">{v}</span></div>)}</div>
          <Legend items={S.EN_GROUPS.map(g => [g[0], g[1]])} />
          {types.length ? <div className="cc-rows">{types.map(([t, a]) => { const parts = S.EN_GROUPS.map(g => [g, a.filter(r => g[2].includes(r.st)).length]).filter(x => x[1]);
            return <a className="r" key={t} href="#/requests?sec=endorse" aria-label={`${R.EN_TYPES[t]}: ${a.length}, ${parts.map(([g, k]) => g[0].toLowerCase() + ' ' + k).join(', ')}`}>
              <span className="r__top"><span className="n">{R.EN_TYPES[t]}</span><span className="v">{a.length}</span></span>
              <span className="cc-bar" style={{width: a.length / emax * 100 + '%'}}>{parts.map(([g, k]) => <span key={g[0]} style={{width: k / a.length * 100 + '%', background: g[1]}} />)}</span></a>; })}</div>
            : <p className="cc-empty">No endorsements were sent in this period.</p>}
        </Card>
      </div>
    </div>
  </>;
}
