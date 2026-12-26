import type { ReactNode } from 'react';
import { HAS_SERVER } from '../account/apiBase.js';
import { ACCOUNTS_ON } from '../account/config.js';
import './page.css';

/**
 * What using the site allows, what it keeps, and what it does not promise. docs/RELEASE.md §6 asks for
 * this page before Odyssey is opened to other people; docs/PRIVACY.md is the long form.
 */
export function Terms() {
  return (
    <div className="pg">
      <div className="pg__inner">
        <header className="pg__head">
          <p className="pg__mark">
            <span>Terms and privacy</span>
            <span>16 December 2026</span>
          </p>
          <h1 className="pg__title">Terms and privacy</h1>
          <p className="pg__lede">What you may do here, what Odyssey keeps about you, and what it does not promise.</p>
        </header>

        <Part id="use" title="Using Odyssey">
          <p className="pg__text">Odyssey is free. There is nothing to buy, no advertising, and no tracking.</p>
          <p className="pg__text">
            Use it to learn and to practise for interviews. What you write here is <strong>yours</strong>, and you may use it anywhere.
          </p>
          <p className="pg__text">
            The lessons, problems, pictures and code of the site itself are © 2026 Parthiban Gunasekaran, all rights reserved. Please do not copy them to another site or sell them. Other people’s
            software and sources keep their own licences: see the{' '}
            <a className="pg__link" href="#/credits">
              Credits
            </a>
            .
          </p>
          {ACCOUNTS_ON && <p className="pg__text">Use your own email, keep your password to yourself, and do not try to open other people’s accounts. An account used to harm others can be switched off.</p>}
        </Part>

        <Part id="keeps" title="What is kept">
          {HAS_SERVER ? (
          <p className="pg__text">
            <strong>On the Odyssey server:</strong> your progress, code, notes and drafts, your profile (college, year, mobile number and the rest), and your name and email. It is a computer rented from Amazon Web Services in Sydney.
            The person who runs Odyssey can see all of it, and nobody else using Odyssey can. When you replace or remove something, up to five earlier copies of it are kept, so that a mistake can be undone.
            Backups are kept for up to 37 days. “Delete everything stored”, on the Progress page, removes your saved work and its earlier copies at once, and the backups run out by themselves.
          </p>
          ) : (
          <p className="pg__text">
            <strong>In this browser only:</strong> your code, notes and drafts{ACCOUNTS_ON && ', and your college, year and mobile number'}. They are never sent to us. Clearing your browser’s data deletes them, and nobody can
            bring them back, so export a copy from the Progress page now and then.
          </p>
          )}
          {ACCOUNTS_ON && (
            <>
              <p className="pg__text">
                <strong>With Google’s Firebase:</strong> your name, your email, how you sign in, and when you last did. Your password goes to Firebase when you sign in; nobody who runs Odyssey can read it.
              </p>
              {!HAS_SERVER && <p className="pg__text">
                <strong>Only if you say yes:</strong> a summary of your progress, seen by you and the person who runs Odyssey. It holds the days you practised, the problems you solved, your last 12 tries, and the last page you
                opened. You can stop on the Account page, and the summary is deleted.
              </p>}
            </>
          )}
          <p className="pg__text">Like any website, the computer that serves these pages sees your internet address when you open them.</p>
        </Part>

        <Part id="promise" title="What is not promised">
          <p className="pg__text">
            The answers are checked by running them, but <strong>no teacher has reviewed the lessons yet</strong>. If something looks wrong, it may be.
          </p>
          <p className="pg__text">
            Odyssey is tested in Chrome’s engine, at laptop, tablet and phone sizes. It has not been tested in Firefox or Safari, and older phones may be slow.
          </p>
          <p className="pg__text">It is offered as it is. It may change, be unavailable, or stop, and it cannot promise you a job or a result.</p>
        </Part>

        <Part id="contact" title="Contact">
          <p className="pg__text">
            Write to{' '}
            <a className="pg__link" href="mailto:odysseyparthi@gmail.com">
              odysseyparthi@gmail.com
            </a>{' '}
            to report a mistake{ACCOUNTS_ON && ', to ask what is kept about you, or to have your account deleted. Write from the email you signed up with, so that nobody else can ask for it'}.
          </p>
        </Part>
      </div>
    </div>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="pg__sec" aria-labelledby={`terms-${id}`}>
      <h2 className="pg__h" id={`terms-${id}`}>
        {title}
      </h2>
      <div className="pg__body">{children}</div>
    </section>
  );
}
