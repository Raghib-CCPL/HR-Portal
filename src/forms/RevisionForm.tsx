import {useState, type Dispatch, type FormEvent, type SetStateAction} from 'react';
import Icon from '../components/Icon';
import {Table, Tag, Field, Select, type Option} from '../components/ui';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {Opt} from '../data/requests';
import type {Employee, PolId, RevItem} from '../api/schema';
import {useSendRevision} from '../api/queries';
import {toast, go} from '../lib/store';
import {Stepper, Part, useLeaveGuard} from './FormFrame';

const num = (v: string | number) => Number(String(v).replace(/[, ]/g, ''));

/* a claim being picked in the form, with the amount as typed */
type Picked = {no: string, amt: string | number};
/* the claims of a request; pass onAmount to make the requested amounts editable (the claims being picked), else they are the request's */
type ClaimsTableProps = {items: RevItem[], onAmount?: undefined} | {items: Picked[], onAmount: (no: string, v: string) => void};
export function ClaimsTable({items, onAmount}: ClaimsTableProps) {
  const rows: (RevItem | Picked)[] = items;
  return <Table fit heads={['Claim', 'Member', 'Received', 'Hospital or service', 'Policy', '#Billed', '#Approved', '#Not covered', '#Requested', ...(onAmount ? [] : ['Status', 'Decision'])]}>
    {rows.map(i => { const c = R.claimOf(i.no), sent = onAmount ? null : i as RevItem; return <tr key={c.no}>
      <td className="m"><a href={'#/claim/' + c.no}>{c.no}</a></td><td className="strong">{c.patient} ({c.rel})</td><td className="m">{c.date}</td><td>{c.hosp}</td><td>{S.POL.find(p => p.id === c.pol)!.short}</td>
      <td className="num">{S.fmtM(c.billed)}</td><td className="num">{S.apprM(c)}</td><td className="num strong">{S.fmtM(c.over)}</td>
      <td className="num">{onAmount ? <input className="amount" inputMode="numeric" value={i.amt} aria-label={`Amount requested for ${c.no}`} onChange={e => onAmount(c.no, e.target.value)} /> : S.fmt(sent!.amt)}</td>
      {sent && <><td><Tag st={sent.st} map={R.CL_ST} /></td><td className="wrap">{R.itemDecision(sent)}{sent.at && <div className="cc-sub">{R.fD(sent.at)}</div>}</td></>}
    </tr>; })}
  </Table>;
}

/* the family limit used and the policy's other benefits. No pool amounts. */
export function BenefitsRef({e, pols}: {e: Employee, pols: PolId[]}) {
  return pols.map(p => {
    const f = R.famLimits(e).find(x => x.k === p)!, others = R.otherBenefits(p, e.plan);
    return <div className="cc-stack tight" key={p}><b className="ink">{S.polName(p)}, plan {e.plan}</b>
      <span className="cc-sub">Family limit: {S.fmt(Math.min(f.used, f.lim))} of {S.fmt(f.lim)} used</span>
      <span className="cc-sub">{others.length ? 'Other benefits within this policy: ' + others.map(b => { const u = R.benefitUsed(e, p, b.n); return `${b.n.toLowerCase()} up to ${b.lim} ${b.basis}${u ? ` (${S.fmt(u)} used by claim revisions)` : ''}`; }).join(' · ') : 'No other benefits with their own limit on this policy.'}</span>
      <span className="cc-sub">Corporate pool: {S.DET[p].pool ? 'available on this policy' : 'none on this policy'}</span></div>;
  });
}

export default function RevisionForm({claimNo}: {claimNo?: string}) {
  const pre = claimNo ? R.claimOf(claimNo) : undefined;
  const send = useSendRevision();
  const [emp, setEmp] = useState(pre ? pre.emp : '');
  const [ticked, setTicked] = useState((): string[] => pre && R.brFree(pre) ? [pre.no] : []);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [opts, setOpts] = useState<Opt[]>(['other', 'pool', 'exg']);
  const [text, setText] = useState('');
  const [error, setError] = useState(''), guard = useLeaveGuard();

  const emps = S.EMP.filter(e => R.OVER.some(c => c.emp === e.id));
  const label = (e: Employee) => S.EMP.filter(x => x.name === e.name).length > 1 ? `${e.name} · ${e.id}` : e.name;
  const e = emp ? R.empOf(emp) : null, list = R.OVER.filter(c => c.emp === emp);
  const items: Picked[] = list.filter(c => ticked.includes(c.no)).map(c => ({no: c.no, amt: amounts[c.no] ?? c.over}));
  const noPool = items.length > 0 && !items.some(i => S.DET[R.claimOf(i.no).pol].pool);
  const chosen = opts.filter(k => !(k === 'pool' && noPool));
  const toggle = <T,>(set: Dispatch<SetStateAction<T[]>>, v: T, on: boolean) => set(old => on ? [...old, v] : old.filter(x => x !== v));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (send.isPending) return;
    if (!items.length) return setError('Tick at least one claim.');
    const sent = items.map(i => ({no: i.no, amt: num(i.amt)}));
    const bad = sent.find(i => !(i.amt > 0)); if (bad) return setError(`Enter the amount requested for ${bad.no}.`);
    const over = sent.find(i => i.amt > R.claimOf(i.no).over); if (over) return setError(`For ${over.no}, the amount can't be more than PKR ${S.fmt(R.claimOf(over.no).over)}, what the limit did not cover.`);
    if (!chosen.length) return setError('Tick at least one option the insurer can choose from.');
    if (chosen.length === 1 && chosen[0] === 'exg' && text.trim().length < 10) return setError('When ex-gratia is the only option, add a note explaining why.');
    send.mutate({emp, items: sent, opts: chosen, note: text.trim()}, {
      onSuccess: r => { guard.sent(); toast(`Request ${r.id} sent to the insurer and emailed to ${R.INS_EMAIL}.`); go('#/benefit/' + r.id); },
      onError: err => setError(err.message),
    });
  };
  const SUBS: Record<Opt, string> = {other: 'A benefit on the same policy whose limit is not used yet', pool: noPool ? 'These policies have no corporate pool' : 'The insurer checks what the pool can cover', exg: "A one-off payment outside the policy, at the insurer's discretion"};

  return (
    <form className="form" onSubmit={submit} onInput={guard.onInput}>
      <Stepper at={!e ? 0 : items.length ? 2 : 1} steps={[['Employee', 'Who asked'], ['Claims', 'What was not covered'], ['Options', 'Where it can be paid from'], ['Send', 'To the insurer']]} />
      <Part title="Employee" sub={<>Fields marked <span className="a-req">*</span> are required.</>}>
      <Field label="Employee" required><Select required className="" value={emp} onChange={v => { setEmp(v); setTicked([]); setAmounts({}); setError(''); }} options={[['', `Choose one of ${emps.length} employees with a claim cut by a limit`], ...emps.map((x): Option => [x.id, label(x)])]} /></Field>
      </Part>
      {e && <>
        <Part title="Claims cut by a limit" sub="Tick the claims to send back, then set the amount for each.">
        <fieldset className="ef-sec"><legend className="sr-only">Claims cut by a limit</legend>
          {list.map(c => { const busy = !R.brFree(c), r = busy ? R.brOf(c.no) : undefined; return <label key={c.no} className={`chk rv-row${busy ? ' off' : ''}`}>
            <input type="checkbox" disabled={busy} checked={ticked.includes(c.no)} onChange={x => toggle(setTicked, c.no, x.target.checked)} />
            <span className="rv-row__main"><b>{c.patient} <span>({c.rel})</span></b><small>{c.no} · {c.date} · {c.hosp} · {S.POL.find(p => p.id === c.pol)!.short}</small></span>
            <span className="rv-row__amt"><b>PKR {S.fmt(c.over)}</b><small>{busy ? 'Already in ' + r!.id : 'not covered'}</small></span></label>; })}
        </fieldset>
        {items.length > 0 && <>
          <span className="cc-eyebrow">Selected claims</span>
          <ClaimsTable items={items} onAmount={(no, v) => setAmounts(a => ({...a, [no]: v}))} />
          <span className="rv-total">Total requested <b>PKR {S.fmt(items.reduce((s, i) => s + (num(i.amt) || 0), 0))}</b></span>
          <span className="cc-eyebrow">For reference</span><BenefitsRef e={e} pols={[...new Set(items.map(i => R.claimOf(i.no).pol))]} />
        </>}
        </Part>
        <Part title="Options" sub="What the insurer can choose to pay from.">
        <fieldset className="ef-sec"><legend className="sr-only">Options the insurer can choose from</legend><div className="rv-opts">
          {(Object.entries(R.OPTS) as [Opt, string][]).map(([k, l]) => <label key={k} className={`chk rv-opt${k === 'pool' && noPool ? ' off' : ''}`}>
            <input type="checkbox" disabled={k === 'pool' && noPool} checked={chosen.includes(k)} onChange={x => toggle(setOpts, k, x.target.checked)} />
            <span><b>{l}</b><small>{SUBS[k]}</small></span></label>)}
        </div></fieldset>
        <Field label="Note to the insurer"><textarea value={text} onChange={x => setText(x.target.value)} placeholder="What the employee asked for and why you support it" /></Field>
        </Part>
      </>}
      {error && <span className="err" role="alert">{error}</span>}
      <div className="form-foot">
        <span className="form-foot__note" title={`${R.INS_EMAIL}, copy to ${R.HR_EMAIL}`}><Icon name="mail" />Emailed to the insurer, copy to HR</span>
        <button className="cc-btn cc-btn--secondary" type="button" onClick={() => go('#/requests?sec=benefit')}>Cancel</button>
        <button className="cc-btn cc-btn--primary" type="submit">Forward to the insurer<Icon name="arrowRight" /></button>
      </div>
    </form>
  );
}
