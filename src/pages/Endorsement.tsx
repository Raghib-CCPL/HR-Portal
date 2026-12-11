import {useEffect, useState, type FormEvent, type ReactNode} from 'react';
import {Card, PageHeader, Table, Tag, Note, Facts} from '../components/ui';
import Icon from '../components/Icon';
import EndorsementForm from '../forms/EndorsementForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {EnPerson, Endorsement as EndorsementT} from '../api/schema';
import type {PageProps} from '../router';
import {useEndorsements, useInsurerStep, useReplyEndorsement, useWithdrawEndorsement} from '../api/queries';
import {csv, pdf, toast, openModal, closeModal, go, useDemo} from '../lib/store';

function Withdraw({r, onYes}: {r: EndorsementT, onYes: () => void}) {
  return <>
    <p className="cc-lede">{r.id}, {R.EN_TYPES[r.type].toLowerCase()} for {R.enWho(r)}, will be withdrawn. Nothing on the policy changes.</p>
    <div className="cc-row"><button type="button" className="cc-btn cc-btn--primary" onClick={onYes}>Withdraw</button><button type="button" className="cc-btn cc-btn--secondary" onClick={closeModal}>Keep it</button></div>
  </>;
}

/* the form keeps every field it was given, so a new employee also carries their department and address */
type NewPerson = EnPerson & {dept?: string, addr1?: string, addr2?: string};
const NewEmployee = ({r}: {r: EndorsementT}) => {
  const x: NewPerson | undefined = r.type === 'add' && r.mode !== 'form' ? r.people?.find(p => p.rel === 'Self' && (p.marital || p.idType)) : undefined;
  if (!x) return null;
  const items = ([['Marital status', x.marital], ['Identity', x.idType ? `${x.idType} · ${R.maskC(x.cnic)}` : ''], ['Email', x.email], ['Cell no', x.cell], ['Designation', x.desig], ['Department', x.dept], ['Address', [x.addr1, x.addr2].filter(Boolean).join(', ')]] as [string, string | undefined][]).filter((it): it is [string, string] => !!it[1]);
  return <Card title="New employee details" sub={`${x.name} · employee ID ${r.newId}`}><Facts items={items} /></Card>;
};

/* the request's journey: sent, reviewed by the insurer, then endorsed (or stopped) */
type StepKind = 'done' | 'todo' | 'warn' | 'now' | 'stop';
function EnSteps({r}: {r: EndorsementT}) {
  const st = r.st, ended = ['Endorsed', 'Rejected', 'Withdrawn'].includes(st);
  const steps: [string, string, StepKind][] = [
    ['Sent', R.fD(r.sent), 'done'],
    [st === 'Information needed' ? 'Information needed' : 'Under review', st === 'Sent' ? 'Not yet' : st === 'Information needed' ? 'Waiting for your reply' : ended ? 'Done' : 'In progress',
      st === 'Sent' ? 'todo' : st === 'Information needed' ? 'warn' : ended ? 'done' : 'now'],
    [st === 'Rejected' ? 'Not endorsed' : st === 'Withdrawn' ? 'Withdrawn' : 'Endorsed', ended ? R.fD(r.upd) : 'Not yet', st === 'Endorsed' ? 'done' : ended ? 'stop' : 'todo'],
  ];
  return <ol className="en-steps" aria-label="Request progress">{steps.map(([t, d, k]) => <li key={t} className={'en-step en-step--' + k} aria-current={['now', 'warn'].includes(k) ? 'step' : undefined}>
    <span className="en-step__dot" aria-hidden="true">{k === 'done' ? <Icon name="check" /> : k === 'stop' ? <Icon name="cross" /> : k === 'warn' ? '!' : null}</span>
    <b>{t}</b><small>{d}</small></li>)}</ol>;
}

export default function Endorsement({arg}: Pick<PageProps, 'arg'>) {
  const demoOn = useDemo();
  const r = useEndorsements().find(x => x.id === arg);
  const replyTo = useReplyEndorsement(), withdrawIt = useWithdrawEndorsement(), step = useInsurerStep();
  const [reply, setReply] = useState('');
  useEffect(() => { if (!r) go('#/requests'); }, [r]);
  if (!r) return null;
  const e = r.emp ? R.empOf(r.emp) : null, pe = R.premEffect(r), open = R.EN_OPEN.includes(r.st), form = r.mode === 'form', n = R.enCount(r);
  const policyLevel = R.POLICY_LEVEL.includes(r.type);
  const facts: [string, ReactNode][] = [['Request no.', r.id], ['Request type', R.EN_TYPES[r.type]], ['Sent as', form ? 'Completed form' : 'Filled in online'], ['Sent', R.fD(r.sent)], ['Last update', R.fD(r.upd)], ['Effective date', R.fD(r.eff)],
    policyLevel ? ['Policy', `${S.polName(r.pol!)} · ${S.POL.find(p => p.id === r.pol)!.no}`] : ['Employee', e ? <a key="e" href={'#/person/' + e.id}>{e.name} · employee ID {e.id}</a> : r.newId ? `New employee · ID ${r.newId}` : 'New employees, listed in the form'],
    ['Plan', r.type === 'plan' && !form ? `Plan ${r.oldPlan} to plan ${r.newPlan}` : policyLevel ? 'All plans' : e ? 'Plan ' + e.plan : r.plan ? 'Plan ' + r.plan : 'In the form'],
    ...(r.type === 'plan' && !form ? [['Covered period', R.coverPeriod(r.eff)] as [string, string]] : []), ...(r.endNo ? [['Endorsement no.', r.endNo] as [string, string]] : [])];
  const cols = R.FORM_COLS[r.type], cnic = cols.findIndex(c => c.startsWith('CNIC'));

  const sendReply = (ev: FormEvent) => { ev.preventDefault(); replyTo.mutate({id: r.id, reply: reply.trim()}, {onSuccess: () => toast('Reply sent to the insurer.')}); };
  const withdraw = () => openModal('Withdraw this request?', <Withdraw r={r} onYes={() => withdrawIt.mutate(r.id, {onSuccess: () => { closeModal(); toast(`${r.id} withdrawn.`); }})} />);
  /* the insurer's next step; it adds its own notification */
  const simulate = () => step.mutate(r.id);
  const status = ({
    'Sent': <Note>Sent to CrescentCare and the insurer. You get a notification when it changes.</Note>,
    'Under review': <Note>The insurer is reviewing this request. You get a notification when it changes.</Note>,
    'Information needed': <>
      <Note kind="warn"><strong>The insurer asked:</strong> {r.ask}</Note>
      <form className="cc-stack" onSubmit={sendReply}><label className="field"><span className="cc-label">Your reply</span><textarea required value={reply} onChange={ev => setReply(ev.target.value)} placeholder="Answer the insurer's question" /></label>
        <button className="cc-btn cc-btn--primary start" type="submit">Send reply</button></form>
    </>,
    'Endorsed': <Note kind="ok">Endorsed by the insurer on {R.fD(r.upd)}. Endorsement no. <strong>{r.endNo}</strong>.</Note>,
    'Rejected': <Note kind="err"><strong>Not endorsed:</strong></Note>,
    'Withdrawn': <Note>You withdrew this request on {R.fD(r.upd)}.</Note>,
  } satisfies Record<EndorsementT['st'], ReactNode>)[r.st];

  return <>
    <PageHeader crumbs={[['Requests', '#/requests?sec=endorse'], ['Endorsements', '#/requests?sec=endorse'], [r.id]]} title={R.EN_TYPES[r.type]} actions={<Tag st={r.st} map={R.EN_ST} />} />
    <div className="cc-split">
      <div className="cc-stack wide-gap">
        <Card title="Status"><EnSteps r={r} />{status}{r.reply && <div><span className="cc-eyebrow">Your reply</span><p className="quote">{r.reply}</p></div>}</Card>
        <NewEmployee r={r} />
        <Card title="Request details"><Facts items={facts} /></Card>
      </div>
      <div className="cc-stack wide-gap">
        <Card title="Premium effect" sub="Estimated for the rest of this policy year, to 31 Mar 2027">
          <div className="cc-stat">{pe == null ? 'To be quoted' : pe === 0 ? 'None' : (pe > 0 ? '+ ' : '− ') + S.pk(Math.abs(pe))}</div>
          <span className="cc-sub">{pe == null ? (form ? 'The insurer works it out from the form.' : 'The insurer quotes the premium before endorsing a policy change.') : pe > 0 ? (r.type === 'pool' ? 'Paid into the corporate pool.' : 'Extra premium, invoiced after the endorsement.') : pe < 0 ? (r.type === 'pool' ? 'Returned from the corporate pool.' : 'Refund of unused premium, credited after the endorsement.') : 'A correction does not change the premium.'}</span>
        </Card>
        <Card title="Actions"><div className="cc-stack">
          {r.st === 'Endorsed' && <button type="button" className="cc-btn cc-btn--secondary" onClick={() => pdf(`Endorsement letter ${r.endNo}`)}>Endorsement letter (PDF)</button>}
          {open && <button type="button" className="cc-btn cc-btn--secondary" onClick={withdraw}>Withdraw request</button>}
          {demoOn && ['Sent', 'Under review'].includes(r.st) && <button type="button" className="cc-btn cc-btn--ghost" onClick={simulate}>Demo: simulate the insurer's response</button>}
          {['Rejected', 'Withdrawn'].includes(r.st) && <button type="button" className="cc-btn cc-btn--secondary" onClick={() => openModal('New endorsement', <EndorsementForm type={r.type} emp={r.emp || ''} mode={r.mode} />, true)}>Send a new request</button>}
          <a className="cc-btn cc-btn--ghost" href="#/requests?sec=endorse">Back to all endorsements</a>
        </div></Card>
      </div>
    </div>
        <Card flush={!form} title={form ? 'Completed form' : R.FORM_NAME[r.type]} sub={form ? 'Sent as attached files' : `${S.fmt(n!)} ${n === 1 ? 'person' : 'people'} affected · CNIC numbers are partly hidden on screen`}
      actions={!form && <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => csv(R.FORM_NAME[r.type].replace(/ /g, '-') + '-' + r.id, [cols, ...R.formRows(r)])}>Download as form (Excel)</button>}>
      {form ? <div className="cc-list">{r.files!.map((file: {name: string, size: number, url?: string}, i) => <div className="cc-item" key={i}><span className="dlicon"><Icon name="file" /></span><span className="cc-item__text"><span className="cc-item__title">{file.name}</span><span className="cc-sub">{R.fSize(file.size)}{i === 0 && ' · ' + R.FORM_NAME[r.type]}</span></span>
        <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => file.url ? window.open(file.url, '_blank') : toast(`Demo: "${file.name}" would open here.`)}>Open</button></div>)}</div>
        : <Table fit heads={cols}>{R.formRows(r).map((row, k) => <tr key={k}>{row.map((v, i) => <td key={i} className={i === 2 || (cols[0] === 'Policy' && i === 0) ? 'strong' : undefined}>{i === cnic ? R.maskC(String(v)) : v}</td>)}</tr>)}</Table>}
    </Card>
  </>;
}
