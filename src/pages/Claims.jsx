import {useState} from 'react';
import {Card, PageHeader, Table, Row, Tag, Select, Person, Pager, QueryLine} from '../components/ui.jsx';
import * as S from '../data/seed.js';
import {WB_GROUPS, wbDx} from '../data/wellbeing.js';
import {useFilters, csv, pdf} from '../lib/store.js';

const PER = 12;
const INIT = {st: '', pol: '', rel: '', type: '', fund: '', dx: '', who: '', q: '', page: 0};
const REPORTS = [['processed', 'Processed claims'], ['submitted', 'Submitted claims (in process)'], ['all', 'All claims']];
const matches = f => c => S.matchSt(c, f.st) && (!f.pol || c.pol === f.pol) && (!f.rel || c.rel === f.rel) && (!f.type || c.type === f.type) && (!f.fund || c.fund === f.fund)
  && (!f.dx || wbDx(c).g === f.dx) && (!f.who || (f.who === 'emp') === (c.rel === 'Self')) && (!f.q || c.no.toLowerCase().includes(f.q.toLowerCase()));

export function ClaimRows({list}) {
  return list.map(c => <Row key={c.no} href={'#/claim/' + c.no}>
    <td><Person name={c.name} sub={c.rel === 'Self' ? `${c.emp} · Self` : `${c.emp} · ${c.patient} (${c.rel})`} /></td>
    <td><Tag st={c.st} /></td><td className="m"><a href={'#/claim/' + c.no}>{c.no}</a></td><td className="m">{c.date}</td><td>{c.hosp}</td>
    <td>{c.type}{c.fund === 'pool' && <div className="cc-sub">Corporate pool</div>}</td>
    <td className="num">{S.fmtM(c.billed)}</td><td className="num strong">{S.apprM(c)}</td><td className="num">{S.fmtM(c.paid)}</td>
  </Row>);
}
export const CLAIM_HEADS = ['Employee', 'Status', 'Claim', 'Received', 'Hospital or service', 'Type', '#Billed (PKR)', '#Approved (PKR)', '#Paid (PKR)'];

export default function Claims({query}) {
  const [f, set] = useFilters('claims', INIT, query && {...INIT, ...Object.fromEntries(query)});
  const [report, setReport] = useState('processed');
  const list = S.CLAIMS.filter(matches(f)), page = Math.min(f.page, Math.max(0, Math.ceil(list.length / PER) - 1));
  const dxName = f.dx ? (WB_GROUPS[f.dx]?.n || f.dx) : '', who = f.who ? (f.who === 'emp' ? 'employees' : 'family members') : '';
  const excel = () => {
    const L = report === 'processed' ? S.CLAIMS.filter(c => ['Paid', 'Rejected'].includes(c.st)) : report === 'submitted' ? S.CLAIMS.filter(c => S.PROC.includes(c.st)) : S.CLAIMS;
    csv(report + '-claims', S.claimCsvRows(L));
  };
  const filtered = Object.entries(INIT).some(([k, v]) => k !== 'page' && f[k] !== v);

  return <>
    <PageHeader title="Claims" sub="Policy year 1 Apr 2026 to 31 Mar 2027"
      actions={<><Select aria-label="Claims report" value={report} onChange={setReport} options={REPORTS} />
        <button type="button" className="cc-btn cc-btn--secondary" onClick={excel}>Excel</button>
        <button type="button" className="cc-btn cc-btn--secondary" onClick={() => pdf(REPORTS.find(r => r[0] === report)[1] + ' report')}>PDF</button></>} />
    <div className="cc-filters" role="group" aria-label="Claims filters">
      <div className="cc-filters__main">
        <Select aria-label="Status" value={f.st} onChange={st => set({st})} options={[['', 'All statuses'], ['Documents pending', 'Documents pending'], ['processing', 'Being processed'], ...(f.st === 'Approved' ? [['Approved', 'Approved, not yet paid']] : []), ['Paid', 'Paid'], ['Rejected', 'Rejected']]} />
        <Select aria-label="Policy" value={f.pol} onChange={pol => set({pol})} options={[['', 'All policies'], ...S.POL.map(p => [p.id, p.short])]} />
        <Select aria-label="Relation" value={f.rel} onChange={rel => set({rel})} options={[['', 'Everyone'], 'Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother']} />
        <Select aria-label="Claim type" value={f.type} onChange={type => set({type})} options={[['', 'All claim types'], ['Pre-auth', 'Pre-auth (cashless)'], 'Reimbursement']} />
        <Select aria-label="Paid from" title="Paid from the family limit or the corporate pool" value={f.fund} onChange={fund => set({fund})} options={[['', 'Limit or pool'], ['limit', 'Family limit'], ['pool', 'Corporate pool']]} />
        {filtered && <button type="button" className="cc-btn cc-btn--ghost" onClick={() => set(INIT)}>Clear filters</button>}
      </div>
    </div>
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush>
      {(f.dx || f.who) && <div className="cc-row card-chip"><button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => set({dx: '', who: ''})}>Diagnosis: {dxName || 'All causes'}{who && ', ' + who} · Remove</button></div>}
      <Table heads={CLAIM_HEADS} empty="No claims match these filters."><ClaimRows list={list.slice(page * PER, page * PER + PER)} /></Table>
      <Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})} label={`${dxName ? `${dxName}${who && ', ' + who}: ` : ''}${list.length} claims`} />
    </Card>
  </>;
}
