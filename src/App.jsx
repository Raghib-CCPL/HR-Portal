import {useEffect, useState} from 'react';
import Shell from './components/Shell.jsx';
import {ModalHost, Toast, PageGuard} from './components/ui.jsx';
import {TipHost, hideTip} from './components/charts.jsx';
import {useData, useHash, parseHash, ui, closeModal, isDemo, setDemo, toast} from './lib/store.js';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Claims from './pages/Claims.jsx';
import ClaimDetail from './pages/ClaimDetail.jsx';
import Employees from './pages/Employees.jsx';
import Profile from './pages/Profile.jsx';
import Policy from './pages/Policy.jsx';
import Requests from './pages/Requests.jsx';
import Endorsement from './pages/Endorsement.jsx';
import Revision from './pages/Revision.jsx';
import Wellbeing from './pages/Wellbeing.jsx';
import Downloads from './pages/Downloads.jsx';
import Reports from './pages/Reports.jsx';

/* hash view -> [page, the menu entry it belongs to] */
const ROUTES = {
  overview: [Home, 'overview'], claims: [Claims, 'claims'], claim: [ClaimDetail, 'claims'],
  insured: [Employees, 'insured'], person: [Profile, 'insured'], member: [Profile, 'insured'],
  policy: [Policy, 'policy'], requests: [Requests, 'requests'], endorsement: [Endorsement, 'requests'], benefit: [Revision, 'requests'],
  wellbeing: [Wellbeing, 'wellbeing'], downloads: [Downloads, 'downloads'], reports: [Reports, 'reports'],
};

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
      ? <Shell section={section} onSignOut={signOut}><PageGuard key={hash + ui.nav}><Page view={view} arg={arg} query={query} /></PageGuard></Shell>
      : <Login onSignIn={signIn} />}
    <ModalHost /><TipHost /><Toast />
  </>;
}
