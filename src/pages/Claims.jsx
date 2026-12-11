import {useState} from 'react';
import {Card, PageHeader, List, ListRow, ListAvatar, Tag, Pager, ChipSelect, CountUp, share, DownloadMenu} from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import * as S from '../data/seed.js';
import {WB_GROUPS, wbDx} from '../data/wellbeing.js';
import {useFilters, csv, pdf} from '../lib/store.js';

const PER = 12;
const INIT = {st: '', pol: '', rel: '', type: '', fund: '', dx: '', who: '', q: '', page: 0};
const REPORTS = [['processed', 'Processed claims'], ['submitted', 'Submitted claims (in process)'], ['all', 'All claims']];
/* the status tabs and cards: [filter, label, colour] */
const STATUS = [['moving', 'Being processed', 'var(--st-proc)'], ['Documents pending', 'Documents pending', 'var(--st-docs)'], ['Approved', 'Approved, not paid', 'var(--st-appr)'], ['Paid', 'Paid', 'var(--st-paid)'], ['Rejected', 'Rejected', 'var(--st-rej)']];
const matches = f => c => S.matchSt(c, f.st) && (!f.pol || c.pol === f.pol) && (!f.rel || c.rel === f.rel) && (!f.type || c.type === f.type) && (!f.fund || c.fund === f.fund)
  && (!f.dx || wbDx(c).g === f.dx) && (!f.who || (f.who === 'emp') === (c.rel === 'Self')) && (!f.q || c.no.toLowerCase().includes(f.q.toLowerCase()));

/* the amount a row shows: what was paid, else what was approved, else what was billed */
const money = c => c.st === 'Paid' ? [c.paid, `Paid · ${S.fmt(c.billed)} billed`] : c.st === 'Approved' ? [c.appr, `Approved · ${S.fmt(c.billed)} billed`]
  : c.st === 'Rejected' ? [c.billed, 'Billed, not covered'] : [c.billed, 'Billed'];
/* own: the list sits on the patient's own page, so the rows lead with the hospital instead of the name */
export function ClaimRows({list, own}) {
  return list.map(c => { const [n, note] = money(c); return <ListRow key={c.no} href={'#/claim/' + c.no} tone={c.st === 'Documents pending' ? 'warn' : c.st === 'Rejected' ? 'err' : ''}
    av={own ? <span className="cc-avatar cc-avatar--md hl-ic" aria-hidden="true"><Icon name="claim" /></span> : <ListAvatar name={c.name} />}
    name={own ? c.hosp : c.name} sub={own ? `${c.no} · received ${c.date}` : c.rel === 'Self' ? `${c.emp} · Self` : `${c.emp} · ${c.patient} (${c.rel})`}
    what={own ? (c.type === 'Pre-auth' ? 'Pre-auth (cashless)' : c.type) : <>{c.type === 'Pre-auth' ? 'Pre-auth (cashless)' : c.type}<span className="hl-dot">·</span>{c.hosp}</>}
    whatSub={own ? c.care + (c.fund === 'pool' ? ' · corporate pool' : '') : `${c.no} · received ${c.date}${c.fund === 'pool' ? ' · corporate pool' : ''}`}
    amt={'PKR ' + S.fmt(n)} amtSub={note} status={<Tag st={c.st} />} />; });
}

export default function Claims({query}) {
  const [f, set] = useFilters('claims', INIT, query && {...INIT, ...Object.fromEntries(query)});
  const [report, setReport] = useState('processed');
  const list = S.CLAIMS.filter(matches(f)), page = Math.min(f.page, Math.max(0, Math.ceil(list.length / PER) - 1));
  const dxName = f.dx ? (WB_GROUPS[f.dx]?.n || f.dx) : '', who = f.who ? (f.who === 'emp' ? 'employees' : 'family members') : '';
  const excel = () => {
    const L = report === 'processed' ? S.CLAIMS.filter(c => ['Paid', 'Rejected'].includes(c.st)) : report === 'submitted' ? S.CLAIMS.filter(c => S.PROC.includes(c.st)) : S.CLAIMS;
    csv(report + '-claims', S.claimCsvRows(L));
  };
  const filtered = Object.entries(INIT).some(([k, v]) => !['page', 'st', 'q'].includes(k) && f[k] !== v);
  const others = S.CLAIMS.filter(matches({...f, st: ''})), count = st => others.filter(c => S.matchSt(c, st)).length;
  const pick = st => set({st: f.st === st ? '' : st, page: 0});

  return <>
    <PageHeader title="Claims" sub="Policy year 1 Apr 2026 to 31 Mar 2027"
      actions={<><ChipSelect className="fchip-box--lg" label="Report" value={report} onChange={setReport} options={REPORTS} /><span className="cc-spacer" />
        <DownloadMenu items={[['Excel', 'Spreadsheet of this report', excel, 'xls'], ['PDF', 'Ready to print or share', () => pdf(REPORTS.find(r => r[0] === report)[1] + ' report'), 'pdf']]} /></>} />
    <section className="st-cards" aria-label="Claims by status">{STATUS.map(([st, l, c]) => <button type="button" key={st} className="rcard st-rcard" style={{'--c': c}} aria-pressed={f.st === st} onClick={() => pick(st)}>
      <span className="rcard__t"><span className="rcard__l"><i className="key-dot" style={{background: c}} />{l}</span><b><CountUp value={count(st)} /></b>
        <span className="st-meter" aria-hidden="true"><i style={{width: share(count(st), others.length)}} /></span><small>{share(count(st), others.length)} of {others.length} claims</small></span></button>)}</section>
    <Card flush>
      <div className="table-tools" role="group" aria-label="Claims filters">
        <label className="cc-search"><Icon name="search" /><input type="search" value={f.q} onChange={e => set({q: e.target.value, page: 0})} placeholder="Search by claim number" aria-label="Search by claim number" /></label>
        <ChipSelect label="Status" value={f.st} onChange={st => set({st, page: 0})} options={[['', `All · ${others.length}`], ...(f.st === 'processing' ? [['processing', 'Not yet paid or rejected']] : []), ...STATUS.map(([st, l]) => [st, `${l} · ${count(st)}`])]} />
        <ChipSelect label="Policy" value={f.pol} onChange={pol => set({pol, page: 0})} options={[['', 'All'], ...S.POL.map(p => [p.id, p.short])]} />
        <ChipSelect label="Patient" value={f.rel} onChange={rel => set({rel, page: 0})} options={[['', 'Everyone'], 'Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother']} />
        <ChipSelect label="Type" value={f.type} onChange={type => set({type, page: 0})} options={[['', 'All'], ['Pre-auth', 'Pre-auth (cashless)'], 'Reimbursement']} />
        <ChipSelect label="Paid from" value={f.fund} onChange={fund => set({fund, page: 0})} options={[['', 'Any'], ['limit', 'Family limit'], ['pool', 'Corporate pool']]} />
        {filtered && <button type="button" className="cc-btn cc-btn--ghost" onClick={() => set({...INIT, st: f.st, q: f.q})}>Clear filters</button>}
      </div>
      {f.st === 'processing' && <div className="cc-row card-chip"><button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => set({st: ''})}>Showing every claim not yet paid or rejected · Remove</button></div>}
      {(f.dx || f.who) && <div className="cc-row card-chip"><button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => set({dx: '', who: ''})}>Diagnosis: {dxName || 'All causes'}{who && ', ' + who} · Remove</button></div>}
      <List label="Claims" empty="No claims match these filters.">{ClaimRows({list: list.slice(page * PER, page * PER + PER)})}</List>
      <Pager page={page} per={PER} total={list.length} onPage={p => set({page: p})} label={`${dxName ? `${dxName}${who && ', ' + who}: ` : ''}${list.length} claims`} />
    </Card>
  </>;
}
