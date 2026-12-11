import {useEffect, useState} from 'react';
import Icon from '../components/Icon.jsx';
import {Card, PageHeader, Table, Row, Tag, Note, Avatar, Person, Pager} from '../components/ui.jsx';
import EndorsementForm from '../forms/EndorsementForm.jsx';
import {ClaimRows, CLAIM_HEADS} from './Claims.jsx';
import {personHref} from './Employees.jsx';
import * as S from '../data/seed.js';
import * as R from '../data/requests.js';
import {csv, pdf, openModal, go} from '../lib/store.js';

const PER = 10;
const memberOf = (e, code) => S.MEMBERS.find(y => y.e === e && y.code === code);

function FamilyLimits({e}) {
  const util = S.famUtil(e), worst = util.find(r => r[4] >= .9);
  return <>
    <p className="cc-sub">All {e.members.length} family members together, plan {e.plan}, PKR. {S.PERIOD}.</p>
    <Table heads={['Policy', '#Limit', '#Used', '#Balance', 'Used']}>
      {util.map(([n, l, u, b, p]) => <tr key={n}><td className="strong">{n}</td><td className="num">{S.fmtM(l)}</td><td className="num">{S.fmtM(u)}</td><td className="num strong">{S.fmtM(b)}</td>
        <td><div className="use"><span className="t"><i className={p >= .9 ? 'hi' : ''} style={{width: Math.round(p * 100) + '%'}} /></span><span>{Math.round(p * 100)}%</span></div></td></tr>)}
    </Table>
    {worst && <Note kind="warn">The {worst[0].toLowerCase()} limit is {Math.round(worst[4] * 100)}% used. Further claims may not be fully covered this year.</Note>}
  </>;
}

function RevisionUse({e}) {
  const rows = R.revUseRows(e); if (!rows.length) return null;
  return <Card flush title="Paid through claim revisions" sub="Claims the family limit did not cover, paid another way. PKR">
    <Table heads={['Paid from', 'Policy', '#Limit', '#Used', '#Balance']}>
      {rows.map(([n, p, l, u, b]) => <tr key={n + p}><td className="strong">{n}</td><td>{p}</td><td className="num">{typeof l === 'number' ? S.fmt(l) : <span className="cc-sub">{l}</span>}</td><td className="num">{S.fmtM(u)}</td><td className="num strong">{b === '' ? '' : S.fmt(b)}</td></tr>)}
    </Table>
  </Card>;
}

function FamilyRequests({e}) {
  const rows = [
    ...R.ENDS.filter(r => r.emp === e.id).map(r => ['#/endorsement/' + r.id, r.id, R.fD(r.sent), R.EN_TYPES[r.type], R.enSummary(r), <Tag key="t" st={r.st} map={R.EN_ST} />]),
    ...R.BRQ.filter(r => r.emp === e.id).map(r => ['#/benefit/' + r.id, r.id, R.fD(r.created), 'Claim revision', `${r.items.length === 1 ? 'Claim' : 'Claims'} ${r.items.map(i => i.no).join(', ')} · PKR ${S.fmt(R.brTotal(r))}`, <Tag key="t" st={r.st} map={R.BR_ST} />]),
  ];
  return <Card flush title="Requests for this family" sub={rows.length ? 'Endorsements and claim revisions. Select one to open it.' : 'No endorsements or claim revisions yet.'}
    actions={<button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" onClick={() => openModal('New endorsement', <EndorsementForm type="mod" emp={e.id} />, true)}>New endorsement</button>}>
    {rows.length > 0 && <Table heads={['Request', 'Date', 'Type', 'What', 'Status']}>
      {rows.map(([h, id, d, t, w, st]) => <Row key={id} href={h}><td><a href={h}>{id}</a></td><td>{d}</td><td className="strong">{t}</td><td className="wrap">{w}</td><td>{st}</td></Row>)}
    </Table>}
  </Card>;
}

/* one page for an employee and for each family member: limits are shared by the family */
export default function Profile({view, arg}) {
  const e0 = view === 'person' && S.EMP.find(x => x.id === arg);
  const x = view === 'person' ? e0 && S.MEMBERS.find(m => m.e === e0 && m.rel === 'Self') : S.MEMBERS.find(m => m.code === arg);
  const redirect = !x ? '#/insured' : view === 'member' && x.rel === 'Self' ? '#/person/' + x.e.id : '';
  const [page, setPage] = useState(0);
  useEffect(() => { if (redirect) go(redirect); }, [redirect]);
  if (redirect) return null;

  const e = x.e, self = x.rel === 'Self', n = e.members.length, first = x.name.split(' ')[0], claims = S.claimsOfMember(x);
  const report = () => csv('utilization-' + e.id, [['Policy', 'Limit PKR', 'Used PKR', 'Balance PKR', 'Used %'], ...S.famUtil(e).map(([k, l, u, b, p]) => [k, l, u, b, Math.round(p * 100)]),
    ...e.members.flatMap(m => m.pols.map(k => [`Used by ${m.name} (${m.rel}): ${S.polName(k)}`, '', S.memberUsed(memberOf(e, m.code), k), '', ''])),
    ...R.revUseRows(e).map(r => [`Claim revisions: ${r[0]}, ${r[1]}`, r[2], r[3], r[4], ''])]);

  return <>
    <PageHeader crumbs={[['Employees', '#/insured'], ...(self ? [[x.name]] : [[e.name, '#/person/' + e.id], [x.name]])]}
      actions={self && <><button type="button" className="cc-btn cc-btn--secondary" onClick={report}>Utilization CSV</button><button type="button" className="cc-btn cc-btn--secondary" onClick={() => pdf('Utilization report for ' + e.name)}>Utilization PDF</button></>}>
      <div className="profile">
        <Avatar name={x.name} size="lg" />
        <div>
          <h1 className="cc-page-title">{x.name}</h1>
          <p className="cc-sub">{self ? e.desig : <>{x.rel} of <a href={'#/person/' + e.id}>{e.name}</a></>} · health card {x.card} · covered since {e.from}</p>
          <div className="cc-row tags"><span className="cc-tag cc-tag--ok">Active cover</span><span className="cc-tag cc-tag--info">Plan {e.plan}</span><span className="cc-tag">{self ? 'Employee ID ' + e.id : x.code}</span><span className="cc-tag">Age {x.age}</span></div>
        </div>
      </div>
    </PageHeader>
    <Note>Limits are shared by the whole family of {n}. This page shows {first}'s own use.</Note>
    <div className="pgrid">
      <Card title="Limits used this term">
        <div>{x.pols.map(k => {
          const lim = S.LIM[k][e.plan], u = S.memberUsed(x, k), left = Math.max(0, lim - e.used[k]), pc = Math.min(100, Math.round(u / lim * 100));
          return <div className="lim-row" key={k}>
            <div className="cc-row spread"><b className="ink">{S.polName(k)}</b><span className="cc-sub">{S.PERIOD}</span></div>
            <span className="t" role="img" aria-label={`${pc}% of the family limit used by ${x.name}`}><i className={u / lim >= .9 ? 'hi' : ''} style={{width: pc + '%'}} /></span>
            <div className="cc-row spread"><span className="cc-sub">PKR {S.fmt(u)} used by {first} of the PKR {S.fmt(lim)} family limit</span><b className={left ? 'ink' : 'warn-ink'}>{left ? `PKR ${S.fmt(left)} left for the family` : 'Family limit fully used'}</b></div>
          </div>;
        })}</div>
      </Card>
      <Card title="Family members">
        <div className="cc-list">{e.members.map(m => <a key={m.code} className={`cc-item${m.code === x.code ? ' on' : ''}`} href={personHref(memberOf(e, m.code))} aria-current={m.code === x.code ? 'true' : undefined}>
          <Person name={m.name} sub={`${m.rel === 'Self' ? 'Employee' : m.rel} · ${R.shortPols(m.pols)}`} /></a>)}</div>
        <button type="button" className="cc-item link-row" onClick={() => openModal(`${e.name}'s family: limits used`, <FamilyLimits e={e} />, true)}>
          <span className="dlicon"><Icon name="money" /></span><span className="cc-item__text"><span className="cc-item__title">See the family's limits</span><span className="cc-sub">What the whole family has used on each policy</span></span><Icon name="chevron" className="cc-chev" /></button>
      </Card>
    </div>
    <Card flush title="Claims this year" sub={claims.length ? `${first}'s claims. Select one to see its journey.` : `No claims for ${first} this policy year.`}
      actions={claims.length > 0 && <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" title="Diagnoses are left out" onClick={() => pdf(`One-page claim summary for ${x.name}`)}>One-page summary</button>}>
      {claims.length > 0 && <><Table heads={CLAIM_HEADS}><ClaimRows list={claims.slice(page * PER, page * PER + PER)} /></Table>
        <Pager page={page} per={PER} total={claims.length} onPage={setPage} label={`${claims.length} ${claims.length === 1 ? 'claim' : 'claims'}`} /></>}
    </Card>
    {self && <><RevisionUse e={e} /><FamilyRequests e={e} /></>}
  </>;
}
