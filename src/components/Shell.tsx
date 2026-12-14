/* The page frame, as in the Third Party Administration System: the brand strip, a white header with search,
   the section tabs, and the open section's own side menu. On small screens that menu is a drawer. */
import {useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode} from 'react';
import {useLocation} from '@tanstack/react-router';
import Icon from './Icon';
import Search from './Search';
import {Avatar} from './ui';
import {TABS, menuOf} from './sections';
import mark from '../../assets/ccpl-mark.svg';
import {useNotifications, useReadNotifications} from '../api/queries';
import {toast, openList, openView, savedFilters, go, useUi, setTheme, setNavCollapsed} from '../lib/store';

const wideQuery = matchMedia('(min-width: 1024px)');
const useWide = () => useSyncExternalStore((f: () => void) => { wideQuery.addEventListener('change', f); return () => wideQuery.removeEventListener('change', f); }, () => wideQuery.matches);
const closePopover = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest<HTMLElement>('[popover]')!.hidePopover();
const plainClick = (e: MouseEvent) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button);

/* a switch or filter used on the page replays the entrance the side menu gives, without remounting anything */
function replayEntrance(e: Event) {
  const t = (e.target as Element).closest('main button[aria-pressed], main [role="option"], main [aria-label*="page" i] button');
  const used = t?.closest('.cc-view > *');
  if (!used || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() => document.querySelectorAll('.cc-view > *').forEach(x => {
    if (x !== used && !x.querySelector('.fchip-box')) x.animate([{opacity: 0, transform: 'translateY(10px)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'ease-out'});
  }));
}
document.addEventListener('click', replayEntrance, true);

export default function Shell({section, onSignOut, children}: {section: string, onSignOut: () => void, children: ReactNode}) {
  const wide = useWide(), {pathname} = useLocation();
  const [drawer, setDrawer] = useState(false);
  const collapsed = useUi(s => s.navCollapsed), dark = useUi(s => s.theme === 'dark');
  const filters = useUi(s => s.filters[section]);
  const notifs = useNotifications(), read = useReadNotifications();
  const unread = notifs.filter(n => !n.read).length;
  const menu = menuOf(section, (filters || {}) as Record<string, unknown>), open = drawer && !wide && !!menu;
  const onList = pathname === '/' + section, tabs = useRef<HTMLElement>(null);

  useEffect(() => setDrawer(false), [pathname, wide]);
  /* on a narrow screen the tabs scroll sideways; keep the open one in view */
  useEffect(() => {
    const box = tabs.current, a = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && a) box.scrollLeft = a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2;
  }, [section]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [open]);

  const openClaims = (e: MouseEvent) => { const saved = savedFilters('claims'); if (saved && plainClick(e)) { e.preventDefault(); openList('claims', {...saved, dx: '', who: '', page: 0}, '#/claims'); } };
  const toggleMenu = () => { if (wide) setNavCollapsed(!collapsed); else setDrawer(false); };
  const toggleLabel = !wide ? 'Close the menu' : collapsed ? 'Expand the menu' : 'Collapse the menu';

  return <>
    <button type="button" className="skip-link" onClick={() => { const h = document.querySelector<HTMLElement>('.cc-view h1'); if (h) { h.tabIndex = -1; h.focus(); } }}>Skip to content</button>
    <div className="cc-top" inert={open}>
      <div className="cc-strip" aria-hidden="true"><i /><i /><i /></div>
      <header className="cc-header">
        {menu && <button type="button" className="cc-btn cc-btn--icon cc-header__menu" onClick={() => setDrawer(true)} aria-controls="sidenav" aria-expanded={open} aria-label={`Open the ${menu.title} menu`}><Icon name="menu" /></button>}
        <a className="cc-brand" href="#/overview"><img className="cc-brand__mark" src={mark} alt="" width="38" height="38" /><b><span className="cc-brand__co">CrescentCare </span>HR Portal</b></a>
        <span className="cc-spacer" />
        <Search />
        <button type="button" className="cc-btn cc-btn--icon" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'Use light mode' : 'Use dark mode'} title={dark ? 'Light mode' : 'Dark mode'}><Icon name={dark ? 'sun' : 'moon'} /></button>
        <button type="button" className="cc-btn cc-btn--icon" popoverTarget="notifMenu" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}><Icon name="bell" />{unread > 0 && <span className="cc-badge">{unread}</span>}</button>
        <div className="menu" id="notifMenu" popover="auto">
          <div className="cc-row menu__head"><h4>Notifications</h4><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => { read.mutate('all'); toast('All notifications marked as read.'); }}>Mark all as read</button></div>
          {notifs.map((n, i) => <button type="button" key={i} className={`item${n.read ? ' read' : ''}`} onClick={e => { closePopover(e); read.mutate(i); go(n.c ? '#/claim/' + n.c : n.go || '#/overview'); }}><span className="dot" /><span>{n.t}</span></button>)}
        </div>
        <button type="button" className="cc-userchip" popoverTarget="userMenu"><Avatar name="Sara Malik" /><span><b>Sara Malik</b><span>HR, Acme Textiles</span></span></button>
        <div className="menu" id="userMenu" popover="auto">
          <div className="menu__who"><b>Sara Malik</b><div className="cc-sub">hr@acmetextiles.example</div><div className="cc-sub">Acme Textiles Ltd · Policy year 2026–27</div></div>
          <button type="button" className="item menu__out" onClick={onSignOut}><Icon name="logout" />Sign out</button>
        </div>
      </header>
      <nav className="cc-tabs" aria-label="Main" ref={tabs}>
        {TABS.map(([id, label]) => <a key={id} href={'#/' + id} aria-current={section === id ? 'page' : undefined} onClick={id === 'claims' ? openClaims : undefined}>{label}</a>)}
      </nav>
    </div>

    <div className="cc-shell">
      {menu && <aside className={`cc-sidenav${open ? ' is-open' : ''}`} id="sidenav" inert={!wide && !drawer}>
        <div className="cc-sidenav__top"><h2>{menu.title}</h2>
          <button type="button" className="cc-btn cc-btn--icon cc-sidenav__toggle" onClick={toggleMenu} aria-controls="sidenav" aria-label={toggleLabel} title={toggleLabel}><Icon name="chevron" /></button></div>
        <nav className="cc-nav" aria-label={menu.title}>
          {menu.groups.map(([group, items]) => <div className="cc-nav__group" key={group}>
            <span className="cc-nav__title">{group}</span>
            {items.map(x => <a key={x.label} href={x.href} title={wide && collapsed ? x.label : undefined}
              aria-current={(x.on ? onList && x.on((filters || {}) as Record<string, unknown>) : x.href.startsWith('#' + pathname)) ? 'page' : undefined}
              onClick={e => { if (plainClick(e)) { e.preventDefault(); setDrawer(false); openView(x.href); } }}><Icon name={x.icon} /><span className="cc-nav__label">{x.label}</span></a>)}
          </div>)}
        </nav>
      </aside>}
      {open && <div className="cc-sidenav-scrim" onClick={() => setDrawer(false)} />}
      <div className="cc-shell__main" inert={open}>
        <div className="cc-backdrop" aria-hidden="true" />
        <main className={`cc-view${section === 'overview' ? ' cc-view--dash' : ''}`}>{children}</main>
      </div>
    </div>
  </>;
}
