import {useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode} from 'react';
import Icon from './Icon';
import {Avatar, TitleSlot} from './ui';
import mark from '../../assets/crescentcare-mark.png';
import {useNotifications, useReadNotifications} from '../api/queries';
import {toast, openList, savedFilters, go, useUi, setTheme, setNavCollapsed} from '../lib/store';

const NAV: [string, [string, string, string][]][] = [
  ['', [['overview', 'Home', 'home'], ['reports', 'Reports', 'chart']]],
  ['People', [['insured', 'Employees', 'users'], ['requests', 'Requests', 'swap']]],
  ['Benefits', [['claims', 'Claims', 'claim'], ['policy', 'Policy and benefits', 'shield'], ['wellbeing', 'Wellbeing', 'heart']]],
  ['Resources', [['downloads', 'Downloads', 'download']]],
];

const wideQuery = matchMedia('(min-width: 1024px)');
const useWide = () => useSyncExternalStore((f: () => void) => { wideQuery.addEventListener('change', f); return () => wideQuery.removeEventListener('change', f); }, () => wideQuery.matches);
const closePopover = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest<HTMLElement>('[popover]')!.hidePopover();

/* the blue pill behind the current page: measured from the current link, so it slides to the next page */
function useNavPill(section: string, collapsed: boolean) {
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = nav.current; if (!box) return;
    const pill = box.querySelector<HTMLElement>('.cc-nav__pill')!;
    const place = () => {
      const a = box.querySelector('a[aria-current="page"]');
      if (!a) { pill.style.opacity = '0'; return; }
      const b = box.getBoundingClientRect(), r = a.getBoundingClientRect();
      pill.style.opacity = '1'; pill.style.width = r.width + 'px'; pill.style.height = r.height + 'px';
      pill.style.transform = `translate(${r.left - b.left}px, ${r.top - b.top + box.scrollTop}px)`;
    };
    place();
    const ro = new ResizeObserver(place); ro.observe(box);
    return () => ro.disconnect();
  }, [section, collapsed]);
  return nav;
}

export default function Shell({section, onSignOut, children}: {section: string, onSignOut: () => void, children: ReactNode}) {
  const wide = useWide();
  const [drawer, setDrawer] = useState(false), [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const collapsed = useUi(s => s.navCollapsed), dark = useUi(s => s.theme === 'dark');
  const notifs = useNotifications(), read = useReadNotifications();
  const unread = notifs.filter(n => !n.read).length;
  const open = drawer && !wide;

  useEffect(() => setDrawer(false), [section, wide]);
  const navRef = useNavPill(section, collapsed);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [open]);

  const toggleNav = () => {
    if (!wide) { setDrawer(false); return; }
    setNavCollapsed(!collapsed);
  };
  const toggleTheme = () => setTheme(dark ? 'light' : 'dark');
  const tip = (label: string) => wide && collapsed ? label : undefined;

  return <>
    <button type="button" className="skip-link" onClick={() => { const h = document.querySelector<HTMLElement>('.cc-shell__main h1'); if (h) { h.tabIndex = -1; h.focus(); } }}>Skip to content</button>
    <div className="cc-shell">
      <aside className={`cc-sidenav${open ? ' is-open' : ''}`} id="sidenav" inert={!wide && !drawer}>
        <div className="cc-sidenav__top">
          <a className="cc-brand cc-sidenav__brand" href="#/overview" title={tip('Home')}><img className="cc-brand__mark" src={mark} alt="" width="38" height="38" /><div><b>CrescentCare</b><span>HR portal</span></div></a>
          <button type="button" className="cc-btn cc-btn--icon cc-sidenav__toggle" onClick={toggleNav} aria-controls="sidenav" aria-label={wide ? (collapsed ? 'Expand the menu' : 'Collapse the menu') : 'Close the menu'}><Icon name="collapse" /></button>
        </div>
        <nav className="cc-nav" aria-label="Main" ref={navRef}>
          <span className="cc-nav__pill" aria-hidden="true" />
          {NAV.map(([group, links]) => <div className="cc-nav__group" key={group}>
            {group && <span className="cc-nav__title">{group}</span>}
            {links.map(([v, label, icon]) => <a key={v} href={'#/' + v} aria-current={section === v ? 'page' : undefined} title={tip(label)}
              onClick={e => { setDrawer(false); const sc = savedFilters('claims'); if (v === 'claims' && sc) { e.preventDefault(); openList('claims', {...sc, dx: '', who: '', page: 0}, '#/claims'); } }}><Icon name={icon} /><span className="cc-nav__label">{label}</span></a>)}
          </div>)}
        </nav>
        <div className="org"><Avatar name="Acme Textiles" /><span className="cc-nav__label"><b>Acme Textiles Ltd</b><span>Policy year 2026–27</span></span></div>
      </aside>
      {open && <div className="cc-sidenav-scrim" onClick={() => setDrawer(false)} />}

      <div className="cc-shell__main" inert={open}>
        <header className="cc-header">
          <button type="button" className="cc-btn cc-btn--icon cc-header__menu" onClick={() => setDrawer(true)} aria-controls="sidenav" aria-expanded={open} aria-label="Open the menu"><Icon name="menu" /></button>
          <div className="cc-header__title" ref={setSlot} />
          <button type="button" className="cc-btn cc-btn--icon" popoverTarget="notifMenu" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}><Icon name="bell" />{unread > 0 && <span className="cc-badge">{unread}</span>}</button>
          <div className="menu" id="notifMenu" popover="auto">
            <div className="cc-row menu__head"><h4>Notifications</h4><button type="button" className="cc-btn cc-btn--ghost cc-btn--sm" onClick={() => { read.mutate('all'); toast('All notifications marked as read.'); }}>Mark all as read</button></div>
            {notifs.map((n, i) => <button type="button" key={i} className={`item${n.read ? ' read' : ''}`} onClick={e => { closePopover(e); read.mutate(i); go(n.c ? '#/claim/' + n.c : n.go || '#/overview'); }}><span className="dot" /><span>{n.t}</span></button>)}
          </div>
          <button type="button" className="cc-userchip" popoverTarget="userMenu"><Avatar name="Sara Malik" /><span className="hide-sm"><b>Sara Malik</b><span>HR department</span></span></button>
          <div className="menu" id="userMenu" popover="auto">
            <div className="menu__who"><b>Sara Malik</b><div className="cc-sub">hr@acmetextiles.example</div></div>
            <button type="button" className="item menu__theme" role="switch" aria-checked={dark} onClick={toggleTheme}><Icon name="moon" /><span>Dark mode</span><span className="cc-switch" aria-hidden="true" /></button>
            <button type="button" className="item menu__out" onClick={onSignOut}><Icon name="logout" />Sign out</button>
          </div>
        </header>
        <main className="cc-view"><TitleSlot.Provider value={slot}>{children}</TitleSlot.Provider></main>
      </div>
    </div>
  </>;
}
