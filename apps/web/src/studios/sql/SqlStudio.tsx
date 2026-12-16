import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { lessonOrder } from '@odyssey/contracts';
import type { WriteQueryExercise } from '@odyssey/contracts';
import {
  SCRATCH_DATASET_ID,
  SCRATCH_SCHEMA,
  SqlFault,
  verifyWriteQuery,
  type WriteQueryVerdict,
} from '@odyssey/engine-sql';
import { nextLesson, requiredExerciseIds } from '@odyssey/curriculum';
import { load, type LoadOutcome } from '@odyssey/persistence';
import { lessonCompletion, studioCompletion } from '@odyssey/progress';
import { Button, Progress } from '@odyssey/ui';
import {
  LeftTabs,
  NotesPanel,
  ProblemBar,
  ProblemLayout,
  STEP_PRESETS,
  SolutionReveal,
  StepIndicator,
  SubmissionsList,
  completedCount,
  useBreakpoint,
  useProblemNote,
  useSubmissions,
  type LeftTab,
  type PhonePane,
  type StepProgress,
} from '../../problem/index.js';
import { recordAttempt, useTimedLock } from '../../practice/index.js';
import { BrowserStore } from '../../app/browserStore.js';
import { useDebouncedSave, useSavedText } from '../../app/useSavedDraft.js';
import { CodeTargetBar } from '../../learning/CodeTarget.js';
import { DATASET, SCRATCH_DATASET } from '../../content/dataset.js';
import { SQL_CURRICULUM, SQL_FIRST, WORKSPACE_LESSON_IDS } from '../../content/sql-curriculum.js';
import { CurriculumOutline } from './CurriculumOutline.js';
import { LessonPanel } from './LessonPanel.js';
import { executionHost } from './engine/loader.js';
import { remember, type HistoryEntry } from './history.js';
import { ResultsPanel, spineOf, type ExpectedState, type RunState } from './ResultsPanel.js';
import { SpinePlayer } from './SpinePlayer.js';
import type { SpineStage } from './ExecutionSpine.js';
import { SchemaExplorer } from './SchemaExplorer.js';
import { SqlEditor } from './SqlEditor.js';
import { useEngine } from './useEngine.js';
import { useProgress } from './useProgress.js';
import './SqlStudio.css';

type Pane = 'read' | 'write' | 'result' | 'schema';
const PANES: ReadonlyArray<{ id: Pane; label: string }> = [
  { id: 'read', label: 'Read' },
  { id: 'write', label: 'Write' },
  { id: 'result', label: 'Result' },
  { id: 'schema', label: 'Schema' },
];

const ORDER = lessonOrder(SQL_CURRICULUM);

const ALL_LESSONS = ORDER.map(({ lesson }) => ({
  id: lesson.id,
  exerciseIds: requiredExerciseIds(lesson),
}));

export function SqlStudio({
  lessonId: routeLessonId,
  onLessonChange,
}: {
  lessonId: string | null;
  onLessonChange: (lessonId: string) => void;
}) {
  const store = useMemo(() => new BrowserStore(), []);
  const engine = useEngine();
  const { progress, record } = useProgress();

  // The route is the source of truth for which lesson is open; an unknown id falls back to
  // the first lesson rather than rendering nothing.
  const entry = ORDER.find((x) => x.lesson.id === routeLessonId) ?? SQL_FIRST;
  const lessonId = entry.lesson.id;
  const setLessonId = onLessonChange;
  const { unit, lesson } = entry;
  // Which data this lesson runs against. Decided by the curriculum, once, here — the editor,
  // the schema pane and every check read it, so a write lesson cannot run one statement
  // against the workspace and check another against the lesson tables.
  const writable = WORKSPACE_LESSON_IDS.has(lessonId);
  const dataset = writable ? SCRATCH_DATASET : DATASET;

  const [sql, setSql] = useState(lesson.starter ?? '');
  const [run, setRun] = useState<RunState>({ kind: 'idle' });
  const [storage, setStorage] = useState<LoadOutcome | null>(null);
  const [pane, setPane] = useState<Pane>('read');
  const [history, setHistory] = useState<ReadonlyArray<HistoryEntry>>([]);
  const [verdicts, setVerdicts] = useState<Readonly<Record<string, WriteQueryVerdict>>>({});
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);

  // The editor's text is kept as it is typed, not only on Run. `kept` is what storage (or the
  // lesson's starter) already holds, so merely opening a lesson writes nothing.
  const saveDraft = useDebouncedSave();
  const kept = useRef(lesson.starter ?? '');
  const editSql = (next: string) => {
    setSql(next);
    if (next === kept.current) return;
    kept.current = next;
    saveDraft(() => void store.write({ lessonId, sql: next, savedAt: new Date().toISOString() }));
  };

  // The editor holds the lesson's query, or (when `targetId` names one) a query exercise's answer.
  const [targetId, setTargetId] = useState<string | null>(null);
  const target = lesson.exercises.find((e): e is WriteQueryExercise => e.kind === 'write-query' && e.id === targetId);
  const [answerSql, setAnswerSql] = useSavedText(target === undefined ? 'exercise:none' : `exercise:${target.id}`, target?.starter ?? '');
  const editorSql = target === undefined ? sql : answerSql;
  const editEditor = target === undefined ? editSql : setAnswerSql;
  useEffect(() => setTargetId(null), [lessonId]);
  /** The text each exercise was last checked with, so a submission records what was run. */
  const checkedSql = useRef<Record<string, string>>({});

  const now = () => new Date().toISOString();

  // Opening a lesson is itself a recorded event: it is what separates "not started" from
  // "started and got nowhere", and the second is the one worth knowing about.
  useEffect(() => {
    record({ type: 'lesson-opened', lessonId, at: new Date().toISOString() });
  }, [lessonId, record]);

  // Restore the learner's query for THIS lesson; fall back to the lesson's starter.
  useEffect(() => {
    let live = true;
    void load(store, lessonId, (id) => store.readBreadcrumb(id)).then((outcome) => {
      if (!live) return;
      setStorage(outcome);
      kept.current = outcome.kind === 'restored' ? outcome.snapshot.sql : (lesson.starter ?? '');
      setSql(kept.current);
      setRun({ kind: 'idle' });
    });
    return () => {
      live = false;
    };
  }, [store, lessonId, lesson.starter]);

  useEffect(() => {
    if (engine.state.kind === 'absent' && engine.state.reason.kind !== 'not-requested') {
      setRun({ kind: 'engine-absent', reason: engine.state.reason });
    }
  }, [engine.state]);

  /**
   * Run what is in the editor.
   *
   * The order matters. The learner's query is saved FIRST, before anything that can fail, so
   * a crashed engine or a closed tab cannot cost them their work. Then consent, then the
   * engine, then execution — and each of those three can stop the sequence with a state the
   * panel knows how to render.
   */
  const runSql = useCallback(
    async (text: string) => {
      // An exercise's answer keeps its own draft; only the lesson's query is the lesson's draft.
      if (targetId === null) await store.write({ lessonId, sql: text, savedAt: new Date().toISOString() });
      setPane('result');

      if (engine.needsConsent) {
        setRun({ kind: 'needs-consent' });
        return;
      }
      const slot = await engine.request();
      if (slot.kind === 'absent') {
        setRun({ kind: 'engine-absent', reason: slot.reason });
        return;
      }

      setRun({ kind: 'running', since: Date.now() });
      try {
        const execution = await slot.engine.execute({ sql: text, datasetId: dataset.id });
        setRun({ kind: 'done', execution, host: executionHost() });
        // Q-G3: a result existed in this lesson from here on, and it outlives the reload.
        record({ type: 'query-executed', lessonId, at: new Date().toISOString() });
        setHistory((h) =>
          remember(h, {
            id: `${String(Date.now())}-${String(h.length)}`,
            sql: text,
            at: execution.envelope.executedAt,
            outcome: 'ok',
            rowCount: execution.output.value.rows.length,
            queryMs: execution.metrics.queryMs,
            refusalCount: execution.refusals.length,
            message: null,
            engineTag: execution.envelope.engineTag,
            planDigest: execution.envelope.planDigest,
          }),
        );
      } catch (err) {
        const fault = err instanceof SqlFault ? err : null;
        const message = fault?.message ?? (err instanceof Error ? err.message : String(err));
        setRun({
          kind: 'fault',
          message,
          ...(fault?.remedy === undefined ? {} : { remedy: fault.remedy }),
          // J1 step 7 asks for the plain-English line ABOVE the raw engine error, "pointing at
          // the position". PostgreSQL reports a 1-based character offset for most syntax and
          // name faults; it was already captured on SqlFault and was being dropped here, so
          // the interface could say what went wrong but not where. Carrying the learner's own
          // text through with it is what lets the panel point at the character rather than
          // describe it: nothing is re-parsed and nothing is guessed.
          ...(fault?.offset === undefined ? {} : { offset: fault.offset, sql: text }),
          fromDatabase: fault?.fromDatabase === true,
        });
        setHistory((h) =>
          remember(h, {
            id: `${String(Date.now())}-${String(h.length)}`,
            sql: text,
            at: new Date().toISOString(),
            outcome: 'fault',
            rowCount: null,
            queryMs: null,
            refusalCount: null,
            message,
            engineTag: null,
            planDigest: null,
          }),
        );
      }
    },
    [engine, lessonId, store, record, dataset.id, targetId],
  );

  const onRun = useCallback(() => void runSql(editorSql), [runSql, editorSql]);

  /**
   * Check a query-writing exercise by EXECUTION.
   *
   * The learner's query and the exercise's reference query both go to the same real database
   * over the same deterministic data, and the rows are compared. A pass here is a verified
   * pass; `settled` is reserved for the outcomes Odyssey could not actually evaluate.
   */
  const onVerify = useCallback(
    async (exercise: WriteQueryExercise, text: string) => {
      checkedSql.current[exercise.id] = text;
      if (engine.needsConsent) {
        setRun({ kind: 'needs-consent' });
        setPane('result');
        return;
      }
      const slot = await engine.request();
      if (slot.kind === 'absent') {
        setRun({ kind: 'engine-absent', reason: slot.reason });
        setPane('result');
        return;
      }
      const verdict = await verifyWriteQuery(slot.engine, exercise, text, {
        referenceSql: exercise.referenceSql,
        ...(exercise.ordered === undefined ? {} : { ordered: exercise.ordered }),
        // A write exercise is marked on the state it leaves, in the workspace — see
        // `verifyByState`. The two must travel together: a probe against the lesson tables
        // would be refused before it ran.
        ...(exercise.probeSql === undefined
          ? {}
          : { probeSql: exercise.probeSql, datasetId: SCRATCH_DATASET_ID }),
      });
      setVerdicts((v) => ({ ...v, [exercise.id]: verdict }));
      record({
        type: 'attempt',
        lessonId,
        exerciseId: exercise.id,
        result: verdict.status === 'pass' ? 'correct' : verdict.status === 'fail' ? 'incorrect' : 'needs-engine',
        at: new Date().toISOString(),
      });
    },
    [engine, lessonId, record],
  );

  const exerciseIds = requiredExerciseIds(lesson);
  const lessonDone = lessonCompletion(progress, lessonId, exerciseIds);
  const studioDone = studioCompletion(progress, ALL_LESSONS);
  const next = nextLesson(SQL_CURRICULUM, lessonId);
  const index = ORDER.findIndex((x) => x.lesson.id === lessonId);
  const prevEntry = ORDER[index - 1];
  const nextEntry = ORDER[index + 1];
  const lessonProgress = progress.lessons[lessonId];
  const engineHasRun = lessonProgress?.firstExecutedAt != null;
  const writeExercise = lesson.exercises.find((e): e is WriteQueryExercise => e.kind === 'write-query');

  // ---- the shared problem page (art direction Part 3): Task | Lesson | Solution | Submissions | Notes
  const { locked } = useTimedLock();
  const bp = useBreakpoint();
  const [tab, setTab] = useState('task');
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [schemaFocus, setSchemaFocus] = useState<string | null>(null);
  const [resultView, setResultView] = useState<'rows' | 'plan'>('rows');
  const [expected, setExpected] = useState<ExpectedState>(writeExercise === undefined ? { kind: 'none' } : { kind: 'not-yet' });
  const [submitting, setSubmitting] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const [opened] = useState(() => Date.now());
  const [readLesson, setReadLesson] = useState(false);
  type RefSpine = { kind: 'idle' } | { kind: 'running' } | { kind: 'done'; stages: ReadonlyArray<SpineStage> } | { kind: 'fault'; message: string };
  const [refSpine, setRefSpine] = useState<RefSpine>({ kind: 'idle' });
  /** Run the reference query on the engine and keep its recorded stages for the player. */
  const stepReference = async (refSql: string) => {
    if (engine.needsConsent) {
      setRun({ kind: 'needs-consent' });
      toCode();
      return;
    }
    setRefSpine({ kind: 'running' });
    const slot = await engine.request();
    if (slot.kind === 'absent') {
      setRefSpine({ kind: 'fault', message: 'The database engine is not available, so the reference could not run.' });
      return;
    }
    try {
      const execution = await slot.engine.execute({ sql: refSql, datasetId: dataset.id });
      setRefSpine({ kind: 'done', stages: spineOf(execution) });
    } catch (e) {
      setRefSpine({ kind: 'fault', message: e instanceof Error ? e.message : String(e) });
    }
  };
  const subs = useSubmissions('sql', lessonId);
  const note = useProblemNote('sql', lessonId);

  useEffect(() => {
    setTab('task');
    setExpected(writeExercise === undefined ? { kind: 'none' } : { kind: 'not-yet' });
    setReadLesson(false);
    setRefSpine({ kind: 'idle' });
  }, [lessonId, writeExercise]);

  const toCode = () => setPhonePane('code');
  const runNow = () => {
    setResultView('rows');
    toCode();
    onRun();
  };
  /** Run and open the execution spine: the stages the engine took, step by step. */
  const simulate = () => {
    setResultView('plan');
    toCode();
    onRun();
  };

  /**
   * Submit: the editor's query against the lesson's query exercise, checked by EXECUTION
   * (verifyWriteQuery), plus the reference query's own rows for the Expected tab. Both are the
   * engine's real output; nothing is compared as text.
   */
  const submit = async () => {
    const asked = target ?? writeExercise;
    if (asked === undefined) return;
    toCode();
    setSubmitting(true);
    try {
      await onVerify(asked, editorSql);
      const slot = engine.state.kind === 'ready' ? { kind: 'ready' as const, engine: engine.state.engine } : null;
      if (slot !== null && asked.probeSql === undefined) {
        setExpected({ kind: 'running' });
        try {
          const ref = await slot.engine.execute({ sql: asked.referenceSql, datasetId: dataset.id });
          setExpected({ kind: 'done', relation: ref.output.value, exercise: asked.prompt });
        } catch (e) {
          setExpected({ kind: 'fault', message: e instanceof Error ? e.message : String(e) });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  // When a verdict arrives for the submitted exercise, record it as a submission and an attempt.
  const judged = target ?? writeExercise;
  const lastVerdict = judged === undefined ? undefined : verdicts[judged.id];
  const recorded = useRef(new WeakSet<WriteQueryVerdict>());
  useEffect(() => {
    if (lastVerdict === undefined || recorded.current.has(lastVerdict)) return;
    recorded.current.add(lastVerdict);
    const verdict = lastVerdict.status === 'pass' ? 'accepted' : lastVerdict.status === 'fail' ? 'wrong' : 'error';
    subs.add({ at: Date.now(), lang: 'sql', verdict, passed: lastVerdict.status === 'pass' ? 1 : 0, total: 1, code: [{ name: 'query.sql', content: (judged === undefined ? undefined : checkedSql.current[judged.id]) ?? sql }] });
    const hintsUsed = lesson.exercises.reduce((n, e) => n + (lessonProgress?.exercises[e.id]?.hintsRevealed ?? 0), 0);
    const r = recordAttempt({
      studio: 'sql',
      problemId: lessonId,
      language: 'sql',
      at: new Date().toISOString(),
      timeMs: Date.now() - opened,
      hintsUsed,
      verdict: lastVerdict.status === 'pass' ? 'passed' : 'failed',
      mode: timed.mode,
    });
    setNotSaved(r === 'refused');
    // Only a new verdict records; the other values are read as they are at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastVerdict]);
  const timed = useTimedLock();

  const steps: StepProgress = {
    read: true,
    planned: readLesson || lesson.exercises.some((e) => (lessonProgress?.exercises[e.id]?.hintsRevealed ?? 0) > 0),
    edited: sql !== (lesson.starter ?? ''),
    ran: engineHasRun,
    submitted: lastVerdict !== undefined || subs.list.length > 0,
    accepted: lessonDone.total > 0 && lessonDone.settled === lessonDone.total,
  };
  const doneCount = completedCount(steps);
  const stepIds = STEP_PRESETS.sql.map((x) => x.id);
  const completedSteps = new Set(stepIds.slice(0, doneCount));
  const currentStep = stepIds[Math.min(doneCount, stepIds.length - 1)] ?? 'understand';

  const lessonPanel = (part: 'task' | 'lesson') => (
    <LessonPanel
      part={part}
      lesson={lesson}
      unitTitle={unit.title}
      progress={progress}
      nextTitle={next?.title ?? null}
      onNext={() => {
        if (next !== null) setLessonId(next.id);
      }}
      onAttempt={(exerciseId, result) => record({ type: 'attempt', lessonId, exerciseId, result, at: now() })}
      onHint={(exerciseId) => record({ type: 'hint-revealed', lessonId, exerciseId, at: now() })}
      onSelfMark={(exerciseId) => record({ type: 'self-marked', lessonId, exerciseId, at: now() })}
      onLockPrediction={(exerciseId, value) =>
        record({
          type: 'prediction-locked',
          lessonId,
          exerciseId,
          value,
          // Q-G3: the lock carries the one fact that decides whether it is a prediction.
          afterExecution: engineHasRun,
          at: now(),
        })
      }
      engineHasRun={engineHasRun}
      verdicts={verdicts}
      onVerify={(exercise, text) => void onVerify(exercise, text)}
      editing={target === undefined ? null : { id: target.id, sql: answerSql }}
      onOpenInEditor={(exercise) => {
        setTargetId(exercise.id);
        setRun({ kind: 'idle' });
        toCode();
      }}
      hintsLocked={locked}
      tables={dataset.tables.map((tb) => tb.name)}
      onShowTable={(t) => {
        setSchemaFocus(t);
        setSchemaOpen(true);
        toCode();
      }}
    />
  );

  const tabs: ReadonlyArray<LeftTab> = [
    {
      id: 'task',
      label: 'Task',
      render: () => (
        /* Mandate §14: progress is shown once, on the problem bank. The per-lesson bar and the
           studio counter that used to sit here and under the editor were the same fact a third
           and fourth time, above the task the learner came to read. */
        <div className="sqlp__tab">
          {lessonPanel('task')}
          {/* The bar's back control opens the curriculum, so the way to the problems is here. */}
          <div className="sqlp__actions">
            <Button variant="quiet" onClick={() => onLessonChange('bank')}>
              Open the problem bank
            </Button>
          </div>
        </div>
      ),
    },
    { id: 'lesson', label: 'Lesson', render: () => <div className="sqlp__tab">{lessonPanel('lesson')}</div> },
    {
      id: 'solution',
      label: 'Solution',
      render: () => (
        <div className="sqlp__tab">
          {locked ? (
            <p className="u-measure sqlp__muted">The solution is hidden while a timed session runs. It opens again when the session ends.</p>
          ) : writeExercise === undefined ? (
            <p className="u-measure sqlp__muted">This lesson has no query to write, so there is no reference solution. Its exercises explain their own answers once you check them.</p>
          ) : (
            <SolutionReveal attempted={engineHasRun || lastVerdict !== undefined}>
              {() => (
                <section className="sqlp__solution" aria-labelledby="sqlp-sol">
                  <h3 id="sqlp-sol" className="sqlp__h3">
                    Reference query
                  </h3>
                  <p className="u-measure">{writeExercise.prompt}</p>
                  <pre className="sqlp__pre u-mono" tabIndex={0} aria-label="Reference query">
                    {writeExercise.referenceSql}
                  </pre>
                  <p className="u-measure">Step through the stages the engine takes for it, with the rows each stage keeps. Each stage is the engine&rsquo;s own record of this run.</p>
                  <div className="sqlp__actions">
                    <Button variant="primary" loading={refSpine.kind === 'running'} onClick={() => void stepReference(writeExercise.referenceSql)}>
                      {refSpine.kind === 'done' ? 'Run it again' : 'Step through the reference'}
                    </Button>
                    <Button
                      onClick={() => {
                        setTargetId(null);
                        setSql(writeExercise.referenceSql);
                        toCode();
                      }}
                    >
                      Load the reference into the editor
                    </Button>
                  </div>
                  {refSpine.kind === 'fault' && (
                    <p className="sqlp__muted" role="alert">
                      {refSpine.message}
                    </p>
                  )}
                  {refSpine.kind === 'done' && <SpinePlayer stages={refSpine.stages} caption="The reference query, stage by stage" />}
                </section>
              )}
            </SolutionReveal>
          )}
        </div>
      ),
    },
    {
      id: 'submissions',
      label: 'Submissions',
      render: () => (
        <div className="sqlp__tab">
          <SubmissionsList
            list={subs.list}
            notice={subs.notice}
            saved={subs.saved}
            dropped={subs.dropped}
            verdictWords={SQL_VERDICT}
            emptyNext={writeExercise === undefined ? 'This lesson has no query to submit.' : 'Submit checks your query against the reference on the engine, and the result appears here.'}
            onLoad={(x) => {
              setTargetId(null);
              setSql(x.code[0]?.content ?? '');
              toCode();
            }}
          />
        </div>
      ),
    },
    {
      id: 'notes',
      label: 'Notes',
      render: () => (
        <div className="sqlp__tab">
          <NotesPanel text={note.note.text} onText={note.setText} save={note.save} notice={note.notice} />
        </div>
      ),
    },
  ];

  const actions = (
    <div className="sqlp__bar-actions">
      <Button onClick={runNow}>Run</Button>
      <Button onClick={simulate}>Simulate</Button>
      {writeExercise !== undefined && (
        <Button variant="primary" onClick={() => void submit()} loading={submitting}>
          Submit
        </Button>
      )}
    </div>
  );

  const resultsPanel = (
    <ResultsPanel
      key={`${lessonId}-${resultView}-${run.kind === 'done' ? run.execution.envelope.executedAt : run.kind}`}
      initialTab={resultView}
      expected={expected}
      run={run}
      history={history}
      posture={engine.posture}
      reading={engine.reading}
      onRun={onRun}
      onCancel={engine.cancel}
      onAcceptEngine={() => {
        engine.grant();
        void runSql(editorSql);
      }}
      onDeclineEngine={() => {
        setRun({ kind: 'idle' });
        setPhonePane('problem');
      }}
      onReplay={(text) => editEditor(text)}
    />
  );

  const bench = (
    <div className="sqlp__bench">
      <div className="sqlp__head">
        <span className="sqlp__file u-mono">query.sql</span>
        <span className="sqlp__dataset">
          Data: <strong>{dataset.title}</strong>
        </span>
        <Button variant="quiet" onClick={() => setSchemaOpen((o) => !o)} aria-expanded={schemaOpen} aria-controls="sqlp-schema">
          {schemaOpen ? 'Hide the schema' : `Schema: ${dataset.title}`}
        </Button>
      </div>
      <div className="sqlp__work">
        <div className="sqlp__editor">
          {target !== undefined && (
            <CodeTargetBar
              target={`exercise ${String(lesson.exercises.indexOf(target) + 1)}`}
              scratch="The lesson query"
              onLeave={() => setTargetId(null)}
            />
          )}
          <SqlEditor value={editorSql} onChange={editEditor} onRun={runNow} dataset={dataset} />
          {/* Execution controls belong beside the thing they execute (UI standard §4). They used
              to live in the top bar, a screen away from the query. On a phone they are in the
              dock instead, so this row is hidden there rather than shown twice. */}
          <div className="sqlp__foot">{actions}</div>
        </div>
        <section className="sqlp__results" aria-label="Results" tabIndex={0}>
          {notSaved && (
            <p className="sqlp__muted" role="status">
              This attempt was not saved to your practice record: this browser refused to store it.
            </p>
          )}
          {resultsPanel}
        </section>
      </div>
      {schemaOpen && (
        <aside className="sqlp__schema" id="sqlp-schema" aria-label={`Schema: ${dataset.title}`}>
          <div className="sqlp__schema-head">
            <h3 className="sqlp__h3">Schema: {dataset.title}</h3>
            <Button variant="quiet" onClick={() => setSchemaOpen(false)}>
              Close
            </Button>
          </div>
          <SchemaExplorer
            dataset={dataset}
            integrity={engine.state.kind === 'ready' ? engine.state.engine.integrity : []}
            schema={writable ? SCRATCH_SCHEMA : null}
            writable={writable}
            focus={schemaFocus}
          />
        </aside>
      )}
    </div>
  );

  return (
    <div className="studio sqlp" data-studio-workspace="sql" data-active-pane={phonePane}>
      {/* Q-G5: the narrow layout STATES its limitation instead of degrading quietly. Hidden by
          CSS at 768 and up, where both halves are on screen. */}
      {/* One line, not three: at 375 the old note cost a fifth of the viewport before the lesson
          began (mandate §6). The Problem / Code switch directly below it says the rest. */}
      <p className="studio__narrow-note">Problem holds the lesson; Code holds your query and its results.</p>
      <ProblemLayout
        studio="sql"
        pane={phonePane}
        onPaneChange={setPhonePane}
        bar={
          <ProblemBar
            title={lesson.title}
            difficulty={{ tier: null, label: `Lesson ${String(index + 1)} of ${String(ORDER.length)}` }}
            back={{ onClick: () => setOutlineOpen(true), label: 'Curriculum' }}
            {...(prevEntry !== undefined ? { prev: { onClick: () => setLessonId(prevEntry.lesson.id), title: prevEntry.lesson.title } } : {})}
            {...(nextEntry !== undefined ? { next: { onClick: () => setLessonId(nextEntry.lesson.id), title: nextEntry.lesson.title } } : {})}
          />
        }
        steps={
          <StepIndicator
            steps={STEP_PRESETS.sql}
            current={currentStep}
            completed={completedSteps}
            onSelect={(id) => {
              if (id === 'understand') setTab('task');
              else if (id === 'plan') {
                setTab('lesson');
                setReadLesson(true);
              } else if (id === 'review') setTab('solution');
              else toCode();
              if (id === 'understand' || id === 'plan' || id === 'review') setPhonePane('problem');
            }}
          />
        }
        left={
          <LeftTabs
            tabs={tabs}
            value={tab}
            onChange={(t) => {
              setTab(t);
              if (t === 'lesson') setReadLesson(true);
            }}
            fold={bp === 'tablet' ? 3 : undefined}
          />
        }
        right={bench}
        phoneDock={actions}
      />

      <CurriculumOutline
        open={outlineOpen}
        curriculum={SQL_CURRICULUM}
        progress={progress}
        currentLessonId={lessonId}
        onPick={setLessonId}
        onClose={() => setOutlineOpen(false)}
      />
    </div>
  );
}

const SQL_VERDICT = { accepted: 'Matches on every dataset', wrong: 'Different rows', error: 'Error', timeout: 'Stopped' } as const;
