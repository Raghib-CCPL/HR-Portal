import {useEffect, useState} from 'react';
import Icon from '../components/Icon';
import {Card, Tag, Person, InHeader, ChipSelect, CountUp} from '../components/ui';
import {Combo, TickGauge, type TipRow} from '../components/charts';
import EndorsementForm from '../forms/EndorsementForm';
import RevisionForm from '../forms/RevisionForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {wbAttn} from '../data/wellbeing';
import {useFilters, openModal, go} from '../lib/store';
import {useEndorsements, useRevisions} from '../api/queries';
import type {Claim, EnType, Endorsement, Revision} from '../api/schema';
import {CLAIMS, EMP, DET, MONTHS, fmt, sh, ax, sum, yr, pct, periodLabel, dashData, lower, soFarOf, type DashF} from './dash/data';
import {DashFilters, Ring, ViewSwitch, Arrow, type ChartView} from './dash/parts';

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
  const end = (type: EnType) => () => openModal('New endorsement', <EndorsementForm type={type} />, true);
  /* icon, label, hint, what it does, colour */
  const actions: [string, string, string, () => void, string][] = [['userPlus', 'Add employee', 'or a dependent', end('add'), 'main'], ['userMinus', 'Remove from cover', 'Employee or family', end('del'), 'red'],
    ['swap', 'Change a plan', 'After a grade change', end('plan'), 'teal'], ['claim', 'Claim revision', 'Ask the insurer again', () => openModal('Claim revision request', <RevisionForm />, true), 'amber'],
    ['download', 'Forms and lists', 'PDF downloads', () => go('#/downloads'), 'blue']];
  const [main, ...rest] = actions;
  return <section className="qa3" aria-label="Quick actions">
    <button type="button" className="qa3__main" title={main[2]} onClick={main[3]}><span className="qa3__ic" aria-hidden="true"><Icon name={main[0]} /></span>{main[1]}</button>
    <div className="qa3__bar">{rest.map(([icon, label, hint, run, tone]) => <button type="button" key={label} className={`qa3__b qa3__b--${tone}`} title={hint} onClick={run}>
      <span className="qa3__ic" aria-hidden="true"><Icon name={icon} /></span>{label}</button>)}</div>
  </section>;
}
/* the company-wide to-do list; the filters do not apply to it. Each item: warn, title, hint, count, link */
type Attn = [boolean, string, string, number, string];
function attention(ends: Endorsement[], revs: Revision[]): Attn[] {
  const docs = CLAIMS.filter(c => c.st === 'Documents pending').sort((a, b) => a.m - b.m || a.day - b.day);
  const docsItem: Attn[] = docs.length ? [[true, 'Claims waiting for documents', `Oldest: ${docs[0].doc.toLowerCase()} for ${docs[0].name}, claim received ${docs[0].date}`, docs.length, '#/claims?st=Documents pending']] : [];
  return [
    ...docsItem,
    ...wbAttn().map(([, t, s, v, h]): Attn => [true, t, s, v, h]),
    [true, 'Families close to their yearly limit', 'Over 90% of a limit used', EMP.filter(e => S.famPct(e) >= .9).length, '#/insured?near=1'],
    [true, 'Claim revisions needing documents', 'The insurer asked for documents before deciding', revs.filter(r => r.st === 'Documents required').length, '#/requests?sec=benefit&st=Documents required'],
    [false, 'Endorsements that need information', 'The insurer asked a question before endorsing', ends.filter(r => r.st === 'Information needed').length, '#/requests?sec=endorse&st=Information needed'],
  ];
}

const ATTN_ICON: [string, string][] = [['Claims waiting', 'file'], ['Workplace', 'heart'], ['Families', 'users'], ['Claim revisions', 'claim'], ['Endorsements', 'swap']];
const LC_TABS: [string, string, string][] = [['', 'All', 'var(--accent)'], ['Processing', 'Being processed', 'var(--st-proc)'], ['Documents pending', 'Docs pending', 'var(--st-docs)'], ['Approved', 'Approved', 'var(--st-appr)'], ['Paid', 'Paid', 'var(--st-paid)'], ['Rejected', 'Rejected', 'var(--st-rej)']];

/* Home: the latest claims, with a status filter and an amount that is never just a dash */
function LatestClaims({L}: {L: Claim[]}) {
  const [st, setSt] = useState('');
  const list = st ? L.filter(c => c.st === st) : L, rows = list.slice(0, 5);
  const amount = (c: Claim) => S.apprM(c) !== '–' ? [fmt(c.appr), c.st === 'Paid' ? 'paid' : 'approved'] : c.st === 'Rejected' ? ['–', 'not covered'] : [fmt(c.billed), 'billed'];
  return <Card className="lc-card" title="Latest claim updates" actions={<ChipSelect<string> label="Status" value={st} onChange={setSt} options={LC_TABS.map(([v, l]) => [v, `${l} · ${v ? L.filter(x => x.st === v).length : L.length}`])} />}>
    {rows.length ? <div className="lc-feed">{rows.map(c => { const [amt, what] = amount(c); return <a className="lc-row" key={c.no} href={'#/claim/' + c.no}>
      <Person name={c.name} sub={`${c.no} · ${c.rel}`} /><Tag st={c.st} /><span className="lc-amt"><b>{amt}</b><small>{what}</small></span></a>; })}</div>
      : <p className="cc-empty">No claims with this status in this period.</p>}
    <div className="lc-foot"><span>{rows.length} of {fmt(list.length)} {st ? st.toLowerCase() + ' ' : ''}{list.length === 1 ? 'claim' : 'claims'}</span>
      <a href={'#/claims' + (st ? '?st=' + st : '')}>See all <Icon name="arrowRight" /></a></div>
  </Card>;
}



export default function Home() {
  const [f, set] = useFilters<DashF>('home', {pol: '', plan: '', period: 'ytd', from: 0, to: MONTHS.length - 1});
  const ends = useEndorsements(), revs = useRevisions();
  const {last, pols, inPeriod, L, months, byM, isDec, dec, lives} = dashData(f);
  const dClaims = (q: string) => { const s = [q, f.pol && 'pol=' + f.pol].filter(Boolean).join('&'); return '#/claims' + (s ? '?' + s : ''); };
  const paid = L.filter(c => c.st === 'Paid');
  const apprAmt = sum(dec, 'appr'), docsL = L.filter(c => c.st === 'Documents pending').sort((a, b) => a.m - b.m || a.day - b.day);
  const attn = attention(ends, revs), openItems = attn.reduce((t, r) => t + r[3], 0), most = attn.find(r => r[0] && r[3] > 0);


  const pools = pols.filter(p => DET[p.id].pool).map(p => ({
    p, size: DET[p.id].pool, used: sum(S.poolOf(p.id).filter(inPeriod), 'appr'),
    com: revs.flatMap(r => r.items).filter(x => x.st === 'Approved' && x.src === 'pool' && R.claimOf(x.no).pol === p.id && inPeriod(R.claimOf(x.no))).reduce((s, x) => s + x.appr, 0),
  }));
  const pSize = pools.reduce((s, x) => s + x.size, 0), pUsed = pools.reduce((s, x) => s + x.used + x.com, 0);

  // money chart's own filters: claim type, who the patient is, which lines, lines or bars
  const [cf, setCf] = useState<{type: string, who: string, show: string[], view: ChartView}>({type: '', who: '', show: ['appr', 'paid'], view: 'line'});
  const cOk = (c: Claim) => (!cf.type || c.type === cf.type) && (!cf.who || (cf.who === 'emp') === (c.rel === 'Self'));
  const cL = L.filter(cOk), cBy = byM.map(a => a.filter(cOk));
  /* key, name, colour, the figure for a list of claims */
  const SERIES: [string, string, string, (a: Claim[]) => number][] = [['bill', 'Billed', 'var(--series-a)', a => sum(a, 'billed')], ['appr', 'Approved', 'var(--st-appr)', a => sum(a.filter(isDec), 'appr')], ['paid', 'Paid', 'var(--st-paid)', a => sum(a, 'paid')]];
  const shown = SERIES.filter(s => cf.show.includes(s[0])).map(([, name, color, get]) => ({name, color, values: cBy.map(get)}));
  const toggle = (k: string) => setCf(c => ({...c, show: c.show.includes(k) ? (c.show.length > 1 ? c.show.filter(x => x !== k) : c.show) : [...c.show, k]}));




  const groups = S.SGROUPS.map(g => [g, L.filter(c => g[2].includes(c.st)).length] as const), gmax = Math.max(1, ...groups.map(x => x[1]));
  const settled = L.length ? Math.round(paid.length / L.length * 100) : 0;
  const emps = lives.filter(x => x.rel === 'Self').length, paidAmt = sum(paid, 'paid');
  const fkey = [f.period, f.pol, f.plan, f.from, f.to].join('|');

  return <>
    <Greeting />

    <DashFilters f={f} set={set} />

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

    <Card className="money-card" eyebrow="Claims money · by month" title="Approved and paid" actions={<div className="legend-vals">
      {SERIES.map(([k, name, color, get]) => <button type="button" key={k} className="lgt" aria-pressed={cf.show.includes(k)} onClick={() => toggle(k)} title={(cf.show.includes(k) ? 'Hide ' : 'Show ') + name.toLowerCase()}>
        <i className="key-dot" style={{background: color}} />{name} <b>{sh(get(cL))}</b></button>)}
      <span><i className="key-dot" style={{background: 'var(--warn)'}} />Not yet paid <b className="db-warn">{sh(sum(cL.filter(c => c.st === 'Approved'), 'appr'))}</b></span></div>}>
      <div className="mf-bar">
        <ChipSelect label="Claim type" value={cf.type} onChange={type => setCf(c => ({...c, type}))} options={[['', 'All claims'], ['Pre-auth', 'Pre-auth (cashless)'], ['Reimbursement', 'Reimbursement']]} />
        <ChipSelect label="Patient" value={cf.who} onChange={who => setCf(c => ({...c, who}))} options={[['', 'Everyone'], ['emp', 'Employees'], ['fam', 'Family']]} />
        <span className="mf-note" role="status">{fmt(cL.length)} {cL.length === 1 ? 'claim' : 'claims'}</span>
        <ViewSwitch value={cf.view} onChange={view => setCf(c => ({...c, view}))} />
      </div>
      <Combo key={cf.view + cf.type + cf.who + cf.show.join()} label="Claims money by month" soFar={soFarOf(last)} labels={months} axis={ax} title={i => yr(months[i])} height={260}
        lines={cf.view === 'line' ? shown : []} bars={cf.view === 'bar' ? shown : []} group
        rows={i => [...SERIES.map(([, name, color, get]): TipRow => [color, name, 'PKR ' + fmt(get(cBy[i]))]), ['', 'Claims', fmt(cBy[i].length)]]} />
    </Card>

    {pSize > 0 && <section className="pool-strip" aria-label="Corporate pool">
      <span className="pool-strip__ic" aria-hidden="true"><Icon name="money" /></span>
      <span className="pool-strip__t"><b>Corporate pool</b><small>PKR {sh(pUsed)} used of {sh(pSize)}{f.plan ? ', plan ' + f.plan : ''}</small></span>
      <div className="pool-strip__bars">{pools.map(x => { const left = Math.max(0, x.size - x.used - x.com), used = Math.round((x.used + x.com) / x.size * 100);
        return <div key={x.p.id} title={`PKR ${fmt(left)} left`}><span className="pool-strip__l">{x.p.short} · {used}%<em>PKR {sh(left)} left</em></span>
          <div className="cc-bar" role="img" aria-label={`${x.p.short} pool: PKR ${fmt(x.used)} paid on claims, ${fmt(x.com)} agreed on claim revisions, of ${fmt(x.size)}`}><span style={{width: x.used / x.size * 100 + '%'}} /><span className="warn" style={{width: x.com / x.size * 100 + '%'}} /></div></div>; })}</div>
      <span className="chip chip--teal">{Math.round(pUsed / pSize * 100)}% used</span>
    </section>}

    <a className="to-reports" href="#/reports"><span className="to-reports__ic" aria-hidden="true"><Icon name="chart" /></span><span><b>Reports</b><small>Key figures, premium, lives, claims by age, care, providers and more</small></span><Icon name="arrowRight" className="cc-chev" /></a>

    <div className="home-two">
      <Card className="attn-card" title="Needs your attention" actions={<span className={`chip${openItems ? ' chip--warn' : ''}`}>{openItems} open</span>}>
        {openItems ? <div className="attn">{attn.filter(x => x[3]).map(([warn, t, s, v, h], i) => <a className={`attn-row${warn ? ' attn-row--warn' : ''}${i === 0 ? ' attn-row--top' : ''}`} href={h} key={t}>
          <span className="attn-ic" aria-hidden="true"><Icon name={ATTN_ICON.find(([k]) => t.startsWith(k))?.[1] || 'info'} /></span>
          <span className="attn-t"><b>{t}</b><small>{s}</small></span><span className="attn-n">{v}</span><Icon name="chevron" className="cc-chev" />
        </a>)}</div> : <p className="cc-empty">Nothing needs you right now.</p>}
      </Card>
      <LatestClaims L={L} />
    </div>


  </>;
}
