import {lazy, Suspense, useEffect, useState} from 'react';
import Shell from './components/Shell.jsx';
import {ModalHost, Toast, PageGuard} from './components/ui.jsx';
import {TipHost, hideTip} from './components/charts.jsx';
import {useData, useHash, parseHash, ui, closeModal, isDemo, setDemo, toast} from './lib/store.js';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
/* Home and sign-in load first; every other page loads when it is first opened */
const Claims = lazy(() => import('./pages/Claims.jsx'));
const ClaimDetail = lazy(() => import('./pages/ClaimDetail.jsx'));
const Employees = lazy(() => import('./pages/Employees.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Policy = lazy(() => import('./pages/Policy.jsx'));
const Requests = lazy(() => import('./pages/Requests.jsx'));
const Endorsement = lazy(() => import('./pages/Endorsement.jsx'));
const Revision = lazy(() => import('./pages/Revision.jsx'));
const Wellbeing = lazy(() => import('./pages/Wellbeing.jsx'));
const Downloads = lazy(() => import('./pages/Downloads.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));

/* hash view -> [page, the menu entry it belongs to] */
const ROUTES = {
  overview: [Home, 'overview'], claims: [Claims, 'claims'], claim: [ClaimDetail, 'claims'],
  insured: [Employees, 'insured'], person: [Profile, 'insured'], member: [Profile, 'insured'],
  policy: [Policy, 'policy'], requests: [Requests, 'requests'], endorsement: [Endorsement, 'requests'], benefit: [Revision, 'requests'],
  wellbeing: [Wellbeing, 'wellbeing'], downloads: [Downloads, 'downloads'], reports: [Reports, 'reports'],
};

/* grey placeholders while a page loads */
const PageLoading = () => <div className="page-loading" aria-busy="true" aria-label="Loading the page"><span /><span /><span /><span /><i /></div>;

export default function App() {
  useData();
  const hash = useHash();
  const [signedIn, setSignedIn] = useState(false);
  const {view, arg, query} = parseHash(hash);
  const [Page, section] = ROUTES[view] || ROUTES.overview;

  useEffect(() => { closeModal(); hideTip(); scrollTo(0, 0); }, [hash]);
  // the hidden demo switch: Alt+Shift+D, or ?demo=1 / ?demo=0 in the address once
  useEffect(() => { const m = hash.match(/[?&]demo=([01])/); if (m && (m[1] === '1') !== isDemo()) setDemo(m[1] === '1'); }, [hash]);
  useEffect(() => {
    const key = e => { if (e.altKey && e.shiftKey && e.code === 'KeyD') { e.preventDefault(); setDemo(!isDemo()); toast(isDemo() ? 'Demo controls shown' : 'Demo controls hidden'); } };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);

  const signIn = () => { setSignedIn(true); if (!location.hash) location.hash = '#/overview'; };
  const signOut = () => { setSignedIn(false); history.replaceState(null, '', location.pathname); };
  return <>
    {signedIn
      ? <Shell section={section} onSignOut={signOut}><PageGuard key={hash + ui.nav}><Suspense fallback={<PageLoading />}><Page view={view} arg={arg} query={query} /></Suspense></PageGuard></Shell>
      : <Login onSignIn={signIn} />}
    <ModalHost /><TipHost /><Toast />
  </>;
}
