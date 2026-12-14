import {Card, PageHeader, FilterCard, Table, Row, Seg, Facts, ChipSelect, StatCards, share, DownloadMenu} from '../components/ui';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {useFilters, csv} from '../lib/store';
import type {Plan, PolId} from '../api/schema';
import type {PageProps} from '../router';

const PLANS: Plan[] = ['A', 'B', 'C'];
const noPkr = (n: number) => S.pk(n).replace('PKR ', '');
const fileDown = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };

export default function Policy({query}: Pick<PageProps, 'query'>) {
  const [f, set] = useFilters<{pol: PolId, plan: Plan}>('policy', {pol: 'fam', plan: 'B'},
    query && {pol: S.POL.find(x => x.id === query.get('pol'))?.id || 'fam', plan: PLANS.find(x => x === query.get('plan')) || 'B'});
  const p = S.POL.find(x => x.id === f.pol)!, d = S.DET[p.id], room = S.ROOM[p.id];
  const lives = S.MEMBERS.filter(x => x.pols.includes(p.id));
  const pool = S.poolOf(p.id), used = S.sum(pool, 'appr'), committed = d.pool ? R.poolCommitted(p.id) : 0;

  return <>
    <PageHeader crumbs={[['Policy and benefits', '#/policy'], [p.short]]} title="Policy and benefits" sub="What each policy covers and how much, 1 Apr 2026 to 31 Mar 2027."
      actions={<DownloadMenu items={[['Policy schedule', 'The insurer\'s PDF for this policy', () => fileDown('downloads/policy-schedule.pdf', `${p.name} policy schedule.pdf`), 'pdf'],
        ['Benefits and limits', `Plan ${f.plan}, as a spreadsheet`, () => csv(`${p.name} Plan ${f.plan} benefits`, [['Benefit', 'Limit applies', 'Panel hospital', 'Non-panel', 'Co-pay', 'Pre-auth', 'Also covers'], ...S.benefits(p.id, f.plan)]), 'xls']]} />} />
    <FilterCard label="Policy shown">
      <ChipSelect label="Policy" value={f.pol} onChange={pol => set({pol})} options={S.POL.map(x => [x.id, `${x.name} · ${x.no}`])} />
      <div className="fchip-box"><span className="fchip__l" aria-hidden="true">Plan</span><Seg label="Plan" value={f.plan} onChange={plan => set({plan})} options={PLANS.map(pl => [pl, 'Plan ' + pl] as const)} /></div>
    </FilterCard>
    <StatCards label={`${p.name} at a glance`} items={[
      {label: 'Lives covered', num: lives.length, format: S.fmt, pill: share(lives.length, S.MEMBERS.length), note: `of ${S.fmt(S.MEMBERS.length)} on all policies`, href: '#/insured?pol=' + p.id},
      {label: 'Premium this year (PKR)', num: p.prem, format: noPkr, note: 'policy year 2026–27'},
      d.pool ? {label: 'Corporate pool left (PKR)', num: d.pool - used - committed, format: noPkr, pill: share(d.pool - used - committed, d.pool), tone: 'teal', note: `of ${S.pk(d.pool)} for the year`}
        : {label: 'Corporate pool', value: 'None', note: 'not part of this policy'},
      {label: 'Plans', num: 3, note: 'placed by employee grade'},
    ]} />
    <Card className="facts-3" title="Policy details" sub={p.name}>
      <Facts items={[['Policy number', p.no], ['Your policy reference', d.ref], ['Insurer', 'Sample Insurance Co.'], ['Status', <span key="s" className="cc-tag cc-tag--ok">Active</span>], ['Cover period', '1 Apr 2026 to 31 Mar 2027'], ['Renews on', '1 Apr 2027']]} />
    </Card>
    <Card flush title="Plans" sub="Employees are placed on a plan by grade; their family gets the same plan. Select a plan to see its benefits.">
      <Table heads={['Plan', 'Grades', '#Employees', '#Lives', '#Main limit (PKR)', 'Room', 'Family covered']}>
        {PLANS.map(pl => <Row key={pl} selected={pl === f.plan} onClick={() => set({plan: pl})}>
          <td className="strong">Plan {pl}</td><td>{S.PLANINFO[pl].grades}</td><td className="num">{S.EMP.filter(e => e.plan === pl && e.members.some(x => x.pols.includes(p.id))).length}</td><td className="num">{lives.filter(x => x.e.plan === pl).length}</td>
          <td className="num strong">{S.fmtM(S.LIM[p.id][pl])}</td><td>{room ? `${room[pl][0]}, up to ${S.fmt(room[pl][1])} a day` : 'Not applicable'}</td><td>{d.family}</td></Row>)}
      </Table>
    </Card>
    <Card flush title="Benefits and limits" sub={`Plan ${f.plan}. PKR per policy year. Panel limits apply at panel hospitals, non-panel limits everywhere else.`}>
      <Table fit heads={['Benefit', 'Limit applies', '#Panel hospital', '#Non-panel', 'Co-pay', 'Pre-auth', 'Also covers']}>
        {S.benefits(p.id, f.plan).map(r => <tr key={r[0]}><td className="strong">{r[0]}</td><td>{r[1]}</td><td className="num strong">{r[2]}</td><td className="num">{r[3]}</td><td>{r[4]}</td>
          <td><span className={`cc-tag${r[5] === 'Yes' ? ' cc-tag--ok' : ''}`}>{r[5]}</span></td><td>{r[6]}</td></tr>)}
      </Table>
    </Card>
    <div className="pgrid">
      <Card flush title="Sub-limits" sub={'Smaller limits inside the main limit, Plan ' + f.plan}>
        <Table fit heads={['Applies to', '#Limit (PKR)', 'Basis']}>{S.sublimits(p.id, f.plan).map(r => <tr key={r[0]}><td className="strong">{r[0]}</td><td className="num">{r[1]}</td><td>{r[2]}</td></tr>)}</Table>
      </Card>
      {d.pool ? <Card title="Corporate pool" sub="Extra money for claims beyond a family's limit, approved case by case">
        <div className="cc-row figures">{([['Pool', d.pool], ['Used', used], ['Paid for claim revisions', committed], ['Balance', d.pool - used - committed]] satisfies [string, number][]).map(([k, v]) => <div key={k}><span className="cc-eyebrow">{k}</span><div className="cc-kpi">{S.pk(v)}</div></div>)}</div>
        <div className="cc-bar cc-bar--lg"><span style={{width: used / d.pool * 100 + '%'}} /><span style={{width: committed / d.pool * 100 + '%', background: 'var(--bar-dim)'}} /></div>
        <span className="cc-sub">Used by {pool.length} claims this policy year. Each use is agreed between your HR team and CrescentCare. <a href={`#/claims?fund=pool&pol=${p.id}`}>See the claims paid from the pool</a> or <a href="#/requests?sec=benefit">the claim revisions</a>.</span>
      </Card> : <Card title="Corporate pool" sub="This policy has no corporate pool." />}
    </div>
    <Card title="Who is covered"><Facts items={d.who} /></Card>
  </>;
}
