import { Button, Dialog, Icon } from '@odyssey/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from '../account/session.js';
import { agoPhrase } from '../practice/relative.js';
import { currentStreak } from '../profile/days.js';
import { Flame } from '../streak/Flame.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { EMPTY_SUMMARY, lastActive, type Summary } from '../share/model.js';
import { AdminError, changePerson, CLOUD_ADMIN, listPeople, listSummaries, useAdmin, type People, type Person } from './adminApi.js';
import { PersonPage } from './PersonPage.js';
import '../app/page.css';
import './AdminPage.css';

/** `#/admin`: everybody who has an account; `#/admin/<id>`: one of them. */
export function AdminPage({ person }: { person: string | null }) {
  const session = useSession();
  const admin = useAdmin(session.kind === 'in' ? session.user : null);
  return (
    <div className="pg adm">
      <div className="adm__inner">
        {admin === 'yes' ? (
          <List person={person} />
        ) : (
          <>
            <h1 className="adm__title">Admin</h1>
            <p className="pg__text">{admin === 'asking' ? 'Checking your account…' : CLOUD_ADMIN ? 'This page is for the administrator. Sign in with the administrator’s email.' : 'This page is for the administrator. Sign in with the administrator’s email, on the computer that runs Odyssey.'}</p>
          </>
        )}
      </div>
    </div>
  );
}

const DATE = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const WEEK_MS = 7 * 86_400_000;

const within = (iso: string | null) => iso !== null && Date.now() - Date.parse(iso) < WEEK_MS;
const FILTERS = {
  all: { label: 'Everybody', keep: () => true },
  away: { label: 'Away for a week', keep: (_: Person, s: Summary | undefined) => s !== undefined && !within(lastActive(s)) },
  unconfirmed: { label: 'Email not confirmed', keep: (p: Person) => !p.confirmed },
  disabled: { label: 'Disabled', keep: (p: Person) => p.disabled },
} as const;
type Filter = keyof typeof FILTERS;

type Load = { readonly kind: 'loading' } | { readonly kind: 'ok'; readonly list: People } | { readonly kind: 'bad'; readonly code: string; readonly text: string };

/** The summaries arrive apart from the accounts, so a fault in one never hides the other. */
export type Shared = { readonly kind: 'loading' } | { readonly kind: 'ok'; readonly by: ReadonlyMap<string, Summary> } | { readonly kind: 'bad'; readonly code: string; readonly text: string };

const bad = (err: unknown) => ({ kind: 'bad', code: err instanceof AdminError ? err.code : 'failed', text: err instanceof Error ? err.message : '' }) as const;

function List({ person }: { person: string | null }) {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [shared, setShared] = useState<Shared>({ kind: 'loading' });
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<{ readonly fault: boolean; readonly text: string } | null>(null);
  const [asking, setAsking] = useState<Person | null>(null);

  const refresh = useCallback(() => {
    setLoad({ kind: 'loading' });
    listPeople().then(
      (list) => setLoad({ kind: 'ok', list }),
      (err: unknown) => setLoad(bad(err)),
    );
    setShared({ kind: 'loading' });
    listSummaries().then(
      (by) => setShared({ kind: 'ok', by }),
      (err: unknown) => setShared(bad(err)),
    );
  }, []);
  useEffect(refresh, [refresh]);

  const people = useMemo(() => (load.kind === 'ok' ? [...load.list.people].sort((a, b) => ((a.created ?? '') < (b.created ?? '') ? 1 : -1)) : []), [load]);
  const find = text.trim().toLowerCase();
  const of = (p: Person) => (shared.kind === 'ok' ? shared.by.get(p.id) : undefined);
  const shown = people.filter((p) => FILTERS[filter].keep(p, of(p)) && (find === '' || `${p.name} ${p.email}`.toLowerCase().includes(find)));
  const now = new Date();

  const act = (action: 'disable' | 'enable' | 'reset', p: Person) => {
    setAsking(null);
    setBusy(p.id);
    setSaid(null);
    changePerson(action, p.id).then(
      (next) => {
        setBusy(null);
        setLoad((l) => (l.kind === 'ok' ? { kind: 'ok', list: { ...l.list, people: l.list.people.map((x) => (x.id === next.id ? next : x)) } } : l));
        setSaid({
          fault: false,
          text: action === 'reset' ? `A password reset link was sent to ${p.email}.` : action === 'disable' ? `${p.email} is disabled and can no longer sign in.` : `${p.email} can sign in again.`,
        });
      },
      (err: unknown) => {
        setBusy(null);
        setSaid({ fault: true, text: err instanceof Error ? err.message : '' });
      },
    );
  };

  const one = person === null ? undefined : people.find((p) => p.id === person);
  if (person !== null && load.kind === 'ok') return <PersonPage key={person} person={one ?? null} shared={shared} />;

  return (
    <>
      <header className="adm__head">
        <h1 className="adm__title">People</h1>
        <Button variant="secondary" loading={load.kind === 'loading'} onClick={refresh}>
          Refresh
        </Button>
      </header>

      {load.kind === 'bad' && load.code === 'no-key' && <KeySteps onAgain={refresh} />}
      {load.kind === 'bad' && load.code !== 'no-key' && (
        <p className="adm__said" data-fault role="alert">
          {load.text}
        </p>
      )}
      {load.kind === 'loading' && <p className="pg__text">Loading the accounts…</p>}

      {load.kind === 'ok' && (
        <>
          <dl className="adm__totals">
            <Total n={people.length} label={people.length === 1 ? 'account' : 'accounts'} />
            <Total n={people.filter((p) => within(p.created)).length} label="joined in the last 7 days" />
            {shared.kind === 'ok' ? (
              <Total n={people.filter((p) => within(lastActive(of(p) ?? EMPTY_SUMMARY))).length} label="active in the last 7 days" />
            ) : (
              <Total n={people.filter((p) => within(p.lastSignIn)).length} label="signed in in the last 7 days" />
            )}
            <Total n={people.filter((p) => !p.confirmed).length} label="email not confirmed" />
          </dl>

          <div className="adm__tools">
            <label className="adm__find">
              <span className="u-visually-hidden">Search by name or email</span>
              <Icon name="search" size={18} />
              <input type="search" value={text} placeholder="Search by name or email" onChange={(e) => setText(e.target.value)} />
            </label>
            <div className="adm__filters" role="group" aria-label="Show">
              {(Object.keys(FILTERS) as Filter[]).map((f) => (
                <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {FILTERS[f].label}
                </button>
              ))}
            </div>
          </div>

          {shared.kind === 'bad' && (import.meta.env.DEV && shared.code === 'no-database' ? <DatabaseSteps onAgain={refresh} /> : <p className="adm__said" data-fault>Their progress could not be loaded. {shared.text}</p>)}

          <div aria-live="polite">
            {said !== null && (
              <p className="adm__said" data-fault={said.fault || undefined}>
                {said.text}
              </p>
            )}
          </div>

          {shown.length === 0 ? (
            <p className="pg__text">{people.length === 0 ? 'Nobody has made an account yet.' : 'Nobody matches that.'}</p>
          ) : (
            <table className="adm__table">
              <caption className="u-visually-hidden">Accounts, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Streak</th>
                  <th scope="col">Passed</th>
                  <th scope="col">Last active</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="u-visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const you = load.list.me === p.id;
                  const s = of(p);
                  const streak = s === undefined ? 0 : currentStreak(new Set(s.won), now);
                  const today = s?.won.includes(localDate(now)) === true;
                  const active = s === undefined ? null : lastActive(s);
                  const none = shared.kind === 'loading' ? 'Loading…' : shared.kind === 'bad' ? 'Not known' : CLOUD_ADMIN ? 'No tries yet' : 'Not shared';
                  return (
                    <tr key={p.id} data-off={p.disabled || undefined}>
                      <th scope="row">
                        <a className="adm__name" href={`#/admin/${p.id}`}>
                          {p.name === '' ? 'No name' : p.name}
                          {you && ' (you)'}
                        </a>
                        <span className="adm__email">{p.email}</span>
                      </th>
                      <td data-label="Streak" data-none={s === undefined || undefined}>
                        {s === undefined ? (
                          none
                        ) : (
                          <span className="adm__streak" title={today ? 'Solved a problem today' : 'Nothing solved today yet'}>
                            <Flame lit={today} size={20} />
                            {streak === 0 ? 'None now' : `${String(streak)} ${streak === 1 ? 'day' : 'days'}`}
                            <span className="u-visually-hidden">{today ? ', solved today' : ', not today yet'}</span>
                          </span>
                        )}
                      </td>
                      <td data-label="Passed">{s === undefined ? '' : passedIn(s).toLocaleString('en')}</td>
                      <td data-label="Last active">{s === undefined ? '' : active === null ? 'Not yet' : agoPhrase(active, now)}</td>
                      <td data-label="Joined">{p.created === null ? 'Not recorded' : DATE.format(new Date(p.created))}</td>
                      <td data-label="Status">
                        <span className="adm__status" data-kind={p.disabled ? 'off' : p.confirmed ? 'ok' : 'wait'}>
                          {p.disabled ? 'Disabled' : p.confirmed ? 'Active' : 'Not confirmed'}
                        </span>
                      </td>
                      <td className="adm__acts">
                        {p.providers.includes('password') && (
                          <button type="button" disabled={busy !== null} onClick={() => act('reset', p)} aria-label={`Reset password for ${p.email}`}>
                            Reset password
                          </button>
                        )}
                        {!you && !CLOUD_ADMIN && (
                          <button type="button" disabled={busy !== null} onClick={() => (p.disabled ? act('enable', p) : setAsking(p))} aria-label={`${p.disabled ? 'Enable' : 'Disable'} ${p.email}`}>
                            {busy === p.id ? 'Working…' : p.disabled ? 'Enable' : 'Disable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {load.list.cut && <p className="pg__text">Only the first {people.length.toLocaleString('en')} accounts are listed. The rest are in the Firebase console.</p>}
          <p className="pg__text adm__note">
            {CLOUD_ADMIN
              ? 'Choose a name to see everything they have saved: progress, code, notes, drafts and profile. People are listed from their first sign-in after saving began. To disable an account or reset a password, use the Firebase console.'
              : 'Choose a name to see what they have been doing. “Not shared” means they kept their progress private, or have not signed in since sharing began. Code, notes, colleges and phone numbers stay in their own browsers and cannot be seen here.'}
          </p>
        </>
      )}

      <Dialog open={asking !== null} title="Disable this account?" onClose={() => setAsking(null)}>
        <p className="u-measure">
          <strong>{asking?.email}</strong> will not be able to sign in until you enable the account again. Nothing is deleted.
        </p>
        <div className="adm__dialog">
          <Button variant="primary" onClick={() => asking !== null && act('disable', asking)}>
            Disable account
          </Button>
          <Button variant="quiet" onClick={() => setAsking(null)}>
            Cancel
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function Total({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{n.toLocaleString('en')}</dd>
    </div>
  );
}

const passedIn = (s: Summary) => Object.values(s.solved).reduce((n, ids) => n + ids.length, 0);

function DatabaseSteps({ onAgain }: { onAgain: () => void }) {
  return (
    <section className="adm__key" aria-labelledby="adm-db">
      <h2 className="adm__h" id="adm-db">
        Progress needs a database
      </h2>
      <p className="pg__text">The accounts below work without it. To see streaks, make the free database once:</p>
      <ol>
        <li>
          In the Firebase console, open <strong>Firestore Database</strong> and press <strong>Create database</strong>.
        </li>
        <li>
          Keep the <strong>(default)</strong> name, choose a place near you, and start in <strong>production mode</strong>.
        </li>
        <li>
          On the <strong>Rules</strong> tab, replace everything with the file <code>firestore.rules</code> from the Odyssey folder, and press <strong>Publish</strong>.
        </li>
      </ol>
      <p className="pg__text">Stay on the free Spark plan. If it asks for a card, stop.</p>
      <Button variant="secondary" onClick={onAgain}>
        Check again
      </Button>
    </section>
  );
}

function KeySteps({ onAgain }: { onAgain: () => void }) {
  return (
    <section className="adm__key" aria-labelledby="adm-key">
      <h2 className="adm__h" id="adm-key">
        One file is missing
      </h2>
      <p className="pg__text">Firebase lists accounts only for somebody holding the project’s key. You download it once, and it stays on this computer.</p>
      <ol>
        <li>
          In the Firebase console, open <strong>Project settings</strong>, then <strong>Service accounts</strong>.
        </li>
        <li>
          Press <strong>Generate new private key</strong> and save the file.
        </li>
        <li>
          Move it into the folder <code>.odyssey</code> inside your user folder. Any file name works.
        </li>
        <li>Come back here and check again.</li>
      </ol>
      <p className="pg__text">
        <strong>Never send this file to anybody</strong> or paste it into a chat. Whoever has it controls every account.
      </p>
      <Button variant="primary" onClick={onAgain}>
        Check again
      </Button>
    </section>
  );
}
