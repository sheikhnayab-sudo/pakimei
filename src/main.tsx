import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const PRELOAD_RELOAD_KEY = 'vite-preload-error-reloaded';

window.addEventListener('vite:preloadError', (event) => {
  try {
    if (window.sessionStorage.getItem(PRELOAD_RELOAD_KEY)) {
      return;
    }
    window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
    event.preventDefault();
    window.location.reload();
  } catch {
    // Do not preventDefault or reload when sessionStorage is unavailable
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
