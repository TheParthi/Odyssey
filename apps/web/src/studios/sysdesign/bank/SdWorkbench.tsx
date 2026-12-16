import { CallStack } from '../../dsa/bank/VizView.js';
import { SD_HARNESS, sdBank } from '@odyssey/engine-sysdesign';
import { showText, type LearnerStep, type TracedRun } from '@odyssey/learner-js';
import { Button, StateMessage } from '@odyssey/ui';
import { useContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useDraftFiles } from '../../../ide/drafts.js';
import type { ConsoleLine } from '../../../ide/IdeWorkspace.js';
import { useLanguagePreference } from '../../../ide/languagePreference.js';
import { CPP_LIMITS, createCppRunner } from '../../../ide/runners/cpp/cppRunner.js';
import { JAVA_LIMITS, createJavaRunner } from '../../../ide/runners/java/javaRunner.js';
import { PYTHON_LIMITS, createPythonRunner } from '../../../ide/runners/python/pythonRunner.js';
import type { LanguageRunner, RunnerProgress, SourceFile } from '../../../ide/runners/types.js';
import { useRegisterActions } from '../../../problem/actionsContext.js';
import { PracticeBench, isUntouchedStarter, type PracticeEvent } from '../../../problem/PracticeBench.js';
import { SimulationFrame } from '../../../problem/SimulationFrame.js';
import { DesignSimContext } from '../../../sim/DesignSim.js';
import type { RunSummary, SimResult } from '../../../problem/types.js';
import { decodeInput, encodeInput } from './inputJson.js';
import { SD_JS_TIMEOUT_MS, runSdCompiled, type SdBatch, type SdWorkerRequest, type SdWorkerResponse } from './sdRun.js';
import type { Problem } from './SdBank.js';

/**
 * The learner's own `solve` for a System Design problem, in the shared editor and test panel.
 *
 * Every verdict here comes from a real run of the learner's code, compared by the engine's own
 * `judgeSolve`. Run uses the learner's test input (expected output: the reference solution on the
 * same input) and the example cases; Submit uses every case and every input the problem refuses.
 * JavaScript can also be traced step by step; the other languages run but are not traced.
 */

export const YOUR_INPUT = 'Your test input';
const RUNNERS = { java: createJavaRunner, cpp: createCppRunner, python: createPythonRunner } as const;
const NAMES = { javascript: 'JavaScript', java: 'Java', cpp: 'C++', python: 'Python' } as const;
const LIMITS = { java: JAVA_LIMITS, cpp: CPP_LIMITS, python: PYTHON_LIMITS } as const;

const STATUS_WORDS: Record<sdBank.SdCaseStatus, string> = {
  pass: 'Passed',
  wrong: 'Wrong answer',
  error: 'Error',
  limit: 'Over the time limit',
  'not-refused': 'Not refused',
  'wrong-refusal': 'Refused with a different message',
};

type Kind = 'run' | 'submit';
interface Judged {
  readonly code: string;
  readonly language: string;
  readonly batch: SdBatch | { readonly kind: 'bad-input'; readonly message: string };
  readonly report: sdBank.SdReport | null;
  /** Why the reference refused the learner's test input, when it did. */
  readonly refusedByReference?: string | undefined;
}
interface Traced {
  readonly code: string;
  readonly input: string;
  readonly run: TracedRun | { readonly kind: 'not-traced'; readonly message: string };
  readonly expected: string;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const shown = (v: unknown): string => (v === undefined ? 'nothing (undefined)' : encodeInput(v));

/** The judge's verdict for a batch that ran, one result per case then per refused input. */
async function judgeBatch(p: Problem, batch: SdBatch): Promise<sdBank.SdReport | null> {
  if (batch.kind !== 'ran') return null;
  let i = 0;
  return sdBank.judgeSolve(p, () => batch.runs[i++] ?? { ok: false, error: 'This input was not run.' });
}

/** The inputs Run uses: the learner's own first, then the examples that are not the same input. */
export function runProblem(p: Problem, input: unknown): { problem: Problem; refusedByReference?: string } {
  const cases = (p.cases as ReadonlyArray<sdBank.Case<unknown, unknown>>).filter((c) => c.kind === 'example' && encodeInput(c.input) !== encodeInput(input));
  let expected: unknown;
  try {
    expected = sdBank.run(p, structuredClone(input) as never).output;
  } catch (e) {
    const why = message(e);
    const known = p.invalid.find((v) => why.includes(v.error));
    const invalid = [{ name: YOUR_INPUT, input, error: known?.error ?? '', why }];
    return { problem: { ...p, cases, invalid } as unknown as Problem, refusedByReference: why };
  }
  const own = { name: YOUR_INPUT, kind: 'example' as const, input, expected, why: '' };
  return { problem: { ...p, cases: [own, ...cases], invalid: [] } as unknown as Problem };
}

export function summarize(j: Judged | null): RunSummary | null {
  if (j === null || j.batch.kind === 'bad-input' || j.batch.kind === 'unavailable') return null;
  if (j.batch.kind === 'stopped') return { verdict: 'timeout', passed: 0, total: 0 };
  if (j.report === null) return { verdict: 'error', passed: 0, total: 0 };
  const r = j.report;
  const verdict = r.passed === r.total ? 'accepted' : r.results.some((x) => x.status === 'limit') ? 'timeout' : r.results.some((x) => x.status === 'error') ? 'error' : 'wrong';
  return { verdict, passed: r.passed, total: r.total };
}

export function SdWorkbench({
  problem: p,
  input,
  onInput,
  onEvent,
  openCase,
  headerEnd,
  starters,
  casesAre = 'They are the ones listed under Cases; this problem has no unlisted tests.',
}: {
  problem: Problem;
  /** The learner's test input as JSON text (kept by the page, shared with the reference run). */
  input: string;
  onInput: (text: string) => void;
  onEvent: (e: PracticeEvent) => void;
  /** Bumped by the page when a case was loaded into the test input: show it. */
  openCase: number;
  headerEnd?: ReactNode;
  /** What the editor opens with, when the problem brings its own. */
  starters?: Readonly<Record<'javascript' | 'java' | 'cpp' | 'python', string>> | undefined;
  /** Where the learner can read the cases Submit uses. */
  casesAre?: string;
}) {
  const [language, setLanguage] = useLanguagePreference();
  const contract = sdBank.sdContract(p);
  const harness = language === 'javascript' ? null : SD_HARNESS[language];
  const starterFiles = (): SourceFile[] => [{ name: harness === null ? 'solution.js' : harness.entryFile, content: starters?.[language] ?? (harness === null ? contract.starter : harness.starter) }];
  const drafts = useDraftFiles('sd', p.id, language, starterFiles);
  const code = drafts.files[0]?.content ?? '';

  const [tab, setTab] = useState('case');
  const [reveal, setReveal] = useState(0);
  const [busy, setBusy] = useState<Kind | 'simulate' | null>(null);
  const [progress, setProgress] = useState<RunnerProgress | null>(null);
  const [ran, setRan] = useState<Judged | null>(null);
  const [submitted, setSubmitted] = useState<Judged | null>(null);
  const [traced, setTraced] = useState<Traced | null>(null);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const worker = useRef<Worker | null>(null);
  const runner = useRef<{ language: string; runner: LanguageRunner } | null>(null);
  /** Ends whatever is in flight and settles its promise; set while something runs. */
  const stopper = useRef<((why: string) => void) | null>(null);
  const seq = useRef(0);

  useEffect(
    () => () => {
      worker.current?.terminate();
      runner.current?.runner.cancel();
    },
    [],
  );
  useEffect(() => {
    if (openCase === 0) return;
    setTab('case');
    setReveal((n) => n + 1);
  }, [openCase]);

  /** One request to a fresh worker, ended after the time limit. */
  const inWorker = (req: SdWorkerRequest): Promise<SdWorkerResponse | { readonly op: 'stopped'; readonly message: string }> =>
    new Promise((resolve) => {
      worker.current?.terminate();
      const w = new Worker(new URL('./sd.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-sd-run' });
      worker.current = w;
      const done = (v: SdWorkerResponse | { readonly op: 'stopped'; readonly message: string }) => {
        clearTimeout(timer);
        stopper.current = null;
        w.terminate();
        if (worker.current === w) worker.current = null;
        resolve(v);
      };
      const timer = setTimeout(() => done({ op: 'stopped', message: `Stopped after ${String(SD_JS_TIMEOUT_MS / 1000)} seconds and the worker was ended, so no result is shown. Look for a loop that never ends.` }), SD_JS_TIMEOUT_MS);
      stopper.current = (why) => done({ op: 'stopped', message: why });
      w.onmessage = (e: MessageEvent<SdWorkerResponse>) => {
        if (e.data.id === req.id) done(e.data);
      };
      w.onerror = (ev) => {
        ev.preventDefault();
        done({ op: 'stopped', message: ev.message || 'The worker could not start your code.' });
      };
      w.postMessage(req);
    });

  const execute = async (inputs: ReadonlyArray<unknown>): Promise<SdBatch> => {
    if (language === 'javascript') {
      const res = await inWorker({ id: ++seq.current, op: 'run', source: code, inputs });
      if (res.op === 'run') return res.batch;
      return { kind: 'stopped', message: res.op === 'trace' ? 'The worker answered with a trace.' : res.message };
    }
    if (runner.current?.language !== language) {
      runner.current?.runner.cancel();
      runner.current = { language, runner: RUNNERS[language]() };
    }
    const r = runner.current.runner;
    let cancelled: string | null = null;
    stopper.current = (why) => {
      cancelled = why;
      r.cancel();
    };
    try {
      const batch = await runSdCompiled(r, language, code, inputs, setProgress);
      return cancelled === null ? batch : { kind: 'stopped', message: cancelled };
    } catch (e) {
      return { kind: 'stopped', message: cancelled ?? message(e) };
    } finally {
      stopper.current = null;
    }
  };

  const open = (next: string) => {
    setTab(next);
    setReveal((n) => n + 1);
  };

  async function judge(kind: Kind) {
    if (busy !== null) return;
    open(kind === 'run' ? 'results' : 'submit');
    // An untouched starter has no answer to judge (the panel says so, see PracticeBench).
    if (kind === 'submit' && isUntouchedStarter(drafts.files, starterFiles())) return;
    const set = kind === 'run' ? setRan : setSubmitted;
    let problem = p;
    let refusedByReference: string | undefined;
    if (kind === 'run') {
      let parsed: unknown;
      try {
        parsed = decodeInput(input);
      } catch (e) {
        // Nothing runs, so nothing is reported as a run: the step bar is left alone.
        set({ code, language, batch: { kind: 'bad-input', message: `Your test input is not valid JSON, so nothing was run: ${message(e)}` }, report: null });
        return;
      }
      ({ problem, refusedByReference } = runProblem(p, parsed));
    }
    setBusy(kind);
    setProgress(null);
    set(null);
    try {
      const batch = await execute([...problem.cases.map((c) => c.input), ...problem.invalid.map((v) => v.input)]);
      const report = await judgeBatch(problem, batch);
      const judged: Judged = { code, language, batch, report, refusedByReference };
      set(judged);
      if (batch.kind === 'ran') {
        const names = [...problem.cases.map((c) => c.name), ...problem.invalid.map((v) => v.name)];
        setConsoleLines(
          batch.runs.flatMap((x, i) => (x.printed.length === 0 ? [] : [{ kind: 'info' as const, text: `— printed while running ${names[i] ?? ''} —` }, ...x.printed.map((text) => ({ kind: 'stdout' as const, text }))])),
        );
      }
      const summary = summarize(judged);
      if (summary !== null) onEvent(kind === 'run' ? { kind: 'ran', summary } : { kind: 'submitted', summary, code, lang: language });
    } finally {
      setBusy(null);
      setProgress(null);
    }
  }

  const openSim = useContext(DesignSimContext);
  async function simulate() {
    if (openSim !== null) {
      if (language === 'javascript') onEvent({ kind: 'simulated' });
      openSim({ kind: 'mine', language: { javascript: 'JavaScript', java: 'Java', cpp: 'C++', python: 'Python' }[language as 'java'] ?? language, source: code });
      return;
    }
    if (busy !== null || language !== 'javascript') return;
    open('simulation');
    let parsed: unknown;
    try {
      parsed = decodeInput(input);
    } catch (e) {
      setTraced({ code, input, expected: '', run: { kind: 'not-traced', message: `Your test input is not valid JSON, so nothing was traced: ${message(e)}` } });
      return;
    }
    let expected: string;
    try {
      expected = encodeInput(sdBank.run(p, structuredClone(parsed) as never).output);
    } catch (e) {
      expected = `a refusal: ${message(e)}`;
    }
    setBusy('simulate');
    setTraced(null);
    try {
      const res = await inWorker({ id: ++seq.current, op: 'trace', source: code, input: parsed });
      const run: Traced['run'] = res.op === 'trace' ? res.run : { kind: 'not-traced', message: res.op === 'run' ? 'The worker answered with a run.' : res.message };
      setTraced({ code, input, expected, run });
      if (run.kind !== 'not-traced' && run.kind !== 'compile-error') onEvent({ kind: 'simulated' });
    } finally {
      setBusy(null);
    }
  }

  useRegisterActions('sd', {
    busy,
    run: () => void judge('run'),
    submit: () => void judge('submit'),
    ...(language === 'javascript' || openSim !== null ? { simulate: () => void simulate() } : {}),
  });

  // A verdict belongs to the code and language it was measured on.
  const current = (j: Judged | null) => (j !== null && j.code === code && j.language === language ? j : null);
  const runNow = current(ran);
  const submitNow = current(submitted);
  const found = tab === 'submit' ? summarize(submitNow) : (summarize(runNow) ?? summarize(submitNow));
  // Code that did not start or did not finish ran no tests: say that, not "0 of 0 tests passed".
  const summary = found !== null && found.total === 0 ? null : found;
  const panelStatus = found === null || found.total > 0 ? undefined : found.verdict === 'timeout' ? 'Did not finish' : 'Did not start';

  const loads: ReadonlyArray<{ readonly name: string; readonly input: unknown }> = [
    { name: 'The sample input', input: p.sample },
    ...p.cases.map((c) => ({ name: c.name, input: c.input })),
    ...p.invalid.map((v) => ({ name: `Refused: ${v.name}`, input: v.input })),
  ];

  const loading = (kind: Kind) => (
    <>
      <StateMessage kind="loading" heading={progressText(progress, language === 'javascript' ? null : NAMES[language]) ?? (kind === 'run' ? 'Running your code…' : 'Judging your code…')} />
      <div className="bplay__actions">
        <Button variant="secondary" onClick={() => stopper.current?.('You cancelled the run, so there is no result.')}>
          Cancel
        </Button>
      </div>
    </>
  );

  return (
    <PracticeBench
      language={language}
      files={drafts.files}
      starter={starterFiles()}
      onFilesChange={(f) => {
        drafts.update(f);
        onEvent({ kind: 'edited' });
      }}
      onLanguageChange={setLanguage}
      onRun={() => void judge('run')}
      headerEnd={headerEnd}
      draftSaved={drafts.saved}
      messages={submitNow !== null && tab === 'submit' ? messagesOf(submitNow) : messagesOf(runNow)}
      onReset={() => {
        drafts.reset();
        setRan(null);
        setSubmitted(null);
        setTraced(null);
        setConsoleLines([]);
      }}
      notes={
        harness === null ? undefined : (
          <>
            {p.invalid.length > 0 && <p>To refuse an invalid input, {harness.refuseHow}</p>}
            {openSim === null && <p>Step-by-step tracing of your own code is offered for JavaScript only.</p>}
            <ul>
              {LIMITS[language as keyof typeof LIMITS].map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </>
        )
      }
      summary={summary}
      {...(panelStatus === undefined ? {} : { panelStatus })}
      tab={tab}
      onTab={setTab}
      reveal={reveal}
      fields={[
        {
          name: 'input',
          label: 'Your test input (JSON)',
          multiline: true,
          hint: 'Run uses this input and the examples. Infinity, -Infinity and NaN are accepted as numbers.',
          validate: (v) => {
            try {
              decodeInput(v);
              return null;
            } catch (e) {
              return `Not valid JSON: ${message(e)}`;
            }
          },
        },
      ]}
      customRaw={{ input }}
      onCustomRaw={(raw) => onInput(raw['input'] ?? '')}
      caseExtra={
        <label className="sprob__load">
          <span>Load an input</span>
          <select
            value=""
            onChange={(e) => {
              const chosen = loads[Number(e.target.value)];
              if (chosen !== undefined) onInput(encodeInput(chosen.input));
            }}
          >
            <option value="">Choose…</option>
            {loads.map((l, i) => (
              <option key={l.name} value={i}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      }
      tabs={[
        {
          id: 'results',
          label: 'Results',
          render: () => (
            <div className="bplay__out" aria-live="polite">
              {busy === 'run' ? loading('run') : runNow === null ? <p className="pconsole__empty">Run checks your code on your test input and on the examples.</p> : <Verdicts judged={runNow} kind="run" untouched={isUntouchedStarter(drafts.files, starterFiles())} />}
            </div>
          ),
        },
        {
          id: 'submit',
          label: 'Submit result',
          render: () => (
            <div className="bplay__out" aria-live="polite">
              {busy === 'submit' ? (
                loading('submit')
              ) : submitNow === null ? (
                <p className="pconsole__empty">
                  {isUntouchedStarter(drafts.files, starterFiles()) ? 'The starter is unchanged, so there is nothing to judge. Write your solve, then submit. ' : ''}
                  Submit runs your code on all {p.cases.length} cases{p.invalid.length === 0 ? '' : ` and ${String(p.invalid.length)} inputs it must refuse`}. {casesAre}
                </p>
              ) : (
                <Verdicts judged={submitNow} kind="submit" refusals={p.invalid.length > 0} />
              )}
            </div>
          ),
        },
        ...(harness === null
          ? []
          : [
              {
                id: 'helpers',
                label: 'Provided code',
                render: () => (
                  <div className="bplay__out">
                    <p className="pconsole__empty">Built with your {harness.entryFile}. Read only.</p>
                    {harness.provided.map((f) => (
                      <pre key={f.name} className="sprob__pre" tabIndex={0} aria-label={f.name}>
                        {f.content}
                      </pre>
                    ))}
                  </div>
                ),
              },
            ]),
        ...(language === 'javascript' && (traced !== null || busy === 'simulate')
          ? [{ id: 'simulation', label: 'Simulation', tall: true, render: () => <TraceView traced={traced} busy={busy === 'simulate'} onCancel={() => stopper.current?.('You cancelled the run.')} /> }]
          : []),
      ]}
      consoleLines={consoleLines}
      onClearConsole={() => setConsoleLines([])}
    />
  );
}

const messagesOf = (j: Judged | null) => (j !== null && (j.batch.kind === 'ran' || j.batch.kind === 'compile-error') ? j.batch.messages.filter((m) => m.severity === 'error') : []);

function progressText(p: RunnerProgress | null, name: string | null): string | null {
  if (p === null || name === null) return null;
  if (p.phase === 'downloading')
    return p.fromCache
      ? `Loading the ${name} compiler from this browser’s storage…`
      : `Downloading the ${name} compiler (first use only): ${(p.loadedBytes / 1048576).toFixed(1)} MB${p.totalBytes === null ? '' : ` of ${(p.totalBytes / 1048576).toFixed(1)} MB`}…`;
  if (p.phase === 'compiling') return `Compiling your ${name}…`;
  return `Running input ${String(p.done)} of ${String(p.total)}…`;
}

function Value({ v }: { v: string }) {
  // Focusable because a long value scrolls inside this box: a keyboard learner must be able to scroll it.
  return (
    <pre className="sprob__pre sprob__pre--small sprob__value" tabIndex={0}>
      {v}
    </pre>
  );
}

/** What one run or submit found: a plain fault, or one line per input with what was expected and got. */
function Verdicts({ judged, kind, untouched = false, refusals = true }: { judged: Judged; kind: Kind; /** The problem has inputs that must be refused. */ refusals?: boolean; /** The code is still the starter: what it answered is shown, a score is not. */ untouched?: boolean }) {
  const { batch, report } = judged;
  if (batch.kind === 'bad-input') return <StateMessage kind="refusal" heading="That test input was not run."><p>{batch.message}</p></StateMessage>;
  if (batch.kind === 'compile-error') return <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then run it again."><pre className="bplay__err">{batch.message}</pre></StateMessage>;
  if (batch.kind === 'stopped') return <StateMessage kind="fault" heading="That run did not finish." next="Fix the code, then try again."><p>{batch.message}</p></StateMessage>;
  if (batch.kind === 'unavailable') return <StateMessage kind="fault" heading="The compiler is not available right now." next="Try again, or use JavaScript."><p>{batch.reason}</p></StateMessage>;
  if (report === null) return null;
  // The learner's own input leads, then the first failure is the one opened.
  const results = [...report.results].sort((a, b) => Number(b.name === YOUR_INPUT) - Number(a.name === YOUR_INPUT));
  const firstFailing = results.find((r) => r.status !== 'pass');
  return (
    <div className="sprob__verdicts">
      <p className="bjudge__summary">
        <strong>{untouched ? 'This is what the unchanged starter does.' : report.passed === report.total ? `Passed all ${String(report.total)}.` : `Passed ${String(report.passed)} of ${String(report.total)}.`}</strong>{' '}
        {kind === 'run' ? 'Your test input and the examples; Submit checks every case.' : refusals ? 'Every case and every input the problem must refuse.' : 'Every case.'}
      </p>
      <ul className="bplay__cases">
        {results.map((r) => {
          const refusal = r.kind === 'invalid';
          const refusedByReference = r.name === YOUR_INPUT ? judged.refusedByReference : undefined;
          const open = r === firstFailing || r.name === YOUR_INPUT;
          return (
            <li key={`${r.kind}-${r.name}`} className="bplay__case" data-kind={r.status === 'pass' ? 'pass' : r.status === 'wrong' ? 'fail' : 'error'}>
              <details open={open}>
                <summary className="bplay__case-h sprob__case-sum">
                  <span className="bplay__verdict">{STATUS_WORDS[r.status]}</span> {r.name}
                </summary>
                <dl className="bplay__dl sprob__case-dl">
                  <dt>Input</dt>
                  <dd><Value v={shown(r.input)} /></dd>
                  <dt>{refusal ? 'Expected' : 'Expected output'}</dt>
                  <dd>
                    {refusal ? (
                      <Value v={refusedByReference !== undefined ? `A refusal. The reference solution says: ${refusedByReference}` : `A refusal containing "${String(r.expected)}"`} />
                    ) : (
                      <Value v={shown(r.expected)} />
                    )}
                  </dd>
                  <dt>{r.status === 'error' || r.status === 'limit' || (refusal && r.got === undefined) ? 'Your code threw' : 'Your output'}</dt>
                  <dd><Value v={r.error !== undefined ? r.error : shown(r.got)} /></dd>
                  {r.firstDiff !== undefined && (
                    <>
                      <dt>First difference</dt>
                      <dd><Value v={`at ${r.firstDiff.path}: expected ${shown(r.firstDiff.expected)}, got ${shown(r.firstDiff.got)}`} /></dd>
                    </>
                  )}
                </dl>
                {kind === 'submit' && r.why !== '' && <p className="bjudge__note">{r.why}</p>}
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The learner's own JavaScript run, step by step, in the shared simulation frame. Recorded, never interpolated. */
function TraceView({ traced, busy, onCancel }: { traced: Traced | null; busy: boolean; onCancel: () => void }) {
  const simulate = useCallback((): SimResult => {
    const run = traced?.run;
    if (traced === null || run === undefined || run.kind === 'not-traced' || run.kind === 'compile-error') return { kind: 'steps', steps: [], truncated: false };
    const lines = traced.code.split('\n');
    const nested = run.steps.some((s) => (s.depth ?? 0) > 1);
    return {
      kind: 'steps',
      truncated: run.kind === 'budget',
      steps: run.steps.map((s: LearnerStep) => {
        const text = (lines[s.line - 1] ?? '').trim();
        return {
          line: s.line,
          explain: text === '' ? `Line ${String(s.line)} ran.` : `Line ${String(s.line)} · ${text}`,
          vars: s.vars.map(([k, v]) => [k, showText(v)] as const),
          picture: nested ? { depth: s.depth ?? 0, frames: (s.frames ?? []).map((f) => ({ fn: f.fn, args: f.args.map(([n, v]) => [n, showText(v)] as const) })) } : null,
        };
      }),
    };
  }, [traced]);
  const [inputs, setInputs] = useState(() => [{ name: 'Test case', raw: { input: traced?.input ?? '' } }]);
  useEffect(() => {
    setInputs([{ name: 'Test case', raw: { input: traced?.input ?? '' } }]);
  }, [traced]);

  if (busy || traced === null)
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
  const run = traced.run;
  if (run.kind === 'not-traced') return <StateMessage kind="refusal" heading="Your code was not traced."><p>{run.message}</p></StateMessage>;
  if (run.kind === 'compile-error') return <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then simulate again."><pre className="bplay__err">{run.message}</pre></StateMessage>;
  return (
    <div className="bjudge__trace">
      <div className="bwork__answer">
        <p>
          <strong>Your answer:</strong> {run.kind === 'ok' ? shown(run.value) : run.kind === 'budget' ? 'none: the trace was stopped' : `none, it threw: ${run.message}`}
        </p>
        <p>
          <strong>Expected, from the reference solution:</strong> {traced.expected}
        </p>
      </div>
      <SimulationFrame
        heading="Your JavaScript, on the test input"
        listing={traced.code}
        notes={[]}
        inputs={inputs}
        simulate={simulate}
        renderPicture={(st) => (st.picture === null ? null : <CallStack stack={st.picture as Parameters<typeof CallStack>[0]['stack']} />)}
      />
    </div>
  );
}
