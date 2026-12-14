/* the search in the header: employees and family members by name or ID, claims and requests by number */
import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import Icon from './Icon';
import * as S from '../data/seed';
import * as R from '../data/requests';
import {useEndorsements, useRevisions} from '../api/queries';
import {go} from '../lib/store';

type Hit = {href: string, icon: string, name: string, sub: string};

export default function Search() {
  const ends = useEndorsements(), revs = useRevisions();
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null), id = useId();
  const s = q.trim().toLowerCase();
  const has = (...v: string[]) => v.some(x => x.toLowerCase().includes(s));
  const hits: Hit[] = s.length < 2 ? [] : [
    ...S.MEMBERS.filter(x => has(x.name, x.code) || (x.rel === 'Self' && has(x.e.id))).slice(0, 5).map((x): Hit => ({
      href: x.rel === 'Self' ? '#/person/' + x.e.id : '#/member/' + x.code, icon: 'users', name: x.name, sub: x.rel === 'Self' ? `Employee ${x.e.id}` : `${x.rel} of ${x.e.name}`})),
    ...S.CLAIMS.filter(c => has(c.no)).slice(0, 4).map((c): Hit => ({href: '#/claim/' + c.no, icon: 'claim', name: c.no, sub: `Claim · ${c.patient}`})),
    ...ends.filter(r => has(r.id)).slice(0, 3).map((r): Hit => ({href: '#/endorsement/' + r.id, icon: 'swap', name: r.id, sub: `Endorsement · ${R.enWho(r)}`})),
    ...revs.filter(r => has(r.id)).slice(0, 3).map((r): Hit => ({href: '#/benefit/' + r.id, icon: 'swap', name: r.id, sub: `Claim revision · ${R.empOf(r.emp).name}`})),
  ];
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', off); return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  const pick = (h: Hit) => { setOpen(false); setQ(''); go(h.href); };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!hits.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setAt(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hits[at] || hits[0]); }
    else if (e.key === 'Tab') setOpen(false);
  };
  const show = open && s.length >= 2;
  return <div className="hsearch" ref={box} role="search">
    <label className="cc-search"><Icon name="search" />
      <input type="search" value={q} placeholder="Search employees, claims, requests" autoComplete="off" role="combobox" aria-label="Search employees, claims and requests"
        aria-expanded={show} aria-controls={id} aria-activedescendant={show && hits.length ? `${id}-${at}` : undefined}
        onChange={e => { setQ(e.target.value); setAt(0); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={key} /></label>
    {show && <ul className="fmenu hsearch__list" role="listbox" id={id} aria-label="Search results">
      {hits.length ? hits.map((h, i) => <li key={h.href} id={`${id}-${i}`} role="option" aria-selected={false} className={i === at ? 'is-hi' : undefined} onPointerEnter={() => setAt(i)} onClick={() => pick(h)}>
        <Icon name={h.icon} /><span><b>{h.name}</b><small>{h.sub}</small></span></li>)
        : <li className="hsearch__none" role="option" aria-selected={false} aria-disabled="true">Nothing matches "{q.trim()}".</li>}
    </ul>}
  </div>;
}
