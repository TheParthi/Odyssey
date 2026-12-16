import { Button } from '@odyssey/ui';
import { useEffect, useState, type FormEvent } from 'react';
import { Door } from './Entry.js';
import { explain } from './errors.js';
import { Outcome, PasswordField, TOO_SHORT, read, tooShort, useAction } from './forms.js';
import type { EmailLink } from './link.js';
import { loadClient } from './session.js';

/**
 * Where the links in the account emails land, in place of the sign-in service's own plain page.
 * The site's address has to be set as the action URL in the Firebase console (docs/FIREBASE-SETUP.md).
 */
type State = { readonly kind: 'working' } | { readonly kind: 'bad'; readonly text: string } | { readonly kind: 'done'; readonly email: string };

/** A code works once, and React runs effects twice in development: each code is sent one time only. */
const sent = new Map<string, Promise<string>>();
function openOnce(link: EmailLink): Promise<string> {
  let p = sent.get(link.code);
  if (p === undefined) {
    p = loadClient()
      .catch(() => {
        throw Object.assign(new Error('The sign-in code did not load.'), { code: 'auth/network-request-failed' });
      })
      .then((c) => c.openLink(link));
    // A lost connection may be tried again; the code was not used.
    p.catch(() => sent.delete(link.code));
    sent.set(link.code, p);
  }
  return p;
}

const WORKING: Readonly<Record<EmailLink['mode'], string>> = {
  verifyEmail: 'Confirming your email',
  verifyAndChangeEmail: 'Changing your email',
  recoverEmail: 'Restoring your email',
  resetPassword: 'Checking your link',
};

export function LinkPage({ link, onLeave }: { link: EmailLink; onLeave: (to: string) => void }) {
  const [state, setState] = useState<State>({ kind: 'working' });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let here = true;
    openOnce(link).then(
      (email) => here && setState({ kind: 'done', email }),
      (err: unknown) => here && setState({ kind: 'bad', text: explain(err) }),
    );
    return () => {
      here = false;
    };
  }, [link, tries]);

  if (state.kind === 'working') return <Door key="working" title={WORKING[link.mode]} lede="This takes a moment." children={null} />;
  if (state.kind === 'bad') {
    return (
      <Door key="bad" title="This link did not work" lede={state.text}>
        <div className="acct__row">
          <Button
            variant="primary"
            onClick={() => {
              setState({ kind: 'working' });
              setTries((n) => n + 1);
            }}
          >
            Try again
          </Button>
          <Button variant="secondary" onClick={() => onLeave(link.mode === 'resetPassword' ? '#/account/reset' : '#/')}>
            {link.mode === 'resetPassword' ? 'Get a new link' : 'Go to Odyssey'}
          </Button>
        </div>
      </Door>
    );
  }
  if (link.mode === 'resetPassword') return <NewPassword code={link.code} email={state.email} onLeave={onLeave} />;
  const email = <strong>{state.email}</strong>;
  return link.mode === 'verifyEmail' ? (
    <Door key="done" title="Your email is confirmed" lede={<>{email} is yours. Every problem is open to you now.</>}>
      <Go onClick={() => onLeave('#/')}>Open Odyssey</Go>
    </Door>
  ) : link.mode === 'verifyAndChangeEmail' ? (
    <Door key="done" title="Your email is changed" lede={<>From now on, sign in with {email}. Your password is the same.</>}>
      <Go onClick={() => onLeave('#/account')}>Sign in</Go>
    </Door>
  ) : (
    <Door key="done" title="Your email is back" lede={<>Your account uses {email} again. If you did not ask for the change, choose a new password now.</>}>
      <Go onClick={() => onLeave('#/account/reset')}>Choose a new password</Go>
    </Door>
  );
}

function Go({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <div className="acct__row">
      <Button variant="primary" onClick={onClick}>
        {children}
      </Button>
    </div>
  );
}

function NewPassword({ code, email, onLeave }: { code: string; email: string; onLeave: (to: string) => void }) {
  const { busy, said, run, setSaid } = useAction();
  const [done, setDone] = useState(false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next = read(form, 'new-password');
    const bad = tooShort(next)
      ? { id: 'new-password', text: TOO_SHORT }
      : next !== read(form, 'confirm-new-password')
        ? { id: 'confirm-new-password', text: 'The two passwords are not the same.' }
        : null;
    if (bad !== null) {
      setSaid({ kind: 'fault', text: bad.text });
      form.querySelector<HTMLElement>(`#${bad.id}`)?.focus();
      return;
    }
    void run(async (c) => {
      await c.finishReset(code, next);
      return null;
    }).then(setDone);
  };
  if (done) {
    return (
      <Door key="changed" title="Your password is changed" lede={<>Sign in to <strong>{email}</strong> with the new one.</>}>
        <Go onClick={() => onLeave('#/account')}>Sign in</Go>
      </Door>
    );
  }
  return (
    <Door key="new" title="Choose a new password" lede={<>For <strong>{email}</strong>.</>}>
      <form className="acct__form door__form" onSubmit={submit} noValidate>
        <input hidden type="email" name="username" autoComplete="username" value={email} readOnly />
        <PasswordField id="new-password" label="New password" isNew />
        <PasswordField id="confirm-new-password" label="Confirm new password" isNew hint={false} />
        <Outcome said={said} />
        <div className="acct__send">
          <Button type="submit" variant="primary" loading={busy}>
            {busy ? 'Saving…' : 'Save the new password'}
          </Button>
        </div>
      </form>
    </Door>
  );
}
