/* Reports: the key figures and policy analytics that used to sit at the bottom of Home */
import {useState} from 'react';
import {Card, Table, Row, PageHeader} from '../components/ui';
import {Combo, Spark, HBars, Legend, type HBar, type SparkItem} from '../components/charts';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {useFilters, go} from '../lib/store';
import {useEndorsements} from '../api/queries';
import type {Claim, EnType, Endorsement, PolId, Policy} from '../api/schema';
import {POL, CLAIMS, MONTHS, HIST, PYEARS, CARE, HOSP, PROC, fmt, sh, ax, sum, yr, joinM, pct, empOf, polLives, periodLabel, dashData, lower, soFarOf, type DashF} from './dash/data';
import {DashFilters, AnSeg, AnShell, AnCard, Arrow} from './dash/parts';

/* a key figure: label, value, chip [tone, text, link?], colour, monthly values, group, note, link, how a value reads */
type KFig = {l: string, v: string, chip: [string, string, string?], c: string, vals: number[], g: string, note: string, href: string, show: (v: number) => string};

export default function Reports() {
  const [f, set] = useFilters<DashF>('home', {pol: '', plan: '', period: 'ytd', from: 0, to: MONTHS.length - 1});
  const ends = useEndorsements();
  const {first, last, pols, inScope, L, months, byM, isDec, dec, lives} = dashData(f);
  const dClaims = (q: string) => { const s = [q, f.pol && 'pol=' + f.pol].filter(Boolean).join('&'); return '#/claims' + (s ? '?' + s : ''); };
  const paid = L.filter(c => c.st === 'Paid'), rej = L.filter(c => c.st === 'Rejected'), pre = L.filter(c => c.type === 'Pre-auth'), rei = L.filter(c => c.type === 'Reimbursement');
  const outC = L.filter(c => c.st === 'Approved'), apprAmt = sum(dec, 'appr');

  /* premium: with a plan chosen, a policy's premium is shared by the plan's lives on it */
  const premOf = (p: Policy) => f.plan ? p.prem * polLives(p).filter(x => x.e.plan === f.plan).length / Math.max(1, polLives(p).length) : p.prem;
  /* by policy year: past years from the dummy history, the current year live */
  const share = (p: Policy) => premOf(p) / p.prem, r1k = (n: number) => Math.round(n / 1000) * 1000;
  const premY = pols.map(p => [...HIST[p.id].prem.map(x => r1k(p.prem * x * share(p))), premOf(p)]);
  const paidY = pols.map(p => [...HIST[p.id].prem.map((x, k) => r1k(p.prem * x * HIST[p.id].paid[k] * share(p))), sum(CLAIMS.filter(c => inScope(c) && c.pol === p.id && c.st === 'Paid'), 'paid')]);
  const yTitle = (i: number) => 'Policy year ' + PYEARS[i] + (i === PYEARS.length - 1 ? ' (to date)' : '');


  // Policy analytics: the same bar chart in all three cards, each with its own filter
  const [af, setAf] = useState({prem: '', who: '', type: ''});
  const premPick = af.prem && pols.some(p => p.id === af.prem) ? pols.filter(p => p.id === af.prem) : pols;
  const premV = PYEARS.map((_, i) => premPick.reduce((t, p) => t + premY[pols.indexOf(p)][i], 0));
  const livePick = lives.filter(x => !af.who || (af.who === 'emp') === (x.rel === 'Self'));
  const liveV = months.map((_, i) => livePick.filter(x => joinM(x) <= first + i).length);
  const liveJoin = months.reduce((b, _, i) => { const n = livePick.filter(x => joinM(x) === first + i && first + i > 0).length; return n > b.max ? {max: n, i} : b; }, {max: 0, i: 0});
  const clmV = byM.map(a => a.filter(c => !af.type || c.type === af.type).length);

  const GEN: [string, string, string][] = [['Men', 'var(--g-men)', 'Male'], ['Women', 'var(--g-women)', 'Female'], ['Prefer not to say', 'var(--g-other)', 'Prefer not to say']];
  const ages = GEN.map(g => S.DBANDS.map((_, k) => dec.filter(c => S.dBand(c.age) === k && S.MEMBY[c.code].gender === g[2])));

  const hosp = dec.filter(c => HOSP.includes(c.hosp)), ht = sum(hosp, 'appr');
  const panel = ht ? Math.round((ht - sum(hosp.filter(c => c.hosp === 'Non-panel clinic'), 'appr')) / ht * 100) : 0;

  const polsOfEnd = (r: Endorsement): PolId[] => { if (r.pol) return [r.pol]; const people: {rel: string, pols?: PolId[]}[] = r.emp ? empOf(r.emp).members : r.people || []; return [...new Set(people.flatMap(x => x.pols || R.polsFor(x.rel)))]; };
  const endPlan = (r: Endorsement) => r.plan || (r.emp ? empOf(r.emp).plan : ''), endM = (r: Endorsement) => (r.sent.getFullYear() - 2026) * 12 + r.sent.getMonth() - 3;
  // the other analytics cards: each has its own small filter
  const [bf, setBf] = useState({pol: '', age: 'amt', rel: '', care: 'amt', prov: 'amt', emp: 'n'});
  const LY = PYEARS.length - 1, pPick = bf.pol && pols.some(p => p.id === bf.pol) ? pols.filter(p => p.id === bf.pol) : pols;
  const pv2 = PYEARS.map((_, i) => pPick.reduce((t, p) => t + premY[pols.indexOf(p)][i], 0)), pd2 = PYEARS.map((_, i) => pPick.reduce((t, p) => t + paidY[pols.indexOf(p)][i], 0));
  const ageV = ages.map(row => row.map(a => bf.age === 'amt' ? sum(a, 'appr') : a.length));
  const ageTop = ageV.reduce((b, row, j) => row.reduce((bb, v, k) => v > bb.v ? {v, j, k} : bb, b), {v: 0, j: 0, k: 0});
  const REL: [string, string[]][] = [['Employees', ['Self']], ['Spouses', ['Spouse']], ['Children', ['Son', 'Daughter']], ['Parents', ['Father', 'Mother']]];
  const relV = REL.map(([, r]) => { const lv = lives.filter(x => r.includes(x.rel)).length, cl = L.filter(c => r.includes(c.rel) && (!bf.rel || c.type === bf.rel)).length; return lv ? Math.round(cl / lv * 100) : 0; });
  const relTop = {v: Math.max(...relV), n: REL[relV.lastIndexOf(Math.max(...relV))][0]};
  const careI = CARE.map(([n]): HBar => { const a = L.filter(c => c.care === n), amt = sum(a.filter(isDec), 'appr'); return [n, bf.care === 'amt' ? amt : a.length, '', '']; }).sort((x, y) => y[1] - x[1]);
  const careTot = careI.reduce((t, x) => t + x[1], 0);
  const provI = HOSP.map((h): HBar => { const a = dec.filter(c => c.hosp === h), amt = sum(a, 'appr'); return [h === 'Non-panel clinic' ? 'Non-panel hospitals and clinics' : h, bf.prov === 'amt' ? amt : a.length, h === 'Non-panel clinic' ? 'var(--warn)' : '', '']; }).sort((x, y) => y[1] - x[1]).slice(0, 5);
  const empAll = [...new Set(L.map(c => c.emp))].map(id => { const a = L.filter(c => c.emp === id); return {id, n: a.length, amt: sum(a.filter(isDec), 'appr')}; });
  const empN = empAll.length, topE = [...empAll].sort((x, y) => bf.emp === 'n' ? y.n - x.n || y.amt - x.amt : y.amt - x.amt || y.n - x.n).slice(0, 5);
  const EN = ends.filter(r => (!f.pol || polsOfEnd(r).includes(f.pol)) && (!f.plan || !endPlan(r) || endPlan(r) === f.plan) && endM(r) >= first && endM(r) <= last);
  const effects = EN.map(R.premEffect).filter((v): v is number => v != null);
  const types = (Object.keys(R.EN_TYPES) as EnType[]).map(t => [t, EN.filter(r => r.type === t)] as const).filter(x => x[1].length), emax = Math.max(1, ...types.map(x => x[1].length));

  /* the six key figures, each with its month-by-month line */
  const spark = (vals: number[], color: string, label: string, show: (v: number) => string): SparkItem[] => months.map((m, i) => ({v: vals[i], label: m, title: yr(m), rows: [[color, label, show(vals[i])]]}));
  const cnt = (test: (c: Claim) => boolean) => byM.map(a => a.filter(test).length);
  const preProc = pre.filter(c => PROC.includes(c.st)).length;
  const kfig: KFig[] = [
    {l: 'Paid claims', v: fmt(paid.length), chip: ['ok', 'Settled and paid'], c: 'var(--st-paid)', vals: cnt(c => c.st === 'Paid'), g: 'Claims', note: `PKR ${sh(sum(paid, 'paid'))} paid`, href: dClaims('st=Paid'), show: fmt},
    {l: 'Approved, not yet paid (PKR)', v: sh(sum(outC, 'appr')), chip: ['warn', `${outC.length} ${outC.length === 1 ? 'claim' : 'claims'}`], c: 'var(--st-docs)', vals: byM.map(a => sum(a.filter(c => c.st === 'Approved'), 'appr')), g: 'Money', note: 'Waiting for payment', href: dClaims('st=Approved'), show: v => 'PKR ' + fmt(v)},
    {l: 'Average approved (PKR)', v: sh(dec.length ? apprAmt / dec.length : 0), chip: ['', 'per claim'], c: 'var(--st-appr)', vals: byM.map(a => { const d = a.filter(isDec); return d.length ? Math.round(sum(d, 'appr') / d.length) : 0; }), g: 'Money', note: 'Approved or paid claims', href: dClaims(''), show: v => 'PKR ' + fmt(v)},
    {l: 'Pre-auth (cashless)', v: fmt(pre.length), chip: ['', `${preProc} being processed`, dClaims('type=Pre-auth&st=processing')], c: 'var(--st-proc)', vals: cnt(c => c.type === 'Pre-auth'), g: 'Claims', note: 'Paid directly to the hospital', href: dClaims('type=Pre-auth'), show: fmt},
    {l: 'Reimbursement claims', v: fmt(rei.length), chip: ['teal', pct(rei.length, L.length) + ' of claims'], c: 'var(--series-b)', vals: cnt(c => c.type === 'Reimbursement'), g: 'Claims', note: 'Employee paid, claimed back', href: dClaims('type=Reimbursement'), show: fmt},
    {l: 'Rejected claims', v: fmt(rej.length), chip: ['err', pct(rej.length, L.length) + ' of claims'], c: 'var(--st-rej)', vals: cnt(c => c.st === 'Rejected'), g: 'Claims', note: 'Declined after review', href: dClaims('st=Rejected'), show: fmt},
  ];


  return <>
    <PageHeader title="Reports" sub="Key figures and policy analytics" />
    <DashFilters f={f} set={set} />
    <div className="sec-head sec-head--first"><h2>Key figures</h2><span className="cc-sub">Each small line is the figure month by month, {lower(periodLabel(f))}</span></div>
    <div className="kgrid">{kfig.map(k => <Card key={k.l} className="kcard">
      <div className="kcard__top"><span className="cc-label">{k.l}</span><Arrow href={k.href} label={'See ' + k.l.toLowerCase()} /></div>
      <div className="kcard__v"><span className="big-num">{k.v}</span>{k.chip[2] ? <a className="chip" href={k.chip[2]}>{k.chip[1]}</a> : <span className={`chip${k.chip[0] ? ' chip--' + k.chip[0] : ''}`}>{k.chip[1]}</span>}</div>
      <Spark bare soFar={soFarOf(last)} color={k.c} items={spark(k.vals, k.c, k.l, k.show)} />
      <div className="kcard__foot"><span><i className="key-dot" style={{background: k.c}} />{k.g}</span><span aria-hidden="true">·</span><span>{k.note}</span></div>
    </Card>)}</div>


    <div className="sec-head"><h2>Policy analytics</h2><span className="cc-sub">{periodLabel(f)}{f.pol ? ' · ' + POL.find(p => p.id === f.pol)!.short : ''}{f.plan ? ' · plan ' + f.plan : ''}</span></div>
    <div className="cc-row3 an-row">
      <AnCard eyebrow="Premium (PKR) · by policy year" title={sh(premV[premV.length - 1])} chip={<a className="chip" href="#/policy">{premPick.length} {premPick.length === 1 ? 'policy' : 'policies'}</a>}
        seg={<AnSeg label="Policy" value={af.prem} onChange={prem => setAf(x => ({...x, prem}))} options={[['', 'All'], ...pols.map(p => [p.id, p.short] as const)]} />}
        labels={PYEARS.map(y => 'FY' + y.slice(-2))} values={premV} axis={ax} tt={yTitle} unit={v => 'PKR ' + fmt(v)} what="Premium"
        note={premV.length > 1 && premV[premV.length - 2] ? `${premV[premV.length - 1] >= premV[premV.length - 2] ? 'Up' : 'Down'} ${pct(Math.abs(premV[premV.length - 1] - premV[premV.length - 2]), premV[premV.length - 2])} on last policy year.` : ''} />
      <AnCard eyebrow="Lives covered · by month end" title={fmt(liveV[liveV.length - 1] ?? 0)} chip={<span className="chip chip--ok">+{fmt(livePick.filter(x => joinM(x) > 0).length)} after 1 Apr</span>}
        seg={<AnSeg label="Who" value={af.who} onChange={who => setAf(x => ({...x, who}))} options={[['', 'Everyone'], ['emp', 'Employees'], ['fam', 'Family']]} />}
        labels={months} values={liveV} int axis={ax} tt={i => yr(months[i])} unit={fmt} what="Covered by month end"
        note={liveJoin.max ? `Most joined in ${yr(months[liveJoin.i])}: ${liveJoin.max} ${liveJoin.max === 1 ? 'person' : 'people'}.` : 'Nobody new joined after the start of the year.'} />
      <AnCard eyebrow="Claims · by month" title={fmt(clmV.reduce((t, v) => t + v, 0))} chip={<span className="chip">claims intimated</span>}
        seg={<AnSeg label="Claim type" value={af.type} onChange={type => setAf(x => ({...x, type}))} options={[['', 'All'], ['Pre-auth', 'Pre-auth'], ['Reimbursement', 'Reimbursement']]} />}
        soFar={soFarOf(last)} labels={months} values={clmV} int axis={ax} tt={i => yr(months[i])} unit={fmt} what="Claims intimated"
        note={clmV.some(Boolean) ? `Busiest month: ${yr(months[clmV.lastIndexOf(Math.max(...clmV))])}, ${Math.max(...clmV)} claims.` : 'No claims in this period.'} />
    </div>

    <div className="cc-row3 an-row">
      <AnShell eyebrow="Premium and claims paid · by year" title={pct(pd2[LY], pv2[LY]) + ' paid'} chip={<span className="chip">this year</span>}
        seg={<AnSeg label="Policy" value={bf.pol} onChange={pol => setBf(x => ({...x, pol}))} options={[['', 'All'], ...pols.map(p => [p.id, p.short] as const)]} />}
        note={LY ? `Last policy year, claims paid ${pct(pd2[LY - 1], pv2[LY - 1])} of premium. This year is to date.` : ''}>
        <Legend items={[['Premium', 'var(--st-proc)'], ['Claims paid', 'var(--st-paid)']]} />
        <Combo key={'pp' + bf.pol} soFar="to date" group height={170} label="Premium against claims paid, by policy year" labels={PYEARS.map(y => 'FY' + y.slice(-2))} axis={ax} title={yTitle}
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
          {types.length ? <div className="cc-rows">{types.map(([t, a]) => { const parts = S.EN_GROUPS.map(g => [g, a.filter(r => g[2].includes(r.st)).length] as const).filter(x => x[1]);
            return <a className="r" key={t} href="#/requests?sec=endorse" aria-label={`${R.EN_TYPES[t]}: ${a.length}, ${parts.map(([g, k]) => g[0].toLowerCase() + ' ' + k).join(', ')}`}>
              <span className="r__top"><span className="n">{R.EN_TYPES[t]}</span><span className="v">{a.length}</span></span>
              <span className="cc-bar" style={{width: a.length / emax * 100 + '%'}}>{parts.map(([g, k]) => <span key={g[0]} style={{width: k / a.length * 100 + '%', background: g[1]}} />)}</span></a>; })}</div>
            : <p className="cc-empty">No endorsements were sent in this period.</p>}
        </Card>
      </div>
    </div>
  </>;
}
