/* Dashboard: the greeting and the money chart on the pale blue band, the key figures across it, then what needs HR */
import {useEffect, useState} from 'react';
import Icon from '../components/Icon';
import {Card, Tag, Table, Row, OpenCell, ChipSelect, CountUp, SectionHead, StatCards, type StatItem} from '../components/ui';
import {Combo, Spark, type TipRow} from '../components/charts';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {wbAttn} from '../data/wellbeing';
import {useFilters, newEndorsement, newRevision, go} from '../lib/store';
import {useEndorsements, useRevisions} from '../api/queries';
import type {Claim, Endorsement, Revision} from '../api/schema';
import {CLAIMS, EMP, DET, MONTHS, PROC, POL, fmt, sh, ax, sum, yr, pct, joinM, premOf, periodLabel, periodShort, dashData, soFarOf, type DashF} from './dash/data';
import {DashFilters, ExportButton, GaugeArc, MiniBars, ViewSwitch, type ChartView} from './dash/parts';

/* the live date in Karachi, and the greeting for that hour */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  return now;
}
const stampOf = (now: Date) => {
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Karachi', ...o}).format(now);
  return `${part({weekday: 'long'})} ${part({day: 'numeric', month: 'short', year: 'numeric'})} · ${part({hour: '2-digit', minute: '2-digit'})} PKT`;
};
const hello = (h: number) => h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';

/* what waits on HR, company-wide; the filters do not apply to it. Each row: title, hint, count, link, tone of the hint */
type AttnRow = [string, string, number, string, 'warn' | 'err'];
type AttnGroup = {name: string, color: string, rows: AttnRow[]};
function attention(ends: Endorsement[], revs: Revision[]): AttnGroup[] {
  const docs = CLAIMS.filter(c => c.st === 'Documents pending').sort((a, b) => a.m - b.m || a.day - b.day);
  return [
    {name: 'Claims', color: 'var(--teal)', rows: [
      ['Claims waiting for documents', docs.length ? `Oldest: ${docs[0].doc.toLowerCase()} for ${docs[0].name}, received ${docs[0].date}` : '', docs.length, '#/claims?st=Documents pending', 'warn'],
      ['Claim revisions needing documents', 'The insurer asked before deciding', revs.filter(r => r.st === 'Documents required').length, '#/requests?sec=benefit&st=Documents required', 'warn']]},
    {name: 'Employees', color: 'var(--success)', rows: [
      ['Families close to their yearly limit', 'Over 90% of a limit used', EMP.filter(e => S.famPct(e) >= .9).length, '#/insured?near=1', 'warn'],
      ...wbAttn().map(([, t, s, v, h]): AttnRow => [t, s, v, h, 'err'])]},
    {name: 'Endorsements', color: 'var(--sky)', rows: [
      ['Endorsements that need information', 'The insurer asked a question', ends.filter(r => r.st === 'Information needed').length, '#/requests?sec=endorse&st=Information needed', 'warn']]},
  ];
}

function NeedsAttention({groups}: {groups: AttnGroup[]}) {
  const of = (g: AttnGroup) => g.rows.reduce((t, r) => t + r[2], 0), total = groups.reduce((t, g) => t + of(g), 0);
  const docs = groups[0].rows[0][2];
  return <section className="cc-card attn" aria-labelledby="attnT">
    <div className="attn__head"><b className="attn__total"><CountUp value={total} /></b>
      <div><h2 className="sec-title" id="attnT">Needs your attention</h2><span className="cc-sub">{total ? 'Open items waiting on HR right now, across the company' : 'Nothing is waiting on you. New items show here as soon as they come in'}</span></div>
      {docs > 0 && <span className="cc-tag cc-tag--err">{docs} {docs === 1 ? 'claim needs' : 'claims need'} documents</span>}</div>
    {total > 0 && <div className="cc-bar attn__bar" role="img" aria-label={groups.map(g => `${g.name} ${of(g)}`).join(', ')}>{groups.filter(of).map(g => <span key={g.name} style={{flexGrow: of(g), background: g.color}} />)}</div>}
    <div className="attn__groups">{groups.map(g => <div className="attn__g" key={g.name}>
      <div className="attn__gh"><i className="cc-key" style={{background: g.color}} /><span className="cc-eyebrow">{g.name}</span><b>{of(g)}</b></div>
      {g.rows.some(r => r[2]) ? g.rows.filter(r => r[2]).map(([t, s, v, h, tone]) => <a className="attn__row" href={h} key={t}>
        <span><span>{t}</span><small className={tone + '-ink'}>{s}</small></span><b>{v}</b><Icon name="chevron" className="cc-chev" /></a>)
        : <p className="cc-sub attn__none">Nothing waiting.</p>}
    </div>)}</div>
  </section>;
}

/* every claim of the period, by where it stands now */
const FLOW: [string, string, string, string, (c: Claim) => boolean][] = [
  ['Being processed', 'hourglass', 'var(--st-proc)', 'moving', c => ['Processing', 'Intimated'].includes(c.st)],
  ['Documents pending', 'file', 'var(--st-docs)', 'Documents pending', c => c.st === 'Documents pending'],
  ['Approved, not paid', 'checkCircle', 'var(--st-appr)', 'Approved', c => c.st === 'Approved'],
  ['Paid', 'money', 'var(--st-paid)', 'Paid', c => c.st === 'Paid'],
  ['Rejected', 'crossCircle', 'var(--st-rej)', 'Rejected', c => c.st === 'Rejected'],
];

const LC_TABS: [string, string][] = [['', 'All'], ['Processing', 'Being processed'], ['Documents pending', 'Documents pending'], ['Approved', 'Approved'], ['Paid', 'Paid'], ['Rejected', 'Rejected']];
/* the latest claims, with a status filter and an amount that is never just a dash */
function LatestClaims({L}: {L: Claim[]}) {
  const [st, setSt] = useState('');
  const list = st ? L.filter(c => c.st === st) : L;
  const amount = (c: Claim) => S.apprM(c) !== '–' && c.st !== 'Rejected' ? [fmt(c.appr), c.st === 'Paid' ? 'paid' : 'approved'] : [fmt(c.billed), c.st === 'Rejected' ? 'billed, not covered' : 'billed'];
  return <Card flush title="Latest claim updates" sub={`${Math.min(6, list.length)} of ${fmt(list.length)} ${list.length === 1 ? 'claim' : 'claims'} in this period`}
    actions={<div className="cc-row"><ChipSelect<string> label="Status" value={st} onChange={setSt} options={LC_TABS.map(([v, l]) => [v, `${l} · ${v ? L.filter(x => x.st === v).length : L.length}`])} />
      <a className="cc-btn" href={'#/claims?' + (st ? 'st=' + st : 'all=1')}>View all</a></div>}>
    <Table empty="No claims with this status in this period." heads={['Claim no.', 'Patient', 'Received', 'Status', '#Amount (PKR)', '']}>
      {list.slice(0, 6).map(c => { const [amt, what] = amount(c); return <Row key={c.no} href={'#/claim/' + c.no}>
        <td className="m">{c.no}</td><td className="strong">{c.patient}<small>{c.rel === 'Self' ? 'Employee' : `${c.rel} of ${c.name}`}</small></td><td>{c.date}</td><td><Tag st={c.st} /></td>
        <td className="num">{amt}<small>{what}</small></td><OpenCell href={'#/claim/' + c.no} what={'claim ' + c.no} /></Row>; })}
    </Table>
  </Card>;
}

/* the things HR does most */
function QuickActions() {
  const actions: [string, string, string, () => void][] = [
    ['userPlus', 'Add employee or dependent', 'New joiner, spouse, child or parent', () => newEndorsement({type: 'add'})], ['userMinus', 'Remove from cover', 'An employee with their family, or one dependent', () => newEndorsement({type: 'del'})],
    ['swap', 'Change a plan', 'After a grade change', () => newEndorsement({type: 'plan'})], ['claim', 'Claim revision', 'Ask the insurer to look again', () => newRevision()],
    ['download', 'Forms and lists', 'PDF forms and panel lists', () => go('#/downloads')]];
  return <Card title="Quick actions"><div className="qa">{actions.map(([icon, label, hint, run]) => <button type="button" key={label} className="qa__b" onClick={run}>
    <span className="tile-ic" aria-hidden="true"><Icon name={icon} /></span><span><b>{label}</b><small>{hint}</small></span></button>)}</div></Card>;
}

export default function Home() {
  const [f, set] = useFilters<DashF>('home', {pol: '', plan: '', period: 'ytd', from: 0, to: MONTHS.length - 1});
  const now = useNow(), ends = useEndorsements(), revs = useRevisions();
  const {first, last, pols, inPeriod, L, months, byM, isDec, dec, lives} = dashData(f), per = periodShort(f);
  const dClaims = (q: string) => '#/claims?' + ([q, f.pol && 'pol=' + f.pol].filter(Boolean).join('&') || 'all=1');
  const count = (st: string) => L.filter(c => c.st === st).length;
  const paid = L.filter(c => c.st === 'Paid'), paidAmt = sum(paid, 'paid'), apprAmt = sum(dec, 'appr'), wait = L.filter(c => c.st === 'Approved'), docs = count('Documents pending');
  const settled = L.length ? Math.round(paid.length / L.length * 100) : 0;
  const emps = lives.filter(x => x.rel === 'Self').length, joined = lives.filter(x => joinM(x) > 0).length;
  const prem = pols.reduce((t, p) => t + premOf(p, f.plan), 0);

  const pools = pols.filter(p => DET[p.id].pool).map(p => ({
    p, size: DET[p.id].pool, used: sum(S.poolOf(p.id).filter(inPeriod), 'appr'),
    com: revs.flatMap(r => r.items).filter(x => x.st === 'Approved' && x.src === 'pool' && R.claimOf(x.no).pol === p.id && inPeriod(R.claimOf(x.no))).reduce((s, x) => s + x.appr, 0),
  }));
  const pSize = pools.reduce((s, x) => s + x.size, 0), pUsed = pools.reduce((s, x) => s + x.used + x.com, 0);
  const openEnds = ends.filter(r => R.EN_OPEN.includes(r.st)), stop = ends.filter(r => ['Rejected', 'Withdrawn'].includes(r.st)).length;

  /* the money chart's own filters: claim type, who the patient is, which lines, lines or bars */
  const [cf, setCf] = useState<{type: string, who: string, show: string[], view: ChartView}>({type: '', who: '', show: ['appr', 'paid'], view: 'line'});
  const cOk = (c: Claim) => (!cf.type || c.type === cf.type) && (!cf.who || (cf.who === 'emp') === (c.rel === 'Self'));
  const cL = L.filter(cOk), cBy = byM.map(a => a.filter(cOk));
  /* key, name, colour, the figure for a list of claims */
  const SERIES: [string, string, string, (a: Claim[]) => number][] = [['bill', 'Billed', 'var(--sky)', a => sum(a, 'billed')], ['appr', 'Approved', 'var(--series-a)', a => sum(a.filter(isDec), 'appr')], ['paid', 'Paid', 'var(--series-b)', a => sum(a, 'paid')]];
  const shown = SERIES.filter(s => cf.show.includes(s[0])).map(([, name, color, get]) => ({name, color, values: cBy.map(get)}));
  const toggle = (k: string) => setCf(c => ({...c, show: c.show.includes(k) ? (c.show.length > 1 ? c.show.filter(x => x !== k) : c.show) : [...c.show, k]}));

  const figures: StatItem[] = [
    {label: 'Premium this year (PKR)', value: sh(prem), pill: pols.length, note: pols.length === 1 ? 'policy' : 'policies', href: '#/policy'},
    {label: 'Approved amount (PKR)', value: sh(apprAmt), pill: `${dec.length} claims`, note: 'approved or paid', href: dClaims('')},
    {label: 'Claims paid (PKR)', value: sh(paidAmt), pill: pct(paidAmt, apprAmt), tone: 'ok', note: 'of approved', href: dClaims('st=Paid')},
    {label: 'Average approved (PKR)', value: sh(dec.length ? apprAmt / dec.length : 0), pill: '–', note: 'per claim', href: dClaims('')},
    {label: 'Claims paid of premium', value: pct(paidAmt, prem), pill: '–', note: 'this period against the year', href: '#/reports'},
    {label: 'Corporate pool used', value: pSize ? pct(pUsed, pSize) : 'None', tone: pSize && pUsed / pSize >= .75 ? 'err' : '', pill: `${pools.length} ${pools.length === 1 ? 'pool' : 'pools'}`, note: pSize ? `${sh(pSize - pUsed)} left` : 'on this policy', href: '#/claims?fund=pool'},
    {label: 'Being processed', num: L.filter(FLOW[0][4]).length, pill: pct(L.filter(FLOW[0][4]).length, L.length), note: 'of claims', href: dClaims('st=moving')},
    {label: 'Documents pending', num: docs, pill: pct(docs, L.length), tone: docs ? 'warn' : '', note: 'of claims', href: dClaims('st=Documents pending')},
    {label: 'Rejected claims', num: count('Rejected'), pill: pct(count('Rejected'), L.length), tone: count('Rejected') ? 'err' : '', note: 'declined after review', href: dClaims('st=Rejected')},
    {label: 'Pre-auth (cashless)', num: L.filter(c => c.type === 'Pre-auth').length, pill: `${L.filter(c => c.type === 'Pre-auth' && PROC.includes(c.st)).length} open`, note: 'paid to the hospital', href: dClaims('type=Pre-auth')},
    {label: 'Reimbursement', num: L.filter(c => c.type === 'Reimbursement').length, pill: pct(L.filter(c => c.type === 'Reimbursement').length, L.length), note: 'of claims', href: dClaims('type=Reimbursement')},
    {label: 'Open endorsements', num: openEnds.length, pill: `${ends.length} sent`, note: 'this year', href: '#/requests?sec=endorse'},
  ];

  return <>
    <div className="hero">
      <div className="hero__bar">
        <p className="live"><i aria-hidden="true" />Live · {stampOf(now)}</p>
        <DashFilters f={f} set={set} inline /><ExportButton f={f} />
      </div>
      <div className="hero__grid">
        <div className="hero__left">
          <h1 className="cc-page-title">{hello(now.getHours())}, Sara.</h1>
          <p className="hero__say">Acme Textiles covers <b>{fmt(lives.length)} lives</b> across <b>{pols.length} {pols.length === 1 ? 'policy' : 'policies'}</b>. <b className="success-ink">{settled}% of claims</b> are already paid, <b>PKR {sh(sum(wait, 'appr'))}</b> is approved and waiting for payment{docs > 0 && <>, and <b className="danger-ink">{docs} {docs === 1 ? 'claim' : 'claims'}</b> {docs === 1 ? 'needs' : 'need'} documents</>}.</p>
          <p className="hero__note"><Icon name="info" />The figures follow the filters above. Needs your attention always covers the whole company.</p>
          <div className="minis">
            <a className="mini" href="#/insured?all=1"><span className="cc-eyebrow">Lives covered · now</span><b className="cc-kpi"><CountUp value={lives.length} format={fmt} /></b>
              <span className="mini__n"><em className="success-ink">▲ {fmt(joined)}</em> joined after 1 Apr</span>
              <MiniBars label="People who joined, by month" values={months.map((_, i) => lives.filter(x => i ? joinM(x) === first + i : joinM(x) <= first).length)} /></a>
            <a className="mini" href={dClaims('')}><span className="cc-eyebrow">Claims intimated · {per}</span><b className="cc-kpi"><CountUp value={L.length} format={fmt} /></b>
              <span className="mini__n"><b>{fmt(emps)}</b> employees, <b>{fmt(lives.length - emps)}</b> family members</span>
              <Spark bare soFar={soFarOf(last)} color="var(--series-a)" items={months.map((m, i) => ({v: byM[i].length, label: m, title: yr(m), rows: [['var(--series-a)', 'Claims', fmt(byM[i].length)]]}))} /></a>
            <a className="mini mini--gauge" href={dClaims('st=Paid')}><GaugeArc pct={settled} label={`${settled}% of claims paid`} sub="settled" />
              <span><span className="cc-eyebrow">Claims settled · {per}</span><span className="mini__n">Paid out of all claims</span><span className="mini__n"><em>{paid.length} of {L.length}</em></span></span></a>
            <a className="mini" href={dClaims('st=Paid')}><span className="cc-eyebrow">Paid (PKR) · {per}</span><b className="cc-kpi"><CountUp value={paidAmt} format={sh} /></b>
              <span className="mini__n"><b>{pct(paidAmt, apprAmt)}</b> of {sh(apprAmt)} approved</span>
              <span className="cc-bar mini__bar" aria-hidden="true"><span style={{width: pct(paidAmt, apprAmt), background: 'var(--series-b)'}} /></span></a>
          </div>
        </div>
        <section className="cc-card money" aria-labelledby="moneyT">
          <div className="cc-card__head"><div><span className="cc-eyebrow">Claims money · {per} · by month</span><h2 className="cc-card-title" id="moneyT">Approved and paid</h2></div>
            <div className="lg" role="group" aria-label="Lines shown">{SERIES.map(([k, name, color]) => <button type="button" key={k} className="lg__b" aria-pressed={cf.show.includes(k)} onClick={() => toggle(k)} title={(cf.show.includes(k) ? 'Hide ' : 'Show ') + name.toLowerCase()}><i style={{background: color}} />{name}</button>)}</div></div>
          <div className="money__figs">{([['Approved (PKR)', SERIES[1][3](cL), ''], ['Paid (PKR)', SERIES[2][3](cL), ''], ['Approved, not yet paid (PKR)', sum(cL.filter(c => c.st === 'Approved'), 'appr'), 'warn-ink']] as const).map(([l, v, c]) => <div key={l}><span>{l}</span><b className={'cc-kpi ' + c}>{sh(v)}</b></div>)}</div>
          <Combo fill key={cf.view + cf.type + cf.who + cf.show.join()} label="Claims money by month" soFar={soFarOf(last)} labels={months} axis={ax} title={i => yr(months[i])} height={260}
            lines={cf.view === 'line' ? shown : []} bars={cf.view === 'bar' ? shown : []} group
            rows={i => [...SERIES.map(([, name, color, get]): TipRow => [color, name, 'PKR ' + fmt(get(cBy[i]))]), ['', 'Claims', fmt(cBy[i].length)]]} />
          <div className="money__bar">
            <ChipSelect label="Claim type" value={cf.type} onChange={type => setCf(c => ({...c, type}))} options={[['', 'All claims'], ['Pre-auth', 'Pre-auth (cashless)'], ['Reimbursement', 'Reimbursement']]} />
            <ChipSelect label="Patient" value={cf.who} onChange={who => setCf(c => ({...c, who}))} options={[['', 'Everyone'], ['emp', 'Employees'], ['fam', 'Family']]} />
            <span className="cc-sub" role="status">{fmt(cL.length)} {cL.length === 1 ? 'claim' : 'claims'}</span>
            <ViewSwitch value={cf.view} onChange={view => setCf(c => ({...c, view}))} />
          </div>
        </section>
      </div>
    </div>
    <StatCards grid label={`Key figures, ${periodLabel(f)}`} items={figures} />

    <NeedsAttention groups={attention(ends, revs)} />

    <SectionHead n="01" title="Claims" note={`${fmt(L.length)} claims · ${periodLabel(f)}`} />
    <Card title="Where claims stand" sub="Every claim of this period, by where it is now" actions={<span className="cc-tag cc-tag--teal">{fmt(L.length)} claims</span>}>
      <div className="flowr">{FLOW.map(([l, icon, , st, test]) => <a key={l} href={dClaims('st=' + st)}><span className="tile-ic" aria-hidden="true"><Icon name={icon} /></span><span className="cc-eyebrow">{l}</span><b><CountUp value={L.filter(test).length} /></b></a>)}</div>
      <div className="cc-bar flowr__bar" role="img" aria-label={FLOW.map(x => `${x[0]} ${L.filter(x[4]).length}`).join(', ')}>{FLOW.filter(x => L.some(x[4])).map(x => <span key={x[0]} style={{flexGrow: L.filter(x[4]).length, background: x[2]}} />)}</div>
    </Card>
    <div className="cc-aside">
      <LatestClaims L={L} />
      <QuickActions />
    </div>

    <SectionHead n="02" title="Cover and requests" note={`${f.pol ? POL.find(p => p.id === f.pol)!.short : '3 policies'} in force`} />
    <div className="cc-grid2">
      <Card title="Corporate pool usage" sub="Extra money for claims beyond a family's limit. The mark is at 75%" actions={pSize > 0 && <span className={`cc-tag ${pUsed / pSize >= .75 ? 'cc-tag--err' : 'cc-tag--teal'}`}>{pct(pUsed, pSize)} used</span>}>
        {pools.length ? <div className="poolr">{pools.map(x => { const p = Math.round((x.used + x.com) / x.size * 100); return <a key={x.p.id} href={'#/claims?fund=pool&pol=' + x.p.id}>
          <span><b>{x.p.short}</b><small>{sh(x.used + x.com)} of {sh(x.size)} · {sh(Math.max(0, x.size - x.used - x.com))} left</small></span><em className={p >= 75 ? 'warn-ink' : undefined}>{p}%</em>
          <span className="poolr__t" role="img" aria-label={`${x.p.short} pool: PKR ${fmt(x.used)} paid on claims, ${fmt(x.com)} agreed on claim revisions, of ${fmt(x.size)}`}><i style={{width: x.used / x.size * 100 + '%'}} /><i className="com" style={{width: x.com / x.size * 100 + '%'}} /></span></a>; })}
          <div className="cc-legend"><span><i className="cc-key" />Paid on claims</span><span><i className="cc-key" style={{background: 'var(--warn)'}} />Agreed on claim revisions</span></div></div>
          : <p className="cc-empty">This policy has no corporate pool.</p>}
      </Card>
      <Card title="Endorsements" sub="Changes to cover sent this policy year" actions={<a className="card-link" href="#/requests?sec=endorse">All endorsements</a>}>
        <div className="tints"><a className="tint" href="#/requests?sec=endorse"><span className="cc-eyebrow">Open</span><b>{openEnds.length}</b></a>
          <a className="tint tint--ok" href="#/requests?sec=endorse&st=Endorsed"><span className="cc-eyebrow">Endorsed</span><b>{ends.filter(r => r.st === 'Endorsed').length}</b></a>
          <a className="tint tint--err" href="#/requests?sec=endorse&st=Rejected"><span className="cc-eyebrow">Rejected or withdrawn</span><b>{stop}</b></a></div>
        <span className="cc-eyebrow">Latest open</span>
        <div className="feed">{openEnds.length ? openEnds.slice(0, 4).map(r => <a key={r.id} href={'#/endorsement/' + r.id}><i className={r.st === 'Information needed' ? 'warn' : ''} aria-hidden="true" /><span><span>{R.EN_TYPES[r.type]} · {R.enWho(r)}</span><small>{r.st}</small></span><em>{R.daysOpen(r.sent)} d</em></a>) : <p className="cc-sub">No endorsement is open.</p>}</div>
      </Card>
    </div>
    <p className="foot">Money in PKR; M = million, K = thousand. More figures, by month, age, care and provider, are in <a href="#/reports">Reports</a>.</p>
  </>;
}
