import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/fonts.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@odyssey/ui/base.css';
import './app/app.css';
import { AppBoundary } from './app/AppBoundary.js';
import { App } from './App.js';
import { startCloud } from './account/cloud.js';

const host = document.getElementById('root');
if (host === null) throw new Error('index.html is missing #root');
createRoot(host).render(
  <StrictMode>
    <AppBoundary>
      <App />
    </AppBoundary>
  </StrictMode>,
);
// Tells index.html's watchdog that the application exists, so it stops waiting to show the boot
// fallback. Set after render() on purpose: React has produced the first tree by this line.
document.documentElement.dataset.booted = 'yes';
startCloud();
