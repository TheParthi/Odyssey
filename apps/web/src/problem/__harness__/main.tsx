/** HARNESS ONLY. Scratch entry for visual checks: ?theme=dark&state=empty|accepted|wrong|gate */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../app/fonts.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@odyssey/ui/base.css';
import './harness.css';
import { DemoPage } from './DemoPage.js';

const q = new URLSearchParams(location.search);
document.documentElement.dataset.theme = q.get('theme') === 'dark' ? 'dark' : 'light';
const state = q.get('state');
const host = document.getElementById('root');
if (host === null) throw new Error('no #root');
createRoot(host).render(
  <StrictMode>
    <DemoPage initialSummary={state === 'accepted' ? { verdict: 'accepted', passed: 5, total: 5, time: 9 } : state === 'wrong' ? { verdict: 'wrong', passed: 3, total: 5, time: 11 } : null} />
  </StrictMode>,
);
