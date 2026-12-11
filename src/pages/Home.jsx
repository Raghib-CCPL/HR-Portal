import {useEffect, useState} from 'react';
import Icon from '../components/Icon.jsx';
import {Card, StatCards, Table, Row, Tag, Select, Person} from '../components/ui.jsx';
import {Combo, Spark, Donut, HBars, Legend} from '../components/charts.jsx';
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

/* greeting, the date in Karachi, and the things HR does most */
function Welcome({open}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const h = now.getHours();
  const stamp = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Karachi', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(now);
  const end = type => () => openModal('New endorsement', <EndorsementForm type={type} />, true);
  const actions = [['userPlus', 'Add employee or dependent', end('add')], ['userMinus', 'Remove from cover', end('del')], ['swap', 'Change a plan', end('plan')],
    ['claim', 'Request claim revision', () => openModal('Claim revision request', <RevisionForm />, true)], ['download', 'Forms and panel lists', () => go('#/downloads')]];
  return (
    <section className="welcome">
      <div>
        <span className="cc-stamp db-live"><i className="cc-dot" aria-hidden="true" />Live · {stamp} PKT</span>
        <h1 className="cc-page-title">{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, Sara</h1>
        <p>{fmt(EMP.length)} employees and {fmt(MEMBERS.length - EMP.length)} family members are covered at Acme Textiles. {open > 0 ? <><b>{open} items</b> need your attention.</> : 'Nothing needs your attention.'}</p>
      </div>
      <div className="quick" role="group" aria-label="Quick actions">
        {actions.map(([icon, label, run]) => <button type="button" key={label} onClick={run}><span className="stat-icon"><Icon name={icon} /></span>{label}</button>)}
      </div>
    </section>
  );
}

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

export default function Home() {
  const [f, set] = useFilters('home', {pol: '', plan: '', period: 'ytd', from: 0, to: MONTHS.length - 1});
  const {first, last, pols, inScope, inPeriod, L, months, byM, isDec, dec, lives} = dashData(f);
  const dClaims = q => { const s = [q, f.pol && 'pol=' + f.pol].filter(Boolean).join('&'); return '#/claims' + (s ? '?' + s : ''); };
  const paid = L.filter(c => c.st === 'Paid'), rej = L.filter(c => c.st === 'Rejected'), pre = L.filter(c => c.type === 'Pre-auth'), rei = L.filter(c => c.type === 'Reimbursement');
  const outC = L.filter(c => c.st === 'Approved'), apprAmt = sum(dec, 'appr'), docsN = L.filter(c => c.st === 'Documents pending').length;
  const attn = attention(), openItems = attn.reduce((t, r) => t + r[3], 0);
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
    return {v: cov, label: m, title: yr(m), rows: [['var(--accent)', 'Covered by month end', fmt(cov)], ['', k ? 'Joined this month' : 'Covered from the start', fmt(add)]]};
  });
  const pools = pols.filter(p => DET[p.id].pool).map(p => ({
    p, size: DET[p.id].pool, used: sum(S.poolOf(p.id).filter(inPeriod), 'appr'),
    com: R.brItems().filter(x => x.st === 'Approved' && x.src === 'pool' && x.c.pol === p.id && inPeriod(x.c)).reduce((s, x) => s + x.appr, 0),
  }));
  const pSize = pools.reduce((s, x) => s + x.size, 0), pUsed = pools.reduce((s, x) => s + x.used + x.com, 0);

  const mAppr = byM.map(a => sum(a.filter(isDec), 'appr')), mPaid = byM.map(a => sum(a, 'paid')), mBill = byM.map(a => sum(a, 'billed'));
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

  const kpis = [
    ['Policies', pols.length, '#/policy', 'In force this policy year'],
    ['Paid claims', fmt(paid.length), dClaims('st=Paid'), 'Settled and paid'],
    ['Reimbursement claims', fmt(rei.length), dClaims('type=Reimbursement'), 'Employee paid, claimed back'],
    ['Pre-auth (cashless)', fmt(pre.length), dClaims('type=Pre-auth'), 'Paid directly to the hospital'],
    ['Pre-auth being processed', pre.filter(c => PROC.includes(c.st)).length, dClaims('type=Pre-auth&st=processing'), 'Not paid or rejected yet'],
    ['Rejected claims', rej.length, dClaims('st=Rejected'), 'Declined after review'],
    ['Approved, not yet paid', outC.length, dClaims('st=Approved'), 'Claims'],
    ['Not yet paid (PKR)', sh(sum(outC, 'appr')), dClaims('st=Approved'), 'Approved amount'],
    ['Average approved (PKR)', sh(dec.length ? apprAmt / dec.length : 0), dClaims(''), 'Per approved or paid claim'],
  ];

  return <>
    <Welcome open={openItems} />

    <div className="cc-filters" role="group" aria-label="Overview filters and export">
      <div className="cc-filters__main">
        <Select aria-label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...POL.map(p => [p.id, p.name])]} />
        <Select aria-label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
        <Select aria-label="Period" value={f.period} onChange={period => set({period})} options={S.DPERIODS} />
        {f.period === 'custom' && <div className="cc-filters__grp"><Select aria-label="From month" value={f.from} onChange={v => set({from: +v})} options={monthOpts} /><span className="cc-sub">to</span><Select aria-label="To month" value={f.to} onChange={v => set({to: +v})} options={monthOpts} /></div>}
      </div>
      <div className="cc-filters__end"><button type="button" className="cc-btn cc-btn--secondary" onClick={() => exportCsv(f)}><Icon name="download" />Export (CSV)</button></div>
    </div>

    <StatCards items={[
      {label: 'Lives covered', value: fmt(lives.length), note: 'Employees and dependents', icon: 'users', href: '#/insured'},
      {label: 'Claims intimated', value: fmt(L.length), note: periodLabel(f), icon: 'claim', href: dClaims('')},
      {label: 'Paid amount (PKR)', value: sh(sum(paid, 'paid')), note: `On ${paid.length} paid claims`, icon: 'money', tone: 'ok', href: dClaims('st=Paid')},
      {label: 'Documents pending', value: docsN, note: 'Waiting on employees', icon: 'alert', tone: 'warn', href: dClaims('st=Documents pending')},
    ]} />

    <div className="cc-split">
      <Card flush title="Latest claim updates" sub="Select a claim to see what happens next" actions={<a className="cc-btn cc-btn--ghost" href="#/claims">All claims</a>}>
        <Table heads={['Employee', 'Status and next step', 'Hospital or service', '#Approved (PKR)']}>
          {L.slice(0, 6).map(c => <Row key={c.no} href={'#/claim/' + c.no}>
            <td><Person name={c.name} sub={<><a href={'#/claim/' + c.no}>{c.no}</a> · {c.rel}</>} /></td><td className="wrap"><Tag st={c.st} /><div className="cc-sub">{S.nextStep(c)}</div></td><td className="wrap">{c.hosp}</td><td className="num strong">{S.apprM(c)}</td>
          </Row>)}
        </Table>
      </Card>
      <Card title="Needs your attention" sub="Things you can help move today" actions={<span className="cc-count">{openItems}</span>}>
        <div className="cc-list">{attn.map(([warn, t, s, v, h]) => <a className="cc-item" href={h} key={t}>
          <span className="cc-item__text"><span className="cc-item__title">{t}</span><span className={`cc-item__flag${warn ? ' cc-item__flag--warn' : ''}`}>{s}</span></span><span className="cc-item__value">{v}</span><Icon name="chevron" className="cc-chev" />
        </a>)}</div>
      </Card>
    </div>

    <h2 className="section-title">Policy analytics</h2>
    <div className="db-top">
      <div className="db-minis">
        <Card className="db-mini">
          <span className="cc-eyebrow">Premium (PKR) · this year</span><span className="cc-kpi">{sh(prem)}</span>
          <span className="cc-sub">{pols.length} {pols.length === 1 ? 'policy' : 'policies'}, for the policy year{f.plan ? `, plan ${f.plan}'s share by lives` : ''}</span>
          <Legend items={polColors} />
          <Combo label="Premium per policy by policy year" labels={PYEARS.map(y => 'FY' + y.slice(-2))} height={120} axis={ax} title={yTitle}
            lines={pols.map((p, j) => ({color: `var(--pol-${p.id})`, values: premY[j]}))} rows={i => pols.map((p, j) => [`var(--pol-${p.id})`, p.short, 'PKR ' + fmt(premY[j][i])])} />
        </Card>
        <Card className="db-mini">
          <span className="cc-eyebrow">Lives covered · now</span><span className="cc-kpi">{fmt(lives.length)}</span>
          <span className="cc-sub"><b className="ok-ink">+{fmt(lives.filter(x => joinM(x) > 0).length)}</b> joined after 1 Apr · employees and dependents</span>
          <Spark items={covered} />
        </Card>
        <Card className="db-mini">
          <span className="cc-eyebrow">Corporate pool used</span><span className="cc-kpi">{pSize ? Math.round(pUsed / pSize * 100) + '%' : 'None'}</span>
          <span className="cc-sub">{pSize ? `PKR ${sh(pUsed)} of ${sh(pSize)}, ${pools.length} ${pools.length === 1 ? 'pool' : 'pools'}${f.plan ? ', used by plan ' + f.plan : ''}` : 'No corporate pool on this policy'}</span>
          <div className="db-pools">{pools.map(x => <div className="db-pool" key={x.p.id}>
            <div><span>{x.p.short}</span><span className="v">{Math.round((x.used + x.com) / x.size * 100)}% · PKR {fmt(Math.max(0, x.size - x.used - x.com))} left</span></div>
            <div className="cc-bar" role="img" aria-label={`${x.p.short} pool: PKR ${fmt(x.used)} paid on claims, ${fmt(x.com)} agreed on claim revisions, of ${fmt(x.size)}`}><span style={{width: x.used / x.size * 100 + '%'}} /><span className="warn" style={{width: x.com / x.size * 100 + '%'}} /></div>
          </div>)}</div>
        </Card>
      </div>
      <Card className="db-main" eyebrow="Claims money · by month" title="Approved and paid" actions={<Legend items={[['Approved', 'var(--series-a)'], ['Paid', 'var(--series-b)']]} />}>
        <div className="db-figs">{[['Billed (PKR)', sh(sum(L, 'billed'))], ['Approved (PKR)', sh(apprAmt)], ['Paid (PKR)', sh(sum(paid, 'paid'))], ['Approved, not yet paid (PKR)', sh(sum(outC, 'appr')), true]]
          .map(([l, v, w]) => <div key={l}><span className="cc-label">{l}</span><span className={`cc-stat${w ? ' db-warn' : ''}`}>{v}</span></div>)}</div>
        <Combo fill label="Approved and paid amount by month" labels={months} axis={ax} title={i => yr(months[i])}
          lines={[{color: 'var(--series-a)', values: mAppr}, {color: 'var(--series-b)', values: mPaid}]}
          rows={i => [['', 'Billed', 'PKR ' + fmt(mBill[i])], ['var(--series-a)', 'Approved', 'PKR ' + fmt(mAppr[i])], ['var(--series-b)', 'Paid', 'PKR ' + fmt(mPaid[i])], ['', 'Claims', fmt(byM[i].length)]]} />
      </Card>
    </div>

    <section className="cc-ribbon" aria-label="Headline figures">{kpis.map(([l, v, href, t]) => <a key={l} href={href}><span className="cc-kpi">{v}</span><span className="cc-eyebrow">{l}</span><span className="cc-sub">{t}</span></a>)}</section>

    <div className="cc-row3">
      <Card eyebrow="Claims · by status" title="Where claims stand">
        <Donut center={fmt(L.length)} sub="claims" items={S.SGROUPS.map(g => ({label: g[0], color: g[1], v: L.filter(c => g[2].includes(c.st)).length, href: dClaims('st=' + g[3])}))} />
      </Card>
      <Card eyebrow="Claims · by month" title="Claims intimated by month">
        <Combo fill int label="Claims intimated by month" labels={months} axis={ax} title={i => yr(months[i])}
          bars={[{color: 'var(--accent)', values: mN.map((v, i) => i === peak ? v : 0)}, {color: 'var(--bar-dim)', values: mN.map((v, i) => i === peak ? 0 : v)}]}
          rows={i => [[i === peak ? 'var(--accent)' : 'var(--bar-dim)', 'Claims intimated', fmt(mN[i])], ['', 'Pre-auth', fmt(byM[i].filter(c => c.type === 'Pre-auth').length)], ['', 'Reimbursement', fmt(byM[i].filter(c => c.type === 'Reimbursement').length)], ['', 'Paid', fmt(byM[i].filter(c => c.st === 'Paid').length)]]} />
      </Card>
      <Card eyebrow="Claims · by type of care" title="What the claims were for">
        <HBars format={v => 'PKR ' + sh(v)} items={CARE.map(([n]) => { const a = L.filter(c => c.care === n); return [n, sum(a.filter(isDec), 'appr'), '', fmt(a.length)]; }).sort((a, b) => b[1] - a[1])} />
      </Card>
    </div>

    <div className="cc-row3">
      <Card eyebrow="Premium · by policy year" title="Premium vs claims paid" actions={<Legend items={[['Premium', 'var(--series-a)'], ['Claims paid', 'var(--st-paid)']]} />}>
        <Combo fill label="Premium against claims paid, by policy year" labels={PYEARS} axis={ax} title={yTitle}
          lines={[{color: 'var(--series-a)', values: pv}, {color: 'var(--st-paid)', values: pd}]}
          rows={i => [['var(--series-a)', 'Premium' + (f.plan ? ', plan ' + f.plan : ''), 'PKR ' + fmt(pv[i])], ['var(--st-paid)', 'Claims paid', 'PKR ' + fmt(pd[i])], ['', 'Paid out of premium', pct(pd[i], pv[i])]]} />
      </Card>
      <Card eyebrow="Claims · by patient age and gender" title="Approved amount by age group" actions={<Legend items={GEN.map(g => [g[0], g[1]])} />}>
        <Combo fill group label="Approved amount by age group and gender" labels={S.DBANDS} axis={ax} title={i => 'Age ' + S.DBANDS[i]}
          bars={GEN.map((g, j) => ({color: g[1], values: ages[j].map(a => sum(a, 'appr'))}))}
          rows={i => GEN.map((g, j) => [g[1], g[0], `PKR ${fmt(sum(ages[j][i], 'appr'))} · ${ages[j][i].length}`])} />
      </Card>
      <Card eyebrow="Providers · by amount" title="Top 5 providers">
        {ht > 0 && <div className="cc-stack tight"><div className="cc-bar" role="img" aria-label={`Panel ${panel}%, non-panel ${100 - panel}%`}><span style={{width: panel + '%', background: 'var(--series-a)'}} /><span style={{width: 100 - panel + '%', background: 'var(--warn)'}} /></div>
          <Legend items={[[`Panel ${panel}%`, 'var(--series-a)'], [`Non-panel ${100 - panel}%`, 'var(--warn)']]} /></div>}
        <HBars format={v => 'PKR ' + sh(v)} items={HOSP.map(h => { const a = dec.filter(c => c.hosp === h); return [h === 'Non-panel clinic' ? 'Non-panel hospitals and clinics' : h, sum(a, 'appr'), h === 'Non-panel clinic' ? 'var(--warn)' : '', fmt(a.length)]; }).sort((a, b) => b[1] - a[1]).slice(0, 5)} />
      </Card>
    </div>

    <div className="cc-row3">
      <Card eyebrow="Employees · by number of claims" title="Top 5 employees by claims" sub="Claims for the employee and their family">
        <HBars format={v => v + (v === 1 ? ' claim' : ' claims')} onPick={i => go('#/person/' + top[i].id)} items={top.map(x => [`${empOf(x.id).name} · ${x.id}`, x.n, '', 'PKR ' + sh(x.amt) + ' approved'])} />
      </Card>
      <Card eyebrow="Claims · per 100 lives · by relation" title="How often each group claims">
        <HBars format={v => v + ' per 100'} items={[['Employees', ['Self']], ['Spouses', ['Spouse']], ['Children', ['Son', 'Daughter']], ['Parents', ['Father', 'Mother']]].map(([n, r]) => {
          const lv = lives.filter(x => r.includes(x.rel)).length, cl = L.filter(c => r.includes(c.rel)).length; return [n, lv ? Math.round(cl / lv * 100) : 0, '', `${fmt(cl)} claims, ${fmt(lv)} lives`]; })} />
      </Card>
      <Card eyebrow="Endorsements · by type and status" title="Endorsements sent" actions={<a className="cc-btn cc-btn--ghost cc-btn--sm" href="#/requests?sec=endorse">All endorsements</a>}>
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

    <Card flush title="Policy-wise claims" eyebrow="Claims · by policy" sub="Select a policy to see its claims">
      <Table heads={['Policy', '#Claims', '#Pre-auth', '#Reimb.', '#Rejected', '#Approved (PKR)', '#Paid (PKR)']}>
        {pols.map(p => { const a = L.filter(c => c.pol === p.id); return <Row key={p.id} href={'#/claims?pol=' + p.id}>
          <td className="strong"><a href={'#/claims?pol=' + p.id}>{p.short}</a></td><td className="num">{a.length}</td><td className="num">{a.filter(c => c.type === 'Pre-auth').length}</td><td className="num">{a.filter(c => c.type === 'Reimbursement').length}</td><td className="num">{a.filter(c => c.st === 'Rejected').length}</td><td className="num">{fmt(sum(a.filter(isDec), 'appr'))}</td><td className="num">{fmt(sum(a, 'paid'))}</td></Row>; })}
      </Table>
    </Card>
  </>;
}
