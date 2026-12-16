import { Icon } from '@odyssey/ui';
import { useMemo, useState } from 'react';
import { useSession } from '../account/session.js';
import { isPracticeStudio } from '../practice/catalogues.js';
import { countsByStudio, streakDays } from '../practice/model/attempts.js';
import { agoPhrase } from '../practice/relative.js';
import { useAttempts } from '../practice/useAttempts.js';
import { useDueCount } from '../practice/useDueCount.js';
import { YearGrid } from '../profile/YearGrid.js';
import { longestStreak, perDay, problemsPerDay, wonDays } from '../profile/days.js';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { STUDIOS } from '../studios/registry.js';
import { Flame } from '../streak/Flame.js';
import type { Route } from './route.js';
import { resolveEntry } from './studioEntry.js';
import { StudioIcon } from './StudioIcon.js';
import { findRecent, findResume } from './StudioIndex.js';
import { placeKind, useHomeFacts } from './useHomeFacts.js';
import './page.css';
import './HomeDash.css';

/**
 * Home for somebody signed in: the one thing to go on with, this week, the year, the studios.
 * The front page (landing/) is where the product explains itself; nobody here needs that again.
 */
const VERDICT = { passed: 'passed', failed: 'did not pass', 'not-judged': 'not judged' } as const;
const LETTER = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
const LONG = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

const greeting = (h: number) => (h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');

export function HomeDash({ onNavigate }: { onNavigate: (next: Route) => void }) {
  const session = useSession();
  const { attempts } = useAttempts();
  const due = useDueCount();
  const resume = useMemo(() => findResume(attempts), [attempts]);
  const recent = useMemo(() => findRecent(attempts, resume, 4), [attempts, resume]);
  const { facts, titleOf } = useHomeFacts(resume?.studio.id ?? null);
  const days = useMemo(() => perDay(attempts), [attempts]);
  const won = useMemo(() => wonDays(attempts), [attempts]);
  const problems = useMemo(() => problemsPerDay(attempts), [attempts]);
  const counts = useMemo(() => countsByStudio(attempts), [attempts]);
  const [opening, setOpening] = useState(false);
  const streak = streakDays(attempts);
  const now = new Date();
  const name = session.kind === 'in' ? (session.user.name.split(/\s+/)[0] ?? '') : '';
  const title = resume === null ? null : titleOf(resume.studio.id, resume.lessonId);

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i);
    return { key: localDate(d), letter: LETTER.format(d), name: LONG.format(d), n: days.get(localDate(d)) ?? 0, won: won.has(localDate(d)), today: i === 6 };
  });

  const first = () => {
    setOpening(true);
    void resolveEntry('dsa').then((e) => onNavigate({ view: 'studio', studioId: 'dsa', lessonId: e.lessonId ?? 'bank' }));
  };

  return (
    <div className="pg hd">
      <div className="hd__inner">
        <h1 className="hd__hello">
          {greeting(now.getHours())}
          {name !== '' && `, ${name}`}
        </h1>

        <div className="hd__top">
          <section className="hd__next" data-theme="dark" aria-labelledby="hd-next">
            {resume !== null && title !== null ? (
              <>
                <p className="hd__next-kind">
                  {resume.studio.title}
                  {resume.attempt !== null && `, last try ${agoPhrase(resume.attempt.at, now)}: ${VERDICT[resume.attempt.verdict]}`}
                </p>
                <h2 className="hd__next-h" id="hd-next" aria-busy={title.kind === 'loading' || undefined}>
                  {title.kind === 'known' ? title.title : `Your last ${resume.studio.title} ${placeKind(resume.lessonId).kind}`}
                </h2>
                <a className="hd__go" href={`#/${resume.studio.id}/${resume.lessonId}`}>
                  Continue
                  <Icon name="chevron" size={16} />
                </a>
              </>
            ) : (
              <>
                <p className="hd__next-kind">A short, easy one to begin with</p>
                <h2 className="hd__next-h" id="hd-next">
                  Solve your first problem
                </h2>
                <button className="hd__go" type="button" disabled={opening} onClick={first}>
                  {opening ? 'Opening…' : 'Start'}
                  <Icon name="chevron" size={16} />
                </button>
              </>
            )}
          </section>

          <section className="hd__week" aria-labelledby="hd-week">
            <h2 className="hd__h hd__h--fire" id="hd-week">
              <Flame lit={week[6]?.won === true} size={28} />
              {streak === 0 ? 'No streak yet' : `${String(streak)} ${streak === 1 ? 'day' : 'days'} in a row`}
            </h2>
            <ol className="hd__days">
              {week.map((d) => (
                <li key={d.key} data-on={d.won || undefined} data-today={d.today || undefined}>
                  <span aria-hidden="true">{d.letter}</span>
                  <span className="hd__dot" aria-hidden="true">
                    {d.won && <Icon name="check" size={16} />}
                  </span>
                  <span className="u-visually-hidden">
                    {d.name}: {d.won ? 'solved' : d.n === 0 ? 'nothing' : 'tried, not solved'}
                  </span>
                </li>
              ))}
            </ol>
            <p className="hd__week-say">
              {week[6]?.won === true ? 'Today is done.' : streak > 0 ? 'Solve one problem today to keep it.' : 'Solve one problem today to start one.'}
              {streak > 0 && ` Your longest is ${String(longestStreak(won))}.`}
            </p>
            <a className="hd__due" href="#/revision">
              {due > 0 ? `${String(due)} ${due === 1 ? 'problem is' : 'problems are'} due for revision` : 'Nothing is due for revision'}
              <Icon name="chevron" size={16} />
            </a>
          </section>
        </div>

        <section aria-labelledby="hd-studios">
          <h2 className="hd__h" id="hd-studios">
            Studios
          </h2>
          <ul className="hd__studios">
            {STUDIOS.map((s) => {
              const f = facts[s.id];
              const solves = isPracticeStudio(s.id);
              const of = solves ? (f?.problems ?? null) : (f?.lessons ?? null);
              const n = solves ? counts[s.id as keyof typeof counts].problemsPassed : (f?.lessonsDone ?? 0);
              return (
                <li key={s.id}>
                  <a className="hd__studio" href={`#/${s.id}`} style={{ ['--part' as string]: String(of === null || of === 0 ? 0 : n / of) }}>
                    <StudioIcon studio={s.accent} size={20} />
                    <span className="hd__studio-name">{s.title}</span>
                    <span className="hd__studio-n">{of === null ? 'Counting…' : `${String(n)} of ${of.toLocaleString('en')} ${solves ? 'problems' : 'lessons'}`}</span>
                    <span className="hd__track" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="hd-year">
          <div className="hd__row-h">
            <h2 className="hd__h" id="hd-year">
              Your year
            </h2>
            <a className="pg__link" href="#/profile">
              Your profile
            </a>
          </div>
          <YearGrid days={days} problems={problems} />
        </section>

        {recent.length > 0 && (
          <section aria-labelledby="hd-recent">
            <h2 className="hd__h" id="hd-recent">
              Before that
            </h2>
            <ul className="hd__recent">
              {recent.map((r) => {
                const t = titleOf(r.studio.id, r.lessonId);
                return (
                  <li key={`${r.studio.id}/${r.lessonId}`}>
                    <a className="hd__recent-a" href={`#/${r.studio.id}/${r.lessonId}`}>
                      <span>{t.kind === 'known' ? t.title : `A ${r.studio.title} ${placeKind(r.lessonId).kind}`}</span>
                      <span className="hd__recent-meta">
                        {r.studio.title}, {VERDICT[r.attempt.verdict]}, {agoPhrase(r.attempt.at, now)}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
