import {useEffect, type ReactNode} from 'react';
import {Card, PageHeader, Tag, Note, Facts} from '../components/ui';
import {ClaimsTable, BenefitsRef} from '../forms/RevisionForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {Revision as RevisionT, RevItem} from '../api/schema';
import type {PageProps} from '../router';
import {useInsurerDecide, useRevisions} from '../api/queries';
import {go, useDemo} from '../lib/store';

type Decision = 'docs' | 'reject' | 'approve';
const SIM: [Decision, string][] = [['approve', 'Approve'], ['docs', 'Documents required'], ['reject', 'Reject']];

export default function Revision({arg}: Pick<PageProps, 'arg'>) {
  const demoOn = useDemo();
  const r = useRevisions().find(x => x.id === arg);
  const insurer = useInsurerDecide();
  useEffect(() => { if (!r) go('#/requests?sec=benefit'); }, [r]);
  if (!r) return null;
  const e = R.empOf(r.emp), tot = R.brTotal(r), ap = R.brTotal(r, 'appr'), cnt = (s: RevItem['st']) => r.items.filter(i => i.st === s).length;
  const open = r.items.filter(i => R.BR_OPEN.includes(i.st)), docs = cnt('Documents required');
  const status = ({
    'Sent to insurer': <Note>Sent on {R.fD(r.created)}. The insurer decides each claim and pays approved amounts from one of the options you agreed to. You get a notification when they decide.</Note>,
    'Documents required': <Note kind="warn">The insurer needs documents for {docs} {docs === 1 ? 'claim' : 'claims'}. They are listed with the claims below; send them to {R.INS_EMAIL}.</Note>,
    'Approved': <Note kind="ok">All claims approved: PKR {S.fmt(ap)}. Where it was paid from is shown with each claim.</Note>,
    'Rejected': <Note kind="err">The insurer rejected the claims in this request. The reason is shown with each claim.</Note>,
    'Decided': <Note kind="ok">The insurer decided every claim: {cnt('Approved')} approved (PKR {S.fmt(ap)}), {cnt('Rejected')} rejected.</Note>,
  } satisfies Record<RevisionT['st'], ReactNode>)[r.st];
  /* the insurer decides one claim; it adds its own notification */
  const decide = (no: string, kind: Decision) => insurer.mutate({id: r.id, no, kind});

  return <>
    <PageHeader crumbs={[['Requests', '#/requests?sec=benefit'], ['Claim revisions', '#/requests?sec=benefit'], [r.id]]} title={`${e.name}: claim revision`} actions={<Tag st={r.st} map={R.BR_ST} />} />
    <div className="cc-split">
      <div className="cc-stack wide-gap">
        <Card title="Status">{status}<Facts items={[['Options you agreed to', r.opts.map(k => R.OPTS[k]).join(', ')], ['Requested', 'PKR ' + S.fmt(tot)], ['Approved', ap ? 'PKR ' + S.fmt(ap) : 'Not yet'], ['Sent', R.fD(r.created)]]} /></Card>
        <Card flush title="Claims in this request" sub="PKR, from your policy records. Not covered: what the limit did not pay."><ClaimsTable items={r.items} /></Card>
        <Card>
          <Note kind="ok">Request sent to the insurer and emailed to {R.INS_EMAIL} on {R.fD(r.created)}.</Note>
          <details className="mail"><summary>See the email, with a copy to {R.HR_EMAIL}</summary><pre>{`To: ${r.email.to}\nCc: ${r.email.cc}\nSubject: ${r.email.subject}\n\n${r.email.body}`}</pre></details>
        </Card>
      </div>
      <div className="cc-stack wide-gap">
        <Card title={`${e.name} · employee ${e.id}`} sub="For reference. The insurer chooses where to pay from."><BenefitsRef e={e} pols={R.reqPols(r)} /><a href={'#/person/' + e.id}>See the family's limits and claims</a></Card>
        <Card title="Actions"><div className="cc-stack">
          {demoOn && open.length > 0 && <><span className="cc-eyebrow">Demo: simulate the insurer's decision</span>
            {open.map(i => <div className="cc-stack tight" key={i.no}><b className="ink">{i.no}</b><div className="cc-row">
              {SIM.filter(([k]) => !(k === 'docs' && i.st === 'Documents required')).map(([k, l]) => <button type="button" key={k} className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => decide(i.no, k)}>{l}</button>)}</div></div>)}</>}
          <a className="cc-btn cc-btn--ghost" href="#/requests?sec=benefit">Back to all claim revisions</a>
        </div></Card>
      </div>
    </div>
  </>;
}
