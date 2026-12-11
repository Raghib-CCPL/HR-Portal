import {useState} from 'react';
import {Card, PageHeader, List, ListRow, ListAvatar, Pager, QueryLine, StatCards, ChipSelect, share, DownloadMenu, ToolTabs, type Option} from '../components/ui';
import EndorsementForm from '../forms/EndorsementForm';
import Icon from '../components/Icon';
import * as S from '../data/seed';
import {useFilters, csv, pdf, openModal} from '../lib/store';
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
  const [f, set] = useFilters<Filters>('insured', INIT, query && {...INIT, show: query.get('near') ? 'near' : 'all', pol: query.get('pol') || ''});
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

  const nearN = S.EMP.filter(e => S.famPct(e) >= .9).length;
  return <>
    <PageHeader title="Employees" sub="Everyone covered, policy year 1 Apr 2026 to 31 Mar 2027"
      actions={<><button type="button" className="cc-btn cc-btn--primary" onClick={() => openModal('New endorsement', <EndorsementForm />, true)}><Icon name="userPlus" />Add employee</button>
        <ChipSelect<Report> className="fchip-box--lg" label="Report" value={report} onChange={setReport} options={REPORTS} /><span className="cc-spacer" />
        <DownloadMenu items={[['Excel', 'Spreadsheet of this report', excel, 'xls'], ['PDF', 'Ready to print or share', () => pdf(REPORTS.find(r => r[0] === report)![1] + ' report'), 'pdf']]} /></>} />
    <StatCards items={[
      {label: 'Lives covered', num: S.MEMBERS.length, format: S.fmt, note: 'Across 3 policies', icon: 'shield'},
      {label: 'Employees', num: S.EMP.length, format: S.fmt, ring: {value: S.EMP.length, total: S.MEMBERS.length, text: share(S.EMP.length, S.MEMBERS.length)}, note: 'Share of all lives covered'},
      {label: 'Family members', num: S.MEMBERS.length - S.EMP.length, format: S.fmt, tone: 'teal', ring: {value: S.MEMBERS.length - S.EMP.length, total: S.MEMBERS.length, text: share(S.MEMBERS.length - S.EMP.length, S.MEMBERS.length)}, note: 'Spouses, children, parents'},
      {label: 'Families near their limit', num: nearN, tone: 'amber', ring: {value: nearN, total: S.EMP.length, text: `${nearN}/${S.EMP.length}`}, note: 'Over 90% of a limit used', href: '#/insured?near=1'},
    ]} />
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush>
      <div className="table-tools" role="group" aria-label="Employee filters">
        <ToolTabs label="Show" value={f.show === 'near' ? 'near' : 'all'} onChange={show => set({show, page: 0})} items={[['all', 'Everyone', S.EMP.length], ['near', 'Near their yearly limit', S.EMP.filter(e => S.famPct(e) >= .9).length]]} />
        <span className="cc-spacer" />
        <ChipSelect label="Policy" value={f.pol} onChange={pol => set({pol, page: 0})} options={[['', 'All'], ...S.POL.map((p): Option => [p.id, p.name])]} />
        <ChipSelect label="Plan" value={f.plan} onChange={plan => set({plan, page: 0})} options={[['', 'All'], ['A', 'Plan A'], ['B', 'Plan B'], ['C', 'Plan C']]} />
      </div>
      <List label="Employees" empty="Nobody matches these filters.">
        {list.slice(page * PER, page * PER + PER).map(x => { const self = x.rel === 'Self', deps = x.e.members.length - 1, n = S.claimsOfMember(x).length, near = self && S.famPct(x.e) >= .9;
          return <ListRow key={x.code} href={personHref(x)} tone={near ? 'warn' : ''} av={<ListAvatar name={x.name} />} name={x.name}
            sub={self ? 'ID ' + x.e.id : `${x.rel} of ${x.e.name} · ID ${x.e.id}`}
            what={self ? x.e.desig : 'Family member'} whatSub={`${x.code} · ${x.card} · from ${x.e.from}`}
            amt={`${n} ${n === 1 ? 'claim' : 'claims'}`} amtSub={self ? (near ? `${Math.round(S.famPct(x.e) * 100)}% of a family limit used` : `${deps} ${deps === 1 ? 'dependent' : 'dependents'}`) : 'this policy year'}
            status={<span className="cc-tag">Plan {x.e.plan}</span>} />; })}
      </List>
      <Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})}
        label={<>{emps} {emps === 1 ? 'employee' : 'employees'}{family > 0 && `, ${family} family ${family === 1 ? 'member' : 'members'}`}{f.show === 'near' && <> · families near their yearly limit · <button type="button" className="link-btn" onClick={() => set({show: 'all'})}>Show all</button></>}</>} />
    </Card>
  </>;
}
