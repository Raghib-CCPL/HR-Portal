/* App state that is not server data, in one Zustand store: sign-in, theme, menu, dialog, toast, demo switch, saved list filters. */
import {useLayoutEffect, useState, type ReactNode} from 'react';
import {create} from 'zustand';
import {navigate} from './nav';

type Modal = {title: ReactNode, body: ReactNode, wide?: boolean, id: number};
type Theme = 'light' | 'dark';
type UiState = {
  signedIn: boolean, theme: Theme, navCollapsed: boolean, demo: boolean,
  modal: Modal | null, toast: string | null,
  nav: number, /* bumped when a list is reopened with new filters, so the page starts fresh */
  filters: Record<string, object>, /* list filters outlive their page, so coming back shows the same list */
};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const remember = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: the choice lasts this visit */ } };
const root = document.documentElement;

export const useUi = create<UiState>(() => ({
  signedIn: false,
  theme: root.dataset.theme === 'dark' ? 'dark' : 'light', /* set before first paint by index.html */
  navCollapsed: root.classList.contains('nav-collapsed'),
  demo: read('hrp-demo') === '1',
  modal: null, toast: null, nav: 0, filters: {},
}));

export const signIn = () => { useUi.setState({signedIn: true}); if (!location.hash || location.hash === '#/') navigate('/overview'); };
export const signOut = () => { useUi.setState({signedIn: false, modal: null}); navigate('/overview'); };

export function setTheme(t: Theme) { root.dataset.theme = t; remember('hrp-theme', t); useUi.setState({theme: t}); }
export function setNavCollapsed(on: boolean) { root.classList.toggle('nav-collapsed', on); remember('hrp-nav', on ? 'collapsed' : 'open'); useUi.setState({navCollapsed: on}); }

/* demo controls (simulate the insurer, sign-in hint) are hidden; Alt+Shift+D, or #...?demo=1 once, shows or hides them */
export const isDemo = () => useUi.getState().demo;
export function setDemo(on: boolean) { remember('hrp-demo', on ? '1' : '0'); useUi.setState({demo: on}); }
export const useDemo = () => useUi(s => s.demo);

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string) {
  useUi.setState({toast: msg});
  clearTimeout(toastTimer); toastTimer = setTimeout(() => useUi.setState({toast: null}), 3800);
}
export const openModal = (title: ReactNode, body: ReactNode, wide?: boolean) => useUi.setState({modal: {title, body, wide, id: Date.now()}});
export const closeModal = () => { if (useUi.getState().modal) useUi.setState({modal: null}); };

export const go = (hash: string) => navigate(hash.replace(/^#/, ''));

export const savedFilters = <T extends object>(key: string) => useUi.getState().filters[key] as T | undefined;
export function useFilters<T extends object>(key: string, init: T, override?: Partial<T> | null | false) {
  const [f, set] = useState<T>(() => override ? {...init, ...override} : savedFilters<T>(key) || init);
  /* kept in the store, so the section menu can mark the view that is open */
  useLayoutEffect(() => useUi.setState(s => ({filters: {...s.filters, [key]: f}})), [key, f]);
  return [f, (patch: Partial<T>) => set(old => ({...old, page: 0, ...patch}))] as const;
}
/* open a view from the section menu; when its address is already open, start the page afresh with that view's filters */
export function openView(href: string) {
  if (decodeURIComponent(location.hash.replace(/\+/g, ' ')) === href) useUi.setState(s => ({nav: s.nav + 1}));
  else go(href);
}
/* the two request forms, each on its own page */
const query = (o: Record<string, string | undefined>) => { const q = new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => !!e[1])).toString(); return q ? '?' + q : ''; };
export const newEndorsement = (o: {type?: string, emp?: string, mode?: string} = {}) => go('#/new-endorsement' + query(o));
export const newRevision = (claim?: string) => go('#/new-revision' + query({claim}));
/* open a list with these filters, even when it is the page already shown */
export function openList(key: string, value: object, hash: string) {
  useUi.setState(s => ({filters: {...s.filters, [key]: value}, nav: s.nav + 1}));
  go(hash);
}

export function csv(name: string, rows: (string | number | null | undefined)[][]) {
  const text = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv'})); a.download = name + '.csv'; a.click();
  URL.revokeObjectURL(a.href);
  toast(`Downloaded ${name}.csv (${rows.length - 1} rows of dummy data). It opens in Excel.`);
}
export const pdf = (n: string) => toast(`Demo: "${n}" would download as a PDF.`);
