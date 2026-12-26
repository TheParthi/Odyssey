import { Button } from '@odyssey/ui';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { PhoneField, StudyFields } from '../profile/BasicFields.js';
import { EMPTY, readBasics, saveProfile, useProfile } from '../profile/model.js';
import { askAdmin } from '../admin/adminApi.js';
import { Logo } from '../app/Logo.js';
import { Stage } from '../landing/Stage.js';
import { Field, Outcome, PasswordField, TOO_SHORT, read, tooShort, useAction } from './forms.js';
import { HAS_SERVER } from './apiBase.js';
import { acceptWork, refuseWork } from './cloud.js';
import { loadClient, type AccountUser } from './session.js';
import './AccountPage.css';
import './Entry.css';

/**
 * The door: signing in, creating an account, resetting a password, confirming the email, and the few
 * questions somebody who came in with Google has not answered yet. One frame for all of them.
 */
export type View = 'sign-in' | 'register' | 'reset';

export function Door({ title, lede, children }: { title: string; lede: ReactNode; children: ReactNode }) {
  const h = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => h.current?.focus(), []);
  return (
    <div className="door">
      <main className="door__main" id="workspace">
        <a className="door__brand" href="#/">
          <Logo size={36} />
          Odyssey
        </a>
        <div className="door__col">
          <h1 className="door__title acct__title" tabIndex={-1} ref={h}>
            {title}
          </h1>
          <p className="door__lede">{lede}</p>
          {children}
        </div>
      </main>
      <aside className="door__side" data-theme="dark" aria-label="A program running">
        <Stage />
      </aside>
    </div>
  );
}

const TITLE: Readonly<Record<View, string>> = { 'sign-in': 'Sign in', register: 'Create your account', reset: 'Reset your password' };
const SEND: Readonly<Record<View, readonly [idle: string, busy: string]>> = {
  'sign-in': ['Sign in', 'Signing in…'],
  register: ['Create account', 'Creating your account…'],
  reset: ['Send the link', 'Sending…'],
};

export function Entry({ view, wanted, onNote }: { view: View; /** They followed a link to a page that needs an account. */ wanted: boolean; onNote: (note: string | null) => void }) {
  const { busy, said, run, setSaid } = useAction();
  // Which of the two buttons is working, so only that one says so.
  const [google, setGoogle] = useState(false);
  useEffect(() => {
    // Ready before the first click: a pop-up opened long after its click is blocked.
    loadClient().catch(() => undefined);
  }, []);

  // Signed in: on to the page they asked for, or home.
  const goOn = async (user?: AccountUser) => {
    if (wanted) return;
    // The administrator lands on the admin page.
    location.hash = user !== undefined && (await askAdmin(user)) ? '#/admin' : '#/';
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const wrong = (field: string, text: string) => {
      setSaid({ kind: 'fault', text });
      form.querySelector<HTMLElement>(`#${field}`)?.focus();
    };
    const email = read(form, 'email').trim();
    const password = read(form, 'password');
    const name = read(form, 'name').trim();
    setGoogle(false);
    onNote(null);
    if (view !== 'register') {
      void run(async (c) => {
        if (view === 'reset') {
          await c.sendReset(email);
          return `If ${email} has an account, a link to choose a new password is on its way. Look in spam if it does not arrive.`;
        }
        await goOn(await c.signIn(email, password));
        return null;
      });
      return;
    }
    if (name === '') return wrong('name', 'Enter your name.');
    const basics = readBasics({ status: read(form, 'status'), college: read(form, 'college'), year: read(form, 'year'), phone: read(form, 'phone') });
    if ('field' in basics) return wrong(basics.field, basics.text);
    if (tooShort(password)) return wrong('password', TOO_SHORT);
    if (password !== read(form, 'confirm-password')) return wrong('confirm-password', 'The two passwords are not the same.');
    void run(async (c) => {
      const { mailed } = await c.register(name, email, password, (uid) => saveProfile(uid, { ...EMPTY, ...basics }));
      if (!mailed) onNote('Your account is ready, but the confirmation email could not be sent. Try sending it again.');
      await goOn();
      return null;
    });
  };

  const withGoogle = () => {
    setGoogle(true);
    onNote(null);
    void run(async (c) => {
      await goOn(await c.signInWithGoogle());
      return null;
    });
  };

  const sending = busy && !google;
  return (
    <Door
      title={TITLE[view]}
      lede={
        view === 'reset'
          ? 'Enter the email you signed up with. We send a link there, and you choose a new password.'
          : wanted
            ? 'That page is for members. Sign in and you go straight to it, or create a free account.'
            : view === 'register'
              ? 'It is free. You confirm your email, and every problem opens.'
              : 'Welcome back. Your problems and your streak are where you left them.'
      }
    >
      {view !== 'reset' && (
        <>
          <button className="acct__google" type="button" disabled={busy} onClick={withGoogle}>
            <img src={`${import.meta.env.BASE_URL}google-g.svg`} alt="" width="18" height="18" />
            {busy && google ? 'Waiting for the Google window…' : 'Continue with Google'}
          </button>
          <p className="acct__or">or use your email</p>
        </>
      )}
      <form className="acct__form door__form" onSubmit={submit} noValidate={view === 'register'}>
        {view === 'register' && (
          <>
            <Field id="name" label="Your name" type="text" autoComplete="name" maxLength={80} required />
            <StudyFields />
            <div className="acct__pair">
              <PhoneField />
              <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required />
            </div>
            <div className="acct__pair">
              <PasswordField id="password" label="Password" isNew />
              <PasswordField id="confirm-password" label="Confirm password" isNew hint={false} />
            </div>
          </>
        )}
        {view !== 'register' && <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required />}
        {view === 'sign-in' && <PasswordField id="password" label="Password" isNew={false} />}
        <Outcome said={said} />
        <div className="acct__send">
          <Button type="submit" variant="primary" loading={sending} disabled={busy}>
            {SEND[view][sending ? 1 : 0]}
          </Button>
        </div>
        {view === 'register' && <p className="acct__hint">{HAS_SERVER ? 'What you enter here and the work you do are saved to your account. Your name and email are also kept by the sign-in service. The person who runs Odyssey can see them.' : 'Your phone number and college are kept in this browser only. Your name and email are kept by the sign-in service, and the person who runs Odyssey can see them. Your progress is shared only if you say yes after signing up.'} By creating an account you agree to the <a className="acct__link" href="#/terms">terms</a>.</p>}
      </form>
      <p className="acct__ways">
        {view === 'sign-in' ? (
          <>
            <a className="acct__link" href="#/account/register">
              Create an account
            </a>
            <a className="acct__link" href="#/account/reset">
              Forgot your password?
            </a>
          </>
        ) : (
          <a className="acct__link" href="#/account">
            {view === 'reset' ? 'Back to sign in' : 'I already have an account'}
          </a>
        )}
      </p>
    </Door>
  );
}

function SignOut() {
  const { busy, run } = useAction();
  return (
    <p className="acct__ways">
      <button
        className="acct__link door__out"
        type="button"
        disabled={busy}
        onClick={() =>
          void run(async (c) => {
            await c.signOut();
            return null;
          })
        }
      >
        Sign out
      </button>
    </p>
  );
}

/** Registered, and the address is not shown to be theirs yet. */
export function Confirm({ user, note, onNote }: { user: AccountUser; note: string | null; onNote: (note: string | null) => void }) {
  const { busy, said, run } = useAction();
  const [which, setWhich] = useState<'check' | 'send'>('check');

  // The link opens in another tab. Coming back to this one is the moment to look again.
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState !== 'visible') return;
      loadClient()
        .then((c) => c.checkConfirmed())
        .catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onBack);
    return () => document.removeEventListener('visibilitychange', onBack);
  }, []);

  const check = () => {
    setWhich('check');
    void run(async (c) => ((await c.checkConfirmed()) ? null : 'Not confirmed yet. Open the link in the email first, then check again.'));
  };
  const send = () => {
    setWhich('send');
    onNote(null);
    void run(async (c) => {
      await c.sendConfirmation();
      return `Sent again to ${user.email}.`;
    });
  };

  return (
    <Door
      title="Confirm your email"
      lede={
        <>
          We sent a link to <strong>{user.email}</strong>. Open it, then come back here. Look in spam if it is not in your inbox.
        </>
      }
    >
      <div className="acct__row">
        <Button variant="primary" loading={busy && which === 'check'} disabled={busy} onClick={check}>
          {busy && which === 'check' ? 'Checking…' : 'I have confirmed it'}
        </Button>
        <Button variant="secondary" loading={busy && which === 'send'} disabled={busy} onClick={send}>
          {busy && which === 'send' ? 'Sending…' : 'Send the email again'}
        </Button>
      </div>
      <Outcome said={said ?? (note === null ? null : { kind: 'fault', text: note })} />
      <SignOut />
    </Door>
  );
}

/**
 * The browser already holds work, from before accounts could save it. Nothing is sent until the
 * person has read this and said it is theirs.
 */
export function Keep({ user }: { user: AccountUser }) {
  return (
    <Door
      title="Your work can now be saved to your account"
      lede="Progress, code, notes and your profile are saved as you go, so you can carry on from any browser. The person who runs Odyssey can see what is saved."
    >
      <p className="door__lede">
        This browser already has work in it. If it is yours, add it to <strong>{user.email}</strong>. If somebody else did it, it stays out of your account and is kept in this browser for them.
      </p>
      <div className="acct__row">
        <Button variant="primary" onClick={acceptWork}>
          It is mine, save it
        </Button>
        <Button variant="secondary" onClick={refuseWork}>
          It is not mine
        </Button>
      </div>
      <SignOut />
    </Door>
  );
}

/** Google gives a name and an email. The rest is asked once. */
export function Finish({ user }: { user: AccountUser }) {
  const { busy, said, run, setSaid } = useAction();
  const [, save] = useProfile(user.uid);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = read(form, 'name').trim();
    const basics = readBasics({ status: read(form, 'status'), college: read(form, 'college'), year: read(form, 'year'), phone: read(form, 'phone') });
    const bad = name === '' ? { field: 'name', text: 'Enter your name.' } : 'field' in basics ? basics : null;
    if (bad !== null || 'field' in basics) {
      setSaid({ kind: 'fault', text: bad?.text ?? '' });
      form.querySelector<HTMLElement>(`#${bad?.field ?? 'name'}`)?.focus();
      return;
    }
    void run(async (c) => {
      if (name !== user.name) await c.rename(name);
      return save({ ...EMPTY, ...basics }) ? null : 'This browser is not letting Odyssey keep anything. Allow storage for this site, then try again.';
    });
  };
  return (
    <Door title="A little about you" lede={HAS_SERVER ? 'Asked once. You can change it later on your profile.' : 'Asked once in each browser you use. You can change it later on your profile.'}>
      <form className="acct__form door__form" onSubmit={submit} noValidate>
        <Field id="name" label="Your name" type="text" autoComplete="name" maxLength={80} defaultValue={user.name} required />
        <StudyFields />
        <PhoneField />
        <Outcome said={said} />
        <div className="acct__send">
          <Button type="submit" variant="primary" loading={busy}>
            {busy ? 'Saving…' : 'Save and continue'}
          </Button>
        </div>
      </form>
      <SignOut />
    </Door>
  );
}
