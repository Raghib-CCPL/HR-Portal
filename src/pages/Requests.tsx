import {Card, PageHeader, List, ListRow, ListAvatar, Tag, Note, QueryLine, StatCards, DownloadMenu, ChipSelect, ToolTabs} from '../components/ui';
import Icon from '../components/Icon';
import EndorsementForm from '../forms/EndorsementForm';
import RevisionForm from '../forms/RevisionForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {Endorsement, Revision} from '../api/schema';
import type {PageProps} from '../router';
import {useEndorsements, useRevisions} from '../api/queries';
import {useFilters, csv, pdf, openModal} from '../lib/store';

const INIT = {sec: 'endorse', st: '', type: '', q: ''};
const sent = (open: boolean, d: Date) => `sent ${R.fD(d)} · ${open ? `open ${R.daysOpen(d)} ${R.daysOpen(d) === 1 ? 'day' : 'days'}` : 'closed'}`;
const PolicyMark = () => <span className="cc-avatar cc-avatar--md hl-mark" aria-hidden="true"><Icon name="shield" /></span>;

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
  const create = () => ends ? openModal('New endorsement', <EndorsementForm />, true) : openModal('Claim revision request', <RevisionForm />, true);

  return <>
    <PageHeader title="Requests" sub="Changes to cover and claim revisions, sent to the insurer"
      actions={<><button type="button" className="cc-btn cc-btn--primary" onClick={create}><Icon name={ends ? 'userPlus' : 'claim'} />{ends ? 'New endorsement' : 'Claim revision request'}</button><span className="cc-spacer" />
        <DownloadMenu items={[['Excel', 'Spreadsheet of this list', () => ends ? exportEnds(endList) : exportRevisions(revList), 'xls'], ['PDF', 'Ready to print or share', () => pdf(ends ? 'Endorsements' : 'Claim revisions'), 'pdf']]} /></>} />
    <StatCards items={[
      {label: 'Waiting for you', num: waitHr + info, tone: 'amber', ring: {value: waitHr + info, total: ENDS.length + BRQ.length, text: `${waitHr + info}/${ENDS.length + BRQ.length}`}, note: `${waitHr} ${waitHr === 1 ? 'document' : 'documents'}, ${info} ${info === 1 ? 'question' : 'questions'}`},
      {label: 'Open endorsements', num: open.length, tone: 'teal', ring: {value: open.length, total: ENDS.length, text: `${open.length}/${ENDS.length}`}, note: 'Not yet endorsed'},
      {label: 'Premium effect (PKR)', num: effect, format: R.signed, note: 'Estimated, open requests', icon: 'money', tone: 'green'},
      {label: 'Claim revisions with insurer', num: sentRev, ring: {value: sentRev, total: BRQ.length, text: `${sentRev}/${BRQ.length}`}, note: 'Waiting for a decision'},
    ]} />
    {!ends && <Note>For claims rejected or cut because a benefit limit was used up. When the employee asks you, forward the claims to the insurer with the options you agree to: another benefit within the policy, the corporate pool or ex-gratia. One click records it here and emails it to the insurer, who decides each claim.</Note>}
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush>
      <div className="table-tools" role="group" aria-label="Requests filters">
        <ToolTabs label="Section" value={f.sec} onChange={k => { if (k !== f.sec) set({...INIT, sec: k}); }} items={[['endorse', 'Endorsements', ENDS.length], ['benefit', 'Claim revisions', BRQ.length]]} />
        <span className="cc-spacer" />
        <ChipSelect label="Status" value={f.st} onChange={st => set({st})} options={[['', 'All'], ...Object.keys(ends ? R.EN_ST : R.BR_ST)]} />
        {ends && <ChipSelect label="Type" value={f.type} onChange={type => set({type})} options={[['', 'All'], ...Object.entries(R.EN_TYPES)]} />}
      </div>
      {ends ? <List label="Endorsements" empty="No endorsements match these filters.">
        {endList.map(r => { const e = r.emp ? R.empOf(r.emp) : null, open = R.EN_OPEN.includes(r.st), fx = R.premEffect(r);
          return <ListRow key={r.id} href={'#/endorsement/' + r.id} tone={r.st === 'Information needed' ? 'warn' : ''}
            av={e ? <ListAvatar name={e.name} /> : <PolicyMark />} name={e ? e.name : R.enWho(r)} sub={e ? 'ID ' + r.emp : 'Policy change'}
            what={<>{R.EN_TYPES[r.type]}<span className="hl-dot">·</span>{R.enSummary(r)}</>}
            whatTitle={`${R.EN_TYPES[r.type]} · ${R.enSummary(r)}`} whatSub={`${r.id} · ${sent(open, r.sent)}`}
            amt={R.signed(fx)} amtSub={'Premium · from ' + R.fD(r.eff)} status={<Tag st={r.st} map={R.EN_ST} />} />; })}
      </List> : <List label="Claim revisions" empty="No claim revisions match these filters.">
        {revList.map(r => { const e = R.empOf(r.emp), appr = R.brTotal(r, 'appr');
          return <ListRow key={r.id} href={'#/benefit/' + r.id} tone={r.st === 'Documents required' ? 'warn' : ''}
            av={<ListAvatar name={e.name} />} name={e.name} sub={'ID ' + e.id}
            what={<>{r.items.length} {r.items.length === 1 ? 'claim' : 'claims'}<span className="hl-dot">·</span>{r.items.map((i, k) => <span key={i.no}>{k > 0 && ', '}<a className="hl-in" href={'#/claim/' + i.no}>{i.no}</a> {R.claimOf(i.no).patient} ({R.itemDecision(i)})</span>)}</>}
            whatTitle={r.items.map(i => `${i.no} ${R.claimOf(i.no).patient} (${R.itemDecision(i)})`).join(', ')} whatSub={`${r.id} · ${sent(R.BR_OPEN.includes(r.st), r.created)}`}
            amt={'PKR ' + S.fmt(R.brTotal(r))} amtSub={appr ? `Requested · ${S.fmt(appr)} approved` : 'Requested'} status={<Tag st={r.st} map={R.BR_ST} />} />; })}
      </List>}
      <div className="cc-row pager"><span className="cc-sub">{(ends ? endList : revList).length} of {ends ? `${ENDS.length} endorsements` : `${BRQ.length} claim revisions`}</span></div>
    </Card>
  </>;
}
