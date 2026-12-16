import { type CallStackView, type Viz, foreignStacks, foreignSupport, problemShape, growthForeign, judgeForeign, rawSize, shownText, structurePictures, traceForeign, type ForeignGrowth, type ForeignTrace, type AlgorithmDef, type ForeignJudgeReport, type ForeignOutcome, type ProgramRunner } from '@odyssey/engine-dsa/algo';
import { Button, StateMessage } from '@odyssey/ui';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { PracticeBench, isUntouchedStarter, type PracticeEvent } from '../../../problem/PracticeBench.js';
import { CaseResults, type CaseResult } from '../../../problem/CaseResults.js';
import { useInProblemFrame, useRegisterActions } from '../../../problem/actionsContext.js';
import type { RunSummary, SimResult } from '../../../problem/types.js';
import { SimulationFrame } from '../../../problem/SimulationFrame.js';
import { SimStage } from '../../../problem/SimStage.js';
import { SimOpenContext } from '../../../sim/SimWorkspace.js';
import { CallStack, VizView } from './VizView.js';
import { IdeWorkspace, type ConsoleLine } from '../../../ide/IdeWorkspace.js';
import { useDraftFiles } from '../../../ide/drafts.js';
import type { SourceFile } from '../../../ide/runners/types.js';
import type { LanguageId } from '../../../ide/languages.js';
import { CPP_LIMITS, createCppRunner } from '../../../ide/runners/cpp/cppRunner.js';
import { JAVA_LIMITS, createJavaRunner } from '../../../ide/runners/java/javaRunner.js';
import { PYTHON_LIMITS, createPythonRunner } from '../../../ide/runners/python/pythonRunner.js';
import type { LanguageRunner, RunnerProgress } from '../../../ide/runners/types.js';

/**
 * Practice in a compiled language (C++ or Java) on a DSA problem: the learner writes `solve` in a
 * file of their own; the DSA engine's foreign-language judge (`judgeForeign`, B's) wraps it in a
 * hidden harness, compiles it with the real in-browser compiler (the runner), runs every test and
 * checks each answer against the same brute-force oracle as JavaScript. Growth and the learner's
 * own trace are not available outside JavaScript, and the page says why in B's words.
 */

/** Each test's own time limit. Compiled code is fast; this catches endless loops. */
const PER_TEST_MS = 2000;
/** One word for a judged run: an error or a time limit is not called a wrong answer. */
function verdictOf(r: Extract<ForeignJudgeReport, { kind: 'judged' }>): RunSummary['verdict'] {
  if (r.passed === r.total) return 'accepted';
  if (r.outcomes.some((o) => o.status === 'error')) return 'error';
  return r.outcomes.some((o) => o.status === 'wrong') ? 'wrong' : 'timeout';
}

/** The chip and test name of the learner's own test case. */
const OWN_INPUT = 'Your input';
type Raw = Readonly<Record<string, string>>;
/** A traced run also writes every step, so it gets a little longer than one test. */
const TRACE_TIMEOUT_MS = 3000;


/**
 * The non-JavaScript languages this page judges DSA problems in, each through the DSA engine's
 * own harness (judgeForeign) and a real in-browser toolchain.
 */
export type DsaCompiled = 'cpp' | 'java' | 'python';

const LANG = {
  cpp: { name: 'C++', compiler: 'clang', compileHint: 'this takes several seconds', limits: CPP_LIMITS, create: createCppRunner },
  java: { name: 'Java', compiler: 'TeaVM javac', compileHint: 'usually under a second', limits: JAVA_LIMITS, create: createJavaRunner },
  python: { name: 'Python', compiler: 'CPython 3.14 (Pyodide)', compileHint: 'a syntax check, then the run', limits: PYTHON_LIMITS, create: createPythonRunner },
} as const;
type Lang = DsaCompiled;

function progressText(p: RunnerProgress | null, phase: 'examples' | 'submit', lang: Lang): string {
  const L = LANG[lang];
  if (p === null) return phase === 'submit' ? 'Judging your code…' : 'Running the examples…';
  if (p.phase === 'downloading')
    return p.fromCache
      ? `Loading the ${L.name} compiler from this browser’s storage…`
      : `Downloading the ${L.name} compiler (first use only): ${(p.loadedBytes / 1048576).toFixed(1)} MB${p.totalBytes === null ? '' : ` of ${(p.totalBytes / 1048576).toFixed(1)} MB`}…`;
  if (p.phase === 'compiling') return `Compiling your ${L.name} (${L.compileHint})…`;
  return `Running test ${String(p.done)} of ${String(p.total)}…`;
}

export function ForeignPractice({
  def,
  language,
  onLanguageChange,
  onAllPassed,
  onEvent,
  headerEnd,
  customRaw,
  onCustomRaw,
}: {
  def: AlgorithmDef<never, never>;
  language: DsaCompiled;
  onLanguageChange: (next: LanguageId) => void;
  onAllPassed: () => void;
  /** The learner's own test case: edited in the Test case tab, and run with the examples. */
  customRaw?: Readonly<Record<string, string>>;
  onCustomRaw?: (next: Readonly<Record<string, string>>) => void;
  onEvent?: (e: PracticeEvent) => void;
  headerEnd?: ReactNode;
}) {
  const framed = useInProblemFrame();
  const [tab, setTab] = useState('results');
  const [lastKind, setLastKind] = useState<'examples' | 'submit' | null>(null);
  const [reveal, setReveal] = useState(0);
  const [simOpen, setSimOpen] = useState(false);
  const openSim = useContext(SimOpenContext);
  const [trace, setTrace] = useState<{ raw: Readonly<Record<string, string>>; result: ForeignTrace } | null>(null);
  const [growth, setGrowth] = useState<ForeignGrowth | null>(null);
  const [extraBusy, setExtraBusy] = useState<'trace' | 'growth' | null>(null);
  const support = foreignSupport(def as unknown as AlgorithmDef<unknown, unknown>);
  const fileName = support.ok ? support.solutionFile[language] : `solution.${language}`;
  // One expression, used both to seed the draft and to recognise an untouched starter: if these
  // ever drifted apart, the learner could be told they had changed nothing when they had.
  const starterFiles = (): SourceFile[] => [{ name: fileName, content: support.ok ? support.starter[language] : '' }];
  const drafts = useDraftFiles('dsa', def.id, language, starterFiles);
  const [busy, setBusy] = useState<'examples' | 'submit' | null>(null);
  const [progress, setProgress] = useState<RunnerProgress | null>(null);
  const [report, setReport] = useState<ForeignJudgeReport | null>(null);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const runner = useRef<LanguageRunner | null>(null);
  const code = drafts.files[0]?.content ?? '';
  const cancelled = useRef(false);
  const cancelTrace = () => {
    cancelled.current = true;
    runner.current?.cancel();
  };

  useEffect(() => () => runner.current?.cancel(), []);
  // A runner belongs to one language: switching languages stops the old one.
  useEffect(
    () => () => {
      runner.current?.cancel();
      runner.current = null;
    },
    [language],
  );
  // A verdict belongs to the code it ran on.
  useEffect(() => {
    setReport(null);
  }, [code]);

  // The learner's own test case runs with the examples, unless it is one of them already.
  const ownInput = ((): { ok: true; raw: Raw } | { ok: false; raw: Raw; why: string } | null => {
    if (customRaw === undefined) return null;
    if (def.examples.some((e) => def.fields.every((f) => (e.raw[f.name] ?? '').trim() === (customRaw[f.name] ?? '').trim()))) return null;
    const p = def.parse(customRaw);
    return p.ok ? { ok: true, raw: customRaw } : { ok: false, raw: customRaw, why: p.errors.map((x) => x.message).join(' ') };
  })();
  const [ranOwn, setRanOwn] = useState<typeof ownInput>(null);
  const [runId, setRunId] = useState(0);

  async function judge(kind: 'examples' | 'submit') {
    runner.current ??= LANG[language].create();
    const r = runner.current;
    const withProgress: ProgramRunner = { run: (files, inputs, opts) => r.run(files, inputs, { ...opts, onProgress: setProgress }) };
    setBusy(kind);
    setLastKind(kind);
    setProgress(null);
    setReport(null);
    setRunId((n) => n + 1);
    try {
      const res = await judgeForeign(def as unknown as AlgorithmDef<unknown, unknown>, language, code, withProgress, {
        timeoutMs: PER_TEST_MS,
        ...(kind === 'examples' ? { hidden: 0 } : {}),
        ...(kind === 'examples' && ownInput !== null && ownInput.ok ? { extra: [{ name: OWN_INPUT, raw: ownInput.raw }] } : {}),
      });
      setRanOwn(kind === 'examples' ? ownInput : null);
      setReport(res);
      const summary: RunSummary = res.kind === 'judged' ? { verdict: verdictOf(res), passed: res.passed, total: res.total } : { verdict: 'error', passed: 0, total: 0 };
      if (kind === 'submit') onEvent?.({ kind: 'submitted', summary, code, lang: language });
      else onEvent?.({ kind: 'ran', summary });
      if (res.kind === 'judged') {
        setConsoleLines(
          res.outcomes.flatMap((o) =>
            o.printed === '' && o.stderr === ''
              ? []
              : [
                  { kind: 'info' as const, text: `— printed while running ${o.name} —` },
                  ...(o.printed === '' ? [] : o.printed.split('\n').map((text) => ({ kind: 'stdout' as const, text }))),
                  ...(o.stderr === '' ? [] : o.stderr.split('\n').map((text) => ({ kind: 'stderr' as const, text }))),
                ],
          ),
        );
        if (res.passed === res.total && res.total >= def.examples.length) onAllPassed();
      }
    } finally {
      setBusy(null);
      setProgress(null);
    }
  }

  const program = (): ProgramRunner => {
    runner.current ??= LANG[language].create();
    const r = runner.current;
    return { run: (files, inputs, opts) => r.run(files, inputs, { ...opts, onProgress: setProgress }) };
  };
  /** The learner's own code, traced by the engine's tracer (Python natively; Java and C++ through B's rewriter). */
  async function simulate() {
    const raw = customRaw ?? def.examples[0]?.raw;
    if (raw === undefined) {
      setTrace({ raw: {}, result: { kind: 'not-supported', reason: 'There is no input to trace.' } });
      return;
    }
    const parsed = def.parse(raw);
    if (!parsed.ok) {
      setTrace({ raw, result: { kind: 'not-supported', reason: `That test case is not valid, so nothing was traced. ${parsed.errors.map((x) => x.message).join(' ')}` } });
      return;
    }
    cancelled.current = false;
    setTrace(null);
    setExtraBusy('trace');
    try {
      const result = await traceForeign(def as unknown as AlgorithmDef<unknown, unknown>, language, code, program(), raw, { timeoutMs: TRACE_TIMEOUT_MS });
      setTrace({ raw, result: cancelled.current ? { kind: 'not-supported', reason: 'You cancelled the run.' } : result });
    } finally {
      setExtraBusy(null);
      setProgress(null);
    }
  }
  async function measure() {
    setExtraBusy('growth');
    try {
      setGrowth(await growthForeign(def as unknown as AlgorithmDef<unknown, unknown>, language, code, program()));
    } finally {
      setExtraBusy(null);
      setProgress(null);
    }
  }

  useRegisterActions(
    'dsa-foreign',
    support.ok
      ? {
          busy: busy === 'examples' ? 'run' : busy === 'submit' ? 'submit' : extraBusy === 'trace' ? 'simulate' : null,
          run: () => {
            setTab('results');
      setReveal((n) => n + 1);
            void judge('examples');
          },
          submit: () => {
            setTab('results');
            setReveal((n) => n + 1);
      // An untouched starter has no answer to judge: the hidden tests would still run, and a
      // share of them would still pass on an empty answer, which reads as progress the learner
      // has not made. The panel already says why (UNCHANGED_MESSAGE); pressing Submit opens it
      // rather than producing a number.
            if (isUntouchedStarter(drafts.files, starterFiles())) return;
            void judge('submit');
          },
          simulate: () => {
            if (openSim !== null) {
              onEvent?.({ kind: 'simulated' });
              openSim({ kind: 'mine', lang: language, source: code });
              return;
            }
            setSimOpen(true);
            onEvent?.({ kind: 'simulated' });
            void simulate();
          },
        }
      : null,
  );

  if (!support.ok) {
    return (
      <StateMessage kind="refusal" heading={`This problem is not offered in ${LANG[language].name}.`} next="Switch back to JavaScript to practise it.">
        <p>{support.reason}</p>
        <Button onClick={() => onLanguageChange('javascript')}>Use JavaScript</Button>
      </StateMessage>
    );
  }

  const all = report?.kind === 'compile-error' ? report.messages : report?.kind === 'judged' ? report.compileWarnings : [];
  // Warnings about Odyssey's own hidden harness are not the learner's to fix, so only theirs are
  // listed; an error anywhere is always shown (one in the harness would be Odyssey's bug, and says so by its file name).
  const messages = all.filter((m) => m.severity === 'error' || drafts.files.some((f) => f.name === m.file));
  const failure = report?.kind === 'judged' ? report.failure : null;

  const judged = report?.kind === 'judged' ? report : null;
  const asCase = (o: ForeignOutcome, name: string, extra: Partial<CaseResult> = {}): CaseResult => ({
    name,
    ...(o.name === name ? {} : { title: o.name }),
    status: o.status,
    input: def.fields.map((f) => ({ label: f.label, value: o.raw[f.name] ?? '' })),
    got: o.got,
    expected: o.expected,
    message: o.message,
    printed: o.printed,
    stderr: o.stderr,
    ms: o.ms,
    ...extra,
  });
  const hidden = judged?.outcomes.filter((o) => !o.visible) ?? [];
  const hiddenRan = hidden.length;
  const hiddenPassed = hidden.filter((o) => o.status === 'pass').length;
  const cases: CaseResult[] = [];
  if (judged !== null) {
    let n = 0;
    for (const o of judged.outcomes.filter((x) => x.visible)) cases.push(asCase(o, o.name === OWN_INPUT ? OWN_INPUT : `Case ${String(++n)}`));
    if (ranOwn !== null && !ranOwn.ok)
      cases.push({ name: OWN_INPUT, status: 'invalid', input: def.fields.map((f) => ({ label: f.label, value: ranOwn.raw[f.name] ?? '' })), got: null, expected: null, message: ranOwn.why, printed: '', stderr: '' });
    // Hidden tests are shown only where they failed: the first few, and the smallest input that still fails.
    judged.outcomes.forEach((o, i) => {
      if (!o.visible && o.status !== 'pass' && cases.filter((c) => c.name.startsWith('Hidden')).length < 3) cases.push(asCase(o, `Hidden ${String(i + 1)}`, { title: 'A hidden test' }));
    });
    if (failure !== null)
      cases.push(
        asCase(failure.shrunk, 'Smallest failing', {
          title: 'Smallest failing input found',
          note:
          rawSize(failure.shrunk.raw) < rawSize(failure.first.raw)
            ? `Shrunk from an input of size ${String(rawSize(failure.first.raw))} to size ${String(rawSize(failure.shrunk.raw))}: ${String(failure.shrinkTries)} smaller inputs tried in ${String(failure.shrinkRounds)} compile-and-run round${failure.shrinkRounds === 1 ? '' : 's'}.`
            : `This is the failing input as it was generated; ${String(failure.shrinkTries)} smaller candidates were tried and none still failed.`,
        }),
      );
  }

  const output = (
      <div className="bjudge__out" aria-live="polite">
        {busy !== null && <StateMessage kind="loading" heading={progressText(progress, busy, language)} />}
        {report?.kind === 'unavailable' && (
          <StateMessage kind="fault" heading={`The ${LANG[language].name} compiler is not available right now.`} next="Try again; if it keeps failing, use JavaScript.">
            <p>{report.reason}</p>
          </StateMessage>
        )}
        {report?.kind === 'not-supported' && (
          <StateMessage kind="refusal" heading={`This problem is not offered in ${LANG[language].name}.`}>
            <p>{report.reason}</p>
          </StateMessage>
        )}
        {report?.kind === 'compile-error' && (
          <StateMessage kind="fault" heading="Your code did not compile." next="The compiler’s messages are listed above the console and marked in the editor.">
            <pre className="bplay__err">
              {report.line === null ? '' : `Line ${String(report.line)}: `}
              {report.message}
            </pre>
          </StateMessage>
        )}
        {report?.kind === 'judged' && (
          <div className="bjudge__report bjudge__cases" data-passed={report.passed === report.total}>
            <p className="bjudge__summary">
              <strong>{report.passed === report.total ? `Passed all ${String(report.total)} tests.` : `Passed ${String(report.passed)} of the ${String(report.ran)} tests that ran.`}</strong>{' '}
              {hiddenRan > 0 ? `${String(hiddenPassed)} of ${String(hiddenRan)} hidden tests passed. ` : ''}
              Each test had {report.timeoutMs / 1000} s; its answer is checked against the brute-force answer.{' '}
              Compiled in this browser with {LANG[language].compiler}.
            </p>
            <CaseResults key={runId} cases={cases} />
            <p className="bjudge__note">{report.notCounted}</p>
          </div>
        )}
      </div>
  );

  if (framed) {
    const summary: RunSummary | null =
      report === null ? null : report.kind === 'judged' ? { verdict: verdictOf(report), passed: report.passed, total: report.total, time: report.compileMs } : { verdict: 'error', passed: 0, total: 0 };
    // With no run there is no verdict, but a simulation is not "Not run yet": say what it did.
    // A simulation is never judged, so this is a count of recorded steps, not a score.
    const tr = trace?.result;
    const simStatus =
      extraBusy === 'trace'
        ? 'Simulating your code…'
        : tr === undefined
          ? undefined
          : tr.kind === 'compile-error'
            ? 'Simulation · your code did not compile'
            : tr.kind === 'not-supported'
              ? 'Simulation · not traced'
              : `Simulation · ${tr.steps.length.toLocaleString('en')} step${tr.steps.length === 1 ? '' : 's'}`;
    return (
      <>
        <PracticeBench
          language={language}
          files={drafts.files}
          starter={starterFiles()}
          onFilesChange={(f) => {
            drafts.update(f);
            onEvent?.({ kind: 'edited' });
          }}
          onLanguageChange={onLanguageChange}
          onRun={() => void judge('examples')}
          headerEnd={headerEnd}
          draftSaved={drafts.saved}
          messages={messages}
          onReset={() => {
            drafts.reset();
            setReport(null);
            setConsoleLines([]);
          }}
          extraTools={
            busy !== null ? (
              <Button variant="quiet" onClick={() => runner.current?.cancel()}>
                Stop
              </Button>
            ) : undefined
          }
          notes={
            <details className="bplay__limits">
              <summary>What {LANG[language].name} can and cannot do here</summary>
              <ul>
                {LANG[language].limits.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </details>
          }
          summary={summary}
          tab={tab}
          onTab={setTab}
          reveal={reveal}
          fields={def.fields}
          parse={(raw) => def.parse(raw)}
          {...(customRaw === undefined ? {} : { customRaw })}
          {...(onCustomRaw === undefined ? {} : { onCustomRaw })}
          {...(simStatus === undefined ? {} : { panelStatus: simStatus })}
          tabs={[
            {
              id: 'results',
              label: lastKind === 'submit' ? 'Submit result' : 'Results',
              render: () => (busy === null && report === null ? <p className="pconsole__empty">Run checks the examples and your own test case; Submit adds the hidden tests. Both compile your {LANG[language].name} in this browser.</p> : output),
            },
            {
              id: 'growth',
              label: 'Growth',
              render: () => (
                <div className="bplay__growth">
                  <Button onClick={() => void measure()} loading={extraBusy === 'growth'} disabled={busy !== null || (extraBusy !== null && extraBusy !== 'growth')}>
                    Measure growth
                  </Button>
                  <ForeignGrowthView growth={growth} />
                </div>
              ),
            },
          ]}
          consoleLines={consoleLines}
          onClearConsole={() => setConsoleLines([])}
        />
        {simOpen && (
          <SimStage title={`Simulation of your ${LANG[language].name} · ${def.title}`} onClose={() => setSimOpen(false)}>
            <ForeignTraceView trace={trace} busy={extraBusy === 'trace'} onCancel={cancelTrace} source={code} def={def} langName={LANG[language].name} />
          </SimStage>
        )}
      </>
    );
  }

  return (
    <div className="bplay">
      <IdeWorkspace
        files={drafts.files}
        onFilesChange={drafts.update}
        language={language}
        onLanguageChange={onLanguageChange}
        label="Your solution"
        onRun={() => void judge('examples')}
        messages={messages}
        consoleLines={consoleLines}
        onClearConsole={() => setConsoleLines([])}
        notes={
          <details className="bplay__limits">
            <summary>What {LANG[language].name} can and cannot do here</summary>
            <ul>
              {LANG[language].limits.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </details>
        }
        actions={
          <>
            <Button variant="primary" onClick={() => void judge('examples')} loading={busy === 'examples'} disabled={busy === 'submit'}>
              Run the examples
            </Button>
            <Button onClick={() => void judge('submit')} loading={busy === 'submit'} disabled={busy === 'examples'}>
              Submit
            </Button>
            {busy !== null && (
              <Button variant="quiet" onClick={() => runner.current?.cancel()}>
                Stop
              </Button>
            )}
            <Button variant="quiet" onClick={() => { drafts.reset(); setReport(null); setConsoleLines([]); }} disabled={busy !== null}>
              Reset to starter
            </Button>
          </>
        }
      />

      {output}
    </div>
  );
}


/** "[6, 13, 3, 8]" -> [6, 13, 3, 8]. Anything else is not an array of numbers, and is left alone. */
function parseNumbers(text: string): number[] | null {
  const m = /^\[(.*)\]$/s.exec(text.trim());
  if (m === null) return null;
  const body = (m[1] ?? '').trim();
  if (body === '') return [];
  const out: number[] = [];
  for (const part of body.split(',')) {
    const n = Number(part.trim());
    if (part.trim() === '' || !Number.isFinite(n)) return null;
    out.push(n);
  }
  return out;
}

/**
 * The picture for one recorded step of the learner's own run: the array their code is holding,
 * with a position marked only where the line being run indexes that array by a variable the step
 * recorded (`nums[j]` marks j). Values and positions both come from the recording; a whole number
 * that merely happens to be a valid index is never drawn as a pointer.
 */
function pictureFromVars(vars: ReadonlyArray<readonly [string, string]>, fieldNames: ReadonlyArray<string>, lineText: string): Viz | null {
  const arrays = vars.flatMap(([k, v]) => {
    const nums = parseNumbers(v);
    return nums === null ? [] : [[k, nums] as const];
  });
  const pick = arrays.find(([k]) => fieldNames.includes(k)) ?? arrays[0];
  if (pick === undefined) return null;
  const [name, values] = pick;
  const marks: Record<string, number> = {};
  for (const [k, v] of vars) {
    if (k === name || !/^-?\d+$/.test(v.trim())) continue;
    const n = Number(v.trim());
    if (n < 0 || n >= values.length) continue;
    // Only a variable the line uses as a position in this array is a pointer into it.
    if (new RegExp(`\\b${name}\\s*\\[\\s*${k}\\s*[\\]+-]`).test(lineText)) marks[k] = n;
  }
  return { kind: 'array', values, marks, highlight: Object.values(marks), range: null, best: null, settled: [] };
}

/**
 * The traced run's answer beside the expected one, written the same way. The program prints its
 * answer as JSON; it is read and formatted exactly as Submit does it, so the two can be compared.
 */
export function foreignAnswer(def: AlgorithmDef<never, never>, answer: string, expected: string | null): { readonly got: string; readonly agrees: boolean | null } {
  let got = answer;
  try {
    got = def.format(JSON.parse(answer) as never);
  } catch {
    return { got: answer, agrees: expected === null ? null : false };
  }
  return { got, agrees: expected === null ? null : got === expected };
}

interface ForeignPicture {
  readonly viz: Viz | null;
  readonly stack: CallStackView | undefined;
}

/** The learner's own run, step by step, in the shared simulation frame. Recorded, never interpolated. */
function ForeignTraceView({ trace, busy, onCancel, source, def, langName }: { trace: { raw: Readonly<Record<string, string>>; result: ForeignTrace } | null; busy: boolean; onCancel: () => void; source: string; def: AlgorithmDef<never, never>; langName: string }) {
  if (busy || trace === null)
    return (
      <div className="bjudge__out">
        <StateMessage kind="loading" heading="Recording your code’s steps…" />
        <div className="bplay__actions">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    );
  const r = trace.result;
  if (r.kind === 'not-supported') return <StateMessage kind="refusal" heading="Your code was not traced."><p>{r.reason}</p></StateMessage>;
  if (r.kind === 'compile-error')
    return (
      <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then simulate again.">
        <pre className="bplay__err">{r.line === null ? '' : `Line ${String(r.line)}: `}{r.message}</pre>
      </StateMessage>
    );
  // A run that was ended took its steps with it: say so, rather than "no steps, pick another input".
  if (r.kind === 'error' && r.steps.length === 0)
    return (
      <StateMessage kind="fault" heading="Your code did not finish, so there are no steps to show." next="Look for a loop whose condition never becomes false, then simulate again.">
        <p>{r.message}</p>
      </StateMessage>
    );
  // The explanation is the learner's own line of code, so a step says what ran, not just where.
  const sourceLines = source.split('\n');
  // Read from what each step recorded: lists and trees (Python), graphs, and the calls that were live.
  const parsedInput = def.parse(trace.raw);
  const structures = structurePictures(source, r.steps, parsedInput.ok ? problemShape(parsedInput.input) : {});
  const stacks = foreignStacks(r.steps.map((st) => ({ ...st, vars: st.vars.map(([k, v]) => [k, shownText(v)] as const) })));
  const fieldNames = def.fields.map((f) => f.name);
  const result: SimResult = {
    kind: 'steps',
    truncated: r.cut,
    steps: r.steps.map((st, i) => {
      const text = (sourceLines[st.line - 1] ?? '').trim();
      const vars = st.vars.map(([k, v]) => [k, shownText(v)] as const);
      const picture: ForeignPicture = { viz: structures[i] ?? pictureFromVars(vars, fieldNames, sourceLines[st.line - 1] ?? ''), stack: stacks[i] };
      return { line: st.line, explain: text === '' ? `Line ${String(st.line)} ran.` : `Line ${String(st.line)} · ${text}`, vars, picture };
    }),
  };
  const p = def.parse(trace.raw);
  const expected = p.ok ? def.format(def.oracle(p.input)) : null;
  // A run that failed or was cut short has no answer to hold against the expected one.
  const mine = r.kind === 'ok' && r.answer !== null ? foreignAnswer(def, r.answer, expected) : null;
  return (
    <div className="bjudge__trace">
      <div className="bwork__answer" data-agrees={mine?.agrees ?? false}>
        <p>
          <strong>Your answer:</strong> {r.kind === 'error' ? `none — ${r.message ?? 'the program failed'}` : (mine?.got ?? r.answer ?? 'none')}
        </p>
        {expected !== null && (
          <p>
            <strong>Expected, from brute force:</strong> {expected}
            {mine?.agrees === true ? ' — they agree.' : mine?.agrees === false ? ' — they differ.' : ''}
          </p>
        )}
      </div>
      <SimulationFrame
        heading={`Your ${langName}, on the test case`}
        listing={source}
        notes={[]}
        inputs={[{ name: 'Test case', raw: trace.raw }]}
        simulate={() => result}
        renderPicture={(st) => {
          const { viz, stack } = st.picture as ForeignPicture;
          return (
            <>
              {viz !== null && <VizView viz={viz} />}
              {stack !== undefined && <CallStack stack={stack} />}
            </>
          );
        }}
      />
      {r.cut && <p className="bjudge__note">The trace keeps the first steps only; the run itself went on.</p>}
      {r.steps.some((st) => st.unread === 'full') && <p className="bjudge__note">The node pictures stop partway: the record of the nodes reached its size limit, so later steps show none.</p>}
      {r.steps.some((st) => st.unread === 'hidden') && <p className="bjudge__note">Some node links are not drawn: they lead to memory the trace cannot check (freed, never set, or not made with new), or use something other than a plain pointer.</p>}
    </div>
  );
}

/** Growth from the counter: the learner's executed lines against the problem's own optimal listing. */
function ForeignGrowthView({ growth }: { growth: ForeignGrowth | null }) {
  if (growth === null) return null;
  if (growth.kind === 'not-supported') return <StateMessage kind="refusal" heading="No growth is measured for this language."><p>{growth.reason}</p></StateMessage>;
  if (growth.kind === 'compile-error') return <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then measure again."><pre className="bplay__err">{growth.message}</pre></StateMessage>;
  if (growth.kind === 'too-narrow') return <StateMessage kind="refusal" heading="No growth rate is given for this problem."><p>The inputs this problem allows only cover sizes {growth.sizes.join(', ')}: too few, or too close together, to fit a rate without guessing.</p></StateMessage>;
  return (
    <div className="bjudge__growth">
      <p className="bjudge__summary"><strong>{growth.verdict}</strong></p>
      <ul className="bjudge__fits">
        <li>Your code: {growth.learner === null ? 'not fitted' : growth.learner.label}</li>
        <li>Optimal: {growth.optimal === null ? 'not fitted' : growth.optimal.label}</li>
      </ul>
      {/* A table, not GrowthChart: the Python counter measures no brute force and no sample counts, and the chart would show those as missing data. */}
      <table className="psubs__table">
        <caption className="u-visually-hidden">Steps by input size</caption>
        <thead><tr><th scope="col">Size</th><th scope="col" className="psubs__num">Your code</th><th scope="col" className="psubs__num">Optimal (JavaScript)</th></tr></thead>
        <tbody>
          {growth.points.map((pt) => (
            <tr key={pt.size}><td>{pt.size}</td><td className="psubs__num">{pt.learner === null ? 'did not finish' : pt.learner.toLocaleString('en')}</td><td className="psubs__num">{pt.optimal.toLocaleString('en')}</td></tr>
          ))}
        </tbody>
      </table>
      <ul className="bjudge__caveats" aria-label="What these numbers are and are not">{growth.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
    </div>
  );
}
