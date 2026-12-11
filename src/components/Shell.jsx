import {useEffect, useState, useSyncExternalStore} from 'react';
import Icon from './Icon.jsx';
import {Avatar} from './ui.jsx';
import mark from '../../assets/crescentcare-mark.png';
import {CLAIMS, MEMBERS, notifs} from '../data/seed.js';
import {ENDS, BRQ} from '../data/requests.js';
import {bump, toast, openList, saved, go} from '../lib/store.js';

const NAV = [
  ['', [['overview', 'Home', 'home']]],
  ['People', [['insured', 'Employees', 'users'], ['requests', 'Requests', 'swap']]],
  ['Benefits', [['claims', 'Claims', 'claim'], ['policy', 'Policy and benefits', 'shield'], ['wellbeing', 'Wellbeing', 'heart']]],
  ['Resources', [['downloads', 'Downloads', 'download']]],
];

/* a bare number tries these in order; a typed prefix (C-, M-, EN-, CR-) picks one */
const SEARCHES = [
  ['c-', () => CLAIMS.map(c => c.no), q => openList('claims', {st: '', pol: '', rel: '', type: '', fund: '', dx: '', who: '', q, page: 0}, '#/claims')],
  ['m-', () => MEMBERS.map(x => x.code), q => openList('insured', {show: 'all', pol: '', plan: '', q, page: 0}, '#/insured')],
  ['en-', () => ENDS.map(r => r.id), q => openList('requests', {sec: 'endorse', st: '', type: '', q}, '#/requests')],
  ['cr-', () => BRQ.map(r => r.id), q => openList('requests', {sec: 'benefit', st: '', type: '', q}, '#/requests')],
];

function Search() {
  const [q, setQ] = useState(''), [miss, setMiss] = useState('');
  const run = e => {
    e.preventDefault();
    const text = q.trim(), low = text.toLowerCase(); if (!text) return;
    const typed = SEARCHES.filter(s => low.startsWith(s[0]));
    const found = (typed.length ? typed : SEARCHES).find(s => s[1]().some(id => id.toLowerCase().includes(low)));
    if (!found) { setMiss(`No claim, member, endorsement or claim revision matches "${text}".`); return; }
    setQ(''); found[2](text);
  };
  return (
    <form className="topsearch" role="search" onSubmit={run}>
      <label className="cc-search"><Icon name="search" /><input type="search" value={q} onChange={e => { setQ(e.target.value); setMiss(''); }}
        placeholder="Search claim no., member code or request no." aria-label="Search by claim number, member code, endorsement or claim revision number" /></label>
      {miss && <p className="hsearch__msg" role="status">{miss}</p>}
    </form>
  );
}

const wideQuery = matchMedia('(min-width: 1024px)');
const useWide = () => useSyncExternalStore(f => { wideQuery.addEventListener('change', f); return () => wideQuery.removeEventListener('change', f); }, () => wideQuery.matches);
const remember = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: the choice lasts this visit */ } };
const root = document.documentElement;
const closePopover = e => e.currentTarget.closest('[popover]').hidePopover();

export default function Shell({section, onSignOut, children}) {
  const wide = useWide();
  const [drawer, setDrawer] = useState(false);
  const collapsed = root.classList.contains('nav-collapsed');
  const dark = root.dataset.theme === 'dark', paused = root.hasAttribute('data-motion');
  const unread = notifs.filter(n => !n.read).length;
  const open = drawer && !wide;

  useEffect(() => setDrawer(false), [section, wide]);
  useEffect(() => {
    if (!open) return;
    const esc = e => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [open]);

  const toggleNav = () => {
    if (!wide) { setDrawer(false); return; }
    remember('hrp-nav', root.classList.toggle('nav-collapsed') ? 'collapsed' : 'open'); bump();
  };
  const toggleTheme = () => { const t = dark ? 'light' : 'dark'; root.dataset.theme = t; remember('hrp-theme', t); toast(`${t === 'dark' ? 'Dark' : 'Light'} mode on`); };
  const toggleMotion = () => { root.toggleAttribute('data-motion', !paused); remember('hrp-motion', paused ? '' : 'paused'); toast(paused ? 'Chart motion on' : 'Chart motion paused'); };
  const tip = label => wide && collapsed ? label : undefined;

  return <>
    <div className="cc-banner cc-banner--demo"><span>Prototype with <b>dummy data</b> for demonstration. Every button works; nothing is sent anywhere.</span></div>
    <button type="button" className="skip-link" onClick={() => { const h = document.querySelector('main h1'); h.tabIndex = -1; h.focus(); }}>Skip to content</button>
    <div className="cc-shell">
      <aside className={`cc-sidenav${open ? ' is-open' : ''}`} id="sidenav" inert={!wide && !drawer}>
        <div className="cc-sidenav__top">
          <a className="cc-brand cc-sidenav__brand" href="#/overview" title={tip('Home')}><img className="cc-brand__mark" src={mark} alt="" width="38" height="38" /><div><b>CrescentCare</b><span>HR portal</span></div></a>
          <button type="button" className="cc-btn cc-btn--icon cc-sidenav__toggle" onClick={toggleNav} aria-controls="sidenav" aria-label={wide ? (collapsed ? 'Expand the menu' : 'Collapse the menu') : 'Close the menu'}><Icon name="collapse" /></button>
        </div>
        <nav className="cc-nav" aria-label="Main">
          {NAV.map(([group, links]) => <div className="cc-nav__group" key={group}>
            {group && <span className="cc-nav__title">{group}</span>}
            {links.map(([v, label, icon]) => <a key={v} href={'#/' + v} aria-current={section === v ? 'page' : undefined} title={tip(label)}
              onClick={e => { setDrawer(false); if (v === 'claims' && saved.claims) { e.preventDefault(); openList('claims', {...saved.claims, dx: '', who: '', page: 0}, '#/claims'); } }}><Icon name={icon} /><span className="cc-nav__label">{label}</span></a>)}
          </div>)}
        </nav>
        <div className="org"><Avatar name="Acme Textiles" /><span className="cc-nav__label"><b>Acme Textiles Ltd</b><span>Policy year 2026–27</span></span></div>
      </aside>
      {open && <div className="cc-sidenav-scrim" onClick={() => setDrawer(false)} />}

      <div className="cc-shell__main" inert={open}>
        <header className="cc-header">
          <button type="button" className="cc-btn cc-btn--icon cc-header__menu" onClick={() => setDrawer(true)} aria-controls="sidenav" aria-expanded={open} aria-label="Open the menu"><Icon name="menu" /></button>
          <Search />
          <div className="cc-spacer" />
          <button type="button" className="cc-btn cc-btn--icon motion-btn" onClick={toggleMotion} aria-label={paused ? 'Play chart motion' : 'Pause chart motion'}><Icon name={paused ? 'play' : 'pause'} /></button>
          <button type="button" className="cc-btn cc-btn--icon" onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}><Icon name={dark ? 'sun' : 'moon'} /></button>
          <button type="button" className="cc-btn cc-btn--icon" popoverTarget="notifMenu" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}><Icon name="bell" />{unread > 0 && <span className="cc-badge">{unread}</span>}</button>
          <div className="menu" id="notifMenu" popover="auto">
            <div className="cc-row menu__head"><h4>Notifications</h4><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => { notifs.forEach(n => { n.read = true; }); toast('All notifications marked as read.'); }}>Mark all as read</button></div>
            {notifs.map((n, i) => <button type="button" key={i} className={`item${n.read ? ' read' : ''}`} onClick={e => { closePopover(e); n.read = true; bump(); go(n.c ? '#/claim/' + n.c : n.go); }}><span className="dot" /><span>{n.t}</span></button>)}
          </div>
          <button type="button" className="cc-userchip" popoverTarget="userMenu"><Avatar name="Sara Malik" /><span className="hide-sm"><b>Sara Malik</b><span>HR department</span></span></button>
          <div className="menu" id="userMenu" popover="auto">
            <div className="menu__who"><b>Sara Malik</b><div className="cc-sub">hr@acmetextiles.example</div></div>
            <button type="button" className="item" onClick={onSignOut}>Sign out</button>
          </div>
        </header>
        <main className="cc-view">{children}</main>
      </div>
    </div>
  </>;
}
