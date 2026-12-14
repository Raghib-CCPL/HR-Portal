import {useState} from 'react';
import {Card, PageHeader, FilterCard, Table, Row, OpenCell, Pager, QueryLine, StatCards, ChipSelect, share, DownloadMenu, type Option} from '../components/ui';
import Icon from '../components/Icon';
import * as S from '../data/seed';
import {useFilters, csv, pdf, newEndorsement} from '../lib/store';
import type {MemberRow} from '../api/schema';
import type {PageProps} from '../router';

const PER = 12;
type Filters = {show: 'all' | 'near', pol: string, plan: string, q: string, page: number};
const INIT: Filters = {show: 'all', pol: '', plan: '', q: '', page: 0};
type Report = 'all' | 'emp' | 'near';
const REPORTS: [Report, string][] = [['all', 'All insured persons'], ['emp', 'Employees only'], ['near', 'Families near their limit']];
const FILES: Record<Report, string> = {all: 'insured-persons', emp: 'insured-employees', near: 'families-near-limit'};
/* the policy filter is any text from the address; a member is on it when one of their policies is that id */
const onPol = (pols: readonly string[], pol: string) => pols.includes(pol);
export const personHref = (x: MemberRow) => x.rel === 'Self' ? '#/person/' + x.e.id : '#/member/' + x.code;

export default function Employees({query}: PageProps) {
  const [f, set] = useFilters<Filters>('insured', INIT, query && {...INIT, show: query.get('near') ? 'near' : 'all', pol: query.get('pol') || '', plan: query.get('plan') || ''});
  const [report, setReport] = useState<Report>('all');
  const q = f.q.toLowerCase();
  /* employees only, unless the header search asked for member codes (family members included) */
  const list = S.MEMBERS.filter(x => (q ? x.code.toLowerCase().includes(q) : x.rel === 'Self') && (!f.plan || x.e.plan === f.plan) && (f.show !== 'near' || S.famPct(x.e) >= .9)
    && (!f.pol || (x.rel === 'Self' ? x.e.members.some(m => onPol(m.pols, f.pol)) : onPol(x.pols, f.pol))));
  const page = Math.min(f.page, Math.max(0, Math.ceil(list.length / PER) - 1));
  const family = list.filter(x => x.rel !== 'Self').length, emps = list.length - family;
  const excel = () => {
    const L = S.MEMBERS.filter(x => (report === 'emp' ? x.rel === 'Self' : report === 'near' ? x.rel === 'Self' && S.famPct(x.e) >= .9 : true) && (!f.pol || onPol(x.pols, f.pol)) && (!f.plan || x.e.plan === f.plan));
    csv(FILES[report], [['Member code', 'Name', 'Relation', 'Employee ID', 'Plan', 'Health card no.', 'Covered from', 'Age', 'Family limit used %'], ...L.map(x => [x.code, x.name, x.rel, x.e.id, x.e.plan, x.card, x.e.from, x.age, Math.round(S.famPct(x.e) * 100)])]);
  };

  /* the figures follow the policy and plan chosen above them */
  const scope = S.MEMBERS.filter(x => (!f.plan || x.e.plan === f.plan) && (!f.pol || onPol(x.pols, f.pol)));
  const empN = scope.filter(x => x.rel === 'Self').length, famN = scope.length - empN;
  const families = S.EMP.filter(e => (!f.plan || e.plan === f.plan) && (!f.pol || e.members.some(m => onPol(m.pols, f.pol)))), nearN = families.filter(e => S.famPct(e) >= .9).length;
  const polName = S.POL.find(p => p.id === f.pol)?.short, view = f.show === 'near' ? 'Near their yearly limit' : [polName, f.plan && 'Plan ' + f.plan].filter(Boolean).join(', ') || 'All employees';
  return <>
    <PageHeader crumbs={[['Employees', '#/insured?all=1'], [view]]} title="Employees" sub="Everyone covered in the policy year, 1 Apr 2026 to 31 Mar 2027."
      actions={<><ChipSelect<Report> label="Report" value={report} onChange={setReport} options={REPORTS} />
        <DownloadMenu items={[['Excel', 'Spreadsheet of this report', excel, 'xls'], ['PDF', 'Ready to print or share', () => pdf(REPORTS.find(r => r[0] === report)![1] + ' report'), 'pdf']]} />
        <button type="button" className="cc-btn cc-btn--primary" onClick={() => newEndorsement({type: 'add'})}><Icon name="plus" />Add employee</button></>} />
    <FilterCard label="Employee filters">
      <ChipSelect<'all' | 'near'> label="Show" value={f.show} onChange={show => set({show, page: 0})} options={[['all', 'Everyone'], ['near', 'Near their yearly limit']]} />
      <ChipSelect label="Policy" value={f.pol} onChange={pol => set({pol, page: 0})} options={[['', 'All policies'], ...S.POL.map((p): Option => [p.id, p.name])]} />
      <ChipSelect label="Plan" value={f.plan} onChange={plan => set({plan, page: 0})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
      {(f.show !== 'all' || f.pol || f.plan) && <button type="button" className="cc-btn cc-btn--ghost" onClick={() => set({...INIT, q: f.q})}>Clear filters</button>}
    </FilterCard>
    <StatCards items={[
      {label: 'Lives covered', num: scope.length, format: S.fmt, note: polName ? `on ${polName}` : 'across 3 policies'},
      {label: 'Employees', num: empN, format: S.fmt, pill: share(empN, scope.length), note: 'of lives covered'},
      {label: 'Family members', num: famN, format: S.fmt, pill: share(famN, scope.length), note: 'spouses, children, parents'},
      {label: 'Families near their limit', num: nearN, tone: nearN ? 'warn' : '', pill: `${nearN} of ${families.length}`, note: 'over 90% of a limit used', onPick: () => set({show: f.show === 'near' ? 'all' : 'near', page: 0}), on: f.show === 'near'},
    ]} />
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush title={view} sub={<>{emps} {emps === 1 ? 'employee' : 'employees'}{family > 0 && `, ${family} family ${family === 1 ? 'member' : 'members'}`}. Select one to see their family, limits and claims.</>}
      actions={<Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})} />}>
      <Table empty="Nobody matches these filters." heads={['ID', 'Name', 'Designation', 'Plan', '#Dependents', '#Claims', 'Covered from', 'Most-used family limit', '']}>
        {list.slice(page * PER, page * PER + PER).map(x => { const self = x.rel === 'Self', p = Math.round(S.famPct(x.e) * 100);
          return <Row key={x.code} href={personHref(x)}><td className="m">{self ? x.e.id : x.code}</td><td className="strong">{x.name}{!self && <small>{x.rel} of {x.e.name}</small>}</td><td>{self ? x.e.desig : 'Family member'}</td><td>Plan {x.e.plan}</td>
            <td className="num">{self ? x.e.members.length - 1 : '–'}</td><td className="num">{S.claimsOfMember(x).length}</td><td>{x.e.from}</td>
            <td><div className="use"><span className="t"><i className={p >= 90 ? 'hi' : ''} style={{width: Math.min(100, p) + '%'}} /></span><span className={p >= 90 ? 'warn-ink' : undefined}>{p}%</span></div></td>
            <OpenCell href={personHref(x)} what={x.name} /></Row>; })}
      </Table>
    </Card>
  </>;
}
