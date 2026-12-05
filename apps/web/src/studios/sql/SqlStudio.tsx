import { useCallback, useEffect, useMemo, useState } from 'react';
import { lessonOrder } from '@odyssey/contracts';
import type { WriteQueryExercise } from '@odyssey/contracts';
import { SqlFault, verifyWriteQuery, type WriteQueryVerdict } from '@odyssey/engine-sql';
import { nextLesson, requiredExerciseIds } from '@odyssey/curriculum';
import { load, type LoadOutcome } from '@odyssey/persistence';
import { lessonCompletion, studioCompletion } from '@odyssey/progress';
import { Button, Panel, Progress } from '@odyssey/ui';
import { BrowserStore } from '../../app/browserStore.js';
import { DATASET } from '../../content/dataset.js';
import { SQL_CURRICULUM, SQL_FIRST } from '../../content/sql-curriculum.js';
import { CurriculumOutline } from './CurriculumOutline.js';
import { LessonPanel } from './LessonPanel.js';
import { executionHost } from './engine/loader.js';
import { remember, type HistoryEntry } from './history.js';
import { ResultsPanel, type RunState } from './ResultsPanel.js';
import { SchemaExplorer } from './SchemaExplorer.js';
import { SqlEditor } from './SqlEditor.js';
import { WorkspaceActions } from './WorkspaceActions.js';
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

  const [sql, setSql] = useState(lesson.starter ?? '');
  const [run, setRun] = useState<RunState>({ kind: 'idle' });
  const [storage, setStorage] = useState<LoadOutcome | null>(null);
  const [pane, setPane] = useState<Pane>('read');
  const [history, setHistory] = useState<ReadonlyArray<HistoryEntry>>([]);
  const [verdicts, setVerdicts] = useState<Readonly<Record<string, WriteQueryVerdict>>>({});
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);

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
      setSql(outcome.kind === 'restored' ? outcome.snapshot.sql : (lesson.starter ?? ''));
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
      await store.write({ lessonId, sql: text, savedAt: new Date().toISOString() });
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
        const execution = await slot.engine.execute({ sql: text, datasetId: DATASET.id });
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
    [engine, lessonId, store, record],
  );

  const onRun = useCallback(() => void runSql(sql), [runSql, sql]);

  /**
   * Check a query-writing exercise by EXECUTION.
   *
   * The learner's query and the exercise's reference query both go to the same real database
   * over the same deterministic data, and the rows are compared. A pass here is a verified
   * pass; `settled` is reserved for the outcomes Odyssey could not actually evaluate.
   */
  const onVerify = useCallback(
    async (exercise: WriteQueryExercise, text: string) => {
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
  const lessonNumber = ORDER.findIndex((x) => x.lesson.id === lessonId) + 1;

  const readPane = (
    <Panel
      title="Lesson"
      aside={
        <>
          <span>
            {lessonNumber} of {ORDER.length}
          </span>
          <button className="studio__outline-btn" type="button" onClick={() => setOutlineOpen(true)}>
            Curriculum
          </button>
        </>
      }
      scroll
    >
      <div className="studio__lesson-progress">
        <Progress
          label="Exercises settled in this lesson"
          value={lessonDone.settled}
          max={lessonDone.total}
          detail={`${lessonDone.settled}/${lessonDone.total}`}
        />
      </div>
      <LessonPanel
        lesson={lesson}
        unitTitle={unit.title}
        progress={progress}
        nextTitle={next?.title ?? null}
        onNext={() => {
          if (next !== null) setLessonId(next.id);
        }}
        onAttempt={(exerciseId, result) =>
          record({ type: 'attempt', lessonId, exerciseId, result, at: now() })
        }
        onHint={(exerciseId) => record({ type: 'hint-revealed', lessonId, exerciseId, at: now() })}
        onSelfMark={(exerciseId) => record({ type: 'self-marked', lessonId, exerciseId, at: now() })}
        onLockPrediction={(exerciseId, value) =>
          record({
            type: 'prediction-locked',
            lessonId,
            exerciseId,
            value,
            // Q-G3: the lock carries the one fact that decides whether it is a prediction.
            afterExecution: progress.lessons[lessonId]?.firstExecutedAt != null,
            at: now(),
          })
        }
        engineHasRun={progress.lessons[lessonId]?.firstExecutedAt != null}
        verdicts={verdicts}
        onVerify={(exercise, text) => void onVerify(exercise, text)}
      />
    </Panel>
  );

  const writePane = (
    <Panel
      title="Query"
      aside={
        <button
          className="studio__drawer-toggle"
          type="button"
          onClick={() => setReferenceOpen(!referenceOpen)}
        >
          {referenceOpen ? 'Hide schema' : `Schema: ${DATASET.title}`}
        </button>
      }
    >
      <SqlEditor value={sql} onChange={setSql} onRun={onRun} />
      <div className="studio__run">
        <Button variant="primary" onClick={onRun}>
          Run query
        </Button>
        <WorkspaceActions store={store} storage={storage} />
      </div>
    </Panel>
  );

  const resultPane = (
    <Panel
      title="Results and execution"
      aside={
        <span>
          {studioDone.settled}/{studioDone.total} exercises across the studio
        </span>
      }
      scroll
    >
      <ResultsPanel
        run={run}
        history={history}
        posture={engine.posture}
        reading={engine.reading}
        onRun={onRun}
        onCancel={engine.cancel}
        onAcceptEngine={() => {
          engine.grant();
          void runSql(sql);
        }}
        onDeclineEngine={() => {
          setRun({ kind: 'idle' });
          setPane('read');
        }}
        onReplay={(text) => {
          setSql(text);
          setPane('write');
        }}
      />
    </Panel>
  );

  const schemaPane = (
    <Panel title={`Schema — ${DATASET.title}`} as="aside" scroll>
      <SchemaExplorer
        dataset={DATASET}
        integrity={engine.state.kind === 'ready' ? engine.state.engine.integrity : []}
      />
    </Panel>
  );

  return (
    <div className="studio" data-active-pane={pane}>
      <div className="studio__tabs" role="tablist" aria-label="Workspace panes">
        {PANES.map((p) => (
          <button
            className="studio__tab"
            key={p.id}
            role="tab"
            type="button"
            id={`tab-${p.id}`}
            aria-selected={pane === p.id}
            aria-controls={`pane-${p.id}`}
            tabIndex={pane === p.id ? 0 : -1}
            onClick={() => setPane(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/*
        Q-G5 — the narrow layout STATES its limitation instead of degrading quietly. The
        design is three panels side by side; below 768 px there is room for one, so the
        learner is told what they are not seeing rather than left to guess why the lesson and
        the result never appear together. Hidden by CSS at the widths where it is untrue.
      */}
      <p className="studio__narrow-note">
        This screen shows one panel at a time. The lesson, the query and the result are meant
        to be read together, so a wider screen shows all three at once — nothing here is
        missing, but you will be switching tabs.
      </p>

      <div className="studio__grid">
        <div className="studio__col studio__col--read" data-pane="read" id="pane-read" role="tabpanel" aria-labelledby="tab-read">
          {readPane}
        </div>
        <div className="studio__col studio__col--work">
          <div data-pane="write" id="pane-write" role="tabpanel" aria-labelledby="tab-write">
            {writePane}
          </div>
          <div data-pane="result" id="pane-result" role="tabpanel" aria-labelledby="tab-result">
            {resultPane}
          </div>
        </div>
        <div
          className="studio__col studio__col--reference"
          data-pane="schema"
          data-open={referenceOpen ? 'true' : 'false'}
          id="pane-schema"
          role="tabpanel"
          aria-labelledby="tab-schema"
        >
          {schemaPane}
        </div>
      </div>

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
