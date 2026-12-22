import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/sora/latin-500.css';
import '@fontsource/sora/latin-600.css';
import '@fontsource/sora/latin-700.css';
import '@fontsource/sora/latin-800.css';
import App from './App';
import './index.css';
import { useTv } from './store/tv';
import { useInstall } from './store/install';
import { registerServiceWorker } from './lib/sw';

// Reads Greendale TV downloads and viewing progress from this device.
void useTv.getState().init();
useInstall.getState().init();
registerServiceWorker();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// Let the boot animation play for a beat, then fade it out over the app.
const boot = document.getElementById('boot');
if (boot) {
  window.setTimeout(() => {
    boot.dataset.out = 'true';
    window.setTimeout(() => boot.remove(), 600);
  }, 420);
}
