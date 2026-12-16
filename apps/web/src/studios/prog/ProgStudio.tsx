import { lessonOrder } from '@odyssey/contracts';
import { LANGUAGE, type TestCase } from '@odyssey/engine-prog';
import { Button, StateMessage } from '@odyssey/ui';
import { LeftTabs, NotesPanel, ProblemBar, ProblemLayout, StepIndicator, TestPanel, Workbench, useProblemNote, type LeftTab, type PanelTab, type PhonePane, type StepDef } from '../../problem/index.js';
import { OdyEditor } from './OdyEditor.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readProgram, saveProgram } from '../../app/programStore.js';
import {
  PROG_CURRICULUM,
  type ProgExercise,
} from '../../content/prog-curriculum.js';
import { CodeTargetBar } from '../../learning/CodeTarget.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { useProgress } from '../sql/useProgress.js';
import { Debugger } from './Debugger.js';
import { ProgExerciseCard } from './ProgExerciseCard.js';
import { useProgEngine } from './useProgEngine.js';
import './ProgStudio.css';
import '../../learning/reading.css';

/**
 * The Programming workspace.
 *
 * Its panes are **Lesson / Code / Output / Debugger / Tests**, which is its own shape and not
 * either of the other studios'. SQL asks *what did the database do*; Data Structures asks *what
 * did the structure become*; this one asks *what is the program doing right now, and why* —
 * so the debugger is a first-class pane rather than a detail, and the Output pane keeps the
 * input box beside it because a program that reads input is the first one that feels real.
 */

/** The Programming steps: read the task, write, run, check against the exercise cases, review. */
const PROG_STEPS: ReadonlyArray<StepDef> = [
  { id: 'understand', label: 'Understand' },
  { id: 'code', label: 'Write the program' },
  { id: 'run', label: 'Run' },
  { id: 'check', label: 'Check' },
  { id: 'review', label: 'Review' },
];

const ORDER = lessonOrder(PROG_CURRICULUM);

export function ProgStudio({
  lessonId,
  onLessonChange,
  makeWorker,
}: {
  lessonId: string | null;
  onLessonChange: (lessonId: string) => void;
  makeWorker?: () => Worker;
}) {
  const current = ORDER.find(({ lesson: l }) => l.id === lessonId) ?? ORDER[0];
  const lesson = current?.lesson;
  const unit = current?.unit;

  const { state, outcomes, runProgram, test } = useProgEngine(makeWorker);
  const { progress, record } = useProgress();

  const [source, setSource] = useState(lesson?.starter ?? '');
  const [stdinText, setStdinText] = useState('');
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [leftTab, setLeftTab] = useState('task');
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState('output');
  const [stepId, setStepId] = useState('understand');
  const note = useProblemNote('programming', lesson?.id ?? '');
  const [step, setStep] = useState(0);
  // The editor holds the lesson's program, or (when `targetId` names one) an exercise's program.
  const [targetId, setTargetId] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const target = lesson?.exercises.find((e) => e.id === targetId);
  const editorText = target === undefined ? source : answer;
  const openExercise = (e: ProgExercise): void => {
    if (e.kind !== 'write-program') return;
    setAnswer(readProgram(e.id) ?? e.starter ?? '');
    setTargetId(e.id);
    setPhonePane('code');
  };

  // Restore what the learner wrote in THIS lesson; fall back to the lesson's starter. Without
  // this, leaving the studio and coming back silently replaced their program with the starter.
  useEffect(() => {
    const id = lesson?.id;
    const saved = id === undefined ? null : readProgram(id);
    setSource(saved ?? lesson?.starter ?? '');
    setStep(0);
    setTargetId(null);
    // Every lesson opens on step 1 with the task at the top (DESIGN-BACKLOG §4.A1): never another
    // lesson's step, tab, panel or scroll position.
    setLeftTab('task');
    setStepId('understand');
    setPanelOpen(false);
    setPanelTab('output');
    setPhonePane('problem');
  }, [lesson?.id, lesson?.starter]);

  const edit = (next: string): void => {
    if (target !== undefined) {
      setAnswer(next);
      saveProgram(target.id, next);
      return;
    }
    setSource(next);
    if (lesson !== undefined) saveProgram(lesson.id, next);
  };

  useEffect(() => {
    if (lesson === undefined) return;
    record({ type: 'lesson-opened', lessonId: lesson.id, at: new Date().toISOString() });
  }, [lesson?.id, record, lesson]);

  useEffect(() => {
    if (state.kind !== 'done' || lesson === undefined) return;
    record({ type: 'query-executed', lessonId: lesson.id, at: new Date().toISOString() });
  }, [state.kind, lesson?.id, record, lesson, state]);

  const stdin = useMemo(
    () => (stdinText.length === 0 ? [] : stdinText.split('\n')),
    [stdinText],
  );

  const engineHasRun = state.kind === 'done';
  const lessonProgress = lesson === undefined ? undefined : progress.lessons[lesson.id];
  const index = ORDER.findIndex(({ lesson: l }) => l.id === lesson?.id);
  const next = index >= 0 ? ORDER[index + 1] : undefined;
  const prevEntry = index > 0 ? ORDER[index - 1] : undefined;

  // Steps complete only on real events in this visit or in the recorded progress.
  const edited = source !== (lesson?.starter ?? '');
  const checked = Object.keys(outcomes).length > 0;
  const allDone = lesson !== undefined && lesson.exercises.length > 0 && lesson.exercises.every((e) => lessonProgress?.exercises[e.id]?.settled === true);
  const completedSteps: ReadonlySet<string> = new Set([
    ...(leftTab === 'lesson' || stepId !== 'understand' ? ['understand'] : []),
    ...(edited ? ['code'] : []),
    ...(engineHasRun ? ['run'] : []),
    ...(checked ? ['check'] : []),
    ...(allDone ? ['review'] : []),
  ]);
  const selectStep = (id: string) => {
    setStepId(id);
    if (id === 'understand') {
      setLeftTab('task');
      setPhonePane('problem');
    } else if (id === 'check' || id === 'review') {
      setLeftTab('task');
      setPhonePane('problem');
    } else setPhonePane('code');
  };
  const currentStep = stepId;

  // The debugger IS the lesson here, so the panel opens taller than a verdict panel would.
  // On a short window that would leave the editor a 94px box (UI standard §5), so the share
  // drops back: measured once at mount, because a resize mid-lesson must not yank the splitter
  // out from under a learner who has already dragged it.
  const [panelHeight] = useState(() => (typeof window === 'undefined' || window.innerHeight >= 800 ? 55 : 42));

  // The Run button may be rendered from an earlier render (the problem bar and the phone dock
  // hold it), so it reads the program from a ref: it always runs what is in the editor NOW.
  const latestRun = useRef({ source: editorText, stdin });
  latestRun.current = { source: editorText, stdin };
  function doRun() {
    setStep(0);
    runProgram(latestRun.current.source, latestRun.current.stdin);
    setPanelTab('output');
    setPanelOpen(true);
    setPhonePane('code');
    setStepId('run');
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

  const result = state.kind === 'done' ? state.result : null;

  /* ------------------------------------------------------------------ panes */

  const lessonBody = (
    <article className="plesson">
      <p className="plesson__unit">{unit.title}</p>
      <h2 className="plesson__title">{lesson.title}</h2>
      {lesson.blocks.map((b, i) => (
        <p className="plesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="plesson__prov" />
    </article>
  );

  const taskBody = (
      <article className="plesson">
        <section className="plesson__task" aria-labelledby="ptask-h">
          <h2 className="plesson__task-h" id="ptask-h">
            Your task
          </h2>
          <p className="plesson__task-goal u-measure">{lesson.objective}</p>
          <p className="plesson__task-how u-measure">Read the lesson if you need it, then write and run a program in the editor. A programming exercise below is written in that same editor and checked by running it.</p>
        </section>

        <section className="plesson__exercises" aria-label="Exercises">
          <h2 className="plesson__ex-h">Practice</h2>
          <ol className="plesson__ex-list">
            {lesson.exercises.map((e: ProgExercise, i) => (
              <ProgExerciseCard
                key={e.id}
                exercise={e}
                index={i}
                progress={lessonProgress?.exercises[e.id]}
                engineHasRun={engineHasRun}
                outcome={outcomes[e.id]}
                editorText={targetId === e.id ? answer : null}
                onOpenInEditor={() => openExercise(e)}
                onAttempt={(result2) =>
                  record({
                    type: 'attempt',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    result: result2,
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
                onTest={(src) => {
                  if (e.kind !== 'write-program') return;
                  test(e.id, src, e.cases);
                  setStepId('check');
                  // Deliberately NOT switching to the Tests pane. Below 768px only one pane is
                  // in the layout, so jumping there hides the exercise the learner just ran —
                  // taking them away from their place to show them a detail they did not ask
                  // for. The card reports the result itself; Tests is for the breakdown.
                }}
              />
            ))}
          </ol>
        </section>

        {next !== undefined && (
          <div className="plesson__next">
            <Button variant="primary" onClick={() => onLessonChange(next.lesson.id)}>
              Next: {next.lesson.title}
            </Button>
          </div>
        )}

        <ReviewNote of={lesson.provenance} className="plesson__prov" />
      </article>
  );

  const inputBody = (
    <div className="pcode__input">
      <label className="pcode__label" htmlFor="prog-stdin">
        Input — one line per <code className="u-mono">input()</code> call
      </label>
      <textarea className="pcode__stdin u-mono" id="prog-stdin" rows={3} spellCheck={false} value={stdinText} onChange={(e) => setStdinText(e.target.value)} />
    </div>
  );

  const outputBody = (
    <>
      {result === null ? (
        <StateMessage
          kind="empty"
          heading="Nothing has run yet."
          next="Press Run to execute your program and see what it prints."
        />
      ) : (
        <div className="pout">
          {result.syntaxFault !== null ? (
            <>
              <StateMessage
                kind="fault"
                heading={result.syntaxFault.message}
                next={result.syntaxFault.remedy}
              />
              <FaultLine at={result.syntaxFault.at} source={state.kind === 'done' ? state.source : source} />
              <p className="pout__none">
                Nothing ran. {LANGUAGE} could not read the program, so no line of it was
                executed — which is why there is no output above.
              </p>
            </>
          ) : (
            <>
              <pre className="pout__lines u-mono" aria-label="Program output">
                {result.output.length === 0
                  ? '(the program printed nothing)'
                  : result.output.join('\n')}
              </pre>

              {result.exhausted && (
                <StateMessage
                  kind="fault"
                  heading={`The program ran ${result.budget.toLocaleString()} statements without finishing.`}
                  next="Check that something inside the loop changes the value its condition tests."
                >
                  <p>
                    Odyssey stopped it rather than letting the page freeze. The count is real: the
                    interpreter counts statements as it runs them.
                  </p>
                </StateMessage>
              )}

              {result.fault !== null && (
                <>
                  <StateMessage
                    kind="fault"
                    heading={`Line ${String(result.fault.line)}: ${result.fault.message}`}
                    next={result.fault.remedy}
                  />
                  <FaultLine
                    at={result.fault.at}
                    source={state.kind === 'done' ? state.source : source}
                  />
                  <p className="pout__stack">
                    {`Where it happened: ${result.fault.stack.map((f) => f.fn).join(' → ')}`}
                  </p>
                </>
              )}

              <p className="pout__envelope">
                {`${LANGUAGE} executed ${result.stepsTaken.toLocaleString()} statement(s)`}
              </p>
            </>
          )}
        </div>
      )}
    </>
  );

  const debugBody = (
    <>
      {result === null || result.syntaxFault !== null ? (
        <StateMessage
          kind="empty"
          heading="There is nothing to step through yet."
          next="Run a program that parses, then walk it one statement at a time here."
        />
      ) : (
        <Debugger
          result={result}
          source={state.kind === 'done' ? state.source : source}
          index={step}
          onSeek={setStep}
          onNudge={(delta) =>
            setStep((s) => Math.min(Math.max(0, s + delta), Math.max(0, result.steps.length - 1)))
          }
        />
      )}
    </>
  );

  const testsBody = (
    <>
      {Object.keys(outcomes).length === 0 ? (
        <StateMessage
          kind="empty"
          heading="No exercise has been checked yet."
          next="Open an exercise on the Task tab and press Run and check."
        />
      ) : (
        <div className="ptests">
          {Object.entries(outcomes).map(([id, outcome]) => (
            <section className="ptests__group" key={id} aria-label={`Cases for exercise ${String(lesson.exercises.findIndex((e) => e.id === id) + 1)}`}>
              <h3 className="ptests__h">
                <span>{`Exercise ${String(lesson.exercises.findIndex((e) => e.id === id) + 1)}`}</span>
                <span className="ptests__score" data-all={outcome.allPassed}>
                  {outcome.passed} of {outcome.total} cases pass
                </span>
              </h3>
              <ul className="ptests__list">
                {outcome.cases.map((c) => (
                  <li className="ptests__case" key={c.name} data-passed={c.passed}>
                    <span className="ptests__mark" aria-hidden="true">
                      {c.passed ? '✓' : '✕'}
                    </span>
                    <span className="ptests__name">{c.name}</span>
                    <span className="ptests__state">{c.passed ? 'passed' : 'failed'}</span>
                    {!c.passed && (
                      <div className="ptests__detail">
                        {c.fault !== null ? (
                          <p className="ptests__fault">{c.fault}</p>
                        ) : (
                          <dl className="ptests__diff">
                            <div>
                              <dt>Yours</dt>
                              <dd className="u-mono">{c.actual === '' ? '(nothing)' : c.actual}</dd>
                            </div>
                            <div>
                              <dt>Wanted</dt>
                              <dd className="u-mono">{c.expected}</dd>
                            </div>
                          </dl>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="ptests__note">
            Each case ran your program for real. Passing every case means your program is right
            about these cases — which is evidence, not proof, and is what lesson 8 is about.
          </p>
        </div>
      )}
    </>
  );

  const ran = result !== null;
  const canStep = result !== null && result.syntaxFault === null && result.steps.length > 0;
  const tested = Object.keys(outcomes).length > 0;
  // Only views with real content exist: no empty Debugger or Tests cards (DESIGN-BACKLOG §4.8).
  const panelTabs: ReadonlyArray<PanelTab> = [
    ...(ran ? [{ id: 'output', label: 'Output', render: () => outputBody }] : []),
    { id: 'input', label: 'Input', render: () => inputBody },
    ...(canStep ? [{ id: 'debug', label: 'Debugger', render: () => debugBody }] : []),
    ...(tested ? [{ id: 'tests', label: 'Tests', render: () => testsBody }] : []),
  ];
  const shownPanelTab = panelTabs.some((x) => x.id === panelTab) ? panelTab : (panelTabs[0]?.id ?? 'input');

  const runButton = (
    <Button variant="primary" onClick={doRun} disabled={state.kind === 'running'}>
      {state.kind === 'running' ? 'Running…' : 'Run'}
    </Button>
  );

  const editorBlock = (
    <div className="pcode">
      <div className="pcode__head">
        <span className="pcode__lang" title="Ody is Odyssey's own small teaching language: Python-like, so every step can be recorded and shown in the debugger.">
          {LANGUAGE} <span className="pcode__lang-note">(teaching language)</span>
        </span>
        {/* Run stands over the program, as on the compiler page. The phone dock carries the only
            other copy, on screens too narrow for this one. */}
        <div className="pcode__actions">{runButton}</div>
      </div>
      {target !== undefined && (
        <CodeTargetBar target={`exercise ${String(lesson.exercises.indexOf(target) + 1)}`} scratch="The lesson program" onLeave={() => setTargetId(null)} />
      )}
      <OdyEditor key={targetId ?? 'lesson'} value={editorText} onChange={edit} onRun={doRun} disabled={state.kind === 'unavailable'} describedBy="prog-editor-hint" />
      <p className="pcode__hint" id="prog-editor-hint">
        Ctrl+Enter runs the program. Indent blocks with four spaces; keywords complete as you type.
      </p>
      {state.kind === 'unavailable' && (
        <StateMessage
          kind="blocked"
          heading="The interpreter could not start."
          next="Reload the page. If it keeps happening, this browser is blocking background threads and programs cannot be run without one."
        >
          <p>{state.reason.kind === 'failed' ? state.reason.detail : 'The background thread is not available.'}</p>
        </StateMessage>
      )}
    </div>
  );

  const tabs: ReadonlyArray<LeftTab> = [
    { id: 'task', label: 'Task', render: () => <div className="pprob__tab">{taskBody}</div> },
    { id: 'lesson', label: 'Lesson', render: () => <div className="pprob__tab">{lessonBody}</div> },
    {
      id: 'notes',
      label: 'Notes',
      render: () => (
        <div className="pprob__tab">
          <NotesPanel text={note.note.text} onText={note.setText} save={note.save} notice={note.notice} />
        </div>
      ),
    },
  ];

  return (
    <div className="pstudio pprob" data-studio-workspace="programming" data-active-pane={phonePane}>
      {/* The narrow layout says what it is doing (Q-G5); hidden by CSS at 768 and up. */}
      <p className="pstudio__narrow-note">Problem holds the lesson; Code holds your program and its output.</p>
      <ProblemLayout
        studio="programming"
        pane={phonePane}
        onPaneChange={setPhonePane}
        bar={
          <ProblemBar
            title={lesson.title}
            difficulty={{ tier: null, label: `Lesson ${String(index + 1)} of ${String(ORDER.length)}` }}
            back={{ href: '#/', label: 'Studios' }}
            {...(prevEntry !== undefined ? { prev: { onClick: () => onLessonChange(prevEntry.lesson.id), title: prevEntry.lesson.title } } : {})}
            {...(next !== undefined ? { next: { onClick: () => onLessonChange(next.lesson.id), title: next.lesson.title } } : {})}
          />
        }
        steps={<StepIndicator steps={PROG_STEPS} current={currentStep} completed={completedSteps} onSelect={selectStep} />}
        left={<LeftTabs tabs={tabs} value={leftTab} onChange={setLeftTab} />}
        right={<Workbench editor={editorBlock} panelOpen={panelOpen} panelHeight={panelHeight} panel={<TestPanel tabs={panelTabs} tab={shownPanelTab} onTab={setPanelTab} summary={null} {...(result === null ? {} : { status: 'Ran' })} open={panelOpen} onOpenChange={setPanelOpen} />} />}
        phoneDock={runButton}
      />
    </div>
  );
}

/** The offending line, with a caret under the character the engine stopped at. */
function FaultLine({ at, source }: { at: number; source: string }) {
  const i = Math.max(0, at);
  const before = source.slice(0, i);
  const lineNumber = before.split('\n').length;
  const lineStart = before.lastIndexOf('\n') + 1;
  const column = i - lineStart + 1;
  const line = source.split('\n')[lineNumber - 1] ?? '';
  if (line.length === 0) return null;
  return (
    <div className="pout__at">
      <pre className="pout__at-line u-mono" aria-hidden="true">
        {`${line}\n${' '.repeat(Math.max(0, column - 1))}^`}
      </pre>
      <p className="u-visually-hidden">
        {`Line ${String(lineNumber)}, column ${String(column)}.`}
      </p>
    </div>
  );
}

/** Re-exported so the curriculum's case type is reachable from the studio's tests. */
export type { TestCase };
