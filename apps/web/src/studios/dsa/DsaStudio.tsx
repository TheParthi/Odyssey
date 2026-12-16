import { lessonOrder } from '@odyssey/contracts';
import { ENGINE_ID, ZERO_COUNTERS, type Frame } from '@odyssey/engine-dsa';
import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import { useSavedText } from '../../app/useSavedDraft.js';
import {
  DSA_CURRICULUM,
  LESSON_CLAIMS,
  LESSON_STRUCTURE,
  type DsaExercise,
} from '../../content/dsa-curriculum.js';
import { CodeTargetBar } from '../../learning/CodeTarget.js';
import { LessonLayout, NextLesson, Practice, TaskBox } from '../../learning/LessonLayout.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { TestPanel, Workbench, type PanelTab, type PhonePane } from '../../problem/index.js';
import { DsaExerciseCard } from './DsaExerciseCard.js';
import { FaultPosition, OpsEditor, OpsVocabulary } from './OpsEditor.js';
import { StructureView } from './StructureView.js';
import { CostPanel, Inspector, StepScrubber } from './WorkspacePanels.js';
import { useDsaEngine } from './useDsaEngine.js';
import { useProgress } from '../sql/useProgress.js';
import './DsaStudio.css';

/**
 * The Data Structures lesson workspace, on the shared lesson page.
 *
 * What is this studio's own is its instrument: a data structure execution is a *sequence of
 * states*, so under the operations editor sit Commands / Structure / Inspector / Cost, with a step
 * control on every view that shows a state, an affordance SQL Studio cannot offer.
 */

const ORDER = lessonOrder(DSA_CURRICULUM);

export function DsaStudio({
  lessonId,
  onLessonChange,
  makeWorker,
}: {
  lessonId: string | null;
  onLessonChange: (lessonId: string) => void;
  /** Injected in tests so the engine-unavailable path is reachable. */
  makeWorker?: () => Worker;
}) {
  const current = ORDER.find(({ lesson }) => lesson.id === lessonId) ?? ORDER[0];
  const lesson = current?.lesson;
  const unit = current?.unit;
  const structure = lesson === undefined ? 'array' : (LESSON_STRUCTURE[lesson.id] ?? 'array');
  const claims = lesson === undefined ? [] : (LESSON_CLAIMS[lesson.id] ?? []);

  // Never conditionally: `useDsaEngine` applies its own module-level default when this is
  // undefined, so the hook is called exactly once per render either way.
  const { state, verdicts, run, verify } = useDsaEngine(makeWorker);
  const { progress, record } = useProgress();

  const [source, setSource] = useSavedText(`dsa-ops:${lesson?.id ?? ''}`, lesson?.starter ?? '');
  // The editor holds the lesson's operations, or (when `targetId` names one) an exercise's answer.
  const [targetId, setTargetId] = useState<string | null>(null);
  const target = lesson?.exercises.find((e) => e.id === targetId);
  const targetStarter = target?.kind === 'write-operations' ? (target.starter ?? '') : '';
  const [answer, setAnswer] = useSavedText(target === undefined ? 'exercise:none' : `exercise:${target.id}`, targetStarter);
  const editorText = target === undefined ? source : answer;
  const editEditor = target === undefined ? setSource : setAnswer;
  const [step, setStep] = useState(0);
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [leftTab, setLeftTab] = useState('task');
  const [panelTab, setPanelTab] = useState('commands');
  const [panelOpen, setPanelOpen] = useState(true);

  // A new lesson is a new program and a new timeline. Carrying the old operations across would
  // run one lesson's text against another lesson's structure.
  useEffect(() => {
    setStep(0);
    setTargetId(null);
    setLeftTab('task');
    setPanelTab('commands');
    setPanelOpen(true);
    setPhonePane('problem');
  }, [lesson?.id, lesson?.starter]);

  useEffect(() => {
    if (lesson === undefined) return;
    record({ type: 'lesson-opened', lessonId: lesson.id, at: new Date().toISOString() });
  }, [lesson?.id, record, lesson]);

  // `firstExecutedAt` is what makes a prediction lock honest (`Q-G3`), so an execution is
  // recorded when it lands rather than when it is requested.
  useEffect(() => {
    if (state.kind !== 'done' || lesson === undefined) return;
    record({ type: 'query-executed', lessonId: lesson.id, at: new Date().toISOString() });
  }, [state.kind, lesson?.id, record, lesson, state]);

  const steps = state.kind === 'done' ? state.result.timeline.steps : [];
  const clamped = Math.min(step, Math.max(0, steps.length - 1));
  const frame: Frame | null =
    steps.length === 0 ? null : (steps[clamped]?.state.value ?? null);
  const stepLabel = steps[clamped]?.label ?? '';

  const operations = useMemo(
    () =>
      editorText
        .split('\n')
        .map((l) => (l.split('#')[0] ?? '').trim())
        .filter((l) => l.length > 0).length,
    [editorText],
  );

  const engineHasRun = state.kind === 'done' || state.kind === 'fault';
  const lessonProgress = lesson === undefined ? undefined : progress.lessons[lesson.id];

  const index = ORDER.findIndex(({ lesson: l }) => l.id === lesson?.id);
  const next = index >= 0 ? ORDER[index + 1] : undefined;

  function doRun() {
    setStep(0);
    run({ structure, source: editorText });
    setPanelTab('structure');
    setPanelOpen(true);
    setPhonePane('code');
  }

  if (lesson === undefined || unit === undefined) {
    return (
      <StateMessage
        kind="lost"
        heading="That lesson is not in this studio."
        next="Open the first lesson and work forward from there."
        action={<Button onClick={() => onLessonChange(ORDER[0]?.lesson.id ?? '')}>Start</Button>}
      />
    );
  }

  const prevEntry = index > 0 ? ORDER[index - 1] : undefined;
  const prevLesson = prevEntry === undefined ? undefined : { title: prevEntry.lesson.title, open: () => onLessonChange(prevEntry.lesson.id) };
  const nextLesson = next === undefined ? undefined : { title: next.lesson.title, open: () => onLessonChange(next.lesson.id) };

  /* ------------------------------------------------------------------ panes */

  const reading = (
    <article className="dlesson">
      <p className="dlesson__unit">{unit.title}</p>
      <h2 className="dlesson__title">{lesson.title}</h2>
      {lesson.blocks.map((b, i) => (
        <p className="dlesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="dlesson__prov" />
    </article>
  );

  const task = (
    <>
      <TaskBox goal={lesson.objective}>
        <p>Run the operations in the editor, step through the structure they build, then do the exercises below. The Lesson tab explains the idea.</p>
      </TaskBox>
      <Practice>
        {lesson.exercises.map((e: DsaExercise, i) => (
          <DsaExerciseCard
            key={e.id}
            exercise={e}
            index={i}
            structure={structure}
            progress={lessonProgress?.exercises[e.id]}
            editorText={targetId === e.id ? answer : null}
            onOpenInEditor={() => {
              setTargetId(e.id);
              setPhonePane('code');
            }}
            onAttempt={(result) =>
              record({
                type: 'attempt',
                lessonId: lesson.id,
                exerciseId: e.id,
                result,
                at: new Date().toISOString(),
              })
            }
            onHint={() =>
              record({
                type: 'hint-revealed',
                lessonId: lesson.id,
                exerciseId: e.id,
                at: new Date().toISOString(),
              })
            }
            onSelfMark={() =>
              record({
                type: 'self-marked',
                lessonId: lesson.id,
                exerciseId: e.id,
                at: new Date().toISOString(),
              })
            }
            onLockPrediction={(value) =>
              record({
                type: 'prediction-locked',
                lessonId: lesson.id,
                exerciseId: e.id,
                value,
                afterExecution: engineHasRun,
                at: new Date().toISOString(),
              })
            }
            engineHasRun={engineHasRun}
            onVerify={(ex, learnerSource) => {
              if (ex.kind !== 'write-operations') return;
              verify(ex.id, structure, learnerSource, ex.referenceOps);
            }}
            verdict={verdicts[e.id]}
          />
        ))}
      </Practice>
      <NextLesson next={nextLesson} />
      <div className="dlesson__next">
        <Button variant="quiet" onClick={() => onLessonChange('sheet')}>
          Follow the Odyssey Sheet
        </Button>
        <Button variant="quiet" onClick={() => onLessonChange('bank')}>
          Open the problem bank
        </Button>
      </div>
      <ReviewNote of={lesson.provenance} className="dlesson__prov" />
    </>
  );

  const scrubber =
    frame === null ? null : (
      <StepScrubber
        index={clamped}
        total={steps.length}
        label={stepLabel}
        onSeek={setStep}
        onNudge={(delta) => setStep((s) => Math.min(Math.max(0, s + delta), Math.max(0, steps.length - 1)))}
      />
    );

  const structureView = (
    <div className="dstudio__viz">
      {state.kind === 'fault' && (
        <div className="dstudio__fault">
          <StateMessage
            kind="fault"
            heading={state.fault.message}
            next={state.fault.remedy ?? 'Fix the operations and run them again.'}
          />
          {state.fault.offset !== undefined && <FaultPosition offset={state.fault.offset} source={state.source} />}
        </div>
      )}
      {frame === null ? (
        state.kind !== 'fault' && (
          <StateMessage
            kind="empty"
            heading="Nothing has been run yet."
            next="Press Run to execute the operations and draw what they did."
          />
        )
      ) : (
        <>
          {scrubber}
          <StructureView snapshot={frame.snapshot} />
          <p className="dstudio__derived">
            The engine reports which nodes exist, what they hold and what they point at. Where they
            are <em>drawn</em> is reasoned from that — no position here was measured, and no state
            between two steps was invented.
          </p>
          {state.kind === 'done' && state.result.refusals.length > 0 && (
            <ul className="dstudio__refusals">
              {state.result.refusals.map((r, i) => (
                <li key={i}>
                  <StateMessage kind="refusal" heading={`Declined: ${r.label}`}>
                    <p>{r.reason}</p>
                  </StateMessage>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );

  const inspectView = (
    <div className="dstudio__viz">
      {frame === null ? (
        <StateMessage
          kind="empty"
          heading="There is no state to inspect yet."
          next="Run the operations first, then step through them here."
        />
      ) : (
        <>
          {scrubber}
          <Inspector frame={frame} />
        </>
      )}
    </div>
  );

  const costView = (
    <div className="dstudio__viz">
      {scrubber}
      <CostPanel
        counters={
          state.kind === 'done' ? (state.result.output.value.finalCounters ?? ZERO_COUNTERS) : ZERO_COUNTERS
        }
        soFar={
          frame === null || clamped === steps.length - 1
            ? null
            : { counters: frame.counters, step: clamped + 1, of: steps.length }
        }
        operations={state.kind === 'done' ? operations : 0}
        claims={claims}
        executedAt={
          state.kind === 'done' && state.result.output.provenance === 'real'
            ? state.result.output.executedAt
            : new Date(0).toISOString()
        }
      />
      {state.kind === 'done' && (
        <p className="dstudio__envelope">
          {`Engine ${ENGINE_ID} · ${String(steps.length)} step(s) kept, so every one of them can be revisited`}
        </p>
      )}
    </div>
  );

  const panelTabs: ReadonlyArray<PanelTab> = [
    { id: 'commands', label: 'Commands', render: () => <OpsVocabulary structure={structure} /> },
    { id: 'structure', label: 'Structure', render: () => structureView },
    { id: 'inspect', label: 'Inspector', render: () => inspectView },
    { id: 'cost', label: 'Cost', render: () => costView },
  ];

  const editor = (
    <div className="lsn__editor">
      <CodeTargetBar
        target={target === undefined ? null : `exercise ${String(lesson.exercises.indexOf(target) + 1)}`}
        scratch={`Operations on the ${structure}`}
        onLeave={() => setTargetId(null)}
      />
      <OpsEditor key={targetId ?? 'lesson'} value={editorText} onChange={editEditor} onRun={doRun} />
      {state.kind === 'unavailable' && (
        <StateMessage
          kind="blocked"
          heading="The engine could not start."
          next="Reload the page. If it keeps happening, this browser is blocking background threads and the studio cannot run operations without one."
        >
          <p>{state.reason.kind === 'failed' ? state.reason.detail : 'The background thread is not available.'}</p>
        </StateMessage>
      )}
    </div>
  );

  const runButton = (
    <Button variant="primary" onClick={doRun} disabled={state.kind === 'running' || state.kind === 'unavailable'}>
      {state.kind === 'running' ? 'Running…' : 'Run'}
    </Button>
  );

  return (
    <div className="lsn dstudio" data-studio-workspace="dsa">
      <LessonLayout
        studio="dsa"
        lessonId={lesson.id}
        title={lesson.title}
        position={`Lesson ${String(index + 1)} of ${String(ORDER.length)}`}
        back={{ label: 'Problem bank', onClick: () => onLessonChange('bank') }}
        prev={prevLesson}
        next={nextLesson}
        actions={runButton}
        narrowNote="Problem holds the lesson; Code holds your operations and what they did."
        narrowNoteClass="dstudio__narrow-note"
        task={task}
        reading={reading}
        right={
          <Workbench
            editor={editor}
            panelOpen={panelOpen}
            panelHeight={55}
            panel={<TestPanel label="Results" tabs={panelTabs} tab={panelTab} onTab={setPanelTab} summary={null} status={state.kind === 'done' ? `${String(steps.length)} step(s)` : state.kind === 'fault' ? 'Did not run' : 'Not run yet'} open={panelOpen} onOpenChange={setPanelOpen} />}
          />
        }
        done={{
          experiment: engineHasRun,
          practise: lesson.exercises.some((e) => (lessonProgress?.exercises[e.id]?.attempts.length ?? 0) > 0),
          review: lesson.exercises.every((e) => lessonProgress?.exercises[e.id]?.settled === true),
        }}
        pane={phonePane}
        onPaneChange={setPhonePane}
        tab={leftTab}
        onTabChange={setLeftTab}
      />
    </div>
  );
}
