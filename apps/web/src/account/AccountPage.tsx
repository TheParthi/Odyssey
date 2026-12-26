import { Suspense, lazy, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@odyssey/ui';
import { explainPasswordChange } from './errors.js';
import { Field, Outcome, PasswordField, TOO_SHORT, read, tooShort, useAction } from './forms.js';
import { Picture } from './Picture.js';
import { HAS_SERVER } from './apiBase.js';
import { savingWords } from './savingWords.js';
import { useSession, type AccountUser } from './session.js';
import { useSyncStatus } from './sync/status.js';
import { useAdmin } from '../admin/adminApi.js';
import { SHARING_ON } from './config.js';
import '../app/page.css';
import './AccountPage.css';

/** `import.meta.env.DEV` written here, not only inside SHARING_ON, so a production build drops the sharing code from this file too. */
const SHARES = import.meta.env.DEV && SHARING_ON;

/** Only in a development build that switched sharing on (see SHARING_ON); not built for production. */
const ShareSetting = SHARES ? lazy(() => import('../share/Sharing.js').then((m) => ({ default: m.ShareSetting }))) : null;

/** `#/account`: how you sign in. Who you are is the profile's page; this one is email and password. */
export function AccountPage() {
  const session = useSession();
  return session.kind === 'in' ? <Account key={session.user.uid} user={session.user} /> : null;
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="pg acct">
      <div className="pg__inner">{children}</div>
    </div>
  );
}

/* ---------------- signed in ---------------- */

const PROVIDER: Readonly<Record<string, string>> = { password: 'Email and password', 'google.com': 'Google' };

const when = (text: string | null): string => {
  const d = new Date(text ?? Number.NaN);
  return Number.isNaN(d.getTime()) ? 'Not recorded' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

function Account({ user }: { user: AccountUser }) {
  const title = useRef<HTMLHeadingElement | null>(null);
  const leave = useAction();
  const role = useAdmin(user) === 'yes' ? 'Administrator' : 'Member';
  useEffect(() => title.current?.focus(), []);

  const signOut = () => {
    void leave.run(async (c) => {
      await c.signOut();
      return null;
    });
  };

  return (
    <Page>
      <header className="pg__head acct__head">
        <div className="acct__who">
          <Picture user={user} />
          <div className="acct__who-text">
            <h1 className="pg__title acct__title" tabIndex={-1} ref={title}>
              {user.name === '' ? 'Your account' : user.name}
            </h1>
            <p className="acct__email">{user.email}</p>
          </div>
          <div className="acct__leave">
            <Button variant="secondary" loading={leave.busy} onClick={signOut}>
              {leave.busy ? 'Signing out…' : 'Sign out'}
            </Button>
          </div>
        </div>
        <Outcome said={leave.said} />
      </header>

      <section className="pg__sec" aria-labelledby="acct-details">
        <h2 className="pg__h" id="acct-details">
          Details
        </h2>
        <div className="pg__body">
          <dl className="acct__facts">
            <Fact term="Email">
              {user.email}
              <span className="acct__status" data-ok={user.verified || undefined}>
                {user.verified ? 'Confirmed' : 'Not confirmed'}
              </span>
            </Fact>
            <Fact term="You sign in with">{user.providers.map((p) => PROVIDER[p] ?? p).join(', ')}</Fact>
            <Fact term="Account created">{when(user.created)}</Fact>
            <Fact term="Last sign-in">{when(user.lastSignIn)}</Fact>
            <Fact term="Role">{role}</Fact>
          </dl>
          <p className="pg__text">
            Your name, college and the rest are on{' '}
            <a className="pg__link" href="#/profile/edit">
              your profile
            </a>
            .
          </p>
        </div>
      </section>

      <section className="pg__sec" aria-labelledby="acct-email">
        <h2 className="pg__h" id="acct-email">
          Email
        </h2>
        <div className="pg__body">
          {user.providers.includes('password') ? (
            <EmailForm email={user.email} />
          ) : (
            <p className="pg__text">You sign in with Google, so your email is the one on your Google account.</p>
          )}
        </div>
      </section>

      <section className="pg__sec" aria-labelledby="acct-password">
        <h2 className="pg__h" id="acct-password">
          Password
        </h2>
        <div className="pg__body">
          {user.providers.includes('password') ? (
            <PasswordForm email={user.email} />
          ) : (
            <p className="pg__text">You sign in with Google, so there is no Odyssey password to change.</p>
          )}
        </div>
      </section>

      <section className="pg__sec" aria-labelledby="acct-share">
        <h2 className="pg__h" id="acct-share">
          Who sees your progress
        </h2>
        <div className="pg__body">
          {ShareSetting !== null ? (
            <Suspense fallback={null}>
              <ShareSetting uid={user.uid} />
            </Suspense>
          ) : HAS_SERVER ? (
            <p className="pg__text" data-acct="saved">
              You, and the person who runs Odyssey. Your progress, code and notes are saved on the Odyssey server so that they follow you to any browser. Other people using Odyssey cannot see them.
            </p>
          ) : (
            <p className="pg__text" data-acct="local-only">
              Only you. Your progress is kept in this browser, on this device, and is not sent anywhere: your account signs you in and holds nothing else. Sharing progress between devices is not available.
            </p>
          )}
        </div>
      </section>

      <section className="pg__sec" aria-labelledby="acct-work">
        <h2 className="pg__h" id="acct-work">
          Your work
        </h2>
        <div className="pg__body">
          {HAS_SERVER ? (
            <Saving />
          ) : (
            <p className="pg__text">
              <strong>Your code, notes and full history are not in this account.</strong> They are kept in this browser, on this device, and
              are never sent. Signing out leaves them where they are.
            </p>
          )}
          <p className="pg__text">
            To keep a copy,{' '}
            <a className="pg__link" href="#/progress">
              export your data on the Progress page
            </a>
            .
          </p>
        </div>
      </section>
    </Page>
  );
}

/** Whether their work is on the server right now, and what is keeping any of it here. */
function Saving() {
  const { ok, now, more } = savingWords(useSyncStatus());
  return (
    <>
      <div aria-live="polite">
        <p className="acct__status" data-ok={ok || undefined}>
          {now}
        </p>
        {more.map((text) => (
          <p className="pg__text" key={text}>
            {text}
          </p>
        ))}
      </div>
      <p className="pg__text">
        Progress, code, notes, drafts and your profile are saved as you go. Sign in on any browser and carry on where you stopped. Signing out saves
        what is left, then clears your work from this browser.
      </p>
    </>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="acct__fact">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function PasswordForm({ email }: { email: string }) {
  const { busy, said, run, setSaid } = useAction(explainPasswordChange);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const now = read(form, 'current-password');
    const next = read(form, 'new-password');
    if (next !== read(form, 'confirm-new-password')) {
      setSaid({ kind: 'fault', text: 'The two new passwords are not the same.' });
      form.querySelector<HTMLInputElement>('#confirm-new-password')?.focus();
      return;
    }
    if (tooShort(next)) {
      setSaid({ kind: 'fault', text: TOO_SHORT });
      form.querySelector<HTMLInputElement>('#new-password')?.focus();
      return;
    }
    void run(async (c) => {
      await c.changePassword(now, next);
      return 'Password changed.';
    }).then((ok) => {
      if (ok) form.reset();
    });
  };
  return (
    <form className="acct__form" onSubmit={submit}>
      {/* So that a password manager knows which account the new password belongs to. */}
      <input hidden type="email" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField id="current-password" label="Current password" isNew={false} />
      <PasswordField id="new-password" label="New password" isNew />
      <PasswordField id="confirm-new-password" label="Confirm new password" isNew hint={false} />
      <Outcome said={said} />
      <div className="acct__row">
        <Button type="submit" variant="secondary" loading={busy}>
          {busy ? 'Changing…' : 'Change password'}
        </Button>
      </div>
    </form>
  );
}

/** The new address takes over only once the link sent to it is opened, so a typing mistake locks nobody out. */
function EmailForm({ email }: { email: string }) {
  const { busy, said, run } = useAction(explainPasswordChange);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next = read(form, 'new-email').trim();
    void run(async (c) => {
      await c.changeEmail(read(form, 'email-password'), next);
      return `We sent a link to ${next}. Open it to finish, then sign in with the new email. Until then you sign in with ${email}.`;
    }).then((ok) => {
      if (ok) form.reset();
    });
  };
  return (
    <form className="acct__form" onSubmit={submit}>
      <input hidden type="email" name="username" autoComplete="username" value={email} readOnly />
      <Field id="new-email" label="New email" type="email" autoComplete="email" inputMode="email" required />
      <PasswordField id="email-password" label="Your password" isNew={false} />
      <Outcome said={said} />
      <div className="acct__row">
        <Button type="submit" variant="secondary" loading={busy}>
          {busy ? 'Sending…' : 'Change email'}
        </Button>
      </div>
    </form>
  );
}
