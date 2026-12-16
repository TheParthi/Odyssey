import type { ReactNode } from 'react';
import { Credits } from '../app/Credits.js';
import { Logo } from '../app/Logo.js';
import { Terms } from '../app/Terms.js';
import './PublicCredits.css';

/** The credits and the terms, for somebody who is not signed in: neither is behind a door. */
export const PublicCredits = ({ anchor }: { anchor: string | null }) => (
  <Public>
    <Credits anchor={anchor} />
  </Public>
);
export const PublicTerms = () => (
  <Public>
    <Terms />
  </Public>
);

function Public({ children }: { children: ReactNode }) {
  return (
    <div className="pub">
      <header className="pub__top">
        <a className="pub__brand" href="#/">
          <Logo size={36} />
          Odyssey
        </a>
        <a className="pg__link" href="#/account">
          Sign in
        </a>
      </header>
      <main id="workspace" className="pub__main">
        {children}
      </main>
    </div>
  );
}
