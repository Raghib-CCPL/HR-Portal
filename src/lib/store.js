import {useState, useSyncExternalStore} from 'react';
import {notifs} from '../data/seed.js';

/* shortcut: the demo data is mutated in place and every change re-renders from the top; use real server state when there is an API */
let version = 0;
const subs = new Set();
export const bump = () => { version++; subs.forEach(f => f()); };
export const useData = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => version);

export const useHash = () => useSyncExternalStore(f => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash);
export function parseHash(hash) {
  const [path, qs] = decodeURIComponent(hash.replace(/^#\//, '')).split('?');
  const [view, arg] = path.split('/');
  return {view: view || 'overview', arg, query: qs ? new URLSearchParams(qs) : null};
}
export const go = h => { location.hash = h; };

/* demo controls (simulate the insurer, sign-in hint) are hidden; Alt+Shift+D, or #...?demo=1 once, shows or hides them */
let demo = (() => { try { return localStorage.getItem('hrp-demo') === '1'; } catch { return false; } })();
export const isDemo = () => demo;
export function setDemo(on) { demo = on; try { localStorage.setItem('hrp-demo', on ? '1' : '0'); } catch { /* private mode */ } bump(); }
export const useDemo = () => { useData(); return demo; };

/* list filters outlive their page, so coming back shows the same list */
export const saved = {};
export const ui = {nav: 0, modal: null, toast: null};
export function useFilters(key, init, override) {
  const [f, set] = useState(() => override ? {...init, ...override} : saved[key] || init);
  saved[key] = f;
  return [f, patch => set(old => ({...old, page: 0, ...patch}))];
}
/* open a list with these filters, even when it is the page already shown */
export function openList(key, value, hash) { saved[key] = value; ui.nav++; if (location.hash === hash) bump(); else go(hash); }

let toastTimer;
export function toast(msg) {
  ui.toast = msg; bump();
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = null; bump(); }, 3800);
}
export const openModal = (title, body, wide) => { ui.modal = {title, body, wide, id: Date.now()}; bump(); };
export const closeModal = () => { if (ui.modal) { ui.modal = null; bump(); } };
export const notify = (t, to) => { notifs.unshift({t, go: to, read: false}); bump(); };

export function csv(name, rows) {
  const text = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv'})); a.download = name + '.csv'; a.click();
  URL.revokeObjectURL(a.href);
  toast(`Downloaded ${name}.csv (${rows.length - 1} rows of dummy data). It opens in Excel.`);
}
export const pdf = n => toast(`Demo: "${n}" would download as a PDF.`);
