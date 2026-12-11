import {useState} from 'react';
import {Card, PageHeader, Table, Row, Select, Person, Pager, QueryLine, StatCards} from '../components/ui.jsx';
import EndorsementForm from '../forms/EndorsementForm.jsx';
import Icon from '../components/Icon.jsx';
import * as S from '../data/seed.js';
import {useFilters, csv, pdf, openModal} from '../lib/store.js';

const PER = 12;
const INIT = {show: 'all', pol: '', plan: '', q: '', page: 0};
const REPORTS = [['all', 'All insured persons'], ['emp', 'Employees only'], ['near', 'Families near their limit']];
const FILES = {all: 'insured-persons', emp: 'insured-employees', near: 'families-near-limit'};
export const personHref = x => x.rel === 'Self' ? '#/person/' + x.e.id : '#/member/' + x.code;

export default function Employees({query}) {
  const [f, set] = useFilters('insured', INIT, query && {...INIT, show: query.get('near') ? 'near' : 'all', pol: query.get('pol') || ''});
  const [report, setReport] = useState('all');
  const q = f.q.toLowerCase();
  /* employees only, unless the header search asked for member codes (family members included) */
  const list = S.MEMBERS.filter(x => (q ? x.code.toLowerCase().includes(q) : x.rel === 'Self') && (!f.plan || x.e.plan === f.plan) && (f.show !== 'near' || S.famPct(x.e) >= .9)
    && (!f.pol || (x.rel === 'Self' ? x.e.members.some(m => m.pols.includes(f.pol)) : x.pols.includes(f.pol))));
  const page = Math.min(f.page, Math.max(0, Math.ceil(list.length / PER) - 1));
  const family = list.filter(x => x.rel !== 'Self').length, emps = list.length - family;
  const excel = () => {
    const L = S.MEMBERS.filter(x => (report === 'emp' ? x.rel === 'Self' : report === 'near' ? x.rel === 'Self' && S.famPct(x.e) >= .9 : true) && (!f.pol || x.pols.includes(f.pol)) && (!f.plan || x.e.plan === f.plan));
    csv(FILES[report], [['Member code', 'Name', 'Relation', 'Employee ID', 'Plan', 'Health card no.', 'Covered from', 'Age', 'Family limit used %'], ...L.map(x => [x.code, x.name, x.rel, x.e.id, x.e.plan, x.card, x.e.from, x.age, Math.round(S.famPct(x.e) * 100)])]);
  };

  return <>
    <PageHeader title="Employees" sub="Everyone covered, policy year 1 Apr 2026 to 31 Mar 2027"
      actions={<><Select aria-label="Insured persons report" value={report} onChange={setReport} options={REPORTS} />
        <button type="button" className="cc-btn cc-btn--secondary" onClick={excel}>Excel</button>
        <button type="button" className="cc-btn cc-btn--secondary" onClick={() => pdf(REPORTS.find(r => r[0] === report)[1] + ' report')}>PDF</button>
        <button type="button" className="cc-btn cc-btn--primary" onClick={() => openModal('New endorsement', <EndorsementForm />, true)}><Icon name="userPlus" />Add employee</button></>} />
    <StatCards items={[
      {label: 'Lives covered', value: S.fmt(S.MEMBERS.length), note: 'Across 3 policies', icon: 'shield'},
      {label: 'Employees', value: S.fmt(S.EMP.length), note: 'On the group policy', icon: 'users'},
      {label: 'Family members', value: S.fmt(S.MEMBERS.length - S.EMP.length), note: 'Spouses, children and parents', icon: 'heart'},
      {label: 'Families near their yearly limit', value: S.EMP.filter(e => S.famPct(e) >= .9).length, note: 'Over 90% of a limit used', icon: 'alert', tone: 'warn', href: '#/insured?near=1'},
    ]} />
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush>
      <div className="cc-filters card-toolbar" role="group" aria-label="Employee filters">
        <div className="cc-filters__main">
          <Select aria-label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...S.POL.map(p => [p.id, p.name])]} />
          <Select aria-label="Plan" value={f.plan} onChange={plan => set({plan})} options={[['', 'All plans'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
        </div>
      </div>
      <Table heads={['Employee', 'Designation', 'Plan', 'Member code', 'Health card no.', 'Covered from', '#Dependents', '#Claims']} empty="Nobody matches these filters.">
        {list.slice(page * PER, page * PER + PER).map(x => { const self = x.rel === 'Self'; return <Row key={x.code} href={personHref(x)}>
          <td><a href={personHref(x)} className="plain"><Person name={x.name} sub={self ? 'ID ' + x.e.id : `${x.rel} of ${x.e.name} · ID ${x.e.id}`} /></a></td>
          <td>{self ? x.e.desig : <span className="cc-sub">Family member</span>}</td><td><span className="cc-tag cc-tag--info">Plan {x.e.plan}</span></td><td className="m">{x.code}</td><td className="m">{x.card}</td><td>{x.e.from}</td>
          <td className="num">{self ? x.e.members.length - 1 : '–'}</td><td className="num">{S.claimsOfMember(x).length}</td></Row>; })}
      </Table>
      <Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})}
        label={<>{emps} {emps === 1 ? 'employee' : 'employees'}{family > 0 && `, ${family} family ${family === 1 ? 'member' : 'members'}`}{f.show === 'near' && <> · families near their yearly limit · <button type="button" className="link-btn" onClick={() => set({show: 'all'})}>Show all</button></>}</>} />
    </Card>
  </>;
}
