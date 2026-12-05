import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/fonts.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@odyssey/ui/base.css';
import './app/app.css';
import { App } from './App.js';

const host = document.getElementById('root');
if (host === null) throw new Error('index.html is missing #root');
createRoot(host).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
