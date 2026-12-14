import {useState} from 'react';
import {Card, PageHeader, FilterCard, StatCards, Table, Row, OpenCell, Tag, Pager, ChipSelect, share, DownloadMenu, type Option, type Tone} from '../components/ui';
import Icon from '../components/Icon';
import * as S from '../data/seed';
import {WB_GROUPS, wbDx} from '../data/wellbeing';
import {useFilters, csv, pdf} from '../lib/store';
import type {Claim} from '../api/schema';
import type {PageProps} from '../router';

const PER = 12;
type Filters = {st: string, pol: string, rel: string, type: string, fund: string, dx: string, who: string, q: string, page: number};
const INIT: Filters = {st: '', pol: '', rel: '', type: '', fund: '', dx: '', who: '', q: '', page: 0};
type Report = 'processed' | 'submitted' | 'all';
const REPORTS: [Report, string][] = [['processed', 'Processed claims'], ['submitted', 'Submitted claims (in process)'], ['all', 'All claims']];
/* the status figures: [filter, label, tone] */
const STATUS: [string, string, Tone][] = [['moving', 'Being processed', ''], ['Documents pending', 'Documents pending', 'warn'], ['Approved', 'Approved, not paid', 'teal'], ['Paid', 'Paid', 'ok'], ['Rejected', 'Rejected', 'err']];
const matches = (f: Filters) => (c: Claim) => S.matchSt(c, f.st) && (!f.pol || c.pol === f.pol) && (!f.rel || c.rel === f.rel) && (!f.type || c.type === f.type) && (!f.fund || c.fund === f.fund)
  && (!f.dx || wbDx(c).g === f.dx) && (!f.who || (f.who === 'emp') === (c.rel === 'Self')) && (!f.q || c.no.toLowerCase().includes(f.q.toLowerCase()));

export const typeName = (c: Claim) => c.type === 'Pre-auth' ? 'Pre-auth (cashless)' : c.type;
/* own: the table sits on the patient's own page, so it leaves the name out */
export function ClaimTable({list, own}: {list: Claim[], own?: boolean}) {
  return <Table empty="No claims match these filters." heads={['Claim no.', ...(own ? [] : ['Patient']), 'Received', 'Type', 'Hospital or service', 'Status', '#Billed (PKR)', '#Approved (PKR)', '#Paid (PKR)', '']}>
    {list.map(c => <Row key={c.no} href={'#/claim/' + c.no}>
      <td className="m">{c.no}</td>
      {!own && <td className="strong">{c.patient}<small>{c.rel === 'Self' ? `Employee ${c.emp}` : `${c.rel} of ${c.name} · ${c.emp}`}</small></td>}
      <td>{c.date}</td><td>{typeName(c)}{c.fund === 'pool' && <small>Corporate pool</small>}</td><td className="wrap">{c.hosp}</td><td><Tag st={c.st} /></td>
      <td className="num">{S.fmtM(c.billed)}</td><td className="num">{S.apprM(c)}</td><td className="num">{c.st === 'Paid' ? S.fmtM(c.paid) : '–'}</td>
      <OpenCell href={'#/claim/' + c.no} what={'claim ' + c.no} /></Row>)}
  </Table>;
}

export default function Claims({query}: PageProps) {
  const [f, set] = useFilters<Filters>('claims', INIT, query && {...INIT, ...Object.fromEntries([...query].filter(([k]) => k in INIT))});
  const [report, setReport] = useState<Report>('processed');
  const list = S.CLAIMS.filter(matches(f)), page = Math.min(f.page, Math.max(0, Math.ceil(list.length / PER) - 1));
  const dxName = f.dx ? (WB_GROUPS[f.dx]?.n || f.dx) : '', who = f.who ? (f.who === 'emp' ? 'employees' : 'family members') : '';
  const excel = () => {
    const L = report === 'processed' ? S.CLAIMS.filter(c => ['Paid', 'Rejected'].includes(c.st)) : report === 'submitted' ? S.CLAIMS.filter(c => S.PROC.includes(c.st)) : S.CLAIMS;
    csv(report + '-claims', S.claimCsvRows(L));
  };
  const filtered = (Object.keys(INIT) as (keyof Filters)[]).some(k => !['page', 'st', 'q'].includes(k) && f[k] !== INIT[k]);
  const others = S.CLAIMS.filter(matches({...f, st: ''})), count = (st: string) => others.filter(c => S.matchSt(c, st)).length;
  const pick = (st: string) => set({st: f.st === st ? '' : st, page: 0});

  const stName = f.st === 'processing' ? 'Not yet paid or rejected' : STATUS.find(x => x[0] === f.st)?.[1] || (f.type === 'Pre-auth' ? 'Pre-auth (cashless)' : f.type) || 'All claims';

  return <>
    <PageHeader crumbs={[['Claims', '#/claims?all=1'], [stName]]} title="Claims" sub="Every claim this policy year, 1 Apr 2026 to 31 Mar 2027. Choose a status to see only those claims."
      actions={<><ChipSelect<Report> label="Report" value={report} onChange={setReport} options={REPORTS} />
        <DownloadMenu items={[['Excel', 'Spreadsheet of this report', excel, 'xls'], ['PDF', 'Ready to print or share', () => pdf(REPORTS.find(r => r[0] === report)![1] + ' report'), 'pdf']]} /></>} />
    <FilterCard label="Claims filters">
      <label className="filters__q"><span className="fchip__l">Claim number</span><span className="cc-search"><Icon name="search" /><input type="search" value={f.q} onChange={e => set({q: e.target.value, page: 0})} placeholder="C-26-…" aria-label="Search by claim number" /></span></label>
      <ChipSelect label="Status" value={f.st} onChange={st => set({st, page: 0})} options={[['', 'All statuses'], ...(f.st === 'processing' ? [['processing', 'Not yet paid or rejected'] as const] : []), ...STATUS.map(([st, l]): Option => [st, `${l} · ${count(st)}`])]} />
      <ChipSelect label="Policy" value={f.pol} onChange={pol => set({pol, page: 0})} options={[['', 'All policies'], ...S.POL.map((p): Option => [p.id, p.short])]} />
      <ChipSelect label="Patient" value={f.rel} onChange={rel => set({rel, page: 0})} options={[['', 'Everyone'], 'Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother']} />
      <ChipSelect label="Type" value={f.type} onChange={type => set({type, page: 0})} options={[['', 'All types'], ['Pre-auth', 'Pre-auth (cashless)'], 'Reimbursement']} />
      <ChipSelect label="Paid from" value={f.fund} onChange={fund => set({fund, page: 0})} options={[['', 'Any'], ['limit', 'Family limit'], ['pool', 'Corporate pool']]} />
      {(filtered || f.q) && <button type="button" className="cc-btn cc-btn--ghost" onClick={() => set({...INIT, st: f.st})}>Clear filters</button>}
    </FilterCard>
    <StatCards label="Claims by status" items={STATUS.map(([st, l, tone]) => ({label: l, num: count(st), pill: share(count(st), others.length), tone, note: `of ${others.length} claims`, onPick: () => pick(st), on: f.st === st}))} />
    <Card flush title={dxName || who ? `${dxName || 'All causes'}${who && ', ' + who}` : stName} sub="Select a claim to see its journey"
      actions={<div className="cc-row">
        {(f.dx || f.who) && <button type="button" className="cc-btn cc-btn--sm" onClick={() => set({dx: '', who: ''})}><Icon name="cross" />Remove diagnosis filter</button>}
        {f.st === 'processing' && <button type="button" className="cc-btn cc-btn--sm" onClick={() => set({st: ''})}><Icon name="cross" />Show every status</button>}
        <Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})} /></div>}>
      <ClaimTable list={list.slice(page * PER, page * PER + PER)} />
    </Card>
  </>;
}
