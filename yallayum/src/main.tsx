import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { installCurves } from './app/motion';
import './app/styles.css';

installCurves();
createRoot(document.getElementById('app')!).render(<App />);
