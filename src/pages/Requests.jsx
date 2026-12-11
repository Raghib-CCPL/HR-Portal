import {Card, PageHeader, Table, Row, Tag, Note, Select, Person, Seg, QueryLine, StatCards} from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import EndorsementForm from '../forms/EndorsementForm.jsx';
import RevisionForm from '../forms/RevisionForm.jsx';
import * as S from '../data/seed.js';
import * as R from '../data/requests.js';
import {useFilters, csv, openModal} from '../lib/store.js';

const INIT = {sec: 'endorse', st: '', type: '', q: ''};
const SentCell = ({open, d}) => <td>{R.fD(d)}<div className="cc-sub">{open ? `Open ${R.daysOpen(d)} ${R.daysOpen(d) === 1 ? 'day' : 'days'}` : 'Closed'}</div></td>;

const exportEnds = list => csv('endorsements', [['Request', 'Sent', 'Type', 'Employee or policy', 'What changes', 'Effective from', 'People', 'Premium effect PKR', 'Status', 'Endorsement no.'],
  ...list.map(r => [r.id, R.fD(r.sent), R.EN_TYPES[r.type], R.enWho(r), R.enSummary(r), R.fD(r.eff), R.enCount(r), R.premEffect(r) ?? 'Insurer will quote', r.st, r.endNo || ''])]);
const exportRevisions = list => csv('claim-revisions', [['Request', 'Sent', 'Employee', 'Employee ID', 'Claim', 'Member', 'Relation', 'Policy', 'Billed PKR', 'Approved on claim PKR', 'Not covered (limit used up) PKR', 'Requested PKR', 'Options agreed', 'Claim status', 'Approved on revision PKR', 'Paid from', 'Documents required', 'Reason rejected', 'Request status'],
  ...list.flatMap(r => { const e = R.empOf(r.emp);
    return r.items.map(i => { const c = R.claimOf(i.no); return [r.id, R.fD(r.created), e.name, e.id, c.no, c.patient, c.rel, S.polName(c.pol), c.billed, c.appr, c.over, i.amt, r.opts.map(k => R.OPTS[k]).join('; '), i.st, i.appr || '', i.st === 'Approved' ? R.srcLabel(i) : '', i.st === 'Documents required' ? i.docs : '', i.st === 'Rejected' ? i.reason : '', r.st]; }); })]);

export default function Requests({query}) {
  const [f, set] = useFilters('requests', INIT, query && {...INIT, sec: query.get('sec') || 'endorse', st: query.get('st') || ''});
  const ends = f.sec === 'endorse';
  const waitHr = R.BRQ.filter(r => r.st === 'Documents required').length, info = R.ENDS.filter(r => r.st === 'Information needed').length;
  const open = R.ENDS.filter(r => R.EN_OPEN.includes(r.st)), effect = open.reduce((s, r) => s + (R.premEffect(r) || 0), 0);
  const hit = r => !f.q || r.id.toLowerCase().includes(f.q.toLowerCase());
  const list = (ends ? R.ENDS : R.BRQ).filter(r => hit(r) && (!f.st || r.st === f.st) && (!ends || !f.type || r.type === f.type));
  const create = () => ends ? openModal('New endorsement', <EndorsementForm />, true) : openModal('Claim revision request', <RevisionForm />, true);

  return <>
    <PageHeader title="Requests" sub="Changes to cover and claim revisions, sent to the insurer"
      actions={<><button type="button" className="cc-btn cc-btn--secondary" onClick={() => (ends ? exportEnds : exportRevisions)(list)}>Excel</button>
        <button type="button" className="cc-btn cc-btn--primary" onClick={create}><Icon name={ends ? 'userPlus' : 'claim'} />{ends ? 'New endorsement' : 'Claim revision request'}</button></>} />
    <StatCards items={[
      {label: 'Waiting for you', value: waitHr + info, note: `${waitHr} document ${waitHr === 1 ? 'request' : 'requests'}, ${info} ${info === 1 ? 'question' : 'questions'}`, icon: 'alert', tone: 'warn'},
      {label: 'Open endorsements', value: open.length, note: 'Sent and not yet endorsed', icon: 'swap'},
      {label: 'Premium effect (PKR)', value: R.signed(effect), note: 'Open endorsements, estimated', icon: 'money'},
      {label: 'Claim revisions with insurer', value: R.BRQ.filter(r => r.st === 'Sent to insurer').length, note: 'Waiting for a decision', icon: 'claim'},
    ]} />
    {!ends && <Note>For claims rejected or cut because a benefit limit was used up. When the employee asks you, forward the claims to the insurer with the options you agree to: another benefit within the policy, the corporate pool or ex-gratia. One click records it here and emails it to the insurer, who decides each claim.</Note>}
    <QueryLine q={f.q} onClear={() => set({q: ''})} />
    <Card flush>
      <div className="cc-filters card-toolbar" role="group" aria-label="Requests filters">
        <div className="cc-filters__main">
          <Seg label="Section" value={f.sec} onChange={sec => { if (sec !== f.sec) set({...INIT, sec}); }} options={[['endorse', 'Endorsements'], ['benefit', 'Claim revisions']]} />
          <Select aria-label="Status" value={f.st} onChange={st => set({st})} options={[['', 'All statuses'], ...Object.keys(ends ? R.EN_ST : R.BR_ST)]} />
          {ends && <Select aria-label="Request type" value={f.type} onChange={type => set({type})} options={[['', 'All request types'], ...Object.entries(R.EN_TYPES)]} />}
        </div>
      </div>
      {ends ? <Table heads={['Employee or policy', 'Status', 'Request', 'Sent', 'Type', 'What changes', 'Effective from', '#Premium effect (PKR)']} empty="No endorsements match these filters.">
        {list.map(r => <Row key={r.id} href={'#/endorsement/' + r.id}>
          <td className="strong">{r.emp ? <Person name={R.empOf(r.emp).name} sub={'ID ' + r.emp} /> : R.enWho(r)}</td><td><Tag st={r.st} map={R.EN_ST} /></td><td><a href={'#/endorsement/' + r.id}>{r.id}</a></td>
          <SentCell open={R.EN_OPEN.includes(r.st)} d={r.sent} /><td>{R.EN_TYPES[r.type]}</td><td className="wrap">{R.enSummary(r)}</td><td>{R.fD(r.eff)}</td><td className="num">{R.signed(R.premEffect(r))}</td></Row>)}
      </Table> : <Table heads={['Employee', 'Status', 'Request', 'Sent', 'Claims and decisions', '#Requested (PKR)', '#Approved (PKR)']} empty="No claim revisions match these filters.">
        {list.map(r => { const e = R.empOf(r.emp); return <Row key={r.id} href={'#/benefit/' + r.id}>
          <td><Person name={e.name} sub={'ID ' + e.id} /></td><td><Tag st={r.st} map={R.BR_ST} /></td><td><a href={'#/benefit/' + r.id}>{r.id}</a></td><SentCell open={R.BR_OPEN.includes(r.st)} d={r.created} />
          <td className="wrap">{r.items.map(i => <div key={i.no}><a href={'#/claim/' + i.no}>{i.no}</a> <span className="cc-sub">{R.claimOf(i.no).patient}</span> <Tag st={i.st} map={R.CL_ST} /><div className="cc-sub">{R.itemDecision(i)}</div></div>)}</td>
          <td className="num">{S.fmtM(R.brTotal(r))}</td><td className="num">{R.brTotal(r, 'appr') ? S.fmt(R.brTotal(r, 'appr')) : ''}</td></Row>; })}
      </Table>}
      <div className="cc-row pager"><span className="cc-sub">{list.length} of {ends ? `${R.ENDS.length} endorsements` : `${R.BRQ.length} claim revisions`}</span></div>
    </Card>
  </>;
}
