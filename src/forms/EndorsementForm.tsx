/* New endorsement: fill in online (what the portal knows is filled in), or upload the completed form. */
import {useRef, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode} from 'react';
import Icon from '../components/Icon';
import {Table, Note, Field, Select, Facts, Seg, Person, type Option} from '../components/ui';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {FormState} from '../data/requests';
import type {Employee, EnType, PolId} from '../api/schema';
import {useSendEndorsement} from '../api/queries';
import {toast, csv, go} from '../lib/store';
import {Stepper, Part, useLeaveGuard} from './FormFrame';

/* an attached file, with a link to open it on this screen */
type Attached = {name: string, size: number, url: string};
/* the form's state: what enBuild reads, with the employee and member always set ('' for none) and the files' links */
type State = Omit<FormState, 'emp' | 'code' | 'files'> & {emp: string, code: string, files: Attached[]};
type Fields = Record<string, string>;
type Choice = [string, string, string, string];

const CHOICES: Partial<Record<EnType, [string, Choice[]]>> = {
  add: ['Who are you adding?', [['new', 'userPlus', 'New employee joining', 'Add someone new to the policy, with their family'], ['existing', 'users', 'Existing employee', 'Add a spouse, child or parent to someone already covered']]],
  del: ['Who is leaving the policy?', [['emp', 'userMinus', 'Delete employee', 'The employee and all their dependents leave together'], ['dep', 'users', 'Delete dependent', 'Remove a spouse, child or parent; the employee stays covered']]],
  mod: ['Whose details need updating?', [['emp', 'userPlus', 'Edit employee', "Update the employee's own details"], ['dep', 'users', 'Edit dependent', "Update a spouse, child or parent's details"]]],
};
const TYPES: [EnType, string, string][] = [['add', 'userPlus', 'Add member'], ['del', 'userMinus', 'Remove member'], ['mod', 'file', 'Edit details'], ['plan', 'swap', 'Change plan'], ['pool', 'money', 'Corporate pool']];
const empLine = (e: Employee) => `Employee ${e.id} · ${e.desig} · Plan ${e.plan} · ${e.members.length} covered`;
const opt = (list: readonly Option[], first = 'Select…'): Option[] => [['', first], ...list];

function EmployeePicker({emp, onPick}: {emp: string, onPick: (id: string) => void}) {
  const [q, setQ] = useState(''), [at, setAt] = useState(0);
  const e = emp ? R.empOf(emp) : null, s = q.trim().toLowerCase();
  const hits = s ? S.EMP.filter(x => x.name.toLowerCase().includes(s) || x.id.includes(s) || x.desig.toLowerCase().includes(s)).slice(0, 8) : [];
  if (e) return <div className="ep-chosen"><Person name={e.name} sub={empLine(e)} /><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => onPick('')}>Change</button></div>;
  const key = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (hits.length) setAt((at + (ev.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (hits[at]) onPick(hits[at].id); }
    else if (ev.key === 'Escape' && q) { ev.preventDefault(); setQ(''); }
  };
  return <div className="cc-stack tight">
    <label className="cc-search ep-search"><Icon name="search" /><input type="search" value={q} onChange={ev => { setQ(ev.target.value); setAt(0); }} onKeyDown={key} autoComplete="off" placeholder={`Search ${S.EMP.length} employees by name or ID`} role="combobox" aria-expanded={!!s} aria-controls="epList" aria-label="Search employees" /></label>
    {s ? <div id="epList" className="ep-list" role="listbox">{hits.length ? hits.map((x, i) => <div key={x.id} className="ep-opt" role="option" aria-selected={i === at} onMouseDown={ev => { ev.preventDefault(); onPick(x.id); }}><Person name={x.name} sub={empLine(x)} /></div>)
      : <div className="ep-none">No employee matches "{q.trim()}".</div>}</div>
      : null}
  </div>;
}

/* the fields of one person. self: the employee, otherwise a dependent. original: set when correcting an existing record */
function PersonFields({v, set, self, plan, rels = [], original, title, onRemove}: {v: Fields, set: (p: Fields) => void, self?: boolean, plan?: string, rels?: string[], original?: Fields, title: string, onRemove?: () => void}) {
  /* called as a function, not rendered as a component, so typing does not remount the input */
  const field = (k: string, label: string, children: ReactNode, required?: boolean, hint?: string) => <Field label={label} required={required} hint={hint} changed={original && v[k] !== original[k]}>{children}</Field>;
  const input = (k: string, extra?: InputHTMLAttributes<HTMLInputElement>) => <input value={v[k] || ''} onChange={e => set({[k]: e.target.value})} {...extra} />;
  const pick = (k: string, list: readonly Option[], extra?: {required?: boolean}) => <Select className="" value={v[k] || ''} onChange={x => set({[k]: x})} options={opt(list)} {...extra} />;
  const idKey = original ? 'idNo' : 'cnic', idNeeded = self && !original;
  return (
    <div className="cc-card cc-card--quiet person-card">
      <div className="cc-row spread"><b className="ink">{title}</b>{onRemove && <button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={onRemove}>Remove</button>}</div>
      <div className="a-sec">Personal</div>
      <div className="fgrid2">
        {field('first', 'First name', input('first', {required: true, autoComplete: 'off'}), true)}
        {field('last', 'Last name', input('last', {autoComplete: 'off'}))}
        {!self && field('rel', 'Relation', <Select className="" required value={v.rel || ''} options={opt(rels)}
          onChange={rel => { const g = ({Son: 'Male', Father: 'Male', Daughter: 'Female', Mother: 'Female'} as Fields)[rel]; set(g && !original ? {rel, gender: g} : {rel}); }} />, true)}
        {field('gender', 'Gender', pick('gender', R.GENDERS, {required: true}), true)}
        {field('dob', 'Date of birth', input('dob', {type: 'date', required: true}), true)}
        {!self && <Field label="Age"><input disabled value={v.dob ? R.ageOf(R.isoDate(v.dob)) : ''} placeholder="From the date of birth" /></Field>}
        {self && field('marital', 'Marital status', pick('marital', R.MARITAL, {required: !original}), !original)}
        {field('idType', self ? 'Identity type' : 'Identity type (optional)', <Select className="" required={idNeeded} value={v.idType || ''} onChange={x => set(x ? {idType: x} : {idType: x, [idKey]: ''})} options={opt(R.ID_TYPES, self ? 'Select…' : 'None')} />, idNeeded)}
        {field(idKey, self ? 'Identity number' : 'Identity number (optional)', input(idKey, {maxLength: 20, disabled: !v.idType, required: idNeeded, placeholder: R.ID_FMT.includes(v.idType) ? '42101-1234567-1' : v.idType ? 'As on the document' : 'Choose the identity type first'}), idNeeded)}
        {self && field('email', 'Email', input('email', {type: 'email', placeholder: 'name@company.com'}))}
        {self && field('cell', 'Cell no', input('cell', {type: 'tel', maxLength: 12, placeholder: '0300-1234567'}))}
      </div>
      {self && <>
        <div className="a-sec">Employer</div>
        <div className="fgrid3">
          {field('empId', 'Employee ID', input('empId', {required: true, inputMode: 'numeric', maxLength: 4, placeholder: '4 digits'}), true)}
          {field('desig', 'Designation', input('desig', {placeholder: 'For example, Assistant Manager'}))}
          {field('dept', 'Department', input('dept'))}
        </div>
      </>}
      <div className="a-sec">Cover</div>
      <div className="fgrid2">
        {self && !original
          ? field('plan', 'Plan', pick('plan', ['A', 'B', 'C'].map((p): Option => [p, 'Plan ' + p]), {required: true}), true, 'Dependents get the same plan.')
          : <Field label={original ? 'Plan' : "Plan (the employee's)"} hint={original && self ? 'To change the plan, send a Change member plan request.' : undefined}><input disabled value={plan ? 'Plan ' + plan : ''} /></Field>}
        <Field label="Effective date" required><input type="date" required value={v.eff} onChange={e => set({eff: e.target.value})} /></Field>
      </div>
      {self && <>
        <div className="a-sec">Address</div>
        <div className="fgrid2">{field('addr1', 'Address line 1', input('addr1'))}{field('addr2', 'Address line 2', input('addr2'))}</div>
      </>}
    </div>
  );
}

export default function EndorsementForm({type: type0 = 'add', emp: emp0 = '', mode: mode0 = 'online'}: {type?: EnType, emp?: string, mode?: State['mode']}) {
  const TODAY = R.isoD(R.TODAY), keys = useRef(0);
  const send = useSendEndorsement();
  const dep = (): Fields => ({key: String(++keys.current), rel: '', eff: TODAY});
  /* correcting a record starts from what is on file */
  const record = (emp: string, code: string) => { const x = R.empOf(emp), m = R.memOf(x, code); const v: Fields = {...R.memInfo(x, m), empId: x.id, plan: x.plan, eff: TODAY}; return {code, v, original: v}; };
  const selfRecord = (emp: string) => record(emp, R.empOf(emp).members.find(x => x.rel === 'Self')!.code);
  const blank = (type: EnType, emp: string): Omit<State, 'type' | 'mode' | 'emp'> => ({
    who: type === 'add' ? (emp ? 'existing' : 'new') : 'emp', eff: TODAY,
    self: {eff: TODAY}, deps: type === 'add' && emp ? [dep()] : [], codes: [], toPlan: '', code: '', v: undefined, original: undefined,
    pol: type === 'pool' ? S.POL.find(p => S.DET[p.id].pool)!.id : S.POL[0].id, dir: 'up', amt: '', files: [],
    ...(type === 'mod' && emp ? selfRecord(emp) : {}),
  });
  const [s, setS] = useState((): State => ({type: type0, mode: mode0, emp: emp0, ...blank(type0, emp0)}));
  const [error, setError] = useState(''), guard = useLeaveGuard();
  const patch = (p: Partial<State> | ((old: State) => Partial<State>)) => { setError(''); setS(old => ({...old, ...(typeof p === 'function' ? p(old) : p)})); };
  const policyLevel = R.POLICY_LEVEL.includes(s.type), form = s.mode === 'form';
  const e = s.emp ? R.empOf(s.emp) : null;

  const cleared: Partial<State> = {codes: [], code: '', v: undefined, original: undefined, toPlan: ''};
  const pickEmp = (emp: string) => patch(old => ({...cleared, emp, deps: old.type === 'add' && emp ? [dep()] : [], ...(old.type === 'mod' && emp && old.who === 'emp' ? selfRecord(emp) : {})}));
  const pickWho = (who: string) => patch(old => who === old.who ? {} : {...cleared, who, emp: who === 'new' ? '' : old.emp, deps: old.type === 'add' && who === 'existing' && old.emp ? [dep()] : [],
    ...(old.type === 'mod' && old.emp && who === 'emp' ? selfRecord(old.emp) : {})});
  const changeType = (type: EnType) => patch({type, ...blank(type, s.emp)});
  const taken = (key?: string) => [...(e ? [] : ['Self']), ...s.deps.filter(x => x.key !== key).map(x => x.rel).filter(Boolean)];
  const relsFor = (d: Fields) => { const list = R.relOptions(e, taken(d.key)).filter(r => r !== 'Self'); return d.rel && !list.includes(d.rel) ? [d.rel, ...list] : list; };
  const canAdd = R.relOptions(e, taken()).some(r => r !== 'Self');

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (send.isPending) return;
    if (!policyLevel && !s.emp && !(s.type === 'add' && s.who === 'new')) return setError('Choose the employee.');
    const r = R.enBuild(s);
    if (typeof r === 'string') return setError(r);
    send.mutate(r, {
      onSuccess: sent => { guard.sent(); toast(`Endorsement ${sent.id} sent to CrescentCare and the insurer.`); go('#/endorsement/' + sent.id); },
      onError: err => setError(err.message),
    });
  };

  const attach = (ev: ChangeEvent<HTMLInputElement>) => {
    const bad: string[] = [], ok: Attached[] = [];
    [...ev.target.files!].forEach(f => { if (!R.FILE_OK.test(f.name)) bad.push(`${f.name} is not a PDF, Excel, CSV or image file`); else if (f.size > R.FILE_MAX) bad.push(`${f.name} is larger than 10 MB`); else ok.push({name: f.name, size: f.size, url: URL.createObjectURL(f)}); });
    ev.target.value = '';
    patch(old => ({files: [...old.files, ...ok]})); setError(bad.length ? bad.join('. ') + '.' : '');
  };

  const needsEmp = !policyLevel && s.who !== 'new', ready = policyLevel || s.who === 'new' || e;
  const choice = CHOICES[s.type];
  const showEff = ready && (form || !['add', 'plan', 'mod'].includes(s.type));
  const policy = S.POL.find(p => p.id === s.pol)!;
  const polSelect = <Field label="Policy"><Select className="" value={s.pol} onChange={pol => patch({pol: pol as PolId})} options={(s.type === 'pool' ? S.POL.filter(p => S.DET[p.id].pool) : S.POL).map((p): Option => [p.id, `${p.name} · ${p.no}`])} /></Field>;

  let body: ReactNode = null;
  if (ready && form) {
    const known = ['del', 'mod', 'plan'].includes(s.type) || policyLevel;
    const template = () => csv(R.FORM_NAME[s.type].replace(/ /g, '-') + (e ? '-' + e.id : policyLevel ? '-' + s.pol : ''), [R.FORM_COLS[s.type], ...R.templateRows(s.type, s.emp, policyLevel ? s.pol : undefined)]);
    body = <>
      {policyLevel && polSelect}
      <div className="cc-card cc-card--quiet person-card"><div><b className="ink">1. Download the form</b><div className="cc-sub">{R.FORM_NAME[s.type]}, Excel. {known ? `Already filled in with what your policy records hold${e ? ` for ${e.name}'s family` : ''}; complete the empty columns.` : e ? `Plan ${e.plan} is filled in; add one row per new member.` : 'One row per new member, employees first.'}</div></div>
        <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm start" onClick={template}>Download {R.FORM_NAME[s.type]}</button></div>
      <div className="cc-card cc-card--quiet person-card"><div><b className="ink">2. Attach the completed form</b><div className="cc-sub">PDF, Excel, CSV, JPG or PNG, up to 10 MB each. You can attach more than one file, for example the form and a signed letter.</div></div>
        <label className="cc-btn cc-btn--secondary cc-btn--sm start file-btn">Choose files<input type="file" className="sr-only" multiple accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png" onChange={attach} /></label>
        <div className="cc-list">{s.files.map((f, i) => <div className="cc-item" key={f.url}><span className="dlicon"><Icon name="file" /></span><span className="cc-item__text"><span className="cc-item__title">{f.name}</span><span className="cc-sub">{R.fSize(f.size)}</span></span>
          <button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => { URL.revokeObjectURL(f.url); patch({files: s.files.filter((_, k) => k !== i)}); }}>Remove</button></div>)}</div></div>
    </>;
  } else if (ready && s.type === 'add') {
    body = <>
      {e ? <div className="cc-stack tight"><span className="cc-eyebrow">Already covered (from your policy records)</span>
        <Table heads={['Health card ID', 'Member name', 'Relation', 'Gender', 'Age', 'Plan']}>{e.members.map(x => <tr key={x.code}><td className="strong">{x.card}</td><td>{x.name}</td><td>{x.rel}</td><td>{x.gender}</td><td>{x.age}</td><td>{e.plan}</td></tr>)}</Table>
        <span className="cc-sub">Designation: {e.desig}</span></div>
        : <PersonFields title="New employee" self v={s.self} set={p => patch(old => ({self: {...old.self, ...p}}))} />}
      {s.deps.map(d => <PersonFields key={d.key} title="New dependent" v={d} rels={relsFor(d)} plan={e ? e.plan : s.self.plan}
        set={p => patch(old => ({deps: old.deps.map(x => x.key === d.key ? {...x, ...p} : x)}))} onRemove={() => patch(old => ({deps: old.deps.filter(x => x.key !== d.key)}))} />)}
      <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm start" disabled={!canAdd} onClick={() => patch(old => ({deps: [...old.deps, dep()]}))}>Add dependent</button>
    </>;
  } else if (ready && s.type === 'del' && e) {
    const deps = e.members.filter(x => x.rel !== 'Self');
    body = s.who === 'emp' ? <>
      <Note kind="warn"><strong>{e.name}</strong> and everyone below leave the policy together. Health cards stop from the effective date.</Note>
      <Table heads={['Health card ID', 'Member name', 'Relation', 'Gender', 'Plan']}>{e.members.map(x => <tr key={x.code}><td>{x.card}</td><td className="strong">{x.name}</td><td>{x.rel === 'Self' ? 'Employee' : x.rel}</td><td>{x.gender}</td><td>Plan {e.plan}</td></tr>)}</Table>
    </> : !deps.length ? <Note>{e.name} has no dependents on the policy. To remove {e.name}, choose Delete employee.</Note> : <>
      <span className="cc-eyebrow">Tick the dependents who leave the policy. {e.name} stays covered.</span>
      <Table heads={['', 'Health card ID', 'Member name', 'Relation', 'Gender', 'Plan']}>{deps.map(x => <tr key={x.code}>
        <td><input type="checkbox" className="tick" aria-label={'Remove ' + x.name} checked={s.codes.includes(x.code)} onChange={ev => { const on = ev.target.checked; patch(old => ({codes: on ? [...old.codes, x.code] : old.codes.filter(c => c !== x.code)})); }} /></td>
        <td>{x.card}</td><td className="strong">{x.name}</td><td>{x.rel}</td><td>{x.gender}</td><td>Plan {e.plan}</td></tr>)}</Table>
    </>;
  } else if (ready && s.type === 'plan' && e) {
    const deps = e.members.length - 1;
    body = <>
      <div className="fgrid2">
        <Field label="Current plan"><input disabled value={'Plan ' + e.plan} /></Field>
        <Field label="New plan" required><Select className="" required value={s.toPlan} onChange={toPlan => patch({toPlan})} options={opt(['A', 'B', 'C'].filter(p => p !== e.plan).map((p): Option => [p, 'Plan ' + p]))} /></Field>
        <Field label="Effective date" required><input type="date" required value={s.eff} onChange={ev => patch({eff: ev.target.value})} /></Field>
      </div>
      <span className="cc-sub">{e.name}{deps ? ` and ${deps} family ${deps === 1 ? 'member' : 'members'}` : ''} move{deps ? '' : 's'} to {s.toPlan ? 'Plan ' + s.toPlan : 'the new plan'} together. Premium is charged pro rata from the effective date.</span>
    </>;
  } else if (ready && s.type === 'mod' && e) {
    const deps = e.members.filter(x => x.rel !== 'Self');
    const fields = s.v && <PersonFields title={s.who === 'emp' ? 'Employee' : 'Dependent'} self={s.who === 'emp'} v={s.v} original={s.original} plan={e.plan} rels={['Spouse', 'Son', 'Daughter', 'Father', 'Mother']} set={p => patch(old => ({v: {...old.v, ...p}}))} />;
    body = s.who === 'emp' ? fields : !deps.length ? <Note>{e.name} has no dependents on the policy. To update {e.name}'s own details, choose Edit employee.</Note> : <>
      <Field label="Dependent" required><Select className="" required value={s.code} onChange={code => patch(code ? record(e.id, code) : {code, v: undefined, original: undefined})} options={opt(deps.map((x): Option => [x.code, `${x.name} · ${x.rel}`]))} /></Field>
      {fields}
    </>;
  } else if (ready && s.type === 'pool') {
    body = <>
      {polSelect}
      <div className="cc-stack tight"><span className="cc-eyebrow">From your policy records</span><Facts items={[['Policy number', policy.no], ['Cover period', '1 Apr 2026 to 31 Mar 2027'], ['Lives covered', S.fmt(S.MEMBERS.filter(x => x.pols.includes(policy.id)).length)], ['Premium this year', S.pk(policy.prem)],
        ['Pool', S.pk(S.DET[policy.id].pool)], ['Used', S.pk(S.sum(S.poolOf(policy.id), 'appr'))], ['Committed to claim revisions', S.pk(R.poolCommitted(policy.id))], ['Free', S.pk(R.poolBal(policy.id))]]} /></div>
      <div className="fgrid2">
        <Field label="Change"><Select className="" value={s.dir} onChange={dir => patch({dir: dir as State['dir']})} options={[['up', 'Top up the pool'], ['down', 'Reduce the pool']]} /></Field>
        <Field label="Amount (PKR)" required><input required inputMode="numeric" value={s.amt} onChange={ev => patch({amt: ev.target.value})} placeholder="For example, 500,000" /></Field>
      </div>
    </>;
  }

  return (
    <form className="form" onSubmit={submit} onInput={guard.onInput}>
      <Stepper at={ready ? 2 : 1} steps={[['Request type', 'What is changing'], [policyLevel ? 'Policy' : 'Employee', policyLevel ? 'Which policy' : 'Who it is for'], ['Details', form ? 'The completed form' : 'What to change'], ['Send', 'To the insurer']]} />
      <Part title="Request type" sub={<>Fields marked <span className="a-req">*</span> are required.</>} actions={<Seg label="How to send it" value={s.mode} onChange={mode => patch({mode})} options={[['online', 'Fill in online'], ['form', 'Upload a form']]} />}>
        <div className="type-grid" role="radiogroup" aria-label="Request type" onKeyDown={ev => {
          const d = ({ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1} as Record<string, number>)[ev.key]; if (!d) return; ev.preventDefault();
          const i = (TYPES.findIndex(t => t[0] === s.type) + d + TYPES.length) % TYPES.length; changeType(TYPES[i][0]); (ev.currentTarget.children[i] as HTMLElement).focus(); }}>
          {TYPES.map(([v, icon, l]) => <button type="button" key={v} className="type-card" role="radio" aria-checked={s.type === v} tabIndex={s.type === v ? 0 : -1} title={R.EN_TYPES[v]} onClick={() => s.type !== v && changeType(v)}>
            <span className="type-card__ic" aria-hidden="true"><Icon name={icon} /></span><span>{l}</span></button>)}
        </div>
      {choice && <div className="ef-sec"><span className="ef-label">{choice[0]}</span><div className="who-grid" role="radiogroup" aria-label={choice[0]}>
        {choice[1].map(([v, icon, t, sub]) => <button type="button" key={v} className="who-card" role="radio" aria-checked={s.who === v} onClick={() => pickWho(v)}>
          <span className="dlicon" aria-hidden="true"><Icon name={icon} /></span><span className="cc-item__text"><span className="cc-item__title">{t}</span><span className="cc-sub">{sub}</span></span>
          <span className="who-card__tick" aria-hidden="true"><Icon name="check" /></span></button>)}
      </div></div>}
      {needsEmp && <div className="ef-sec"><span className="ef-label">Employee</span><EmployeePicker emp={s.emp} onPick={pickEmp} /></div>}
      </Part>
      {ready && <Part title="Details" sub={`${R.EN_TYPES[s.type]}${e ? ' for ' + e.name : ''}`}>
      {body}
      {showEff && <div className="fgrid2"><Field label="Effective date" required><input type="date" required value={s.eff} onChange={ev => patch({eff: ev.target.value})} /></Field></div>}
      </Part>}
      {error && <span className="err" role="alert">{error}</span>}
      <div className="form-foot">
        <span className="form-foot__note"><Icon name="mail" />Goes to CrescentCare and the insurer</span>
        <button className="cc-btn cc-btn--secondary" type="button" onClick={() => go('#/requests?sec=endorse')}>Cancel</button>
        <button className="cc-btn cc-btn--primary" type="submit">Send request<Icon name="arrowRight" /></button>
      </div>
    </form>
  );
}
