import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/components.css';
import './styles/portal.css';
import './styles/colour-plan.css';
import './styles/lists.css';

createRoot(document.getElementById('root')).render(<App />);
