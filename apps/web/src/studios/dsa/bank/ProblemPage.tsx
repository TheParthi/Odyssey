import { ALGORITHM_BY_ID, ALGORITHM_FOR_PROBLEM, LESSONS, MAX_STEPS, foreignSupport, type AlgorithmDef, type Lesson } from '@odyssey/engine-dsa/algo';
import { Button, ProvenanceMark, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CompaniesAsked } from '../../../app/CompaniesAsked.js';
import { SourcesLine } from '../../../app/SourcesLine.js';
import { TIER_LABELS } from '../../../app/lists/difficulty.js';
import { RichText } from '../../../learning/RichText.js';
import type { CatalogueEntry, Flag } from '../../../content/dsa-bank/catalogue-source.js';
import { Playground } from './Playground.js';
import { SolutionPanel } from './SolutionPanel.js';
import { localDate, parseRevision, type useBank } from './bankStore.js';
import { DSA_TIER, DSA_TOPIC_OTHER, dsaTopic, dsaTopicOf } from './lists.js';
import { statusOf } from './status.js';
import { draftKey, readDraft, writeDraft } from '../../../ide/drafts.js';
import { writeLanguage } from '../../../ide/languagePreference.js';
import type { LanguageId } from '../../../ide/languages.js';
import { ActionsProvider, type ActionSet } from '../../../problem/actionsContext.js';
import { FullscreenButton, ProblemActions, useProblemShortcuts } from '../../../problem/IdeToolbar.js';
import { LeftTabs } from '../../../problem/LeftTabs.js';
import { NotesPanel } from '../../../problem/NotesPanel.js';
import type { PracticeEvent } from '../../../problem/PracticeBench.js';
import { PredictQuiz } from '../../../problem/PredictQuiz.js';
import { DifficultyChip, ProblemBar } from '../../../problem/ProblemBar.js';
import { ProblemLayout, type PhonePane } from '../../../problem/ProblemLayout.js';
import { SolutionReveal } from '../../../problem/SolutionReveal.js';
import { AttemptNotSaved, FixAndRunAgain, SubmissionTooLong } from '../../../problem/StepIndicator.js';
import { SubmissionsList } from '../../../problem/SubmissionsList.js';
import type { Difficulty, Submission, Verdict } from '../../../problem/types.js';
import { useBreakpoint, useMediaQuery } from '../../../problem/useMedia.js';
import { difficultyFrom } from '../../../problem/difficulty.js';
import { followStep, NO_EVENTS, stepState, type ProgressEvents } from '../../../problem/progress.js';
import { showStep } from '../../../problem/showStep.js';
import { SimOpenContext, SimWorkspace, type SimOpen } from '../../../sim/SimWorkspace.js';
import type { SimLang } from '../../../sim/model.js';
import { readLanguage } from '../../../ide/languagePreference.js';
import { fromBank, useBankNote } from '../../../problem/bankAdapters.js';
import { recordAttempt, useTimedLock } from '../../../practice/index.js';

type Bank = ReturnType<typeof useBank>;

const TIER: Record<string, 1 | 2 | 3> = { Basic: 1, Easy: 1, Core: 2, Medium: 2, Pro: 3, Hard: 3 };
/** The tier for the glyph; the label stays exactly as the source printed it. */
export const difficultyOf = (d: string | null): Difficulty => ({ tier: d === null ? null : (TIER[d] ?? null), label: d });

/** What has really happened on this problem in this visit; drives the step indicator (UI standard §13). */

export function ProblemPage({
  entry,
  catalogue,
  bank,
  onOpen,
  onBack,
  onSheet,
}: {
  entry: CatalogueEntry;
  catalogue: ReadonlyArray<CatalogueEntry>;
  bank: Bank;
  onOpen: (id: string) => void;
  onBack: () => void;
  /** Present when the learner came from the Odyssey Sheet: offers the way back to it. */
  onSheet?: (() => void) | undefined;
}) {
  const algoId = ALGORITHM_FOR_PROBLEM.get(entry.id);
  const def = algoId === undefined ? undefined : ALGORITHM_BY_ID.get(algoId);
  const lesson = def === undefined ? LESSONS.find((l) => l.catalogueIds.includes(entry.id)) : undefined;
  const { opened } = bank;

  useEffect(() => {
    opened(entry.id);
  }, [entry.id, opened]);

  // Previous and next follow the bank's own order: the topic's problems, easiest first, each
  // difficulty in the catalogue's order (the same sort as bankItems in BankView.tsx).
  const inTopic = useMemo(() => {
    const topic = dsaTopicOf(entry);
    const rank = (e: CatalogueEntry) => (e.difficulty === null ? 3 : ((DSA_TIER[e.difficulty] ?? 4) - 1));
    return catalogue
      .map((e, i) => ({ e, i }))
      .filter((x) => dsaTopicOf(x.e) === topic)
      .sort((a, b) => rank(a.e) - rank(b.e) || a.i - b.i)
      .map((x) => x.e);
  }, [catalogue, entry]);
  const pos = inTopic.findIndex((e) => e.id === entry.id);
  const prev = pos > 0 ? inTopic[pos - 1] : undefined;
  const next = inTopic[pos + 1];

  if (lesson !== undefined) return <LessonPage entry={entry} lesson={lesson} catalogue={catalogue} bank={bank} onOpen={onOpen} onBack={onBack} onSheet={onSheet} prev={prev} next={next} />;
  return <FramedProblem entry={entry} def={def} catalogue={catalogue} bank={bank} onOpen={onOpen} onBack={onBack} onSheet={onSheet} prev={prev} next={next} />;
}

type NavProps = {
  entry: CatalogueEntry;
  bank: Bank;
  onOpen: (id: string) => void;
  onBack: () => void;
  onSheet?: (() => void) | undefined;
  prev: CatalogueEntry | undefined;
  next: CatalogueEntry | undefined;
};

/** How many workspace problems of the topic the lesson page lists beside the text. */
const IN_TOPIC_SHOWN = 8;

/**
 * A lesson is reading, not a problem: no editor and no steps. It stands in the same frame as a
 * problem (the bar with the way back, the title, the star, Done and the neighbours in the topic),
 * with the text at reading measure on the left and, on the right, the problems of the same topic
 * that have a workspace, so the reading leads straight to practice. Nothing here is written for
 * the page: the list is the catalogue's, the text is the lesson's.
 */
function LessonPage({ entry, lesson, catalogue, bank, onOpen, onBack, onSheet, prev, next }: NavProps & { lesson: Lesson; catalogue: ReadonlyArray<CatalogueEntry> }) {
  const bp = useBreakpoint();
  const topic = dsaTopicOf(entry);
  // The topic's problems that open a workspace, in the bank's order: easiest first, each
  // difficulty in the catalogue's order.
  const practise = useMemo(() => {
    const rank = (e: CatalogueEntry) => (e.difficulty === null ? 3 : ((DSA_TIER[e.difficulty] ?? 4) - 1));
    return catalogue
      .map((e, i) => ({ e, i }))
      .filter((x) => x.e.id !== entry.id && dsaTopicOf(x.e) === topic && ALGORITHM_FOR_PROBLEM.has(x.e.id))
      .sort((a, b) => rank(a.e) - rank(b.e) || a.i - b.i)
      .map((x) => x.e);
  }, [catalogue, entry.id, topic]);
  const shown = practise.slice(0, IN_TOPIC_SHOWN);
  const side = (
    <aside className="blesson__side" aria-label="Practice and marks">
      <section className="blesson__block" aria-labelledby="blesson-topic">
        <h3 className="blesson__label" id="blesson-topic">
          In this topic
        </h3>
        <p className="blesson__topic">{topic}</p>
        {shown.length > 0 ? (
          <>
            <p className="bprob__meta">
              {practise.length === 1 ? 'One problem in this topic opens a workspace.' : `${practise.length.toLocaleString('en')} problems in this topic open a workspace.`}
              {practise.length > shown.length ? ` The first ${shown.length}, easiest first:` : ''}
            </p>
            <ol className="blesson__next">
              {shown.map((e) => (
                <li key={e.id}>
                  <button type="button" className="blesson__go" onClick={() => onOpen(e.id)}>
                    <span className="blesson__go-title">{e.title}</span>
                    <DifficultyChip difficulty={difficultyFrom(e.difficulty)} />
                  </button>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="bprob__meta">No problem in this topic has a workspace yet.</p>
        )}
        <div className="bprob__marks">
          <Button onClick={onBack}>All problems</Button>
        </div>
      </section>
      <section className="blesson__block" aria-labelledby="blesson-marks">
        <h3 className="blesson__label" id="blesson-marks">
          Your marks
        </h3>
        <Marks entry={entry} bank={bank} />
      </section>
      <section className="blesson__block" aria-labelledby="blesson-sources">
        <h3 className="blesson__label" id="blesson-sources">
          Sources
        </h3>
        <Sources entry={entry} />
      </section>
    </aside>
  );
  // "Back to the sheet" for a learner who came from the sheet, "Back to All problems" otherwise.
  const back = onSheet !== undefined ? { label: 'the sheet', onClick: onSheet } : { label: 'All problems', onClick: onBack };
  return (
    <ProblemLayout
      resetKey={entry.id}
      studio="dsa"
      bar={
        <ProblemBar
          title={entry.title}
          difficulty={difficultyFrom(entry.difficulty)}
          back={back}
          {...(prev === undefined ? {} : { prev: { title: prev.title, onClick: () => onOpen(prev.id) } })}
          {...(next === undefined ? {} : { next: { title: next.title, onClick: () => onOpen(next.id) } })}
          star={{ on: bank.state.bookmarked.includes(entry.id), toggle: () => bank.toggleBookmark(entry.id) }}
          done={{ on: bank.state.done.includes(entry.id), toggle: () => bank.toggleDone(entry.id) }}
        />
      }
      left={
        <div className="ptabs__panel blesson__page">
          <article className="blesson__read" aria-labelledby="bprob-title">
            <header className="bprob__head">
              <h3 className="bprob__title pprob__title" id="bprob-title">
                {entry.title}
              </h3>
              <Meta entry={entry} />
            </header>
            <LessonBody lesson={lesson} onOpen={onOpen} />
            <p className="bprob__evidence">This is a lesson, not a problem: the text above is Odyssey's own and has not had a human educational review yet.</p>
          </article>
          {/* A phone has one column: what to practise next follows the reading. */}
          {bp === 'phone' && side}
        </div>
      }
      phoneSingle
      right={bp === 'phone' ? null : side}
    />
  );
}

/**
 * Topic, difficulty, the data flags, and one line to the credits. The per-problem source credit
 * (which list, which row, the publisher's name) moved to `#/credits`, in full: the owner asked
 * for the brand names off every problem line, and `credits.ts` is where they now live.
 */
function About({ entry }: { entry: CatalogueEntry }) {
  return (
    <>
      <Meta entry={entry} />
      <Sources entry={entry} />
    </>
  );
}

/** Topic, difficulty, and what kind of entry the source lists it as. */
function Meta({ entry }: { entry: CatalogueEntry }) {
  return (
    <p className="bprob__meta">
      {dsaTopicOf(entry)}
      {entry.difficulty !== null ? `, ${TIER_LABELS[(DSA_TIER[entry.difficulty] ?? 1) - 1] ?? ''}` : ', difficulty not given by either source'}
      {entry.kind !== 'problem' ? ` — listed as ${entry.kind}` : ''}
    </p>
  );
}

/** The one line to the credits, and what the catalogue flags about this entry. */
function Sources({ entry }: { entry: CatalogueEntry }) {
  return (
    <>
      {/* One neutral line, not a list of source names on every problem (owner, 2026-12-11).
          Everything the list of names used to say — which list, what was taken, the licence and
          the link — is on #/credits; the page a problem was found on stays here, unbranded. */}
      <SourcesLine
        creditId={entry.tuf !== null ? 'dsa-checklist' : entry.a2z.length > 0 ? 'a2z-sheet' : 'dsa-site-check'}
        {...(entry.addedFrom !== undefined
          ? {
              extra: {
                url: entry.addedFrom.url,
                label: 'the page it was found on',
                // The recorded basis is kept in the catalogue; it is not printed, because it
                // names the site it was read on and this line must not.
                note: `${entry.flags.includes('moved-from-sql-checklist') ? 'Moved from the SQL list' : 'Found during the source check'} (${entry.addedFrom.checked}):`,
              },
            }
          : {})}
      />
      {entry.flags.length > 0 && <ul className="bprob__flags">{entry.flags.map((f) => <li key={f}>{FLAG_TEXT[f]}</li>)}</ul>}
    </>
  );
}

function StatusLadder({ entry }: { entry: CatalogueEntry }) {
  return (
    <section className="bprob__status" aria-labelledby="bprob-status">
      <h3 id="bprob-status" className="bprob__h3">
        Where this problem stands
      </h3>
      <ol className="bprob__ladder">
        {statusOf(entry).map((s) => (
          <li key={s.id} data-holds={s.holds}>
            <span className="bprob__state">
              {s.holds ? 'Yes' : 'No'} — {s.label}
            </span>
            <span className="bprob__basis">{s.basis}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Done, bookmark and the revision queue: the bank's own marks. */
function Marks({ entry, bank }: { entry: CatalogueEntry; bank: Bank }) {
  const revision = parseRevision(bank.state.revision[entry.id]);
  const today = localDate();
  return (
    <div className="bprob__marks">
      <Button onClick={() => bank.toggleDone(entry.id)} aria-pressed={bank.state.done.includes(entry.id)}>
        {bank.state.done.includes(entry.id) ? 'Marked done' : 'Mark done'}
      </Button>
      <Button variant="quiet" onClick={() => bank.toggleBookmark(entry.id)} aria-pressed={bank.state.bookmarked.includes(entry.id)}>
        {bank.state.bookmarked.includes(entry.id) ? 'Bookmarked' : 'Bookmark'}
      </Button>
      <Button variant="quiet" onClick={() => bank.scheduleRevision(entry.id, today)}>
        {revision === null ? 'Add to revision queue' : 'Reviewed — schedule the next one'}
      </Button>
      {revision !== null && (
        <span className="bprob__due">
          Next revision {revision.due} (review {revision.reviews + 1}){' '}
          <button type="button" className="bprob__link" onClick={() => bank.clearRevision(entry.id)}>
            remove
          </button>
        </span>
      )}
    </div>
  );
}

function Evidence({ entry, bank }: { entry: CatalogueEntry; bank: Bank }) {
  const at = bank.state.passed[entry.id];
  if (at === undefined) return null;
  return <p className="bprob__evidence">Your code passed every example in the playground on {localDate(new Date(at))}.</p>;
}

const TABS = ['problem', 'solution', 'submissions', 'notes'] as const;

/** The problem in the shared frame: the question on the left, the bench on the right (art direction Part 2). */
function FramedProblem({ entry, def, catalogue, bank, onOpen, onBack, onSheet, prev, next }: NavProps & { def: AlgorithmDef<never, never> | undefined; catalogue: ReadonlyArray<CatalogueEntry> }) {
  const bp = useBreakpoint();
  // Below 1440 the left pane is too narrow for four tabs: the last folds into "More".
  const narrow = useMediaQuery('(max-width: 1439.98px)');
  const [tab, setTab] = useState<string>('problem');
  const [pane, setPane] = useState<PhonePane>('problem');
  const [fullscreen, setFullscreen] = useState(false);
  const [benchKey, setBenchKey] = useState(0);
  const first = def?.examples[0];
  const [raw, setRaw] = useState<Readonly<Record<string, string>>>(() => ({ ...(first?.raw ?? {}) }));
  const [p, setP] = useState<ProgressEvents>(NO_EVENTS);
  const mark = (k: 'read' | 'hints' | 'quiz' | 'edited' | 'reviewed') => setP((x) => (x[k] ? x : { ...x, [k]: true }));
  const note = useBankNote(bank, entry.id);
  const history = bank.state.submissions[entry.id] ?? [];
  const { locked, mode } = useTimedLock();
  const startedAt = useRef(Date.now());
  const hintsUsed = bank.state.hints[entry.id] ?? 0;
  const [attemptRefused, setAttemptRefused] = useState(false);
  const [tooLong, setTooLong] = useState(false);
  const attempted = p.lastRun !== null || p.lastSubmit !== null || bank.state.passed[entry.id] !== undefined || history.length > 0;

  const onEvent = (e: PracticeEvent) => {
    if (e.kind === 'edited') mark('edited');
    else if (e.kind === 'ran') {
      const r = e.summary.verdict === 'accepted' ? 'pass' : 'fail';
      setP((x) => ({ ...x, lastRun: r, latest: r }));
    } else if (e.kind === 'simulated') {
      // A simulation is not judged, so it ticks nothing and fails nothing. It is still a real
      // event for step 4 ("Run or simulate"): the bar moves the learner there, unticked.
      setP((x) => (x.simulated ? x : { ...x, simulated: true }));
    } else {
      const r = e.summary.verdict === 'accepted' ? 'pass' : 'fail';
      setP((x) => ({ ...x, lastSubmit: r, latest: r }));
      const at = new Date();
      // The code and verdict are kept with the bank's submissions; the practice record keeps the
      // attempt (time, hints, mode). Different facts, so nothing is stored twice.
      setTooLong(!bank.addSubmission(entry.id, { at: at.toISOString(), lang: e.lang, verdict: e.summary.verdict, passed: e.summary.passed, total: e.summary.total, code: e.code }));
      const judged = e.summary.total > 0;
      const outcome = recordAttempt({
        studio: 'dsa',
        problemId: entry.id,
        language: e.lang,
        at: at.toISOString(),
        timeMs: at.getTime() - startedAt.current,
        hintsUsed,
        verdict: !judged ? 'not-judged' : e.summary.verdict === 'accepted' ? 'passed' : 'failed',
        mode,
      });
      setAttemptRefused(outcome === 'refused');
    }
  };

  const openTab = (id: string) => {
    setTab(id);
    if (id === 'solution' && attempted) mark('reviewed');
    if (bp === 'phone') setPane('problem');
  };

  const { current, failed } = stepState('problem', p);
  // Which step's material the left pane is showing. It follows real progress, and a click on the
  // step bar moves it: the bar is how the learner navigates the task, not a read-out.
  const [view, setView] = useState(current);
  const [sim, setSimState] = useState<SimOpen | null>(null);
  const [simKey, setSimKey] = useState(0);
  const setSim = (open: SimOpen) => {
    setSimKey((k) => k + 1);
    setSimState(open);
  };

  const lastCurrent = useRef(current);
  if (lastCurrent.current !== current) {
    const next = followStep(view, lastCurrent.current, current);
    lastCurrent.current = current;
    if (view !== next) setView(next);
  }
  const goStep = (id: string) => {
    setView(id);
    if (id === 'understand' || id === 'plan') openTab('problem');
    else if (id === 'review') openTab('solution');
    else if (bp === 'phone') setPane('code');
    showStep(id === 'understand' ? 'top' : id === 'plan' ? 'hints' : id === 'code' ? 'editor' : id === 'run' ? 'results' : id === 'submit' ? 'submit' : 'none');
  };

  const back = onSheet !== undefined ? { label: 'Odyssey Sheet', onClick: onSheet } : { label: 'All problems', onClick: onBack };
  const bar = (actions: ReactNode) => (
    <ProblemBar
      title={entry.title}
      difficulty={difficultyFrom(entry.difficulty)}
      back={back}
      {...(prev === undefined ? {} : { prev: { title: prev.title, onClick: () => onOpen(prev.id) } })}
      {...(next === undefined ? {} : { next: { title: next.title, onClick: () => onOpen(next.id) } })}
      star={{ on: bank.state.bookmarked.includes(entry.id), toggle: () => bank.toggleBookmark(entry.id) }}
      done={{ on: bank.state.done.includes(entry.id), toggle: () => bank.toggleDone(entry.id) }}
      {...(actions === undefined ? {} : { actions })}
    />
  );

  if (def === undefined) {
    const builtNeighbours = catalogue.filter((e) => dsaTopicOf(e) === dsaTopicOf(entry) && e.id !== entry.id && ALGORITHM_FOR_PROBLEM.has(e.id)).slice(0, 6);
    const notBuilt = (
          <section className="bprob__none" aria-label="Workspace">
            <StateMessage kind="empty" heading="This problem is catalogued, and has no workspace yet." next={builtNeighbours.length > 0 ? 'Try a problem in the same topic that does.' : 'Choose another problem from the bank.'}>
              <p>Nothing is shown here that has not been built: no statement, no solution and no visualization exist for it yet. It is part of the remaining work, counted in the coverage report.</p>
            </StateMessage>
            {builtNeighbours.length > 0 && (
              <ul className="bprob__related">
                {builtNeighbours.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="bprob__link" onClick={() => onOpen(e.id)}>
                      {e.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
    );
    return (
      <ProblemLayout
        resetKey={entry.id}
        studio="dsa"
        bar={bar(undefined)}
        left={
          <div className="ptabs__panel bprob__about">
            {/* A phone has one column: the "no workspace" message leads it, since there is no Code side. */}
            {bp === 'phone' && notBuilt}
            {entry.kind === 'problem' && <CompaniesAsked bank="dsa" ids={[entry.id]} />}
            <About entry={entry} />
            <Marks entry={entry} bank={bank} />
            <StatusLadder entry={entry} />
          </div>
        }
        phoneSingle
        right={bp === 'phone' ? null : notBuilt}
      />
    );
  }

  /** "Load this code": the submission becomes the draft for its language, and that language opens. */
  const loadSubmission = (s: Submission) => {
    const lang = s.lang === 'sql' ? 'javascript' : s.lang;
    const support = lang === 'javascript' ? null : foreignSupport(def as unknown as AlgorithmDef<unknown, unknown>);
    const key = draftKey('dsa', def.id, lang);
    const name = readDraft(key)?.[0]?.name ?? (lang === 'javascript' ? 'solution.js' : support !== null && support.ok ? support.solutionFile[lang as 'cpp' | 'java' | 'python'] : `solution.${lang}`);
    writeDraft(key, [{ name, content: s.code[0]?.content ?? '' }]);
    writeLanguage(lang);
    setBenchKey((k) => k + 1);
    if (bp === 'phone') setPane('code');
  };

  const actionsFor = (a: ActionSet, compact: boolean) => (
    <ProblemActions compact={compact} busy={a.busy} {...opt('onRun', a.run)} {...opt('onSimulate', a.simulate)} {...opt('onSubmit', a.submit)} language="javascript" {...opt('simulateNote', a.simulateNote)} />
  );

  return (
    <SimOpenContext.Provider value={setSim}>
    {sim !== null && <SimWorkspace key={simKey} def={def} open={sim} raw={raw} preferred={readLanguage() as SimLang} onClose={() => setSimState(null)} />}
    <ActionsProvider>
      {(a) => (
        <Shortcuts a={a} onTab={(n) => openTab(TABS[n] ?? 'problem')}>
          <ProblemLayout
            resetKey={entry.id}
            studio="dsa"
            pane={pane}
            onPaneChange={setPane}
            fullscreen={fullscreen}
            onExitFullscreen={() => setFullscreen(false)}
            bar={bar(actionsFor(a, false))}
            steps={
              <>
              <AttemptNotSaved show={attemptRefused} />
              <SubmissionTooLong show={tooLong} />
              <FixAndRunAgain show={failed} onRun={() => showStep(p.lastSubmit === 'fail' && p.latest === p.lastSubmit ? 'submit' : 'results')} />
              </>
            }
            left={
              <LeftTabs
                value={tab}
                onChange={openTab}
                fold={bp === 'phone' || bp === 'tablet' || (bp === 'desktop' && narrow) ? 2 : undefined}
                tabs={[
                  {
                    id: 'problem',
                    label: 'Problem',
                    render: () => (
                      <ProblemText
                        def={def}
                        entry={entry}
                        bank={bank}
                        locked={locked}
                        view={view}
                        onHint={() => mark('hints')}
                        onQuiz={() => mark('quiz')}
                        onRead={() => {
                          mark('read');
                          setView('plan');
                        }}
                        goCode={() => goStep('code')}
                        goReview={() => goStep('review')}
                      />
                    ),
                  },
                  {
                    id: 'solution',
                    label: 'Solution',
                    render: () => <SolutionReveal attempted={attempted}>{() => <SolutionPanel def={def} preferred={readLanguage()} />}</SolutionReveal>,
                  },
                  {
                    id: 'submissions',
                    label: 'Submissions',
                    render: () => (
                      <SubmissionsList
                        list={fromBank(history)}
                        notice={null}
                        saved={!bank.saveFailed}
                        dropped={bank.state.submissionsDroppedBy[entry.id] ?? 0}
                        onLoad={loadSubmission}
                        emptyNext="Submit runs every example and 40 hidden tests, and the result appears here."
                      />
                    ),
                  },
                  {
                    id: 'notes',
                    label: 'Notes & revision',
                    render: () => <NotesPanel text={note.text} onText={note.setText} save={note.save} notice={null} revision={<Marks entry={entry} bank={bank} />} />,
                  },
                ]}
              />
            }
            right={
              <Playground
                key={benchKey}
                def={def}
                saved={bank.state.code[def.id]}
                onSave={(code) => bank.saveCode(def.id, code)}
                customRaw={raw}
                onCustomRaw={setRaw}
                onAllPassed={() => bank.recordPassed(entry.id, new Date().toISOString())}
                onEvent={onEvent}
                headerEnd={<FullscreenButton on={fullscreen} onToggle={() => setFullscreen((f) => !f)} />}
              />
            }
            phoneDock={actionsFor(a, true)}
          />
        </Shortcuts>
      )}
    </ActionsProvider>
    </SimOpenContext.Provider>
  );
}

/** Run / Submit / Simulate / Alt+n, while the page is open. */
function Shortcuts({ a, onTab, children }: { a: ActionSet; onTab: (n: number) => void; children: ReactNode }) {
  useProblemShortcuts({ run: a.run, submit: a.submit, simulate: a.simulate, tab: onTab });
  return <>{children}</>;
}

/** Spread helper for optional props under exactOptionalPropertyTypes. */
function opt<K extends string, V>(k: K, v: V | undefined): Partial<Record<K, V>> {
  return (v === undefined ? {} : { [k]: v }) as Partial<Record<K, V>>;
}

/** The engine's own family, said in the learner's words. Nothing here is invented per problem. */
const FAMILY_LABEL: Readonly<Record<string, string>> = {
  array: 'Arrays',
  'search-sort': 'Searching and sorting',
  hashing: 'Hash maps',
  string: 'Strings',
  recursion: 'Recursion',
  'linked-list': 'Linked lists',
  'stack-queue': 'Stacks and queues',
  'two-pointer': 'Two pointers',
  tree: 'Trees',
  heap: 'Heaps',
  graph: 'Graphs',
  greedy: 'Greedy',
  dp: 'Dynamic programming',
  bits: 'Bit manipulation',
  trie: 'Tries',
  dsu: 'Disjoint sets',
  'range-tree': 'Range trees',
  math: 'Maths',
};

/** "Stack & Queues" and "Stacks and queues", "Greedy Algorithms" and "Greedy": one chip each. */
export function distinctChips(labels: ReadonlyArray<string>): string[] {
  const key = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/ algorithms?$/, '').replace(/s\b/g, '');
  return labels.filter((l, i) => labels.findIndex((m) => key(m) === key(l)) === i);
}

/** Topic and concept chips: the catalogue's topic, the checklist's topic and the engine's family. */
function Concepts({ entry, def }: { entry: CatalogueEntry; def: AlgorithmDef<never, never> }) {
  const family = FAMILY_LABEL[def.family];
  const tuf = entry.tuf !== null && entry.tuf.topic !== entry.topic ? entry.tuf.topic : undefined;
  const chips = distinctChips([dsaTopicOf(entry), family, tuf === undefined ? undefined : dsaTopic(tuf)].filter((x): x is string => x !== undefined && x !== DSA_TOPIC_OTHER));
  return (
    <ul className="pconc" aria-label="Topic and concepts">
      {chips.map((c) => (
        <li key={c} className="pconc__chip">
          {c}
        </li>
      ))}
    </ul>
  );
}

/**
 * The Problem tab: the question always, then only what the current step needs (UI standard §13).
 * The statement, examples and constraints never move — a learner reading a long question is not
 * made to hop between steps for it. The step panel under it carries the step's own material and
 * its one action; Run, Simulate and Submit stay in the bar, so no control is offered twice.
 * Approaches and the intuition live in the Solution tab, behind the attempt gate.
 */
function ProblemText({
  def,
  entry,
  bank,
  locked,
  view,
  onHint,
  onQuiz,
  onRead,
  goCode,
  goReview,
}: {
  def: AlgorithmDef<never, never>;
  entry: CatalogueEntry;
  bank: Bank;
  /** A timed attempt hides the hints. */
  locked: boolean;
  /** The step the learner is looking at. */
  view: string;
  onHint: () => void;
  onQuiz: () => void;
  onRead: () => void;
  goCode: () => void;
  goReview: () => void;
}) {
  const t = def.teaching;
  // How many hints are open is remembered per problem in the bank store.
  const revealed = Math.min(bank.state.hints[entry.id] ?? 0, t.hints.length);
  const answer = (raw: Readonly<Record<string, string>>) => {
    const parsed = def.parse(raw);
    if (!parsed.ok) throw new Error(parsed.errors.map((e) => e.message).join(' '));
    return def.format(def.oracle(parsed.input));
  };
  const shown = def.examples.slice(0, 2);
  const quizInputs = def.examples.slice(2).map((e) => e.raw);
  return (
    <article className="pprob">
      <header className="pprob__head">
        {/* The header can cut a title short, so the statement is headed with it in full. */}
        <p className="pprob__title">{entry.title}</p>
        <Concepts entry={entry} def={def} />
        <CompaniesAsked bank="dsa" ids={[entry.id]} />
      </header>
      <div className="pprob__lead">
        <div className="pprob__statement u-measure">
          <p>
            <RichText>{t.statement}</RichText>
          </p>
        </div>
        <Evidence entry={entry} bank={bank} />
        <dl className="pio" aria-label="Input and output">
          <div className="pio__row">
            <dt>Input</dt>
            <dd>
              <RichText>{t.inputFormat}</RichText>
            </dd>
          </div>
          <div className="pio__row">
            <dt>Output</dt>
            <dd>
              <RichText>{t.outputFormat}</RichText>
            </dd>
          </div>
        </dl>
      </div>

      {shown.length > 0 && (
        <section className="pprob__section">
          <h3 className="pprob__h">Examples</h3>
          <ol className="pprob__examples">
            {shown.map((ex) => {
              let out: string;
              try {
                out = answer(ex.raw);
              } catch (e) {
                out = e instanceof Error ? e.message : String(e);
              }
              return (
                <li key={ex.name} className="pex">
                  <p className="pex__name">{ex.name}</p>
                  <dl className="pex__io">
                    <div className="pex__row">
                      <dt>Input</dt>
                      <dd className="pex__fields u-mono">
                        {Object.entries(ex.raw).map(([k, v]) => (
                          <span key={k} className="pex__field">
                            <span className="pex__key">{k}</span>
                            {' = '}
                            <span className="pex__val">{v}</span>
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div className="pex__row" data-out>
                      <dt>Output</dt>
                      <dd className="u-mono">{out}</dd>
                    </div>
                  </dl>
                  <p className="pex__why">
                    <span className="u-visually-hidden">Why this case: </span>
                    <RichText>{ex.why}</RichText>
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="pprob__note pprob__computed">
            <ProvenanceMark provenance="real" size={12} /> Outputs are computed in your browser by the brute-force answer.
          </p>
        </section>
      )}

      <section className="pprob__section">
        <h3 className="pprob__h">Constraints</h3>
        <ul className="pprob__list">
          <li>{def.limits}</li>
          <li>At most {MAX_STEPS.toLocaleString('en')} recorded steps per run.</li>
        </ul>
      </section>

      <section className="pprob__section">
        <h3 className="pprob__h">Edge cases to keep in mind</h3>
        <ul className="pprob__list u-measure">{t.edgeCases.map((x) => <li key={x}><RichText>{x}</RichText></li>)}</ul>
      </section>

      <section className="pstep" aria-labelledby="pstep-h" data-step={view}>
        <h3 className="pstep__h" id="pstep-h">
          {view === 'understand' ? 'Step 1 · Understand' : view === 'plan' ? 'Step 2 · Plan' : view === 'code' ? 'Step 3 · Code' : view === 'run' ? 'Step 4 · Run or simulate' : view === 'submit' ? 'Step 5 · Submit' : 'Step 6 · Review'}
        </h3>

        {view === 'understand' && (
          <>
            <p className="pstep__say u-measure">Read the statement, both examples and the constraints. The edge cases above are the ones this problem is really about.</p>
            <Button onClick={onRead}>I have read it — plan my approach</Button>
          </>
        )}

        {view === 'plan' && (
          <>
            <p className="pstep__say u-measure">Decide the approach before you type. Take a hint only when you are stuck: how many you opened is remembered with your attempt.</p>
            {locked ? (
              <p className="pprob__note">Hints are closed during a timed attempt.</p>
            ) : (
              t.hints.length > 0 && (
                <div className="pprob__section" id="pprob-hints">
                  <h4 className="pprob__h">Hints</h4>
                  {revealed > 0 && <ol className="pprob__hints">{t.hints.slice(0, revealed).map((x) => <li key={x} className="u-measure"><RichText>{x}</RichText></li>)}</ol>}
                  {revealed < t.hints.length ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        bank.revealHint(entry.id, revealed + 1);
                        onHint();
                      }}
                    >
                      Show hint {revealed + 1} of {t.hints.length}
                    </Button>
                  ) : (
                    <p className="pprob__note">All {t.hints.length} hints are shown.</p>
                  )}
                </div>
              )
            )}
            <div className="pprob__section">
              <h4 className="pprob__h">Common mistakes</h4>
              <ul className="pprob__list u-measure">{t.mistakes.map((x) => <li key={x}><RichText>{x}</RichText></li>)}</ul>
            </div>
            {quizInputs.length > 0 && (
              <div className="pprob__section" onSubmitCapture={onQuiz}>
                <PredictQuiz spec={{ inputs: quizInputs, answer, show: (r) => Object.entries(r).map(([k, v]) => `${k} = ${v}`).join(', ') }} />
              </div>
            )}
            <Button onClick={goCode}>Start coding</Button>
          </>
        )}

        {view === 'code' && <p className="pstep__say u-measure">Write your solution in the editor. Your draft is kept in this browser, so you can leave and come back.</p>}
        {view === 'run' && <p className="pstep__say u-measure">Run checks your code on the examples above and shows the first one that differs. Simulate plays your own run back, line by line, with the values it held.</p>}
        {view === 'submit' && <p className="pstep__say u-measure">Submit runs the examples and the hidden tests, and records the attempt under Submissions.</p>}
        {view === 'review' && (
          <>
            <p className="pstep__say u-measure">Read the reference solution line by line, compare the cost with yours, and keep what you want in Notes.</p>
            <Button onClick={goReview}>Open the solution</Button>
          </>
        )}
      </section>

      <details className="pprov">
        <summary className="pprov__sum">Where this problem comes from</summary>
        <div className="pprov__body bprob__about">
          <About entry={entry} />
          <StatusLadder entry={entry} />
        </div>
      </details>
    </article>
  );
}

/**
 * An Odyssey Sheet learning item: Odyssey's own lesson text (summary, key points, one worked
 * example, pitfalls) and links to the bank problems that practise it.
 */
function LessonBody({ lesson, onOpen }: { lesson: Lesson; onOpen: (id: string) => void }) {
  const related = lesson.related
    .map((id) => ALGORITHM_BY_ID.get(id))
    .flatMap((d) => (d === undefined || d.catalogueIds[0] === undefined ? [] : [{ id: d.catalogueIds[0], title: d.title }]));
  return (
    <section className="blesson" aria-label="Lesson">
      <h3 className="bprob__h3">The lesson, in Odyssey's words</h3>
      <p className="u-measure"><RichText>{lesson.summary}</RichText></p>
      <h4 className="bwork__h4">Key ideas</h4>
      <ul className="u-measure">{lesson.points.map((x) => <li key={x}><RichText>{x}</RichText></li>)}</ul>
      <h4 className="bwork__h4">Worked example: {lesson.example.title}</h4>
      <pre className="blesson__example">{lesson.example.body}</pre>
      <h4 className="bwork__h4">Common pitfalls</h4>
      <ul className="u-measure">{lesson.pitfalls.map((x) => <li key={x}><RichText>{x}</RichText></li>)}</ul>
      {related.length > 0 && (
        <>
          <h4 className="bwork__h4">Practise it</h4>
          <ul className="bprob__related">
            {related.map((r) => (
              <li key={r.id}>
                <button type="button" className="bprob__link" onClick={() => onOpen(r.id)}>
                  {r.title}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** What each catalogue flag means, in the learner's words. */
const FLAG_TEXT: Readonly<Record<Flag, string>> = {
  'title-number-differs': 'The source list prints a number inside this title that is not its row number; the title is kept exactly as printed.',
  'difficulty-differs': 'The two source lists label this problem at different difficulties.',
  'topic-looks-like-a-title': 'The topic the source gives this row is a one-problem heading that reads like a title; it is kept as printed.',
  'topic-not-shown': 'The source export does not show a topic for this row.',
  'same-title-twice-in-tuf': 'This title is two rows of the source list under two topics; each is kept as its own record, because whether they are one problem is not known.',
  'a2z-ambiguous-match': 'This title appears once in one source list and twice in the other; it was matched to one of the two rows by topic.',
  'a2z-only': 'This entry is in the sheet only, not in the other source list.',
  'possible-duplicate': 'A very similar title exists elsewhere in the bank; they were not merged without evidence.',
  'heading-captured-as-entry': 'The sheet export printed a step heading as a ticked entry; it is kept so nothing is dropped.',
  'added-from-tuf-check': 'This problem is in neither checklist: it was found during the source check, and added so it can be practised. Neither list gives it a difficulty.',
  'moved-from-sql-checklist': 'This problem is on the SQL list, but it is not a database problem, so it is filed in the DSA bank. Neither DSA list gives it a difficulty.',
};
