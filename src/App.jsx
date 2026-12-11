import {useEffect, useState} from 'react';
import Shell from './components/Shell.jsx';
import {ModalHost, Toast} from './components/ui.jsx';
import {TipHost, hideTip} from './components/charts.jsx';
import {useData, useHash, parseHash, ui, closeModal} from './lib/store.js';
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

  const signIn = () => { setSignedIn(true); if (!location.hash) location.hash = '#/overview'; };
  const signOut = () => { setSignedIn(false); history.replaceState(null, '', location.pathname); };
  return <>
    {signedIn
      ? <Shell section={section} onSignOut={signOut}><Page key={hash + ui.nav} view={view} arg={arg} query={query} /></Shell>
      : <Login onSignIn={signIn} />}
    <ModalHost /><TipHost /><Toast />
  </>;
}
