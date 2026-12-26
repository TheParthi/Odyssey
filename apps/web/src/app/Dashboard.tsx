import { readLocal } from '@odyssey/persistence';
import { lessonStatus, studioCompletion } from '@odyssey/progress';
import { HAS_SERVER } from '../account/apiBase.js';
import { eraseSaved } from '../account/cloud.js';
import { ACCOUNTS_ON, SHARING_ON } from '../account/config.js';
import { useSession } from '../account/session.js';
import { Button, Icon, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { STUDIOS } from '../studios/registry.js';
import { subscribeDiagnostics, type Diagnostics } from './diagnostics.js';
import { collectLearnerData, deleteLearnerData, type DeleteReport } from './learnerData.js';
import { useProgress } from '../studios/sql/useProgress.js';
import { allLessons, lessonsOf } from './curricula.js';
import { BANK_KEYS } from './bankKeys.js';
import { decodeBank } from '../studios/dsa/bank/bankStore.js';
import { countsByStudio, streakDays } from '../practice/model/attempts.js';
import { useAttempts } from '../practice/useAttempts.js';
import { useDueCount } from '../practice/useDueCount.js';
import { ActivityGrid } from './ActivityGrid.js';
import './Dashboard.css';

/** `import.meta.env.DEV` written here, not only inside SHARING_ON, so a production build drops the sharing code from this file too. */
const SHARES = import.meta.env.DEV && SHARING_ON;

/** Problems the learner ticked done across the banks; an unreadable list counts as none here. */
function tickedInBanks(): number {
  return Object.values(BANK_KEYS).reduce((n, key) => {
    const d = readLocal(key, decodeBank);
    return n + (d.kind === 'ok' ? d.value.done.length : 0);
  }, 0);
}

/**
 * Where the learner is, across every studio.
 *
 * The honesty problem on a progress screen is specific: a completion figure is the easiest
 * number in a learning product to inflate, and the usual inflation is counting everything the
 * same. Odyssey already distinguishes **settled** from **verified** — an exercise Odyssey
 * checked by running something, against one the learner marked themselves — and this screen
 * keeps them apart rather than adding them up.
 *
 * It also states what the number does not mean. Finishing exercises is not mastery, and a
 * dashboard that implies otherwise is the thing `AC-MVP-26` was written against.
 */
export function Dashboard({
  onOpenStudio,
  onOpenProjects,
  children,
}: {
  onOpenStudio: (id: string) => void;
  onOpenProjects: () => void;
  /** The practice record, drawn between the studios and the stored-data controls. */
  children?: ReactNode;
}) {
  const { progress, load, exportJson } = useProgress();
  const [cleared, setCleared] = useState<DeleteReport | null>(null);
  const [erasing, setErasing] = useState<'idle' | 'busy' | 'failed'>('idle');
  const session = useSession();
  const uid = session.kind === 'in' ? session.user.uid : null;
  /** What became of the summary this person shared, once they asked for everything to go. */
  const [copy, setCopy] = useState<'gone' | 'left' | null>(null);
  const [diag, setDiag] = useState<Diagnostics | null>(null);

  useEffect(() => subscribeDiagnostics(setDiag), []);

  const rows = useMemo(
    () =>
      STUDIOS.map((s) => {
        const lessons = lessonsOf(s.id);
        const completion = studioCompletion(progress, [...lessons]);
        // "Started" means the learner did something, not that the studio opened a lesson for
        // them: a studio records `lesson-opened` as soon as you arrive, so counting any lesson
        // record made a brand-new profile report work in progress. An attempt is the evidence.
        const started = lessons.filter((l) => {
          const rec = progress.lessons[l.id];
          if (rec === undefined) return false;
          return l.exerciseIds.some((id) => (rec.exercises[id]?.attempts.length ?? 0) > 0);
        }).length;
        const done = lessons.filter(
          (l) => lessonStatus(progress, l.id, [...l.exerciseIds]) === 'complete',
        ).length;
        return { studio: s, lessons: lessons.length, started, done, completion };
      }),
    [progress],
  );

  const totals = useMemo(() => {
    const lessons = allLessons();
    const c = studioCompletion(progress, [...lessons]);
    return { lessons: lessons.length, ...c };
  }, [progress]);

  const touched = rows.some((r) => r.started > 0);
  /* The rows above count lesson exercises only. Someone who has only worked in the problem banks
     has still done something, and "Nothing recorded yet" would be untrue. */
  const { attempts } = useAttempts();
  const ticked = useMemo(() => tickedInBanks(), [cleared]);
  const due = useDueCount();
  const streak = streakDays(attempts);
  const passed = Object.values(countsByStudio(attempts)).reduce((n, c) => n + c.problemsPassed, 0);
  const selfMarked = totals.settled - totals.verified;
  const doneLessons = rows.reduce((n, r) => n + r.done, 0);
  const first = rows[0];

  function download() {
    // Everything, not only the progress record: the project work and the saved SQL are the
    // parts someone would most mind losing, and they were missing from this file.
    const bundle = collectLearnerData(exportJson(), undefined, HAS_SERVER ? uid : null);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `odyssey-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function forget() {
    // Before the keys go, and whatever they said: after this there must be no copy anywhere.
    // Only where sharing exists (SHARING_ON, never in production) is there a copy anywhere else.
    if (SHARES && uid !== null)
      import('../share/send.js')
        .then((m) => m.removeSummary(uid))
        .then(() => setCopy('gone'), () => setCopy('left'));
    if (!HAS_SERVER) return setCleared(deleteLearnerData());
    // The server first: unless it confirms, nothing is deleted here and they are told so.
    setErasing('busy');
    setCleared(null);
    eraseSaved().then(
      (report) => {
        setErasing('idle');
        setCleared(report);
      },
      () => setErasing('failed'),
    );
  }

  return (
    <div className="dash">
      <div className="dash__inner">
        <header className="dash__head">
          {/* A line of readings, as on the home page: what this page counts, and where it is kept. */}
          <p className="dash__mark">
            <span>Progress</span>
            <span>
              {totals.lessons} lessons, {totals.total} exercises
            </span>
            <span>{HAS_SERVER ? 'Saved to your account' : 'Kept in this browser'}</span>
          </p>
          <h1 className="dash__title">
            Where you <em>are</em>
          </h1>
        </header>

        {load.kind === 'lost' && (
          <StateMessage
            kind="lost"
            heading="Your earlier progress is not here."
            next="Nothing can recover it, and nothing was sent anywhere. If you exported a file before, it still has your work."
          >
            <p>
              {`This browser was last used with Odyssey on ${load.lastSeenAt.slice(0, 10)}, but the stored record is gone — usually because site data was cleared.`}
            </p>
          </StateMessage>
        )}
        {load.kind === 'unreadable' && (
          <StateMessage
            kind="lost"
            heading="The stored progress could not be read."
            next="Starting fresh is the only option. Your old record is left untouched in case it can be recovered by hand."
          >
            {/* The specific reason, not a generic one. The store knows which field is wrong and
                which version it found, and a learner who can read "version 99" has something
                to act on — a build this old can be reinstalled. */}
            <p className="dash__detail">{load.detail}</p>
          </StateMessage>
        )}

        <div className="dash__top" data-solo={attempts.length > 0 ? undefined : 'true'}>
          {!touched && (attempts.length > 0 || ticked > 0) ? (
            <StateMessage
              kind="empty"
              heading="No lesson exercises recorded yet."
              next="The figures here fill in as you work through lessons."
            >
              <p>
                The studios below count lessons only. Your problem bank work is kept separately:
                {attempts.length > 0
                  ? ` ${String(attempts.length)} judged ${attempts.length === 1 ? 'attempt is' : 'attempts are'} listed under Practice record`
                  : ''}
                {attempts.length > 0 && ticked > 0 ? ', and' : ''}
                {ticked > 0 ? ` ${String(ticked)} ${ticked === 1 ? 'problem is' : 'problems are'} marked done by you` : ''}.
              </p>
            </StateMessage>
          ) : !touched ? (
            <div className="dash__blank">
              {/* The figure a new learner really has, set as large as a filled one would be. */}
              <p className="dash__zero" aria-hidden="true">
                <span className="dash__zero-n">0</span>
                <span className="dash__zero-of">of {totals.total} exercises done</span>
              </p>
              <StateMessage
                kind="empty"
                heading="Nothing recorded yet."
                next="Open a studio and work through a lesson; this page fills in as you go."
                action={
                  first !== undefined ? (
                    <Button variant="primary" onClick={() => onOpenStudio(first.studio.id)}>
                      Begin with {first.studio.title}
                    </Button>
                  ) : undefined
                }
              >
                <p>
                  Six studios, {totals.lessons} lessons. Progress is kept in this browser{SHARES ? '.' : ' and nowhere else.'}
                </p>
              </StateMessage>
            </div>
          ) : (
            <section className="dash__totals dash__well" aria-labelledby="dash-totals">
              <h2 className="dash__h3" id="dash-totals">
                Lesson exercises, across every studio
              </h2>
              <dl className="dash__figures">
                <div className="dash__figure dash__figure--lead">
                  <dt>exercises done</dt>
                  <dd>
                    {totals.settled} <span className="dash__of">of {totals.total}</span>
                  </dd>
                </div>
                <div className="dash__figure">
                  <dt>
                    <span className="dash__swatch" data-kind="verified" aria-hidden="true" />
                    of those, verified by Odyssey
                  </dt>
                  <dd>{totals.verified}</dd>
                </div>
                <div className="dash__figure">
                  <dt>
                    <span className="dash__swatch" data-kind="self" aria-hidden="true" />
                    marked by you
                  </dt>
                  <dd>{selfMarked}</dd>
                </div>
              </dl>
              {/* One bar, two kinds of done, drawn differently: solid for what Odyssey checked,
                  hatched for what the learner marked. The figures above carry the same numbers. */}
              <div
                className="dash__split"
                data-empty={totals.settled === 0}
                role="img"
                aria-label={`${String(totals.verified)} verified by Odyssey and ${String(selfMarked)} marked by you, of ${String(totals.total)} exercises`}
                style={{
                  ['--verified' as string]: String(totals.total === 0 ? 0 : totals.verified / totals.total),
                  ['--self' as string]: String(totals.total === 0 ? 0 : selfMarked / totals.total),
                }}
              >
                <span className="dash__split-seg" data-kind="verified" />
                <span className="dash__split-seg" data-kind="self" />
              </div>
              <div className="dash__notes">
                <p className="dash__caveat u-measure">
                  <strong>Verified</strong> was checked by running it. <strong>Marked by you</strong> is your own
                  judgement of a written answer, which Odyssey does not grade.
                </p>
                <details className="dash__why">
                  <summary>Why the two are kept apart</summary>
                  <p className="u-measure">
                    Verified means Odyssey ran something to check the answer: a query, a program, a set of operations. A
                    written answer cannot be checked that way, and Odyssey does not pretend to. Adding the two together
                    would make the larger number look like evidence.
                  </p>
                </details>
              </div>
            </section>
          )}

          {attempts.length > 0 && (
            <section className="dash__practice dash__well" aria-labelledby="dash-practice">
              <h2 className="dash__h3" id="dash-practice">
                Problem practice
              </h2>
              <dl className="dash__figures">
                <div className="dash__figure">
                  <dt>{passed === 1 ? 'problem passed' : 'problems passed'}</dt>
                  <dd>{passed}</dd>
                </div>
                {due > 0 && (
                  <div className="dash__figure">
                    <dt>due for revision</dt>
                    <dd>{due}</dd>
                  </div>
                )}
                {streak > 0 && (
                  <div className="dash__figure" title="Days in a row, ending today or yesterday, with at least one judged attempt">
                    <dt>{streak === 1 ? 'day in a row' : 'days in a row'}</dt>
                    <dd>{streak}</dd>
                  </div>
                )}
              </dl>
              <ActivityGrid attempts={attempts} weeks={18} />
            </section>
          )}
        </div>

        <section className="dash__studios" aria-labelledby="dash-studios">
          <header className="dash__sec">
            <h2 className="dash__h" id="dash-studios">
              Studios
            </h2>
            <p className="dash__sec-note">
              {doneLessons} of {totals.lessons} lessons complete
            </p>
          </header>
          <ul className="dash__list dash__well">
            {rows.map((r, i) => (
              <li className="dash__row" key={r.studio.id} data-studio={r.studio.accent} data-started={r.started > 0}>
                <span className="dash__n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="dash__row-text">
                  <h3 className="dash__row-title">{r.studio.title}</h3>
                  <p className="dash__row-stat">
                    {r.done} of {r.lessons} lesson{r.lessons === 1 ? '' : 's'} complete
                    {r.started > r.done ? `, ${r.started - r.done} started` : ''}
                  </p>
                </div>
                <span
                  className="dash__bar"
                  aria-hidden="true"
                  data-empty={r.done === 0}
                  style={{ ['--fill' as string]: String(r.lessons === 0 ? 0 : r.done / r.lessons) }}
                />
                {/* The whole row is this one button (stretched over the row in CSS). */}
                <button className="dash__go" type="button" onClick={() => onOpenStudio(r.studio.id)}>
                  {r.started === 0 ? 'Start' : 'Continue'} <span className="u-visually-hidden">{r.studio.title}</span>
                  <span className="dash__go-mark" aria-hidden="true">
                    <Icon name="chevron" size={16} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="dash__lab">
            <p className="dash__lab-text u-measure">
              The <strong>Project Lab</strong> is one long piece of work rather than a set of
              lessons, so it is not counted above.
            </p>
            <Button variant="quiet" onClick={onOpenProjects}>
              Open the Project Lab
            </Button>
          </div>
        </section>

        {children}

        <section className="dash__data" aria-labelledby="dash-data">
          <h2 className="dash__h dash__h--quiet" id="dash-data">
            Your data
          </h2>
          <div className="dash__data-body">
          {/* `data-dash` so a test can name THIS paragraph. The class is shared with several
              others now, and a test that matches four paragraphs is a test about nothing. */}
          {HAS_SERVER ? (
          <p className="dash__data-text u-measure" data-dash="saved">
            Everything above is <strong>saved to your account</strong>, with a copy in this browser while you are signed in. The person who runs
            Odyssey can see it. Clearing this browser does not remove it.
          </p>
          ) : (
          <p className="dash__data-text u-measure" data-dash="storage">
            Everything above is stored in <strong>this browser, on this device</strong>. {SHARES ? 'Only a short summary is shared, if you said yes to that on your Account page. Your work itself is never sent,' : ACCOUNTS_ON ? 'Your account only signs you in, and there is no server: nothing you do here is sent anywhere,' : 'There is no account and no server: nothing you do here is sent anywhere,'} which also means
            nobody can recover it for you. Clearing site data removes it.
          </p>
          )}
          <p className="dash__data-text u-measure">
            The export is <strong>everything</strong>: this progress record, your project work
            and decision journal, the SQL you saved in each lesson, and your preferences. The
            delete is the same list.{SHARES ? ' It also deletes the summary you shared, if you did. Your account itself stays.' : HAS_SERVER ? ' It deletes the saved copy on the server too, on every device. It cannot be undone. Your account itself stays.' : ACCOUNTS_ON && ' Your account itself stays.'}
          </p>
          <div className="dash__actions">
            <Button onClick={download}>Export all my data</Button>
            <Button variant="quiet" loading={erasing === 'busy'} onClick={forget}>
              {erasing === 'busy' ? 'Deleting…' : 'Delete everything stored'}
            </Button>
          </div>
          {erasing === 'failed' && (
            <p className="dash__cleared" role="alert">
              The deletion was not confirmed, so your work is still in this browser. Check your connection and try again.
            </p>
          )}
          {cleared !== null && (
            <p className="dash__cleared" role="status">
              Deleted {cleared.removed.length}{' '}
              {cleared.removed.length === 1 ? 'stored item' : 'stored items'}.
              {cleared.failed.length > 0
                ? ` ${String(cleared.failed.length)} could not be removed, and this browser did not say why.`
                : ''}{' '}
              Reload the page to start fresh — what is on screen now is the copy already in
              memory.
            </p>
          )}
          {SHARES && copy !== null && (
            <p className="dash__cleared" role="status">
              {copy === 'gone' ? 'No shared summary is left either.' : 'The summary you shared could not be deleted. Check your connection and press the button again.'}
            </p>
          )}
          </div>
        </section>

        {diag !== null && (
          <section className="dash__diag" aria-labelledby="dash-diag">
            <h2 className="dash__h dash__h--quiet" id="dash-diag">
              What is running
            </h2>
            <div className="dash__data-body">
            <p className="dash__data-text u-measure">
              Counted since this page loaded, and reset by a reload. It is here because a
              defect once started a second database engine every time you left a studio and
              came back, and nothing in the product could have told you: <strong>engines
              started</strong> should be 0 or 1, never more.
            </p>
            <dl className="dash__diag-figures">
              <div className="dash__diag-fig">
                <dt>Engines started</dt>
                <dd className="u-mono" data-diag="engines">
                  {diag.enginesStarted}
                </dd>
              </div>
              <div className="dash__diag-fig">
                <dt>Database engine now</dt>
                <dd className="u-mono" data-diag="engine-tag">
                  {diag.engineTag ?? 'none running'}
                </dd>
              </div>
              {diag.workers.map((w) => (
                <div className="dash__diag-fig" key={w.name}>
                  <dt>{w.name}</dt>
                  <dd className="u-mono" data-diag={`worker:${w.name}`}>
                    {w.live} running, {w.started} started
                  </dd>
                </div>
              ))}
            </dl>
            {diag.workers.length === 0 && (
              <p className="dash__diag-none">
                No background threads have been started this session.
              </p>
            )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
