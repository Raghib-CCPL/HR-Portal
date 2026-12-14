/* Pages and their addresses (TanStack Router, hash history so links stay #/claims, #/claim/C-26-05120 ...). */
import {lazy, Suspense, useEffect, type ComponentType} from 'react';
import {createHashHistory, createRootRoute, createRoute, createRouter, Outlet, redirect, useLocation, useMatches, useParams, useSearch} from '@tanstack/react-router';
import Shell from './components/Shell';
import {ModalHost, Toast, PageGuard} from './components/ui';
import {TipHost, hideTip} from './components/charts';
import {useUi, closeModal, go, isDemo, setDemo, signIn, signOut, toast} from './lib/store';
import {setNavigate} from './lib/nav';
import Login from './pages/Login';
import Home from './pages/Home';

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
  /* the menu entry a page belongs to, for the highlighted tab and its side menu */
  interface StaticDataRouteOption { section?: string }
}

/* what every page gets: its id from the address (a claim number, an employee ID ...) and the query (?st=Paid ...) */
export type PageProps = {view: string, arg?: string, query: URLSearchParams | null};

/* grey placeholders while a page loads */
const PageLoading = () => <div className="page-loading" aria-busy="true" aria-label="Loading the page"><span /><span /><span /><span /><i /></div>;

function Root() {
  const signedIn = useUi(s => s.signedIn), nav = useUi(s => s.nav);
  const {href, search} = useLocation();
  const section = useMatches({select: ms => ms[ms.length - 1]?.staticData.section}) || 'overview';

  useEffect(() => { closeModal(); hideTip(); scrollTo(0, 0); }, [href]);
  /* plain links go through the router too, so a half-filled form can hold the page (the router can only undo steps it made itself) */
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#/"]');
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); go(a.getAttribute('href')!);
    };
    document.addEventListener('click', click); return () => document.removeEventListener('click', click);
  }, []);
  // the hidden demo switch: Alt+Shift+D, or ?demo=1 / ?demo=0 in the address once
  useEffect(() => { const d = (search as Record<string, string>).demo; if ((d === '1' || d === '0') && (d === '1') !== isDemo()) setDemo(d === '1'); }, [search]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.altKey && e.shiftKey && e.code === 'KeyD') { e.preventDefault(); setDemo(!isDemo()); toast(isDemo() ? 'Demo controls shown' : 'Demo controls hidden'); } };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);

  return <>
    {signedIn
      ? <Shell section={section} onSignOut={signOut}><PageGuard key={href + nav}><Suspense fallback={<PageLoading />}><Outlet /></Suspense></PageGuard></Shell>
      : <Login onSignIn={signIn} />}
    <ModalHost /><TipHost /><Toast />
  </>;
}

const rootRoute = createRootRoute({component: Root});

/* a page, given its view name and the address part that is its id */
const page = (view: string, Comp: ComponentType<PageProps>, param?: string) => function RoutePage() {
  const params = useParams({strict: false}) as Record<string, string | undefined>;
  const search = useSearch({strict: false}) as Record<string, string>;
  const entries = Object.entries(search).filter(([, v]) => v != null && v !== '');
  /* a page reads its query once, so a new query starts it afresh */
  return <Comp key={JSON.stringify(entries)} view={view} arg={param ? params[param] : undefined} query={entries.length ? new URLSearchParams(entries) : null} />;
};
const route = (path: string, section: string, Comp: ComponentType<PageProps>, param?: string) =>
  createRoute({getParentRoute: () => rootRoute, path, staticData: {section}, component: page(path.split('/')[1], Comp, param)});

/* Home and sign-in load first; every other page loads when it is first opened */
const lazyPage = (load: () => Promise<{default: ComponentType<PageProps>}>) => lazy(load);
const Claims = lazyPage(() => import('./pages/Claims')), ClaimDetail = lazyPage(() => import('./pages/ClaimDetail'));
const Employees = lazyPage(() => import('./pages/Employees')), Profile = lazyPage(() => import('./pages/Profile'));
const Policy = lazyPage(() => import('./pages/Policy')), Requests = lazyPage(() => import('./pages/Requests'));
const Endorsement = lazyPage(() => import('./pages/Endorsement')), Revision = lazyPage(() => import('./pages/Revision'));
const Wellbeing = lazyPage(() => import('./pages/Wellbeing')), Downloads = lazyPage(() => import('./pages/Downloads'));
const NewEndorsement = lazyPage(() => import('./pages/NewEndorsement')), NewRevision = lazyPage(() => import('./pages/NewRevision'));
const Reports = lazyPage(() => import('./pages/Reports'));

const routeTree = rootRoute.addChildren([
  createRoute({getParentRoute: () => rootRoute, path: '/', beforeLoad: () => { throw redirect({to: '/overview'}); }}),
  route('/overview', 'overview', Home),
  route('/reports', 'reports', Reports),
  route('/claims', 'claims', Claims),
  route('/claim/$no', 'claims', ClaimDetail, 'no'),
  route('/insured', 'insured', Employees),
  route('/person/$id', 'insured', Profile, 'id'),
  route('/member/$code', 'insured', Profile, 'code'),
  route('/policy', 'policy', Policy),
  route('/requests', 'requests', Requests),
  route('/endorsement/$id', 'requests', Endorsement, 'id'),
  route('/benefit/$id', 'requests', Revision, 'id'),
  route('/new-endorsement', 'requests', NewEndorsement),
  route('/new-revision', 'requests', NewRevision),
  route('/wellbeing', 'wellbeing', Wellbeing),
  route('/downloads', 'downloads', Downloads),
  /* any other address shows Home */
  createRoute({getParentRoute: () => rootRoute, path: '$', beforeLoad: () => { throw redirect({to: '/overview'}); }}),
]);

/* query values stay plain text (the default would read "001" as a number) */
const parseSearch = (s: string) => Object.fromEntries(new URLSearchParams(s.replace(/^\?/, '')));
const stringifySearch = (o: Record<string, unknown>) => { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString(); return p ? '?' + p : ''; };

export const router = createRouter({routeTree, history: createHashHistory(), parseSearch, stringifySearch, defaultPreload: false});
setNavigate(href => { void router.navigate({href}); });
