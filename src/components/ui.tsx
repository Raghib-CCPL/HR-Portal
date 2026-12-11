import {Component, createContext, useContext, useEffect, useId, useRef, useState, useLayoutEffect, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import Icon from './Icon';
import {TONE, initials} from '../data/seed';
import {go, useUi, closeModal} from '../lib/store';

/* a select's choices: plain strings, or [value, label] pairs */
export type Option = string | readonly [string | number, ReactNode];
const pair = (o: Option) => (Array.isArray(o) ? o : [o, o]) as readonly [string | number, ReactNode];

/* the slow chart highlight runs only on cards that are on screen */
const live = typeof IntersectionObserver === 'undefined' ? null
  : new IntersectionObserver(es => es.forEach(e => e.target.toggleAttribute('data-live', e.isIntersecting)));
type CardProps = {title?: ReactNode, sub?: ReactNode, eyebrow?: ReactNode, actions?: ReactNode, flush?: boolean, className?: string, children?: ReactNode} & Omit<HTMLAttributes<HTMLElement>, 'title'>;
export function Card({title, sub, eyebrow, actions, flush, className = '', children, ...rest}: CardProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { const el = ref.current!; live?.observe(el); return () => live?.unobserve(el); }, []);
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

/* a top-level page puts its title in the top bar, beside the search (the slot is set by Shell) */
export const TitleSlot = createContext<HTMLElement | null>(null);
export const HeadTitle = ({title, sub}: {title: ReactNode, sub?: ReactNode}) => <div className="page-head__text"><h1 className="cc-page-title">{title}</h1>{sub && <p className="cc-sub">{sub}</p>}</div>;
export function InHeader({children}: {children: ReactNode}) {
  const slot = useContext(TitleSlot);
  return slot ? createPortal(children, slot) : <>{children}</>;
}

/* every page puts its title in the top bar; a detail page adds its breadcrumb above the title and its status beside it */
export function PageHeader({title, sub, crumbs, actions, children}: {title: ReactNode, sub?: ReactNode, crumbs?: [ReactNode, string?][], actions?: ReactNode, children?: ReactNode}) {
  if (!crumbs && !children) return <>
    <InHeader><HeadTitle title={title} sub={sub} /></InHeader>
    {actions && <header className="page-head page-head--bar"><div className="page-head__actions">{actions}</div></header>}
  </>;
  const inline = crumbs && !children;
  return <>
    <InHeader><div className="page-head__text">
      {crumbs && <nav className="cc-crumbs" aria-label="Breadcrumb">{crumbs.map(([label, href], i) => <span key={i}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}{i < crumbs.length - 1 && ' /'}</span>)}</nav>}
      <div className="head-title"><h1 className="cc-page-title">{title}</h1>{inline && actions}</div>
      {sub && <p className="cc-sub">{sub}</p>}
    </div></InHeader>
    {(children || (actions && !inline)) && <header className="page-head page-head--bar">{children}{actions && !inline && <div className="page-head__actions">{actions}</div>}</header>}
  </>;
}

/* a Download button that opens a short menu of formats; items are [label, hint, run, kind] with kind 'xls' or 'pdf' */
/* a file-type icon: a page with a folded corner and its format on a coloured band */
export type FileKind = 'xls' | 'pdf' | 'csv';
export const FileIcon = ({kind}: {kind: FileKind}) => <svg className={`dlm__kind dlm__kind--${kind}`} viewBox="0 0 36 42" aria-hidden="true">
  <path className="fi-page" d="M6 1.5h17l11 11V38a2.5 2.5 0 0 1-2.5 2.5h-25A2.5 2.5 0 0 1 4 38V4a2.5 2.5 0 0 1 2-2.5Z" />
  <path className="fi-fold" d="M23 1.5V10a2.5 2.5 0 0 0 2.5 2.5H34" />
  {kind === 'pdf' ? <path className="fi-mark" d="M11 15h11M11 19h14M11 23h8" /> : <path className="fi-mark" d="M10 14.5h16v9H10zM10 19h16M18 14.5v9" />}
  <rect className="fi-band" x="0" y="26.5" width="30" height="11" rx="2.5" />
  <text className="fi-text" x="15" y="34.6" textAnchor="middle">{kind.toUpperCase()}</text>
</svg>;

export function DownloadMenu({items, label = 'Download'}: {items: [string, string, () => void, FileKind][], label?: string}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), id = useId();
  const all = () => [...box.current!.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  const close = () => { setOpen(false); btn.current?.focus(); };
  const move = (e: KeyboardEvent, d: number) => {
    const list = all(), i = list.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); list[(i + d + list.length) % list.length]?.focus();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') move(e, 1);
    else if (e.key === 'ArrowUp') move(e, -1);
    else if (e.key === 'Home') { e.preventDefault(); all()[0]?.focus(); }
    else if (e.key === 'End') { e.preventDefault(); all().pop()?.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return <div className="dlm" ref={box}>
    <button type="button" ref={btn} className="cc-btn cc-btn--secondary dlm__btn" aria-haspopup="menu" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)} onKeyDown={e => { if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); setOpen(true); } }}>
      <Icon name="download" /><span className="dlm__label">{label}</span><Icon name="chevron" className="dlm__chev" /></button>
    {open && <div className="fmenu dlm__menu" role="menu" id={id} aria-label={label} onKeyDown={key}>
      {items.map(([l, hint, run, kind]) => <button type="button" role="menuitem" key={l} className="dlm__item" onClick={() => { close(); run(); }}>
        <FileIcon kind={kind} />
        <span className="dlm__t"><b>{l}</b><small>{hint}</small></span></button>)}
    </div>}
  </div>;
}

/* a ring showing a share, as on Home: tone is blue, teal, green or amber, or color is any colour */
export type Ring = {value: number, total: number, text: ReactNode, tone?: string, color?: string};
export function FigRing({value, total, text, tone, color}: Ring) {
  const r = 34, c = 2 * Math.PI * r, p = total ? Math.max(0, Math.min(1, value / total)) : 0;
  return <svg className={`ring8 ring8--${tone || 'var'}`} style={color ? {'--c': color} as CSSProperties : undefined} viewBox="0 0 84 84" aria-hidden="true">
    <circle className="ring8__track" cx="42" cy="42" r={r} />
    <circle className="ring8__val" cx="42" cy="42" r={r} strokeDasharray={`${(c * p).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 42 42)" />
    <text x="42" y="47" textAnchor="middle">{text}</text>
  </svg>;
}
export const share = (v: number, t: number) => (t ? Math.round(v / t * 100) : 0) + '%';

/* the figure cards at the top of a page: a ring when the figure is a share of something, else a tinted badge; numbers count up */
export type StatItem = {label: string, value?: ReactNode, num?: number, format?: (n: number) => string, note?: ReactNode, icon?: string, tone?: string, href?: string, ring?: Omit<Ring, 'tone'>};
export function StatCards({items, label = 'Summary'}: {items: StatItem[], label?: string}) {
  return (
    <section className="r8-cards" aria-label={label}>
      {items.map(({label, value, num, format, note, icon, tone = 'blue', href, ring}) => {
        const body = <>
          {ring ? <FigRing tone={tone} {...ring} /> : <span className={`rbadge rbadge--${tone}`} aria-hidden="true"><Icon name={icon || 'info'} /></span>}
          <span className="rcard__t"><span className="rcard__l">{label}</span><b>{num != null ? <CountUp value={num} format={format} /> : value}</b><small>{note}</small></span>
        </>;
        return href ? <a key={label} className="rcard" href={href}>{body}</a> : <div key={label} className="rcard rcard--static">{body}</div>;
      })}
    </section>
  );
}

const CLAIM_TONE: Record<string, string> = {Paid: 'done', Approved: 'approved', Processing: 'moving', 'Documents pending': 'waiting', Intimated: 'moving', Rejected: 'stopped'};
/* one name per status everywhere: the data says Processing, the screen says Being processed */
const SHOW_ST: Record<string, string> = {Processing: 'Being processed'};
export const Tag = ({st, map = CLAIM_TONE}: {st: string, map?: Record<string, string>}) => <span className={`cc-tag${map[st] ? ' cc-tag--' + TONE[map[st]] : ''}`}>{SHOW_ST[st] || st}</span>;

export const Note = ({kind, children}: {kind?: string, children: ReactNode}) => (
  <div className={`cc-banner${kind ? ' cc-banner--' + kind : ''}`}><Icon name="info" /><span>{children}</span></div>
);

export const Avatar = ({name, size = 'sm'}: {name: string, size?: string}) => <span className={`cc-avatar cc-avatar--${size}`} aria-hidden="true">{initials(name)}</span>;
export const Person = ({name, sub}: {name: string, sub?: ReactNode}) => (
  <span className="person"><Avatar name={name} /><span className="cc-item__text"><span className="person__name">{name}</span>{sub && <span className="cc-sub">{sub}</span>}</span></span>
);

/* a clean list like the member portal's My Claims: one white card, rows split by hairlines.
   The name is the row's link and covers the whole row; other links in the row sit above it. */
export function List({children, empty = 'Nothing matches these filters.', label}: {children?: ReactNode, empty?: ReactNode, label?: string}) {
  const has = Array.isArray(children) ? children.length > 0 : !!children;
  return <ul className="hl-list" aria-label={label}>{has ? children : <li className="hl-empty">{empty}</li>}</ul>;
}
/* whatTitle: keep the description to one line and show all of it on hover */
export function ListRow({href, tone, av, name, sub, what, whatSub, whatTitle, amt, amtSub, status, children}: {href: string, tone?: string, av: ReactNode, name: ReactNode, sub?: ReactNode, what: ReactNode, whatSub?: ReactNode, whatTitle?: string, amt: ReactNode, amtSub?: ReactNode, status: ReactNode, children?: ReactNode}) {
  return <li className={`hl-row${tone ? ' hl-row--' + tone : ''}`}>
    <span className="hl-av">{av}</span>
    <span className="hl-who"><a className="hl-link" href={href}>{name}</a>{sub && <small>{sub}</small>}</span>
    <span className="hl-what"><span className={whatTitle ? 'hl-main hl-main--one' : 'hl-main'} title={whatTitle}>{what}</span>{whatSub && <small>{whatSub}</small>}</span>
    <span className="hl-amt"><b>{amt}</b>{amtSub && <small>{amtSub}</small>}</span>
    <span className="hl-foot"><span className="hl-status">{status}</span><span className="hl-go">{children || <Icon name="chevron" />}</span></span>
  </li>;
}
export const ListAvatar = ({name}: {name: string}) => <span className="cc-avatar cc-avatar--md" aria-hidden="true">{initials(name)}</span>;

/* heads: strings; a head starting with "#" is a right-aligned number column */
/* fit: text wraps so the table fits its card instead of scrolling sideways */
export function Table({heads, children, empty = 'Nothing matches these filters.', fit}: {heads: string[], children?: ReactNode, empty?: ReactNode, fit?: boolean}) {
  return (
    <div className="cc-table-wrap"><table className={'cc-table' + (fit ? ' cc-table--fit' : '')}>
      <thead><tr>{heads.map((h, i) => h.startsWith('#') ? <th key={i} className="num">{h.slice(1)}</th> : <th key={i}>{h}</th>)}</tr></thead>
      <tbody>{children && (!Array.isArray(children) || children.length !== 0) ? children : <tr><td colSpan={heads.length} className="empty">{empty}</td></tr>}</tbody>
    </table></div>
  );
}
export function Row({href, onClick, selected, children}: {href?: string, onClick?: () => void, selected?: boolean, children: ReactNode}) {
  const open = onClick || (() => go(href!));
  return <tr className="row-click" tabIndex={0} aria-selected={selected}
    onClick={e => { if (!(e.target as HTMLElement).closest('a,button')) open(); }}
    onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) open(); }}>{children}</tr>;
}

/* page numbers to show: the first, the last, and the ones around the current page; null is a gap */
const pageList = (page: number, pages: number): (number | null)[] => {
  if (pages <= 7) return Array.from({length: pages}, (_, i) => i);
  const keep = new Set([0, pages - 1, page - 1, page, page + 1].filter(i => i >= 0 && i < pages));
  if (page <= 2) [1, 2, 3].forEach(i => keep.add(i));
  if (page >= pages - 3) [pages - 4, pages - 3, pages - 2].forEach(i => keep.add(i));
  return [...keep].sort((a, b) => a - b).flatMap((p, i, a): (number | null)[] => i && p - a[i - 1] > 1 ? [null, p] : [p]);
};
export function Pager({page, per, total, onPage, label}: {page: number, per: number, total: number, onPage: (p: number) => void, label: ReactNode}) {
  const pages = Math.max(1, Math.ceil(total / per));
  return (
    <div className="cc-row pager"><span className="cc-sub" role="status">{label}</span>
      {pages > 1 && <nav className="pg" aria-label="Pages">
        <button type="button" className="pg__b pg__arrow" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="chevron" /></button>
        {pageList(page, pages).map((p, i) => p == null ? <span key={'g' + i} className="pg__gap" aria-hidden="true">…</span>
          : <button type="button" key={p} className="pg__b" aria-current={p === page ? 'page' : undefined} aria-label={'Page ' + (p + 1)} onClick={() => onPage(p)}>{p + 1}</button>)}
        <button type="button" className="pg__b pg__arrow" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="chevron" /></button>
      </nav>}
    </div>
  );
}

/* a chip that opens a styled list (options: strings, or [value, label] pairs). Arrow keys move, Enter picks, Escape closes. */
export function ChipSelect<V extends string | number = string>({label, value, onChange, options, placeholder, className}: {label: string, value: V | string | number, onChange: (v: V) => void, options: readonly Option[], placeholder?: string, className?: string}) {
  const opts = options.map(pair);
  const found = opts.findIndex(o => String(o[0]) === String(value)), none = found < 0 && placeholder;
  const at = Math.max(0, found);
  const [open, setOpen] = useState(false), [hi, setHi] = useState(at);
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), id = useId();
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', off); return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  useEffect(() => { if (open) box.current?.querySelector('.is-hi')?.scrollIntoView({block: 'nearest'}); }, [open, hi]);
  const show = () => { setHi(at); setOpen(true); };
  const pick = (i: number) => { setOpen(false); btn.current?.focus(); if (i !== found) onChange(opts[i][0] as V); };
  const key = (e: KeyboardEvent) => {
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(opts.length - 1, h + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setHi(0); }
    else if (e.key === 'End') { e.preventDefault(); setHi(opts.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(hi); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return <div className={`fchip-box${className ? ' ' + className : ''}`} ref={box}>
    <button type="button" ref={btn} className={`fchip${placeholder && !none ? ' fchip--on' : ''}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id}
      aria-activedescendant={open ? `${id}-${hi}` : undefined} aria-label={none ? label : `${label}: ${opts[at][1]}`} onClick={() => (open ? setOpen(false) : show())} onKeyDown={key}>
      {!none && !placeholder && <span>{label}</span>}<b>{none ? placeholder : opts[at][1]}</b><Icon name="chevron" className="fchip__chev" />
    </button>
    {open && <ul className="fmenu" role="listbox" id={id} aria-label={label}>
      {opts.map(([v, l], i) => <li key={String(v)} id={`${id}-${i}`} role="option" aria-selected={i === found} className={i === hi ? 'is-hi' : undefined}
        onPointerEnter={() => setHi(i)} onClick={() => pick(i)}><span>{l}</span>{i === found && <Icon name="check" />}</li>)}
    </ul>}
  </div>;
}

/* options: strings, or [value, label] pairs */
/* a white pill that slides behind the chosen button of a switch; put <span className="slide-pill" /> first inside it */
export function useSlidePill(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null), placed = useRef(false);
  const place = (anim: boolean) => {
    const box = ref.current; if (!box) return;
    const pill = box.querySelector<HTMLElement>(':scope > .slide-pill'), a = box.querySelector<HTMLElement>(':scope > button[aria-pressed="true"]');
    if (!pill) return;
    if (!a) { pill.style.opacity = '0'; return; }
    if (!anim) pill.style.transition = 'none';
    pill.style.opacity = '1'; pill.style.width = a.offsetWidth + 'px'; pill.style.height = a.offsetHeight + 'px';
    pill.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
    if (!anim) { void pill.offsetWidth; pill.style.transition = ''; }
  };
  useLayoutEffect(() => { place(placed.current); placed.current = true; }, [dep]);
  useEffect(() => {
    const box = ref.current; if (!box) return;
    let first = true;
    const ro = new ResizeObserver(() => { if (first) { first = false; return; } place(false); });
    ro.observe(box); return () => ro.disconnect();
  }, []);
  return ref;
}

/* the tabs at the left of a list's toolbar: [value, label, count] */
export function ToolTabs<V extends string>({label, value, onChange, items}: {label: string, value: V, onChange: (v: V) => void, items: [V, ReactNode, number?][]}) {
  const ref = useSlidePill(value);
  return <div className="tt-seg" role="group" aria-label={label} ref={ref}><span className="slide-pill" aria-hidden="true" />
  {items.map(([v, l, n]) => <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}{n != null && <em>{n}</em>}</button>)}</div>;
}
export function Select({options, value, onChange, className = 'cc-select', ...rest}: {options: readonly Option[], value: string | number, onChange: (v: string) => void, className?: string, 'aria-label'?: string, id?: string, disabled?: boolean, required?: boolean}) {
  return <select className={className} value={value} onChange={e => onChange(e.target.value)} {...rest}>
    {options.map(o => { const [v, l] = pair(o); return <option key={String(v)} value={v}>{l}</option>; })}
  </select>;
}
export const Field = ({label, hint, required, changed, children}: {label: ReactNode, hint?: ReactNode, required?: boolean, changed?: boolean, children: ReactNode}) => (
  <label className={`field${changed ? ' is-changed' : ''}`}>
    <span className="cc-label">{label}{required && <span className="a-req" aria-hidden="true"> *</span>}</span>
    {children}{hint && <span className="cc-sub">{hint}</span>}
  </label>
);
export const Facts = ({items}: {items: [string, ReactNode][]}) => <div className="facts">{items.map(([k, v]) => <div key={k}><span className="cc-eyebrow">{k}</span><b>{v}</b></div>)}</div>;
function SegBox({label, value, children}: {label: string, value: unknown, children: ReactNode}) {
  const ref = useSlidePill(value);
  return <div className="cc-seg" role="group" aria-label={label} ref={ref}><span className="slide-pill" aria-hidden="true" />{children}</div>;
}
export const Seg = <V extends string | number>({label, options, value, onChange}: {label: string, options: readonly (readonly [V, ReactNode])[], value: V, onChange: (v: V) => void}) => (
  <SegBox label={label} value={value}>{options.map(([v, l]) => <button type="button" key={String(v)} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</SegBox>
);
export const QueryLine = ({q, onClear}: {q?: string | null, onClear: () => void}) => q ? <p className="cc-qline" role="status">Showing results for <b>"{q}"</b><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={onClear}>Show all</button></p> : null;

/* a figure that counts up to its value: from 0 on first show, then from the old value when it changes */
export function CountUp({value, format = String}: {value: number, format?: (n: number) => string}) {
  const [shown, setShown] = useState(0), from = useRef(0);
  useEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still) { from.current = value; setShown(value); return; }
    const start = from.current, t0 = performance.now(), dur = 650;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = start + (value - start) * e;
      from.current = v; setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const whole = Number.isInteger(value);
  return <><span aria-hidden="true">{format(whole ? Math.round(shown) : shown)}</span><span className="sr-only">{format(value)}</span></>;
}

/* native dialog: it traps focus, handles Esc and gives focus back to the trigger */
function Dialog({title, body, wide}: {title: ReactNode, body: ReactNode, wide?: boolean}) {
  const ref = useRef<HTMLDialogElement>(null), typed = useRef(false);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const dismiss = () => { if (!typed.current || confirm('Discard what you entered?')) closeModal(); };
  return (
    <dialog ref={ref} className={`modal${wide ? ' modal--wide' : ''}`} aria-labelledby="mTitle"
      onCancel={e => { e.preventDefault(); dismiss(); }} onClick={e => { if (e.target === ref.current) dismiss(); }}>
      <div className="modal__in" onInput={e => { if ((e.target as HTMLInputElement).type !== 'search') typed.current = true; }}>
        <div className="cc-card__head"><h2 className="cc-card-title" id="mTitle">{title}</h2><button type="button" className="cc-btn cc-btn--icon modal__x" onClick={dismiss} aria-label="Close"><Icon name="cross" /></button></div>
        {body}
      </div>
    </dialog>
  );
}
export function ModalHost() { const modal = useUi(s => s.modal); return modal ? <Dialog key={modal.id} {...modal} /> : null; }

/* a popover, so it shows above an open dialog too */
export function Toast() {
  const ref = useRef<HTMLDivElement>(null), toast = useUi(s => s.toast);
  useEffect(() => { const el = ref.current; if (el?.showPopover) { el.hidePopover(); if (toast) el.showPopover(); } });
  return <><div ref={ref} popover="manual" className="toast" aria-hidden="true">{toast}</div><div className="sr-only" role="status">{toast}</div></>;
}

/* if a page fails to draw, say so and offer to try again instead of a blank screen */
export class PageGuard extends Component<{children: ReactNode}, {err: unknown}> {
  state = {err: null as unknown};
  static getDerivedStateFromError(err: unknown) { return {err}; }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="state-box" role="alert"><Icon name="alert" /><h2>This page could not be shown</h2>
      <p className="cc-sub">Something went wrong while loading it. Your data is safe.</p>
      <div className="cc-row"><button type="button" className="cc-btn cc-btn--primary" onClick={() => this.setState({err: null})}>Try again</button><a className="cc-btn cc-btn--secondary" href="#/overview">Go to Home</a></div></div>;
  }
}
