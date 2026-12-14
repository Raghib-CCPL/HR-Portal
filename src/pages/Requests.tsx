import {Card, PageHeader, FilterCard, Table, Row, OpenCell, Tag, Note, QueryLine, StatCards, DownloadMenu, ChipSelect, Seg} from '../components/ui';
import Icon from '../components/Icon';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {Endorsement, Revision} from '../api/schema';
import type {PageProps} from '../router';
import {useEndorsements, useRevisions} from '../api/queries';
import {useFilters, csv, pdf, newEndorsement, newRevision} from '../lib/store';

const INIT = {sec: 'endorse', st: '', type: '', q: ''};
const openFor = (open: boolean, d: Date) => open ? `open ${R.daysOpen(d)} ${R.daysOpen(d) === 1 ? 'day' : 'days'}` : 'closed';

const exportEnds = (list: Endorsement[]) => csv('endorsements', [['Request', 'Sent', 'Type', 'Employee or policy', 'What changes', 'Effective from', 'People', 'Premium effect PKR', 'Status', 'Endorsement no.'],
  ...list.map(r => [r.id, R.fD(r.sent), R.EN_TYPES[r.type], R.enWho(r), R.enSummary(r), R.fD(r.eff), R.enCount(r), R.premEffect(r) ?? 'Insurer will quote', r.st, r.endNo || ''])]);
const exportRevisions = (list: Revision[]) => csv('claim-revisions', [['Request', 'Sent', 'Employee', 'Employee ID', 'Claim', 'Member', 'Relation', 'Policy', 'Billed PKR', 'Approved on claim PKR', 'Not covered (limit used up) PKR', 'Requested PKR', 'Options agreed', 'Claim status', 'Approved on revision PKR', 'Paid from', 'Documents required', 'Reason rejected', 'Request status'],
  ...list.flatMap(r => { const e = R.empOf(r.emp);
    return r.items.map(i => { const c = R.claimOf(i.no); return [r.id, R.fD(r.created), e.name, e.id, c.no, c.patient, c.rel, S.polName(c.pol), c.billed, c.appr, c.over, i.amt, r.opts.map(k => R.OPTS[k]).join('; '), i.st, i.appr || '', i.st === 'Approved' ? R.srcLabel(i) : '', i.st === 'Documents required' ? i.docs : '', i.st === 'Rejected' ? i.reason : '', r.st]; }); })]);

export default function Requests({query}: Pick<PageProps, 'query'>) {
  const ENDS = useEndorsements(), BRQ = useRevisions();
  const [f, set] = useFilters('requests', INIT, query && {...INIT, sec: query.get('sec') || 'endorse', st: query.get('st') || ''});
  const ends = f.sec === 'endorse';
  const waitHr = BRQ.filter(r => r.st === 'Documents required').length, info = ENDS.filter(r => r.st === 'Information needed').length;
  const sentRev = BRQ.filter(r => r.st === 'Sent to insurer').length;
  const open = ENDS.filter(r => R.EN_OPEN.includes(r.st)), effect = open.reduce((s, r) => s + (R.premEffect(r) || 0), 0);
  const hit = (r: {id: string}) => !f.q || r.id.toLowerCase().includes(f.q.toLowerCase());
  /* the list shown: endorsements or claim revisions, whichever section is open */
  const endList = ends ? ENDS.filter(r => hit(r) && (!f.st || r.st === f.st) && (!f.type || r.type === f.type)) : [];
  const revList = ends ? [] : BRQ.filter(r => hit(r) && (!f.st || r.st === f.st));

  const name = ends ? 'Endorsements' : 'Claim revisions';
  return <>
    <PageHeader crumbs={[['Requests', '#/requests?sec=endorse'], [f.st ? `${name}, ${f.st.toLowerCase()}` : name]]} title={name}
      sub={ends ? 'Changes to who is covered and how, sent to the insurer.' : 'Claims rejected or cut because a benefit limit was used up, sent back to the insurer.'}
      actions={<><DownloadMenu items={[['Excel', 'Spreadsheet of this list', () => ends ? exportEnds(endList) : exportRevisions(revList), 'xls'], ['PDF', 'Ready to print or share', () => pdf(name), 'pdf']]} />
        <button type="button" className="cc-btn cc-btn--primary" onClick={() => ends ? newEndorsement() : newRevision()}><Icon name="plus" />{ends ? 'New endorsement' : 'New claim revision'}</button></>} />
    <FilterCard label="Requests filters">
      <div className="fchip-box"><span className="fchip__l" aria-hidden="true">Section</span><Seg label="Section" value={f.sec} onChange={k => { if (k !== f.sec) set({...INIT, sec: k}); }} options={[['endorse', 'Endorsements'], ['benefit', 'Claim revisions']]} /></div>
      <ChipSelect label="Status" value={f.st} onChange={st => set({st})} options={[['', 'All statuses'], ...Object.keys(ends ? R.EN_ST : R.BR_ST)]} />
      {ends && <ChipSelect label="Type" value={f.type} onChange={type => set({type})} options={[['', 'All types'], ...Object.entries(R.EN_TYPES)]} />}
      {(f.st || f.type) && <button type="button" className="cc-btn cc-btn--ghost" onClick={() => set({st: '', type: ''})}>Clear filters</button>}
    </FilterCard>
    <StatCards label="Requests summary, every request" items={[
      {label: 'Waiting for you', num: waitHr + info, tone: waitHr + info ? 'warn' : 'ok', pill: `${waitHr + info} of ${ENDS.length + BRQ.length}`, note: `${waitHr} ${waitHr === 1 ? 'document' : 'documents'}, ${info} ${info === 1 ? 'question' : 'questions'}`},
      {label: 'Open endorsements', num: open.length, pill: `${open.length} of ${ENDS.length}`, note: 'not yet endorsed'},
      {label: 'Premium effect (PKR)', num: effect, format: R.signed, note: 'estimated, open requests'},
      {label: 'Revisions with insurer', num: sentRev, pill: `${sentRev} of ${BRQ.length}`, note: 'waiting for a decision'},
    ]} />
    {!ends && <Note>When an employee asks you, forward their claims to the insurer with the options you agree to: another benefit within the policy, the corporate pool or ex-gratia. It is recorded here and emailed to the insurer, who decides each claim.</Note>}
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush title={f.st || 'All ' + name.toLowerCase()} sub={ends ? 'Changes sent to the insurer, in any status' : 'Claims sent back to the insurer, in any status'}
      actions={<span className="pager"><span><b>{(ends ? endList : revList).length}</b> of <b>{ends ? ENDS.length : BRQ.length}</b></span></span>}>
      {ends ? <Table empty="No endorsements match these filters." heads={['No.', 'Employee or policy', 'Change', 'Sent', 'Effective from', 'Status', '#Premium (PKR)', '']}>
        {endList.map(r => { const e = r.emp ? R.empOf(r.emp) : null, fx = R.premEffect(r);
          return <Row key={r.id} href={'#/endorsement/' + r.id}><td className="m">{r.id}</td><td className="strong">{e ? e.name : R.enWho(r)}<small>{e ? 'Employee ' + r.emp : R.POLICY_LEVEL.includes(r.type) ? 'Policy change' : 'New on the policy'}</small></td>
            <td className="wrap">{R.EN_TYPES[r.type]}<small title={R.enSummary(r)}>{R.enSummary(r)}</small></td><td>{R.fD(r.sent)}<small>{openFor(R.EN_OPEN.includes(r.st), r.sent)}</small></td><td>{R.fD(r.eff)}</td>
            <td><Tag st={r.st} map={R.EN_ST} /></td><td className="num">{R.signed(fx)}</td><OpenCell href={'#/endorsement/' + r.id} what={r.id} /></Row>; })}
      </Table> : <Table empty="No claim revisions match these filters." heads={['No.', 'Employee', 'Claims', 'Sent', 'Status', '#Requested (PKR)', '#Approved (PKR)', '']}>
        {revList.map(r => { const e = R.empOf(r.emp), appr = R.brTotal(r, 'appr');
          return <Row key={r.id} href={'#/benefit/' + r.id}><td className="m">{r.id}</td><td className="strong">{e.name}<small>Employee {e.id}</small></td>
            <td className="wrap">{r.items.map(i => <span className="rev-item" key={i.no}><a href={'#/claim/' + i.no}>{i.no}</a><small>{R.claimOf(i.no).patient} · {R.itemDecision(i)}</small></span>)}</td>
            <td>{R.fD(r.created)}<small>{openFor(R.BR_OPEN.includes(r.st), r.created)}</small></td><td><Tag st={r.st} map={R.BR_ST} /></td>
            <td className="num">{S.fmtM(R.brTotal(r))}</td><td className="num">{appr ? S.fmtM(appr) : '–'}</td><OpenCell href={'#/benefit/' + r.id} what={r.id} /></Row>; })}
      </Table>}
    </Card>
  </>;
}
