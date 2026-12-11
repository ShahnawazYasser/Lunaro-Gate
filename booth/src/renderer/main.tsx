import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

// Intentionally not wrapped in <StrictMode>: the session machine fires real
// side effects (claim code, start DSLRBooth) that must never run twice.
createRoot(container).render(<App />);
