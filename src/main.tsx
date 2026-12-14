import {createRoot} from 'react-dom/client';
import App from './App';
import {prefetchAll} from './api/queries';
import './styles/tailwind.css';
import './styles/tokens.css';
import './styles/components.css';
import './styles/portal.css';
import './styles/colour-plan.css';
import './styles/shell.css';
import './styles/erp.css';

/* the demo API answers at once; fetching everything first means no page waits on its first visit */
void prefetchAll().then(() => createRoot(document.getElementById('root')!).render(<App />));
