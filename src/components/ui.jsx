import {useEffect, useRef} from 'react';
import Icon from './Icon.jsx';
import {TONE, initials} from '../data/seed.js';
import {go, ui, closeModal} from '../lib/store.js';

/* the slow chart highlight runs only on cards that are on screen */
const live = typeof IntersectionObserver === 'undefined' ? null
  : new IntersectionObserver(es => es.forEach(e => e.target.toggleAttribute('data-live', e.isIntersecting)));
export function Card({title, sub, eyebrow, actions, flush, className = '', children, ...rest}) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; live?.observe(el); return () => live?.unobserve(el); }, []);
  return (
    <article ref={ref} className={`cc-card${flush ? ' cc-card--flush' : ''} ${className}`} {...rest}>
      {(title || actions) && <div className="cc-card__head">
        <div>{eyebrow && <span className="cc-eyebrow">{eyebrow}</span>}{title && <h2 className="cc-card-title">{title}</h2>}{sub && <span className="cc-sub">{sub}</span>}</div>
        {actions}
      </div>}
      {children}
    </article>
  );
}

export function PageHeader({title, sub, crumbs, actions, children}) {
  return (
    <header className="page-head">
      {crumbs && <nav className="cc-crumbs" aria-label="Breadcrumb">{crumbs.map(([label, href], i) => <span key={i}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}{i < crumbs.length - 1 && ' /'}</span>)}</nav>}
      <div className="page-head__row">
        <div className="page-head__text">{children || <><h1 className="cc-page-title">{title}</h1>{sub && <p className="cc-sub">{sub}</p>}</>}</div>
        {actions && <div className="page-head__actions">{actions}</div>}
      </div>
    </header>
  );
}

export function StatCards({items}) {
  return (
    <section className="stat-grid" aria-label="Summary">
      {items.map(({label, value, note, icon, tone, href}) => {
        const body = <>
          <span className={`stat-icon${tone ? ' stat-icon--' + tone : ''}`}><Icon name={icon} /></span>
          <span className="stat-body"><span className="cc-label">{label}</span><span className="cc-kpi">{value}</span><span className="cc-sub">{note}</span></span>
        </>;
        return href ? <a key={label} className="stat" href={href}>{body}</a> : <div key={label} className="stat">{body}</div>;
      })}
    </section>
  );
}

const CLAIM_TONE = {Paid: 'done', Approved: 'done', Processing: 'moving', 'Documents pending': 'waiting', Intimated: 'moving', Rejected: 'stopped'};
export const Tag = ({st, map = CLAIM_TONE}) => <span className={`cc-tag${map[st] ? ' cc-tag--' + TONE[map[st]] : ''}`}>{st}</span>;

export const Note = ({kind, children}) => (
  <div className={`cc-banner${kind ? ' cc-banner--' + kind : ''}`}><Icon name="info" /><span>{children}</span></div>
);

export const Avatar = ({name, size = 'sm'}) => <span className={`cc-avatar cc-avatar--${size}`} aria-hidden="true">{initials(name)}</span>;
export const Person = ({name, sub}) => (
  <span className="person"><Avatar name={name} /><span className="cc-item__text"><span className="person__name">{name}</span>{sub && <span className="cc-sub">{sub}</span>}</span></span>
);

/* heads: strings; a head starting with "#" is a right-aligned number column */
export function Table({heads, children, empty = 'Nothing matches these filters.'}) {
  return (
    <div className="cc-table-wrap"><table className="cc-table">
      <thead><tr>{heads.map((h, i) => h.startsWith('#') ? <th key={i} className="num">{h.slice(1)}</th> : <th key={i}>{h}</th>)}</tr></thead>
      <tbody>{children && children.length !== 0 ? children : <tr><td colSpan={heads.length} className="empty">{empty}</td></tr>}</tbody>
    </table></div>
  );
}
export function Row({href, onClick, selected, children}) {
  const open = onClick || (() => go(href));
  return <tr className="row-click" tabIndex={0} aria-selected={selected}
    onClick={e => { if (!e.target.closest('a,button')) open(); }}
    onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) open(); }}>{children}</tr>;
}

export function Pager({page, per, total, onPage, label}) {
  const pages = Math.max(1, Math.ceil(total / per));
  return (
    <div className="cc-row pager"><span className="cc-sub">{label}</span>
      {pages > 1 && <div className="cc-row">
        <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="cc-sub">Page {page + 1} of {pages}</span>
        <button type="button" className="cc-btn cc-btn--secondary cc-btn--sm" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next</button>
      </div>}
    </div>
  );
}

/* options: strings, or [value, label] pairs */
export function Select({options, value, onChange, className = 'cc-select', ...rest}) {
  return <select className={className} value={value} onChange={e => onChange(e.target.value)} {...rest}>
    {options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
  </select>;
}
export const Field = ({label, hint, required, changed, children}) => (
  <label className={`field${changed ? ' is-changed' : ''}`}>
    <span className="cc-label">{label}{required && <span className="a-req" aria-hidden="true"> *</span>}</span>
    {children}{hint && <span className="cc-sub">{hint}</span>}
  </label>
);
export const Facts = ({items}) => <div className="facts">{items.map(([k, v]) => <div key={k}><span className="cc-eyebrow">{k}</span><b>{v}</b></div>)}</div>;
export const Seg = ({label, options, value, onChange}) => (
  <div className="cc-seg" role="group" aria-label={label}>{options.map(([v, l]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>
);
export const QueryLine = ({q, onClear}) => q ? <p className="cc-qline" role="status">Showing results for <b>"{q}"</b><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={onClear}>Show all</button></p> : null;

/* native dialog: it traps focus, handles Esc and gives focus back to the trigger */
function Dialog({title, body, wide}) {
  const ref = useRef(null), typed = useRef(false);
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close(); }, []);
  const dismiss = () => { if (!typed.current || confirm('Discard what you entered?')) closeModal(); };
  return (
    <dialog ref={ref} className={`modal${wide ? ' modal--wide' : ''}`} aria-labelledby="mTitle"
      onCancel={e => { e.preventDefault(); dismiss(); }} onClick={e => { if (e.target === ref.current) dismiss(); }}>
      <div className="modal__in" onInput={e => { if (e.target.type !== 'search') typed.current = true; }}>
        <div className="cc-card__head"><h2 className="cc-card-title" id="mTitle">{title}</h2><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={dismiss}>Close</button></div>
        {body}
      </div>
    </dialog>
  );
}
export const ModalHost = () => ui.modal ? <Dialog key={ui.modal.id} {...ui.modal} /> : null;

/* a popover, so it shows above an open dialog too */
export function Toast() {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el?.showPopover) { el.hidePopover(); if (ui.toast) el.showPopover(); } });
  return <div ref={ref} popover="manual" className="toast" role="status">{ui.toast}</div>;
}
