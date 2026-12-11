import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import Icon from '../components/Icon.jsx';
import {Card, Table, Row, Tag, Person, InHeader, ChipSelect, CountUp} from '../components/ui.jsx';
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

const Arrow = ({href, label}) => <a className="arrow-btn" href={href} aria-label={label}><Icon name="arrowUpRight" /></a>;
const lower = t => t[0].toLowerCase() + t.slice(1);

/* the dark pill behind the chosen period: measured from the chosen button, so it slides when the period changes */
function useSegPill(dep) {
  const seg = useRef(null), pill = useRef(null);
  useLayoutEffect(() => {
    const box = seg.current, p = pill.current;
    if (!box || !p) return;
    const place = () => {
      const on = box.querySelector('button[aria-pressed="true"], .fchip--on');
      if (!on) { p.style.opacity = '0'; return; }
      const b = on.getBoundingClientRect(), r = box.getBoundingClientRect();
      p.style.width = b.width + 'px';
      p.style.transform = `translateX(${b.left - r.left - box.clientLeft + box.scrollLeft}px)`;
      p.style.opacity = '1';
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [dep]);
  return [seg, pill];
}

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
  const polColors = pols.map(p => [p.short, `var(--pol-${p.id})`]);

  const covered = months.map((m, i) => {
    const k = first + i, cov = lives.filter(x => joinM(x) <= k).length, add = lives.filter(x => joinM(x) === k).length;
    return {v: cov, label: m, title: yr(m), rows: [['var(--series-b)', 'Covered by month end', fmt(cov)], ['', k ? 'Joined this month' : 'Covered from the start', fmt(add)]]};
  });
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
  const mN = byM.map(a => a.length), peak = mN.indexOf(Math.max(...mN));

  const GEN = [['Men', 'var(--g-men)', 'Male'], ['Women', 'var(--g-women)', 'Female'], ['Prefer not to say', 'var(--g-other)', 'Prefer not to say']];
  const ages = GEN.map(g => S.DBANDS.map((_, k) => dec.filter(c => S.dBand(c.age) === k && S.MEMBY[c.code].gender === g[2])));

  const hosp = dec.filter(c => HOSP.includes(c.hosp)), ht = sum(hosp, 'appr');
  const panel = ht ? Math.round((ht - sum(hosp.filter(c => c.hosp === 'Non-panel clinic'), 'appr')) / ht * 100) : 0;
  const top = [...new Set(L.map(c => c.emp))].map(id => { const a = L.filter(c => c.emp === id); return {id, n: a.length, amt: sum(a.filter(isDec), 'appr')}; }).sort((a, b) => b.n - a.n || b.amt - a.amt).slice(0, 5);

  const polsOfEnd = r => r.pol ? [r.pol] : [...new Set((r.emp ? empOf(r.emp).members : r.people || []).flatMap(x => x.pols || R.polsFor(x.rel)))];
  const endPlan = r => r.plan || (r.emp ? empOf(r.emp).plan : ''), endM = r => (r.sent.getFullYear() - 2026) * 12 + r.sent.getMonth() - 3;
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
  const QUICK = [['mtd', 'Month to date'], ['quarter', 'Quarter'], ['ytd', 'Year to date']], MORE = S.DPERIODS.filter(([v]) => !QUICK.some(q => q[0] === v));
  const [segRef, pillRef] = useSegPill(f.period);
  const fkey = [f.period, f.pol, f.plan, f.from, f.to].join('|');

  return <>
    <Greeting />

    <div className="r8-bar" role="group" aria-label="Filters for the whole page">
      <div className="r8-seg" role="group" aria-label="Period" ref={segRef}>
        <span className="r8-seg__pill" ref={pillRef} aria-hidden="true" />
        {QUICK.map(([v, l]) => <button type="button" key={v} aria-pressed={f.period === v} onClick={() => set({period: v})}>{l}</button>)}
        <FilterChip label="More periods" placeholder="More" value={f.period} onChange={period => set({period})} options={MORE} />
      </div>
      <FilterChip label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...POL.map(p => [p.id, p.name])]} />
      <FilterChip label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
      {f.period === 'custom' && <><FilterChip label="From" value={f.from} onChange={v => set({from: +v})} options={monthOpts} /><FilterChip label="To" value={f.to} onChange={v => set({to: +v})} options={monthOpts} /></>}
      <button type="button" className="cc-btn cc-btn--secondary r8-export" onClick={() => exportCsv(f)}><Icon name="download" />Export (CSV)</button>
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
        <div className="mf-view" role="group" aria-label="Chart style">{[['line', 'Lines'], ['bar', 'Bars']].map(([v, l]) => <button type="button" key={v} aria-pressed={cf.view === v} onClick={() => setCf(c => ({...c, view: v}))}>{l}</button>)}</div>
      </div>
      <Combo key={cf.view + cf.type + cf.who + cf.show.join()} label="Claims money by month" labels={months} axis={ax} title={i => yr(months[i])} height={260}
        lines={cf.view === 'line' ? shown : []} bars={cf.view === 'bar' ? shown : []} group
        rows={i => [...SERIES.map(([, name, color, get]) => [color, name, 'PKR ' + fmt(get(cBy[i]))]), ['', 'Claims', fmt(cBy[i].length)]]} />
    </Card>

    <div className="home-split">
      <Card flush title="Latest claim updates" sub="Select a claim to see what happens next" actions={<a className="cc-btn cc-btn--secondary cc-btn--sm" href="#/claims">All claims <Icon name="arrowRight" /></a>}>
        <Table heads={['Employee', 'Status and next step', 'Hospital or service', '#Approved (PKR)']}>
          {L.slice(0, 6).map(c => <Row key={c.no} href={'#/claim/' + c.no}>
            <td><Person name={c.name} sub={<><a href={'#/claim/' + c.no}>{c.no}</a> · {c.rel}</>} /></td><td className="wrap"><Tag st={c.st} /><div className="cc-sub">{S.nextStep(c)}</div></td><td className="wrap">{c.hosp}</td><td className="num strong">{S.apprM(c)}</td>
          </Row>)}
        </Table>
      </Card>
      <div>
        <Card title="Needs your attention" sub="Things you can help move today" actions={<span className={`chip${openItems ? ' chip--warn' : ''}`}>{openItems} open</span>}>
          <div className="cc-list">{attn.map(([warn, t, s, v, h]) => <a className="cc-item" href={h} key={t}>
            <span className="attn-dot" style={{background: v ? (warn ? 'var(--warn)' : 'var(--st-proc)') : 'var(--track)'}} />
            <span className="cc-item__text"><span className="cc-item__title">{t}</span><span className={`cc-item__flag${warn && v ? ' cc-item__flag--warn' : ''}`}>{s}</span></span><span className="cc-item__value">{v}</span><Icon name="chevron" className="cc-chev" />
          </a>)}</div>
        </Card>
        <Card title="Corporate pool" sub={pSize ? `PKR ${sh(pUsed)} used of ${sh(pSize)}${f.plan ? ', by plan ' + f.plan : ''}` : 'No corporate pool on this policy'} actions={pSize ? <span className="chip chip--teal">{Math.round(pUsed / pSize * 100)}% used</span> : null}>
          <div className="db-pools">{pools.map(x => <div className="db-pool" key={x.p.id}>
            <div><span>{x.p.short}</span><span className="v">{Math.round((x.used + x.com) / x.size * 100)}% · PKR {fmt(Math.max(0, x.size - x.used - x.com))} left</span></div>
            <div className="cc-bar" role="img" aria-label={`${x.p.short} pool: PKR ${fmt(x.used)} paid on claims, ${fmt(x.com)} agreed on claim revisions, of ${fmt(x.size)}`}><span style={{width: x.used / x.size * 100 + '%'}} /><span className="warn" style={{width: x.com / x.size * 100 + '%'}} /></div>
          </div>)}</div>
        </Card>
      </div>
    </div>

    <div className="sec-head"><h2>Policy analytics</h2><span className="cc-sub">{periodLabel(f)}{f.pol ? ' · ' + POL.find(p => p.id === f.pol).short : ''}{f.plan ? ' · plan ' + f.plan : ''}</span></div>
    <div className="cc-row3">
      <Card eyebrow="Premium (PKR) · this year" title={sh(prem)} actions={<a className="chip" href="#/policy">{pols.length} {pols.length === 1 ? 'policy' : 'policies'}</a>}>
        <span className="cc-sub">For the policy year{f.plan ? `, plan ${f.plan}'s share by lives` : ''}</span>
        <Legend items={polColors} />
        <Combo label="Premium per policy by policy year" labels={PYEARS.map(y => 'FY' + y.slice(-2))} height={150} axis={ax} title={yTitle}
          lines={pols.map((p, j) => ({color: `var(--pol-${p.id})`, values: premY[j]}))} rows={i => pols.map((p, j) => [`var(--pol-${p.id})`, p.short, 'PKR ' + fmt(premY[j][i])])} />
      </Card>
      <Card eyebrow="Lives covered · now" title={fmt(lives.length)} actions={<span className="chip chip--ok">+{fmt(lives.filter(x => joinM(x) > 0).length)} after 1 Apr</span>}>
        <span className="cc-sub">Employees and dependents, by month end</span>
        <Spark items={covered} />
      </Card>
      <Card eyebrow="Claims · by month" title="Claims intimated by month">
        <Combo fill int label="Claims intimated by month" labels={months} axis={ax} title={i => yr(months[i])}
          bars={[{color: 'var(--series-b)', values: mN.map((v, i) => i === peak ? v : 0)}, {color: 'var(--bar-dim)', values: mN.map((v, i) => i === peak ? 0 : v)}]}
          rows={i => [[i === peak ? 'var(--series-b)' : 'var(--bar-dim)', 'Claims intimated', fmt(mN[i])], ['', 'Pre-auth', fmt(byM[i].filter(c => c.type === 'Pre-auth').length)], ['', 'Reimbursement', fmt(byM[i].filter(c => c.type === 'Reimbursement').length)], ['', 'Paid', fmt(byM[i].filter(c => c.st === 'Paid').length)]]} />
        <span className="cc-sub">Busiest month: {yr(months[peak])}, {mN[peak]} claims.</span>
      </Card>
    </div>

    <div className="cc-row3">
      <Card eyebrow="Claims · by type of care" title="What the claims were for">
        <HBars format={v => 'PKR ' + sh(v)} items={CARE.map(([n]) => { const a = L.filter(c => c.care === n); return [n, sum(a.filter(isDec), 'appr'), '', fmt(a.length)]; }).sort((a, b) => b[1] - a[1])} />
      </Card>
      <Card eyebrow="Premium · by policy year" title="Premium vs claims paid" actions={<Legend items={[['Premium', 'var(--st-proc)'], ['Claims paid', 'var(--st-paid)']]} />}>
        <Combo fill label="Premium against claims paid, by policy year" labels={PYEARS} axis={ax} title={yTitle}
          lines={[{color: 'var(--st-proc)', values: pv}, {color: 'var(--st-paid)', values: pd}]}
          rows={i => [['var(--st-proc)', 'Premium' + (f.plan ? ', plan ' + f.plan : ''), 'PKR ' + fmt(pv[i])], ['var(--st-paid)', 'Claims paid', 'PKR ' + fmt(pd[i])], ['', 'Paid out of premium', pct(pd[i], pv[i])]]} />
      </Card>
      <Card eyebrow="Claims · by patient age and gender" title="Approved amount by age group" actions={<Legend items={GEN.map(g => [g[0], g[1]])} />}>
        <Combo fill group label="Approved amount by age group and gender" labels={S.DBANDS} axis={ax} title={i => 'Age ' + S.DBANDS[i]}
          bars={GEN.map((g, j) => ({color: g[1], values: ages[j].map(a => sum(a, 'appr'))}))}
          rows={i => GEN.map((g, j) => [g[1], g[0], `PKR ${fmt(sum(ages[j][i], 'appr'))} · ${ages[j][i].length}`])} />
      </Card>
    </div>

    <div className="cc-row3">
      <Card eyebrow="Providers · by amount" title="Top 5 providers">
        {ht > 0 && <div className="cc-stack tight"><div className="cc-bar" role="img" aria-label={`Panel ${panel}%, non-panel ${100 - panel}%`}><span style={{width: panel + '%', background: 'var(--series-b)'}} /><span style={{width: 100 - panel + '%', background: 'var(--warn)'}} /></div>
          <Legend items={[[`Panel ${panel}%`, 'var(--series-b)'], [`Non-panel ${100 - panel}%`, 'var(--warn)']]} /></div>}
        <HBars format={v => 'PKR ' + sh(v)} items={HOSP.map(h => { const a = dec.filter(c => c.hosp === h); return [h === 'Non-panel clinic' ? 'Non-panel hospitals and clinics' : h, sum(a, 'appr'), h === 'Non-panel clinic' ? 'var(--warn)' : '', fmt(a.length)]; }).sort((a, b) => b[1] - a[1]).slice(0, 5)} />
      </Card>
      <Card eyebrow="Employees · by number of claims" title="Top 5 employees by claims" sub="Claims for the employee and their family">
        <HBars format={v => v + (v === 1 ? ' claim' : ' claims')} onPick={i => go('#/person/' + top[i].id)} items={top.map(x => [`${empOf(x.id).name} · ${x.id}`, x.n, '', 'PKR ' + sh(x.amt) + ' approved'])} />
      </Card>
      <Card eyebrow="Claims · per 100 lives · by relation" title="How often each group claims">
        <HBars format={v => v + ' per 100'} items={[['Employees', ['Self']], ['Spouses', ['Spouse']], ['Children', ['Son', 'Daughter']], ['Parents', ['Father', 'Mother']]].map(([n, r]) => {
          const lv = lives.filter(x => r.includes(x.rel)).length, cl = L.filter(c => r.includes(c.rel)).length; return [n, lv ? Math.round(cl / lv * 100) : 0, '', `${fmt(cl)} claims, ${fmt(lv)} lives`]; })} />
      </Card>
    </div>

    <div className="home-split">
      <Card flush title="Policy-wise claims" eyebrow="Claims · by policy" sub="Select a policy to see its claims">
        <Table heads={['Policy', '#Claims', '#Pre-auth', '#Reimb.', '#Rejected', '#Approved (PKR)', '#Paid (PKR)']}>
          {pols.map(p => { const a = L.filter(c => c.pol === p.id); return <Row key={p.id} href={'#/claims?pol=' + p.id}>
            <td className="strong"><a href={'#/claims?pol=' + p.id}>{p.short}</a></td><td className="num">{a.length}</td><td className="num">{a.filter(c => c.type === 'Pre-auth').length}</td><td className="num">{a.filter(c => c.type === 'Reimbursement').length}</td><td className="num">{a.filter(c => c.st === 'Rejected').length}</td><td className="num">{fmt(sum(a.filter(isDec), 'appr'))}</td><td className="num">{fmt(sum(a, 'paid'))}</td></Row>; })}
        </Table>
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
