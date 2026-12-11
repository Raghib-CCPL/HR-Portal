import {useState} from 'react';
import {Card, PageHeader, Table} from '../components/ui.jsx';
import {Combo, HBars} from '../components/charts.jsx';
import * as S from '../data/seed.js';
import * as W from '../data/wellbeing.js';
import {toast, go} from '../lib/store.js';

const NOTE = <span className="cc-sub">Causes with fewer than {W.WB_FLOOR} claims are not compared. The comparison uses grouped counts; each claim also shows its own diagnosis.</span>;

function Alert({picked, onPick}) {
  const hits = W.wbHits().slice(0, 3);
  if (S.CLAIMS.length < 20) return <Card className="wb-alert"><h2>Not enough claims yet to compare</h2><p className="cc-sub">Once there are about 20 claims, this page compares each cause between employees and their families.</p>{NOTE}</Card>;
  if (!hits.length) {
    const top = W.wbSignals().filter(x => !W.WB_SKIP.includes(x.k)).sort((a, b) => b.n - a.n)[0];
    return <Card className="wb-alert"><span className="cc-tag start">No unusual pattern</span><h2>Employees and their families are affected alike</h2><p className="cc-sub">For the most common cause, {W.WB_GROUPS[top.k].n.toLowerCase()}, employees have {top.er.toFixed(1)} claims per 100 and family members {top.fr.toFixed(1)} per 100.</p>{NOTE}</Card>;
  }
  const h = hits.find(x => x.k === picked) || hits[0], g = W.WB_GROUPS[h.k];
  const s = W.wbData().find(x => x.k === h.k), peak = s.m.indexOf(Math.max(...s.m)), ages = Object.entries(s.ab).sort((a, b) => b[1] - a[1])[0];
  const why = `${g.n} caused ${s.n} claims (${Math.round(s.n / S.CLAIMS.length * 100)}%) and ${S.pk(s.amt)} approved. Claims were highest in ${W.MFULL_W[peak]}${ages ? `, and the largest age group is ${ages[0]} (${Math.round(ages[1] / s.n * 100)}%)` : ''}.`;
  const copy = () => {
    const text = `${g.prog}\n${why}\n` + g.tips.map((t, i) => `${i + 1}. ${t}`).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Note copied.'), () => toast('Copy was blocked by the browser.'));
  };
  return (
    <Card className="wb-alert wb-alert--on">
      <span className="cc-tag cc-tag--warn start">Worth checking</span>
      <h2>{g.n} claims are {h.fr ? `${h.ratio.toFixed(1)} times higher` : 'much higher'} among employees than among their family members</h2>
      <HBars format={v => v.toFixed(1) + ' per 100'} onPick={i => go(`#/claims?dx=${h.k}&who=${i ? 'fam' : 'emp'}`)} items={[['Employees', +h.er.toFixed(1), 'var(--accent)'], ['Family members', +h.fr.toFixed(1), 'var(--bar-dim)']]} />
      <p>{h.emp} claims from {h.lives} employees, {h.fam} from {h.deps} family members. {why} This pattern can point to something in the workplace. It is a prompt to look, not a diagnosis.</p>
      <details open={matchMedia('(min-width:641px)').matches}><summary>{g.prog}: what to check ({g.tips.length})</summary><ol>{g.tips.map(t => <li key={t}>{t}</li>)}</ol></details>
      <div className="cc-row">
        <a className="cc-btn cc-btn--secondary cc-btn--sm" href={`#/claims?dx=${h.k}&who=emp`}>See employee claims ({h.emp})</a>
        <a className="cc-btn cc-btn--secondary cc-btn--sm" href={`#/claims?dx=${h.k}&who=fam`}>See family claims ({h.fam})</a>
        <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={copy}>Copy as a note</button>
        {hits.filter(x => x.k !== h.k).map(o => <button type="button" key={o.k} className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => onPick(o.k)}>Also: {W.WB_GROUPS[o.k].n}</button>)}
      </div>
      {NOTE}
    </Card>
  );
}

export default function Wellbeing() {
  const G = W.wbData(), N = S.CLAIMS.length, F = W.WB_FLOOR;
  const ranked = [...G].sort((a, b) => b.n - a.n).slice(0, 5);
  const [alert, setAlert] = useState(''), [sel, setSel] = useState('');
  const s = G.find(x => x.k === sel) || ranked[0], g = W.WB_GROUPS[s.k];
  const cut = S.MONTHS.length - 3, late = S.CLAIMS.filter(c => c.m >= cut).length, early = N - late;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const arrow = x => { const d = sum(x.m.slice(cut)) / late * 100 - sum(x.m.slice(0, cut)) / early * 100; return d >= 2 ? ' ↑' : d <= -2 ? ' ↓' : ' →'; };
  const sg = W.wbSignals().find(x => x.k === s.k);
  const bands = W.WB_BANDS.map(b => [b, s.ab[b] || 0]), small = sum(bands.filter(x => x[1] > 0 && x[1] < F).map(x => x[1]));
  const ageRows = bands.filter(x => x[1] >= F).map(([b, v]) => [b, v, 'var(--sky)', Math.round(v / s.n * 100) + '%']);
  if (small >= F) ageRows.push(['Other age groups', small, 'var(--sky)', Math.round(small / s.n * 100) + '%']);
  const icds = Object.values(s.icd).sort((a, b) => b.n - a.n), shown = icds.filter(e => e.n >= F);
  const rest = icds.filter(e => e.n < F).reduce((t, e) => ({n: t.n + e.n, amt: t.amt + e.amt}), {n: 0, amt: 0});
  if (rest.n >= F) shown.push({code: '', name: `Other diagnoses (under ${F} claims each)`, ...rest});
  const name = g.n.toLowerCase();

  return <>
    <PageHeader title="Wellbeing" sub="What is making people claim, and what to check at work" />
    <div className="cc-grid2">
      <Alert picked={alert} onPick={k => { setAlert(k); setSel(k); }} />
      <Card title="Main causes of claims" sub="Top 5 causes, most claims first. ↑ more than before, ↓ fewer, → steady (last 3 months against the months before). Select one to see its months, who is affected, diagnoses and what to check.">
        <HBars format={v => v + (v === 1 ? ' claim' : ' claims')} onPick={i => setSel(ranked[i].k)} items={ranked.map(x => [W.WB_GROUPS[x.k].n, x.n, x.k === s.k ? 'var(--accent)' : 'var(--bar-dim)', Math.round(x.n / N * 100) + '%' + arrow(x)])} />
        <span className="cc-sub">These 5 causes make up {Math.round(sum(ranked.map(x => x.n)) / N * 100)}% of all claims. Based on {N} of {N} claims that carry a diagnosis code.</span>
        {sg && !W.WB_SKIP.includes(s.k) && <span className="cc-sub">{g.n}: employees {sg.er.toFixed(1)} claims per 100, family members {sg.fr.toFixed(1)} per 100.{sg.fires ? ' Flagged above.' : ' No clear difference.'}</span>}
      </Card>
      <Card title={'When claims happen: ' + name} sub="Number of claims by month. Time the programme just before the busy months.">
        <Combo fill int label={'Claims by month, ' + name} labels={S.MONTHS} axis={S.ax} bars={[{color: 'var(--accent)', values: s.m}]} title={i => S.MONTHS[i] + ' 2026'} rows={i => [['var(--accent)', 'Claims', s.m[i]]]} />
      </Card>
      <Card title={'Who is affected: ' + name} sub="Age of the patient, number of claims"><HBars format={v => v + (v === 1 ? ' claim' : ' claims')} items={ageRows} /></Card>
    </div>
    <Card flush title={'Diagnoses behind ' + name} sub={`ICD-10 chapter ${W.WB_CH[s.k]}. Code, claims and approved amount.`}>
      <Table heads={['ICD-10', 'Diagnosis', '#Claims', '#Approved (PKR)', '#Share of cause']}>
        {shown.map(e => <tr key={e.code || 'rest'}><td className="strong">{e.code || 'Various'}</td><td>{e.name}</td><td className="num">{e.n}</td><td className="num">{S.fmtM(e.amt)}</td><td className="num">{Math.round(e.n / s.n * 100)}%</td></tr>)}
      </Table>
    </Card>
  </>;
}
