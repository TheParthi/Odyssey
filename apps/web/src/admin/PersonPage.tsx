import { useMemo } from 'react';
import { useHomeFacts } from '../app/useHomeFacts.js';
import { isPracticeStudio, problemRoute } from '../practice/catalogues.js';
import { agoPhrase } from '../practice/relative.js';
import { YearGrid } from '../profile/YearGrid.js';
import { currentStreak, longestStreak } from '../profile/days.js';
import { lastActive, type Summary } from '../share/model.js';
import { STUDIOS, STUDIO_BY_ID } from '../studios/registry.js';
import type { Person } from './adminApi.js';
import type { Shared } from './AdminPage.js';

const PROVIDER: Readonly<Record<string, string>> = { password: 'email', 'google.com': 'Google' };
const DATE = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const VERDICT = { passed: 'passed', failed: 'did not pass', 'not-judged': 'not judged' } as const;

/** `#/admin/<id>`: one person, from the summary they agreed to share. */
export function PersonPage({ person, shared }: { person: Person | null; shared: Shared }) {
  const now = new Date();
  const s = shared.kind === 'ok' && person !== null ? shared.by.get(person.id) : undefined;
  return (
    <>
      <a className="adm__back" href="#/admin">
        Back to everybody
      </a>
      {person === null ? (
        <>
          <h1 className="adm__title">Nobody here</h1>
          <p className="pg__text">That account does not exist any more.</p>
        </>
      ) : (
        <>
          <header className="adm__who">
            <h1 className="adm__title">{person.name === '' ? 'No name' : person.name}</h1>
            <p>{person.email}</p>
            <p className="adm__who-line">
              {person.created !== null && `Joined ${DATE.format(new Date(person.created))}. `}
              {person.lastSignIn !== null && `Last signed in ${agoPhrase(person.lastSignIn, now)}`}
              {person.lastSignIn !== null && person.providers.length > 0 && ` with ${person.providers.map((p) => PROVIDER[p] ?? p).join(' or ')}`}
              {person.lastSignIn !== null && '. '}
              {person.disabled ? 'This account is disabled.' : !person.confirmed && 'Their email is not confirmed.'}
            </p>
          </header>
          {s !== undefined ? (
            <Progress s={s} now={now} />
          ) : (
            <p className="pg__text">
              {shared.kind === 'loading'
                ? 'Loading their progress…'
                : shared.kind === 'ok'
                  ? 'This person has not shared their progress. They kept it private, or have not signed in since sharing began.'
                  : shared.code === 'no-database'
                    ? 'Progress needs a database. The steps are on the page with everybody.'
                    : `Their progress could not be loaded. ${shared.text}`}
            </p>
          )}
        </>
      )}
    </>
  );
}

function Progress({ s, now }: { s: Summary; now: Date }) {
  const days = useMemo(() => new Map(Object.entries(s.days)), [s]);
  const { facts, titleOf } = useHomeFacts(null);
  const won = useMemo(() => new Set(s.won), [s]);
  const streak = currentStreak(won, now);
  const active = lastActive(s);
  const passed = Object.values(s.solved).reduce((n, ids) => n + ids.length, 0);
  const name = (studio: string, place: string) => {
    const t = titleOf(studio, place);
    return t.kind === 'known' ? t.title : t.kind === 'loading' ? 'Loading the name…' : `Something in ${STUDIO_BY_ID.get(studio)?.title ?? 'a studio'}`;
  };
  return (
    <>
      <dl className="adm__totals">
        <Stat label={streak === 1 ? 'day in a row' : 'days in a row'}>{streak}</Stat>
        <Stat label="longest streak">{longestStreak(won)}</Stat>
        <Stat label={passed === 1 ? 'problem passed' : 'problems passed'}>{passed.toLocaleString('en')}</Stat>
        <Stat label={days.size === 1 ? 'active day' : 'active days'}>{days.size}</Stat>
        <Stat label="last active">{active === null ? 'Not yet' : agoPhrase(active, now)}</Stat>
      </dl>

      <section className="adm__part" aria-labelledby="adm-year">
        <h2 className="adm__h" id="adm-year">
          The last year
        </h2>
        <YearGrid days={days} now={now} />
      </section>

      <div className="adm__pair">
        <section className="adm__part" aria-labelledby="adm-studios">
          <h2 className="adm__h" id="adm-studios">
            Problems passed
          </h2>
          <ul className="adm__rows">
            {STUDIOS.filter((x) => isPracticeStudio(x.id)).map((x) => {
              const of = facts[x.id]?.problems ?? null;
              return (
                <li key={x.id}>
                  <span>{x.title}</span>
                  <span>
                    {(s.solved[x.id]?.length ?? 0).toLocaleString('en')}
                    {of !== null && ` of ${of.toLocaleString('en')}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="adm__part" aria-labelledby="adm-recent">
          <h2 className="adm__h" id="adm-recent">
            What they did last
          </h2>
          {s.opened === null && s.recent.length === 0 ? (
            <p className="pg__text">Nothing yet.</p>
          ) : (
            <ul className="adm__rows adm__recent">
              {s.opened !== null && (
                <li>
                  <span>{name(s.opened.studio, s.opened.lesson)}</span>
                  <span>
                    {STUDIO_BY_ID.get(s.opened.studio)?.title}, opened {agoPhrase(s.opened.at, now)}
                  </span>
                </li>
              )}
              {s.recent.map((t) => (
                <li key={`${t.studio}/${t.problem}`}>
                  <span>{name(t.studio, isPracticeStudio(t.studio) ? problemRoute(t.studio, t.problem) : t.problem)}</span>
                  <span>
                    {STUDIO_BY_ID.get(t.studio)?.title}, {VERDICT[t.verdict]} {agoPhrase(t.at, now)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function Stat({ label, children }: { label: string; children: string | number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
