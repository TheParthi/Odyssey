import { rawSize, type AlgorithmDef, type FieldError, type GrowthReport, type JudgeFailure, type JudgeReport, type LearnerTrace, type TestOutcome } from '@odyssey/engine-dsa/algo';
import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useRef, useState } from 'react';
import { CaseResults, type CaseResult } from '../../../problem/CaseResults.js';
import { CodePanel } from './CodePanel.js';
import { GrowthChart } from './GrowthChart.js';
import { Player } from './Player.js';
import { CallStack, VizView } from './VizView.js';
import type { JudgeRequest, JudgeResponse } from './judge.worker.js';

/**
 * Judging the learner's own code, beyond the visible examples: every example plus 40 hidden
 * inputs generated with a fixed seed, each answer checked against the problem's brute-force
 * oracle. On the first failure the engine shrinks the input to the smallest one it can find that
 * still fails, and that is the input shown. Growth and the learner's own trace run on demand.
 *
 * All of it runs in a worker with a hard timeout on top of the engine's own step budget.
 */

/** A judge run may take every test's budget in the worst case; past this the worker is ended. */
export const JUDGE_TIMEOUT_MS = 60_000;
/**
 * A trace is one run on one input, so it gets what Run gets. The engine's step budget cannot end a
 * loop with no statements in it (`while (true) {}`); only ending the worker does.
 */
export const TRACE_TIMEOUT_MS = 3_000;

type Busy = 'judge' | 'growth' | 'trace' | null;
/** A request without its id; distributes over the union so each op keeps its own fields. */
type Unsent = JudgeRequest extends infer R ? (R extends JudgeRequest ? Omit<R, 'id'> : never) : never;

/** A judged run as the shared result view reads it: the examples, the hidden tests that failed, and the smallest failing input. */
function judgedCases(def: AlgorithmDef<never, never>, report: Extract<JudgeReport, { kind: 'judged' }>, failure: JudgeFailure | null): CaseResult[] {
  const asCase = (o: TestOutcome, name: string, extra: Partial<CaseResult> = {}): CaseResult => ({
    name,
    ...(o.name === name ? {} : { title: o.name }),
    status: o.status,
    input: def.fields.map((f) => ({ label: f.label, value: o.raw[f.name] ?? '' })),
    got: o.got,
    expected: o.expected,
    message: o.message,
    printed: null,
    stderr: '',
    ms: o.ms,
    note: `${o.steps.toLocaleString('en')} steps counted.`,
    ...extra,
  });
  const cases: CaseResult[] = [];
  let n = 0;
  let hiddenShown = 0;
  report.outcomes.forEach((o, i) => {
    if (o.visible) cases.push(asCase(o, `Case ${String(++n)}`));
    else if (o.status !== 'pass' && hiddenShown++ < 3) cases.push(asCase(o, `Hidden ${String(i + 1)}`, { title: 'A hidden test' }));
  });
  if (failure !== null)
    cases.push(
      asCase(failure.shrunk, 'Smallest failing', {
        title: 'Smallest failing input found',
        note:
          rawSize(failure.shrunk.raw) < rawSize(failure.first.raw)
            ? `Shrunk from an input of size ${String(rawSize(failure.first.raw))} to size ${String(rawSize(failure.shrunk.raw))} in ${String(failure.shrinkTries)} tries; every smaller candidate tried either passed or was not a valid input.`
            : `This is the failing input as it was generated; ${String(failure.shrinkTries)} smaller candidates were tried and none still failed.`,
      }),
    );
  return cases;
}

/**
 * The judge's state and its one entry point, `send`. JudgePanel draws it with its own buttons;
 * the problem page puts the same actions in its bar and the outputs in its test panel.
 */
export function useJudge({ def, code, onSave, onJudged, onReport }: { def: AlgorithmDef<never, never>; code: string; onSave: (code: string) => void; onJudged: (passedAll: boolean) => void; onReport?: (r: JudgeReport) => void }) {
  const [busy, setBusy] = useState<Busy>(null);
  const [fault, setFault] = useState<string | null>(null);
  /** Which run `fault` came from, so it is shown with that run and nowhere else. */
  const [faultOp, setFaultOp] = useState<Busy>(null);
  const [report, setReport] = useState<JudgeReport | null>(null);
  const [growth, setGrowth] = useState<GrowthReport | null>(null);
  const [trace, setTrace] = useState<LearnerTrace | null>(null);
  const [step, setStep] = useState(0);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => worker.current?.terminate(), []);
  // A result belongs to the code it ran on: edit the code and the old verdicts go, rather than
  // standing beside code they were never measured on.
  useEffect(() => {
    setReport(null);
    setGrowth(null);
    setTrace(null);
    setFault(null);
    setFaultOp(null);
  }, [code]);
  // A different problem starts clean.
  useEffect(() => {
    setReport(null);
    setGrowth(null);
    setTrace(null);
    setFault(null);
    setFaultOp(null);
  }, [def.id]);

  function send(req: Unsent) {
    onSave(code);
    worker.current?.terminate();
    const w = new Worker(new URL('./judge.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-dsa-judge' });
    worker.current = w;
    const id = ++seq.current;
    setBusy(req.op);
    setFault(null);
    setFaultOp(null);
    if (req.op === 'trace') setTrace(null);
    const limit = (ms: number) =>
      setTimeout(() => {
        if (seq.current !== id) return;
        w.terminate();
        worker.current = null;
        setBusy(null);
        setFaultOp(req.op);
        setFault(`Stopped after ${String(ms / 1000)} seconds and the worker was ended, so no result is shown. Look for a loop that never ends.`);
      }, ms);
    let timer = limit(JUDGE_TIMEOUT_MS);
    timerRef.current = timer;
    w.onmessage = (e: MessageEvent<JudgeResponse>) => {
      if (e.data.id !== id) return;
      const r = e.data;
      if (r.op === 'started') {
        if (req.op === 'trace') {
          clearTimeout(timer);
          timer = limit(TRACE_TIMEOUT_MS);
          timerRef.current = timer;
        }
        return;
      }
      clearTimeout(timer);
      setBusy(null);
      if (r.op === 'fault') {
        setFaultOp(req.op);
        setFault(r.message);
      }
      else if (r.op === 'judge') {
        setReport(r.report);
        onReport?.(r.report);
        if (r.report.kind === 'judged') onJudged(r.report.passed === r.report.total);
      } else if (r.op === 'growth') setGrowth(r.report);
      else {
        setTrace(r.trace);
        setStep(0);
      }
      w.terminate();
      if (worker.current === w) worker.current = null;
    };
    w.onerror = (ev) => {
      clearTimeout(timer);
      ev.preventDefault();
      setBusy(null);
      setFaultOp(req.op);
      setFault(ev.message || 'The worker could not start.');
    };
    w.postMessage({ ...req, id } as JudgeRequest);
  }

  /** The learner's Cancel: stops the run and says so where its result would have been. */
  function cancel() {
    const stopped = busy;
    stop();
    setFaultOp(stopped);
    setFault('You cancelled the run, so there is no result.');
  }

  /** Ends whatever is running and gives the buttons back. */
  function stop() {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    seq.current++;
    worker.current?.terminate();
    worker.current = null;
    setBusy(null);
  }

  /** The test case cannot be read: say why, and show no trace of an earlier one in its place. */
  function reject(errors: ReadonlyArray<FieldError>) {
    stop();
    setFault(null);
    setFaultOp(null);
    setStep(0);
    setTrace({ ok: false, errors });
  }

  const failure = report?.kind === 'judged' ? report.failure : null;
  const traceRaw = failure?.shrunk.raw ?? def.examples[0]?.raw;
  const steps = trace?.ok === true ? trace.trace.steps : [];
  const current = steps[Math.min(step, Math.max(0, steps.length - 1))];

  return { busy, fault, faultOp, report, growth, trace, step, setStep, send, cancel, reject, failure, traceRaw, steps, current };
}

export type Judge = ReturnType<typeof useJudge>;

export function JudgePanel({ def, code, onSave, onJudged }: { def: AlgorithmDef<never, never>; code: string; onSave: (code: string) => void; onJudged: (passedAll: boolean) => void }) {
  const j = useJudge({ def, code, onSave, onJudged });
  const { busy, send, failure, traceRaw } = j;
  return (
    <section className="bjudge" aria-labelledby={`bjudge-h-${def.id}`}>
      <h3 id={`bjudge-h-${def.id}`} className="bjudge__h">
        Submit: examples and hidden tests
      </h3>
      <p className="bjudge__lead u-measure">
        Submit runs your code on every example and on 40 hidden inputs generated for this problem, and checks each answer against the brute-force
        answer. On the first failure it looks for the smallest input that still fails and shows you that one.
      </p>
      <div className="bplay__actions">
        <Button variant="primary" onClick={() => send({ op: 'judge', problem: def.id, source: code })} loading={busy === 'judge'} disabled={busy !== null && busy !== 'judge'}>
          Submit
        </Button>
        <Button onClick={() => send({ op: 'growth', problem: def.id, source: code })} loading={busy === 'growth'} disabled={busy !== null && busy !== 'growth'}>
          Measure growth
        </Button>
        <Button
          onClick={() => traceRaw !== undefined && send({ op: 'trace', problem: def.id, source: code, raw: traceRaw })}
          loading={busy === 'trace'}
          disabled={traceRaw === undefined || (busy !== null && busy !== 'trace')}
        >
          {failure === null ? 'Trace my code on the first example' : 'Trace my code on the failing input'}
        </Button>
      </div>

      <JudgeOutput j={j} def={def} />
    </section>
  );
}

/** Everything the judge has to say. `only` narrows it to one part, for the problem page's tabs. */
export function JudgeOutput({ j, def, only }: { j: Judge; def: AlgorithmDef<never, never>; only?: 'judge' | 'growth' | 'trace' }) {
  const { busy, fault, faultOp, report, growth, trace, step, setStep, cancel, failure, steps, current } = j;
  const show = (part: 'judge' | 'growth' | 'trace') => only === undefined || only === part;
  const busyHere = busy !== null && show(busy);
  // A new report is a new run: the result view starts again on its first failing test.
  const runKey = useRef({ report, n: 0 });
  if (runKey.current.report !== report) runKey.current = { report, n: runKey.current.n + 1 };
  return (
      <div className="bjudge__out" aria-live="polite">
        {busyHere && busy !== null && (
          <>
            <StateMessage kind="loading" heading={busy === 'judge' ? 'Judging your code…' : busy === 'growth' ? 'Counting steps at growing sizes…' : 'Recording your code’s steps…'} />
            <div className="bplay__actions">
              <Button variant="secondary" onClick={cancel}>
                Cancel
              </Button>
            </div>
          </>
        )}
        {fault !== null && faultOp !== null && show(faultOp) && (
          <StateMessage kind="fault" heading="That run did not finish." next="Fix the code, then try again.">
            <p>{fault}</p>
          </StateMessage>
        )}

        {show('judge') && report?.kind === 'compile-error' && (
          <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then submit again.">
            <pre className="bplay__err">
              {report.line === null ? '' : `Line ${String(report.line)}: `}
              {report.message}
            </pre>
          </StateMessage>
        )}

        {show('judge') && report?.kind === 'judged' && (
          <div className="bjudge__report bjudge__cases" data-passed={report.passed === report.total}>
            <p className="bjudge__summary">
              <strong>{report.passed === report.total ? `Passed all ${String(report.total)} tests.` : `Passed ${String(report.passed)} of the ${String(report.ran)} tests that ran.`}</strong>{' '}
              {def.examples.length} example{def.examples.length === 1 ? '' : 's'} and {report.total - def.examples.length} hidden inputs, each checked against the brute-force answer.
              {report.passed !== report.total && report.ran < report.total && ' The run stops at the first failure, so the rest did not run.'}
            </p>
            <CaseResults key={runKey.current.n} cases={judgedCases(def, report, failure)} />
            <p className="bjudge__note">
              Budget per test: {report.budget.steps.toLocaleString('en')} counted steps and {report.budget.ms / 1000} s. What your code prints is shown by Run, not by Submit.
            </p>
          </div>
        )}

        {show('growth') && growth?.kind === 'compile-error' && (
          <StateMessage kind="fault" heading="Your code did not start." next="Fix the error, then measure again.">
            <pre className="bplay__err">{growth.message}</pre>
          </StateMessage>
        )}
        {show('growth') && growth?.kind === 'too-narrow' && (
          <StateMessage kind="refusal" heading="No growth rate is given for this problem.">
            <p>
              The inputs this problem allows only cover sizes {growth.sizes.join(', ')}: too few, or too close together, to fit a rate without guessing.
            </p>
          </StateMessage>
        )}
        {show('growth') && growth?.kind === 'measured' && (
          <div className="bjudge__growth">
            <p className="bjudge__summary">
              <strong>{growth.verdict}</strong>
            </p>
            <ul className="bjudge__fits">
              <li>Your code: {growth.learner === null ? 'not fitted (it did not finish at enough sizes)' : growth.learner.label}</li>
              <li>Brute force: {growth.brute === null ? 'not fitted' : growth.brute.label}</li>
              <li>Optimal: {growth.optimal.label}</li>
              {growth.ratioAtLargest !== null && <li>At the largest size both finished, your code took {growth.ratioAtLargest.toFixed(1)}× the optimal’s steps.</li>}
            </ul>
            <GrowthChart points={growth.points} />
            <ul className="bjudge__caveats" aria-label="What these numbers are and are not">
              {growth.caveats.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        {show('trace') && trace !== null && trace.ok === false && (
          <StateMessage kind="refusal" heading={'refused' in trace ? 'Your code was not traced.' : 'That test case is not valid, so nothing was traced.'}>
            <p>{'refused' in trace ? `${trace.line === null ? '' : `Line ${String(trace.line)}: `}${trace.refused}` : trace.errors.map((x) => x.message).join(' ')}</p>
          </StateMessage>
        )}
        {show('trace') && trace?.ok === true && current === undefined && !busyHere && (
          <StateMessage kind="empty" heading="There is nothing to animate yet." next="Write your solution, then press Simulate again.">
            <p>Your code ran, but it did no steps that can be shown.</p>
          </StateMessage>
        )}
        {show('trace') && trace?.ok === true && current !== undefined && (
          <div className="bjudge__trace btrace">
            <div className="btrace__answer bwork__answer" data-agrees={trace.agrees}>
              <p>
                <strong>Your answer:</strong> {trace.threw !== null ? `none — it threw: ${trace.threw}` : trace.trace.truncated ? 'none — the run was stopped' : def.format(trace.trace.output as never)}
              </p>
              <p>
                <strong>Expected, from brute force:</strong> {def.format(trace.expected as never)}
                {trace.agrees ? ' — they agree.' : ' — they differ.'}
              </p>
            </div>
            <div className="btrace__player">
              <Player count={steps.length} index={step} onSeek={setStep} />
            </div>
            <div className="btrace__code">
              <CodePanel listing={trace.listing} notes={[]} activeLine={current.line} pinned={null} onPin={() => undefined} />
            </div>
            <div className="btrace__stage bwork__stage">
              <p className="bwork__explain" aria-live="polite">
                <span className="bwork__op">{current.op}</span> {current.explain}
              </p>
              <VizView viz={current.viz} />
              {current.stack !== undefined && <CallStack stack={current.stack} />}
              {current.vars.length > 0 && (
                <table className="bwork__vars">
                  <caption>Your variables before that line runs</caption>
                  <tbody>
                    {current.vars.map(([k, v]) => (
                      <tr key={k}>
                        <th scope="row">{k}</th>
                        <td>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <p className="btrace__foot bwork__derived">
              These steps were recorded from your own code as it ran, one before each statement, and the line numbers are your own. Pictures are drawn
              only from the values those steps held, never from the reference solution.
            </p>
          </div>
        )}
      </div>
  );
}
