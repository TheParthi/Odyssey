import { readLocal } from '@odyssey/persistence';
import { Button, Icon, type IconName } from '@odyssey/ui';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Quiet } from './Quiet.js';
import { isPracticeStudio, listRoute, problemRoute } from '../practice/catalogues.js';
import { countsByStudio, lastAttempted, streakDays, type AttemptRecord } from '../practice/model/attempts.js';
import { agoPhrase } from '../practice/relative.js';
import { useAttempts } from '../practice/useAttempts.js';
import { useDueCount } from '../practice/useDueCount.js';
import { decodeBank } from '../studios/dsa/bank/bankStore.js';
import { STUDIOS, STUDIO_BY_ID, type Studio } from '../studios/registry.js';
import { ActivityGrid } from './ActivityGrid.js';
import { BANK_KEYS } from './bankKeys.js';
import type { Route } from './route.js';
import { readLastVisit, resolveEntry } from './studioEntry.js';
import { OPEN_KEY_EVENT } from './Shell.js';
import { StudioArt } from './StudioArt.js';
import { StudioIcon } from './StudioIcon.js';
import { HeroField } from './HeroField.js';
import { SortNet } from './SortNet.js';
import { resolveTheme, useThemeChoice } from './theme.js';
import { placeKind, useHomeFacts, type StudioFacts, type TitleState } from './useHomeFacts.js';
import './StudioIndex.css';
import { HAS_SERVER } from '../account/apiBase.js';
import { SHARING_ON } from '../account/config.js';

/** Progress sharing exists only in a development build that asks for it (see SHARING_ON). */
const SHARES = import.meta.env.DEV && SHARING_ON;

/**
 * The home page.
 *
 * One thing to do, then the six studios, then the other ways to practise (the order and the
 * reasons are in docs/design/reference-catalogue-2026-12-14.md). A returning learner is shown
 * the lesson or problem they were last on; a new learner is told what the place is and shown one
 * first step. Every figure is counted from this browser's own stores and the real catalogues:
 * where there is nothing to count, nothing is drawn.
 *
 * The one bold thing on the page is the simulation (`HomeStage`): a real run of a real problem's
 * code, playing. A new learner sees it beside the first step; a returning learner sees it under
 * the block that takes them back to their work.
 */

// The simulation arrives after the page has painted: home does not wait for it.
const HomeStage = lazy(() => import('./HomeStage.js'));
/** It records its run in a worker; where there are none (an old browser, a test), it is left out. */
const CAN_STAGE = typeof Worker !== 'undefined';

function StageSlot({ heading }: { heading: 'h2' | 'h3' }) {
  const [due, setDue] = useState(false);
  useEffect(() => {
    if (typeof requestIdleCallback === 'function') {
      const h = requestIdleCallback(() => setDue(true), { timeout: 1500 });
      return () => cancelIdleCallback(h);
    }
    const t = setTimeout(() => setDue(true), 200);
    return () => clearTimeout(t);
  }, []);
  // The space is held from the first paint, so nothing below moves when the stage arrives.
  // It shows what is coming: on a slow or busy computer an empty box looked broken (owner, 2026-12-16).
  const hold = (say: string) => (
    <div className="index__stage-hold">
      <div className="index__hold-bars" aria-hidden="true">
        {[5, 2, 9, 1, 5, 6].map((v, i) => (
          <span key={i} style={{ ['--h' as string]: String(v / 9) }}>
            {v}
          </span>
        ))}
      </div>
      <p>{say}</p>
    </div>
  );
  const coming = hold('Getting the simulation ready…');
  return due ? (
    <Quiet instead={hold('The simulation did not download. Reload the page to try again.')}>
      <Suspense fallback={coming}>
        <HomeStage heading={heading} />
      </Suspense>
    </Quiet>
  ) : (
    coming
  );
}

const VERDICT_TEXT = { passed: 'passed', failed: 'did not pass', 'not-judged': 'not judged' } as const;
const KIND_TEXT = { problem: 'problem', prompt: 'interview prompt', lesson: 'lesson' } as const;

interface Resume {
  readonly studio: Studio;
  readonly lessonId: string;
  /** The latest judged attempt at this same problem, when there is one. */
  readonly attempt: AttemptRecord | null;
}

/** Where the learner was last: the remembered visit, else (for history older than that bookmark) the last attempt. */
export function findResume(attempts: ReadonlyArray<AttemptRecord>): Resume | null {
  const visit = readLastVisit();
  const visited = visit === null ? undefined : STUDIO_BY_ID.get(visit.studioId);
  if (visit !== null && visited !== undefined && visited.status === 'available') {
    const id = placeKind(visit.lessonId).id;
    const attempt = attempts.filter((a) => a.studio === visited.id && a.problemId === id).reduce<AttemptRecord | null>((best, a) => (best === null || a.at >= best.at ? a : best), null);
    return { studio: visited, lessonId: visit.lessonId, attempt };
  }
  const last = lastAttempted(attempts);
  const studio = last === null ? undefined : STUDIO_BY_ID.get(last.studio);
  if (last === null || studio === undefined || studio.status !== 'available') return null;
  return { studio, lessonId: isPracticeStudio(studio.id) ? problemRoute(studio.id, last.problemId) : last.problemId, attempt: last };
}

interface Recent {
  readonly attempt: AttemptRecord;
  readonly studio: Studio;
  readonly lessonId: string;
}

/** The latest attempt at each other thing the learner has tried, newest first. */
export function findRecent(attempts: ReadonlyArray<AttemptRecord>, resume: Resume | null, max: number): ReadonlyArray<Recent> {
  const skip = resume === null ? null : `${resume.studio.id}/${placeKind(resume.lessonId).id}`;
  const seen = new Set<string>();
  const out: Recent[] = [];
  for (const a of [...attempts].sort((x, y) => (x.at < y.at ? 1 : -1))) {
    const key = `${a.studio}/${a.problemId}`;
    const studio = STUDIO_BY_ID.get(a.studio);
    if (key === skip || seen.has(key) || studio === undefined || studio.status !== 'available') continue;
    seen.add(key);
    out.push({ attempt: a, studio, lessonId: isPracticeStudio(studio.id) ? problemRoute(studio.id, a.problemId) : a.problemId });
    if (out.length === max) break;
  }
  return out;
}

/** Problems ticked done across the lists; a list that cannot be read counts as none here. */
function tickedInBanks(): number {
  return Object.values(BANK_KEYS).reduce((n, key) => {
    const d = readLocal(key, decodeBank);
    return n + (d.kind === 'ok' ? d.value.done.length : 0);
  }, 0);
}

const MORE: ReadonlyArray<{ href: string; icon: IconName; title: string; line: string }> = [
  { href: '#/dsa/sheet', icon: 'checklist', title: 'Odyssey Sheet', line: 'The data structures problems as one ordered path.' },
  { href: '#/system-design/interview', icon: 'note', title: 'Interview prompts', line: 'System design questions to work through from a blank page.' },
  { href: '#/revision', icon: 'reset', title: 'Revision', line: 'Problems that are due again, on a plain schedule.' },
  { href: '#/projects', icon: 'flask', title: 'Project Lab', line: 'One longer piece of work, built end to end.' },
];

export function StudioIndex({ visitor = false, onOpen, onNavigate }: { /** Accounts are on and nobody is signed in: nothing left in this browser is shown as theirs. */ visitor?: boolean; onOpen: (id: string) => void; onNavigate: (next: Route) => void }) {
  const kept = useAttempts().attempts;
  const attempts = useMemo(() => (visitor ? [] : kept), [visitor, kept]);
  const dueHere = useDueCount();
  const due = visitor ? 0 : dueHere;
  const resume = useMemo(() => (visitor ? null : findResume(attempts)), [visitor, attempts]);
  const recent = useMemo(() => findRecent(attempts, resume, 3), [attempts, resume]);
  const { progress, facts, exercises, titleOf } = useHomeFacts(resume?.studio.id ?? null);
  const ticked = useMemo(() => (visitor ? 0 : tickedInBanks()), [visitor]);
  const counts = useMemo(() => countsByStudio(attempts), [attempts]);
  const passed = STUDIOS.reduce((n, s) => n + counts[s.id as keyof typeof counts].problemsPassed, 0);
  const streak = streakDays(attempts);
  // An exercise attempt is the evidence of lesson work; a lesson merely opened is not.
  const lessonWork = !visitor && Object.values(progress.lessons).some((l) => Object.values(l.exercises).some((e) => e.attempts.length > 0));
  const active = attempts.length > 0 || ticked > 0 || lessonWork;
  // The two totals are sums of the real catalogues, shown once every studio's count has arrived.
  const all = STUDIOS.map((s) => facts[s.id]);
  const totalLessons = all.every((f) => f !== undefined && f.lessons !== null) ? all.reduce((n, f) => n + (f?.lessons ?? 0), 0) : null;
  // Only the studios with a problem bank have a count of problems to wait for.
  const totalProblems = STUDIOS.every((s) => !isPracticeStudio(s.id) || (facts[s.id]?.problems ?? null) !== null) ? all.reduce((n, f) => n + (f?.problems ?? 0), 0) : null;
  const now = new Date();
  // A row is drawn once its real title is known; an id is never shown in its place.
  const rows = recent.flatMap((r) => {
    const t = titleOf(r.studio.id, r.lessonId);
    return t.kind === 'known' ? [{ ...r, title: t.title }] : [];
  });

  // The page alternates its two grounds: a flipped band carries the other theme's tokens.
  const [choice] = useThemeChoice();
  const flip = resolveTheme(choice) === 'dark' ? 'light' : 'dark';
  const available = STUDIOS.filter((s) => s.status === 'available').length;
  const two = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="index">
      <div className="band band--hero">
        <HeroField />
        <div className="index__inner">
          {resume !== null ? <ContinueHero resume={resume} titleOf={titleOf} onNavigate={onNavigate} /> : <StartHero visitor={visitor} onNavigate={onNavigate} />}

          {CAN_STAGE && (
            <div className="index__window">
              <StageSlot heading="h2" />
            </div>
          )}

          {active && (
            <section className="index__glance" aria-labelledby="glance-h">
              <div className="index__glance-main">
                <div className="index__glance-head">
                  <h2 className="index__h3" id="glance-h">
                    Your progress
                  </h2>
                  <a className="index__more-link" href="#/progress">
                    See all of it
                  </a>
                </div>
                <dl className="index__figures">
                  {attempts.length > 0 && <Figure n={passed} label={passed === 1 ? 'problem passed' : 'problems passed'} />}
                  {exercises !== null && exercises.settled > 0 && (
                    <Figure n={exercises.settled} of={exercises.total} label={exercises.settled === 1 ? 'lesson exercise done' : 'lesson exercises done'} />
                  )}
                  {ticked > 0 && <Figure n={ticked} label="marked done by you" />}
                  {due > 0 && <Figure n={due} label="due for revision" />}
                  {streak > 0 && <Figure n={streak} label={streak === 1 ? 'day in a row' : 'days in a row'} title="Days in a row, ending today or yesterday, with at least one problem passed" />}
                </dl>
              </div>
              {attempts.length > 0 && (
                <div className="index__glance-act">
                  <ActivityGrid attempts={attempts} weeks={12} />
                </div>
              )}
              {rows.length > 0 && (
                <div className="hero__recent">
                  <h3 className="hero__recent-h">Before that</h3>
                  <ul className="hero__rows">
                    {rows.map((r) => (
                      <li key={`${r.studio.id}/${r.lessonId}`}>
                        <a className="hero__row" href={`#/${r.studio.id}/${r.lessonId}`} data-verdict={r.attempt.verdict}>
                          <span className="hero__row-mark" aria-hidden="true">
                            {r.attempt.verdict === 'passed' && <Icon name="check" size={16} />}
                          </span>
                          <span className="hero__row-title">{r.title}</span>
                          <span className="hero__row-meta">
                            {r.studio.title}, {VERDICT_TEXT[r.attempt.verdict]}, {agoPhrase(r.attempt.at, now)}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <div className="band band--flip" data-theme={flip}>
        <section className="index__inner purpose" aria-labelledby="purpose-h">
          <header className="index__head">
            <p className="index__mark" aria-hidden="true">
              <span>02</span>
              <span>Purpose</span>
              <span>04 answers</span>
            </p>
            <h2 className="index__h2" id="purpose-h">
              What Odyssey is <em>for</em>
            </h2>
          </header>
          <p className="purpose__lead">Most practice sites tell you only “accepted” or “wrong”. Odyssey is here so that you see why.</p>
          <ul className="purpose__list">
            <li className="purpose__item">
              <h3 className="purpose__q">What it is</h3>
              <p className="purpose__a">
                A free place to learn and practise software engineering in one site: programming, data structures and algorithms, SQL,
                system design, low-level design and engineering practice.
                {totalLessons !== null && totalProblems !== null && (
                  <>
                    {' '}
                    It has {totalLessons.toLocaleString('en')} lessons and {totalProblems.toLocaleString('en')} problems that open in a
                    workspace. Code can be written in Java, C++, Python or JavaScript.
                  </>
                )}
              </p>
            </li>
            <li className="purpose__item">
              <h3 className="purpose__q">Why it exists</h3>
              <p className="purpose__a">
                So that you see why an answer is right or wrong. Your real code runs in this browser. For each test you see the input,
                your output and the expected output, and the actual error when the code is wrong. Then you can watch the run step by
                step, one line at a time, as a 3D simulation.
              </p>
            </li>
            <li className="purpose__item">
              <h3 className="purpose__q">Who it is for</h3>
              <p className="purpose__a">
                Anyone from a beginner writing a first program to someone preparing for interviews. The explanations are written so
                that a newcomer can follow them.
              </p>
            </li>
            <li className="purpose__item">
              <h3 className="purpose__q">What it promises</h3>
              <p className="purpose__a">
                It is free. {visitor ? 'You make an account, and there is nothing to install.' : 'There is no account and nothing to install.'} {HAS_SERVER ? 'Your work is saved to your account and follows you to any browser' : 'Your work stays on your device'}, and nothing tracks you. Every
                source is credited on the <a href="#/credits">Credits page</a>.
              </p>
            </li>
          </ul>
        </section>
      </div>

      <div className="band">
        <section className="index__inner index__studios" aria-labelledby="studios-h">
          <header className="index__head">
            <p className="index__mark" aria-hidden="true">
              <span>03</span>
              <span>Studios</span>
              <span>
                {two(available)} of {two(STUDIOS.length)} open
              </span>
            </p>
            <h2 className="index__h2" id="studios-h">
              Six studios, one for each <em>part</em> of the job
            </h2>
            <p className="index__sub">Each one has lessons to read and real problems to solve, with the machine showing you what it did.</p>
          </header>
          <ul className="index__list">
            {STUDIOS.map((s, i) => (
              <StudioTile key={s.id} n={two(i + 1)} studio={s} facts={visitor && facts[s.id] !== undefined ? { ...(facts[s.id] as StudioFacts), lessonsDone: 0 } : facts[s.id]} passed={counts[s.id as keyof typeof counts].problemsPassed} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      </div>

      <div className="band band--flip" data-theme={flip}>
        <div className="index__inner">
          <section className="index__how" aria-labelledby="how-h">
            <header className="index__head">
              <p className="index__mark" aria-hidden="true">
                <span>04</span>
                <span>Method</span>
                <span>03 moves</span>
              </p>
              <h2 className="index__h2" id="how-h">
                How a problem <em>goes</em>
              </h2>
              <p className="index__sub">The same three moves on every problem, all of them in this browser.</p>
            </header>
            <ol className="index__steps">
              <li className="step">
                <p className="step__n" aria-hidden="true">01</p>
                <div className="step__art step__art--code" aria-hidden="true">
                  <span><i>1</i>function solve({'{'} nums {'}'}) {'{'}</span>
                  <span><i>2</i>  const a = nums.slice();</span>
                  <span data-on="true"><i>3</i>  for (let end = a.length - 1; end &gt; 0; end--) {'{'}</span>
                  <span><i>4</i>    let swapped = false;</span>
                </div>
                <h3 className="step__title">Write the code</h3>
                <p className="step__text">An editor beside the problem, in Java, C++, Python or JavaScript. Nothing to install.</p>
              </li>
              <li className="step">
                <p className="step__n" aria-hidden="true">02</p>
                <div className="step__art step__art--tests" aria-hidden="true">
                  <span><i>Input</i>5, 2, 9, 1, 5, 6</span>
                  <span><i>Your output</i>1, 2, 5, 5, 6, 9</span>
                  <span><i>Expected</i>1, 2, 5, 5, 6, 9</span>
                  <span data-on="true"><Icon name="check" size={16} />Passed</span>
                </div>
                <h3 className="step__title">Run it on the tests</h3>
                <p className="step__text">For every test case you see the input, your output and the expected output, side by side.</p>
              </li>
              <li className="step">
                <p className="step__n" aria-hidden="true">03</p>
                <div className="step__art step__art--sim" aria-hidden="true">
                  {[5, 2, 9, 1, 5, 6].map((v, i) => (
                    <span key={i} data-on={i === 2 || i === 3 ? 'true' : undefined} style={{ ['--h' as string]: String(v / 9) }}>
                      {v}
                    </span>
                  ))}
                </div>
                <h3 className="step__title">Watch it step by step</h3>
                <p className="step__text">Play your own code, or a reference solution, one line at a time in 3D, with every variable shown.</p>
              </li>
            </ol>
          </section>

          <SortNet />

          <section className="index__numbers" aria-label="Odyssey in numbers">
            <p className="index__mark" aria-hidden="true">
              <span>05</span>
              <span>Counted</span>
              <span>from the catalogues in this build</span>
            </p>
            <dl className="index__nums">
              <div className="num num--lead">
                <dt>problems that open in a workspace</dt>
                <dd aria-busy={totalProblems === null || undefined}>{totalProblems === null ? ' ' : totalProblems.toLocaleString('en')}</dd>
              </div>
              <div className="num">
                <dt>lessons across the six studios</dt>
                <dd aria-busy={totalLessons === null || undefined}>{totalLessons === null ? ' ' : totalLessons.toLocaleString('en')}</dd>
              </div>
              <div className="num">
                <dt>languages: Java, C++, Python and JavaScript</dt>
                <dd>4</dd>
              </div>
              <div className="num num--zero">
                <dt>{visitor ? 'rupees to pay, now or later' : 'accounts, sign-ups or servers'}</dt>
                <dd>0</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <div className="band">
        <section className="index__inner index__more" aria-labelledby="more-h">
          <header className="index__head">
            <p className="index__mark" aria-hidden="true">
              <span>06</span>
              <span>Practice</span>
              <span>{two(MORE.length)} ways</span>
            </p>
            <h2 className="index__h2" id="more-h">
              More ways to <em>practise</em>
            </h2>
          </header>
          <ul className="index__ways">
            {MORE.map((m, i) => (
              <li key={m.href}>
                <a className="way" href={m.href}>
                  <span className="way__n" aria-hidden="true">
                    {two(i + 1)}
                  </span>
                  <span className="way__icon">
                    <Icon name={m.icon} size={20} />
                  </span>
                  <span className="way__text">
                    <span className="way__title">
                      {m.title}
                      {m.href === '#/revision' && due > 0 && <span className="way__count">{due} due</span>}
                    </span>
                    <span className="way__line">{m.line}</span>
                  </span>
                  <span className="way__go" aria-hidden="true">
                    <Icon name="chevron" size={16} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="band band--flip index__footer" data-theme={flip}>
        <div className="index__inner index__inner--foot">
          {HAS_SERVER ? (
          <p className="index__foot">
            <strong>Your work is saved to your account.</strong> Sign in on any browser and carry on where you stopped. The person who runs Odyssey can see what is saved, and you can export or delete all of
            it from the <a href="#/progress">Progress page</a>.
          </p>
          ) : (
          <p className="index__foot">
            <strong>Your work stays on this device.</strong> {visitor ? (SHARES ? 'Your code is never sent, and you choose whether to share your progress:' : 'Your account only signs you in, and nothing you do is sent anywhere:') : 'Odyssey has no account and no server:'} progress is kept in this
            browser, and you can export all of it from the <a href="#/progress">Progress page</a>.
          </p>
          )}
          <ul className="index__foot-links">
            <li>
              <a href="#/credits">Credits</a>
            </li>
            <li>
              <a href="#/terms">Terms and privacy</a>
            </li>
            <li>
              <a href="#/settings">Settings</a>
            </li>
            <li>
              <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_KEY_EVENT))}>
                How we know
              </button>
            </li>
          </ul>
        </div>
        <p className="index__wordmark" aria-hidden="true">
          Odyssey
        </p>
      </footer>
    </div>
  );
}

function Figure({ n, of, label, title }: { n: number; of?: number; label: string; title?: string }) {
  return (
    <div className="index__figure" title={title}>
      {/* The label first in the markup, as a definition list requires; the number is drawn above it. */}
      <dt>{label}</dt>
      <dd>
        {n.toLocaleString('en')}
        {of !== undefined && <span className="index__figure-of"> of {of.toLocaleString('en')}</span>}
      </dd>
    </div>
  );
}

/** The returning learner's hero: the lesson or problem they were on is the headline. */
function ContinueHero({ resume, titleOf, onNavigate }: { resume: Resume; titleOf: (studioId: string, lessonId: string) => TitleState; onNavigate: (next: Route) => void }) {
  const { studio, lessonId, attempt } = resume;
  const title = titleOf(studio.id, lessonId);
  const kind = placeKind(lessonId).kind;
  // Until the title arrives, and if it never does, the block still says truthfully what it opens.
  const fallback = `Your last ${studio.title} ${KIND_TEXT[kind]}`;
  const name = title.kind === 'known' ? title.title : fallback;
  const list = isPracticeStudio(studio.id) ? (kind === 'prompt' ? listRoute(studio.id) : 'bank') : null;
  return (
    <section className="hero hero--place" aria-labelledby="hero-h">
      <p className="index__mark">
        <span aria-hidden="true">01</span>
        <span className="hero__label">Continue where you left off</span>
        <span aria-hidden="true">{studio.title}</span>
      </p>
      <h1 className="hero__title" id="hero-h" aria-busy={title.kind === 'loading' || undefined}>
        {name}
      </h1>
      <p className="hero__meta" data-studio={studio.accent}>
        <span className="hero__studio">
          <StudioIcon studio={studio.accent} size={16} />
          {studio.title}, {KIND_TEXT[kind]}
        </span>
        {attempt !== null && (
          <span>
            Last attempt {agoPhrase(attempt.at, new Date())}, {VERDICT_TEXT[attempt.verdict]}
          </span>
        )}
      </p>
      <div className="hero__actions">
        <Button variant="primary" onClick={() => onNavigate({ view: 'studio', studioId: studio.id, lessonId })}>
          Continue <span className="u-visually-hidden">{name}</span>
        </Button>
        <a className="hero__link" href={list === null ? `#/${studio.id}` : `#/${studio.id}/${list}`}>
          {list === null ? `All ${studio.title} lessons` : kind === 'prompt' ? 'All interview prompts' : `All ${studio.title} problems`}
        </a>
      </div>
    </section>
  );
}

/** The new learner's hero: what the place is, one first step, and a way straight into any studio. */
function StartHero({ visitor, onNavigate }: { visitor: boolean; onNavigate: (next: Route) => void }) {
  const [opening, setOpening] = useState(false);
  const start = () => {
    setOpening(true);
    // An Easy problem with a workspace, from the catalogue's own order; the bank itself if that
    // cannot be worked out.
    void resolveEntry('dsa').then((entry) => onNavigate({ view: 'studio', studioId: 'dsa', lessonId: entry.lessonId ?? 'bank' }));
  };
  return (
    <section className="hero" aria-labelledby="hero-h">
      <p className="index__mark" aria-hidden="true">
        <span>01</span>
        <span>Odyssey</span>
        <span>Free. Runs in this browser.</span>
      </p>
      <h1 className="hero__title" id="hero-h">
        Practise software engineering. Watch every line <em>run.</em>
      </h1>
      <p className="hero__lede">
        Odyssey is a free place to learn and practise software engineering, from a first program to system design. You write real
        code, it runs in this browser, and you watch what every line did. {visitor ? 'Nothing to install.' : 'No account, nothing to install.'}
      </p>
      <div className="hero__actions">
        <Button variant="primary" loading={opening} onClick={start}>
          {opening ? 'Opening the problem…' : 'Start the first problem'}
        </Button>
        <button type="button" className="hero__ghost" onClick={() => document.getElementById('studios-h')?.scrollIntoView({ block: 'start' })}>
          Browse the studios
        </button>
      </div>
    </section>
  );
}

function StudioTile({ n, studio, facts, passed, onOpen }: { n: string; studio: Studio; facts: StudioFacts | undefined; passed: number; onOpen: (id: string) => void }) {
  const available = studio.status === 'available';
  const lessons = facts?.lessons ?? null;
  const problems = facts?.problems ?? null;
  const done = facts?.lessonsDone ?? 0;
  return (
    <li className="tile" data-studio={studio.accent} data-status={studio.status}>
      <div className="tile__art">
        <StudioArt name={studio.accent} />
      </div>
      <div className="tile__body">
        <span className="tile__n" aria-hidden="true">
          {n}
        </span>
        <h3 className="tile__title">
          {available ? (
            // The whole tile is this one button (its hit area is stretched over the tile in CSS).
            <button className="tile__link" type="button" onClick={() => onOpen(studio.id)}>
              <span className="u-visually-hidden">Open the</span> {studio.title} <span className="u-visually-hidden">studio</span>
            </button>
          ) : (
            studio.title
          )}
        </h3>
        {available && (
          <span className="tile__go" aria-hidden="true">
            <Icon name="chevron" size={16} />
          </span>
        )}
        <p className="tile__sum">{studio.summary}</p>
        {/* The counts are real; the space is held while they arrive. */}
        {available ? (
          <dl className="tile__counts">
            {problems !== null && problems > 0 && (
              <TileCount n={passed > 0 ? passed : problems} of={passed > 0 ? problems : undefined} mine={passed > 0} label={passed > 0 ? (problems === 1 ? 'problem passed' : 'problems passed') : problems === 1 ? 'problem to solve' : 'problems to solve'} />
            )}
            {lessons !== null && lessons > 0 && (
              <TileCount n={done > 0 ? done : lessons} of={done > 0 ? lessons : undefined} mine={done > 0} label={done > 0 ? (lessons === 1 ? 'lesson complete' : 'lessons complete') : lessons === 1 ? 'lesson' : 'lessons'} />
            )}
          </dl>
        ) : (
          <p className="tile__planned">Not built yet</p>
        )}
      </div>
    </li>
  );
}

/** One count on a tile. The count of problems is of those that open in a workspace, which is fewer than a bank lists. */
function TileCount({ n, of, mine, label }: { n: number; of: number | undefined; mine: boolean; label: string }) {
  return (
    <div className="tile__count" data-mine={mine || undefined}>
      <dt>{label}</dt>
      <dd>
        {n.toLocaleString('en')}
        {of !== undefined && <span className="tile__of"> of {of.toLocaleString('en')}</span>}
      </dd>
    </div>
  );
}
