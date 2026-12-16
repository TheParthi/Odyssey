import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { PASSWORD_MIN, explain } from './errors.js';
import { loadClient, type Client } from './session.js';
import './AccountPage.css';

/**
 * What every account form shares. Passwords are read from the form once, when it is sent; they are
 * never put in React state, which would copy them into the page's markup.
 */

/* ---------------- one request at a time, and what came of it ---------------- */

export type Said = { readonly kind: 'done' | 'fault'; readonly text: string } | null;

export function useAction(words: (err: unknown) => string = explain) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const run = async (work: (c: Client) => Promise<string | null>): Promise<boolean> => {
    setBusy(true);
    setSaid(null);
    try {
      const client = await loadClient().catch(() => {
        throw Object.assign(new Error('The sign-in code did not load.'), { code: 'auth/network-request-failed' });
      });
      const text = await work(client);
      setSaid(text === null ? null : { kind: 'done', text });
      return true;
    } catch (err) {
      setSaid({ kind: 'fault', text: words(err) });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, said, run, setSaid };
}

export function Outcome({ said }: { said: Said }) {
  return (
    <div className="acct__live" aria-live="polite">
      {said !== null && (
        <p className="acct__said" data-kind={said.kind}>
          {said.text}
        </p>
      )}
    </div>
  );
}

export const read = (form: HTMLFormElement, name: string): string => {
  const v = new FormData(form).get(name);
  return typeof v === 'string' ? v : '';
};

/* ---------------- fields ---------------- */

export function Field({ id, label, ...input }: { id: string; label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>) {
  return (
    <div className="acct__field">
      <label className="acct__label" htmlFor={id}>
        {label}
      </label>
      <input className="acct__input" id={id} name={id} {...input} />
    </div>
  );
}

export function PasswordField({ id, label, isNew, hint = isNew }: { id: string; label: string; isNew: boolean; /** Say how long it must be. */ hint?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="acct__field">
      <label className="acct__label" htmlFor={id}>
        {label}
      </label>
      <div className="acct__secret">
        <input
          className="acct__input"
          id={id}
          name={id}
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button className="acct__show" type="button" aria-label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`} onClick={() => setShown((s) => !s)}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && (
        <p className="acct__hint" id={`${id}-hint`}>
          At least {PASSWORD_MIN} characters.
        </p>
      )}
    </div>
  );
}

export const tooShort = (password: string): boolean => password.length < PASSWORD_MIN;
export const TOO_SHORT = `Use at least ${String(PASSWORD_MIN)} characters for the password.`;

export function Choice({ id, label, children, ...select }: { id: string; label: string; children: ReactNode } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'>) {
  return (
    <div className="acct__field">
      <label className="acct__label" htmlFor={id}>
        {label}
      </label>
      <select className="acct__input acct__select" id={id} name={id} {...select}>
        {children}
      </select>
    </div>
  );
}
