import {useEffect} from 'react';
import Icon from '../components/Icon';
import {Card, PageHeader, Tag, Note, Person} from '../components/ui';
import RevisionForm from '../forms/RevisionForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {WB_GROUPS, wbDx} from '../data/wellbeing';
import {openModal, go} from '../lib/store';
import {useRevisions} from '../api/queries';
import type {Claim} from '../api/schema';
import type {PageProps} from '../router';

const STEP_TAG: Partial<Record<S.Step[2], string>> = {done: 'Complete', stop: 'Closed', now: 'Current'};

/* a claim rejected or cut because a limit was used up can be sent to the insurer for revision */
function OverLimit({c}: {c: Claim}) {
  useRevisions(); /* read through the query, so this card updates after a claim revision changes */
  if (!(c.over > 0)) return null;
  const r = R.brOf(c.no), it = r?.items.find(i => i.no === c.no);
  return (
    <Card title="Limit used up on this claim" sub={`PKR ${S.fmt(c.over)} not covered: ${R.limitWhy(c)}. The employee can ask, through you, for it to be paid from another benefit within the policy, the corporate pool or ex-gratia.`}>
      {r && it && <a className="cc-item" href={'#/benefit/' + r.id}><span className="cc-item__text"><span className="cc-item__title">Claim revision {r.id}</span><span className="cc-sub">PKR {S.fmt(it.amt)} requested · {R.itemDecision(it)}</span></span><Tag st={it.st} map={R.CL_ST} /></a>}
      {it?.st === 'Approved' && <Note kind="ok"><strong>Paid on revision:</strong> PKR {S.fmt(it.appr)} from {R.srcLabel(it).replace(/^C/, 'c')}.</Note>}
      {R.brFree(c) && <button type="button" className="cc-btn cc-btn--secondary start" onClick={() => openModal('Claim revision request', <RevisionForm claimNo={c.no} />, true)}>Claim revision request</button>}
    </Card>
  );
}

export default function ClaimDetail({arg}: PageProps) {
  const c = S.CLAIMS.find(x => x.no === arg);
  useEffect(() => { if (!c) go('#/claims'); }, [c]);
  if (!c) return null;
  const all = S.stepsFor(c), doneN = all.filter(x => x[2] === 'done').length;
  const rej = c.st === 'Rejected', e = R.empOf(c.emp), paidOn = all[all.length - 1][1].split(' · ')[0];
  const tiles: [string, number | null][] = [[rej && c.type === 'Pre-auth' ? 'Estimated cost' : 'Billed', c.billed], ['Approved', S.decided(c) ? c.appr : null], ['Not covered', S.decided(c) ? c.billed - c.appr : null]];
  const paid: [string, string][] = c.st === 'Paid' ? [['Paid', `PKR ${S.fmt(c.paid)} on ${paidOn}`]] : [];
  const facts: [string, string][] = [['Provider', c.hosp], ['Submitted', c.date + ' 2026'], ['Condition', WB_GROUPS[wbDx(c).g].n], ['Designation', e.desig], ['Policy', S.polName(c.pol) + ', plan ' + e.plan],
    ...paid];

  return <>
    <PageHeader crumbs={[['Claims', '#/claims'], [c.no]]} title={`Claim ${c.no}`} sub={`${S.polName(c.pol)} · ${c.type}`} actions={<Tag st={c.st} />} />
    <div className="cd-page">
      <Card className="cd-sum">
        <a href={'#/person/' + c.emp} className="plain"><Person name={c.name} sub={`Patient: ${c.rel === 'Self' ? 'self' : `${c.patient} (${c.rel.toLowerCase()})`}`} /></a>
        <div className="cd-tiles">{tiles.map(([t, v]) => <div className="cc-stat-tile" key={t}><span className="cc-eyebrow">{t} (PKR)</span>{v == null ? <span className="cc-stat cc-stat--wait">Not decided yet</span> : <span className="cc-stat">{S.fmt(v)}</span>}</div>)}</div>
        <dl className="cd-facts">{facts.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </Card>
      <div className="cd-col">
        <Card className="cd-jour" title="Claim journey" sub={rej ? 'This claim was closed without payment' : `${doneN} of ${all.length} steps done`}>
          <ol className="cc-steps">{all.map(([t, d, k, cur]) => <li key={t} className={`cc-step cc-step--${k}${cur ? ' cc-step--cur' : ''}`} aria-current={cur ? 'step' : undefined}>
            <span className="cc-step__dot">{k === 'done' ? <Icon name="check" /> : k === 'stop' ? <Icon name="cross" /> : null}</span>
            <div className="cc-step__body"><div className="cc-step__title">{t}{cur ? <span className="cc-step__tag">{STEP_TAG[k]}</span> : null}</div><div className="cc-sub">{d}</div></div>
          </li>)}</ol>
        </Card>
        <Card className="cd-next" title={rej ? 'Why it stopped' : 'What happens next'}>
          {rej ? <Note kind="err"><strong>Why this was rejected:</strong> {c.reason}.</Note>
            : <><p className="cd-next__text">{c.st === 'Paid' ? `Paid on ${paidOn}. Nothing more to do.` : S.nextStep(c) + '.'}</p>{c.st !== 'Paid' && <span className="cc-sub">You get a notification when the status changes.</span>}</>}
        </Card>
      </div>
    </div>
    <OverLimit c={c} />
  </>;
}
