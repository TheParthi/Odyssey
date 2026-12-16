import { foreignSupport, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import type { SourceFile } from '../../../ide/runners/types.js';
import { Button, StateMessage } from '@odyssey/ui';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { JudgeOutput, JudgePanel, useJudge } from './JudgePanel.js';
import { PracticeBench, isUntouchedStarter, type PracticeEvent } from '../../../problem/PracticeBench.js';
import { CaseResults, type CaseResult } from '../../../problem/CaseResults.js';
import { useInProblemFrame, useRegisterActions } from '../../../problem/actionsContext.js';
import type { RunSummary } from '../../../problem/types.js';
import { ForeignPractice, type DsaCompiled } from './ForeignPractice.js';
import { SimStage } from '../../../problem/SimStage.js';
import { SimOpenContext } from '../../../sim/SimWorkspace.js';
import { IdeWorkspace, type ConsoleLine } from '../../../ide/IdeWorkspace.js';
import { useDraftFiles } from '../../../ide/drafts.js';
import { languageById, type LanguageId } from '../../../ide/languages.js';
import { useLanguagePreference } from '../../../ide/languagePreference.js';

/** How long one run of every test may take before the worker is terminated. */
export const PLAYGROUND_TIMEOUT_MS = 3000;

type Raw = Readonly<Record<string, string>>;
type CaseView =
  | { kind: 'pass' | 'fail'; name: string; raw: Raw; got: string; want: string; logs: string[] }
  | { kind: 'error'; name: string; raw: Raw; error: string; want: string; logs: string[] }
  | { kind: 'invalid'; name: string; raw: Raw; error: string };

type RunState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'compile-error'; message: string }
  | { kind: 'timeout' }
  | { kind: 'done'; id: number; cases: CaseView[] };

const STARTER_NOTE = '// Write your answer inside solve. It receives the same object the listing does.\n';

export function starterFor(def: AlgorithmDef<never, never>): string {
  const head = def.listing.split('\n')[0] ?? 'function solve(input) {';
  return `${STARTER_NOTE}${head}\n  \n}\n`;
}

/**
 * The playground: the learner writes JavaScript, and it runs for real against the examples and
 * against their own custom input. Expected answers come from the problem's brute-force oracle,
 * which shares no code with the solution the learner is shown.
 *
 * The editor is the shared IDE (src/ide): drafts are kept per problem and language. A language
 * appears in the picker only once a real in-browser runner exists for it (ide/languages.ts);
 * until then it is named as not available, never offered with a simulated result.
 */
export function Playground({
  def,
  saved,
  onSave,
  customRaw,
  onAllPassed,
  onCustomRaw,
  onEvent,
  headerEnd,
}: {
  def: AlgorithmDef<never, never>;
  saved: string | undefined;
  onSave: (code: string) => void;
  customRaw: Readonly<Record<string, string>>;
  onAllPassed: () => void;
  /** Problem page only: the Test case tab edits the same input the solution's simulation uses. */
  onCustomRaw?: (next: Readonly<Record<string, string>>) => void;
  /** Problem page only: real events that drive the step indicator and the submissions list. */
  onEvent?: (e: PracticeEvent) => void;
  /** Problem page only: controls for the right end of the IDE header (fullscreen). */
  headerEnd?: ReactNode;
}) {
  const framed = useInProblemFrame();
  const [preferred, setLanguage] = useLanguagePreference();
  // The remembered language (Java by default), unless this problem cannot be offered in it: then
  // JavaScript, and the page says why. The remembered choice is left as it is for other problems.
  const support = preferred === 'javascript' ? null : foreignSupport(def as unknown as AlgorithmDef<unknown, unknown>);
  const compiled: DsaCompiled | null = preferred !== 'javascript' && support !== null && support.ok && support.languages.includes(preferred) ? preferred : null;
  const fallback =
    preferred === 'javascript' || compiled !== null
      ? null
      : { from: preferred, reason: support !== null && !support.ok ? support.reason : 'Only JavaScript (and other languages) for this problem.' };
  const language: LanguageId = compiled ?? 'javascript';
  // The JavaScript draft starts from what the bank already kept for this problem, so no earlier work is lost.
  const starterFiles = (): SourceFile[] => [{ name: 'solution.js', content: saved ?? starterFor(def) }];
  /*
   * The starter as authored, which is NOT what seeds the draft: a learner returning to a problem
   * they have already worked on opens on their own saved code. Comparing against `saved` would
   * mean that code counted as "unchanged" and lost its verdict the moment it was saved, which is
   * exactly backwards — so the untouched-starter check gets the pristine text, every time.
   */
  const pristineStarter = (): SourceFile[] => [{ name: 'solution.js', content: starterFor(def) }];
  const drafts = useDraftFiles('dsa', def.id, language, starterFiles);
  const code = drafts.files[0]?.content ?? '';
  const setCode = (next: string) => drafts.update([{ name: drafts.files[0]?.name ?? 'solution.js', content: next }]);
  const [state, setState] = useState<RunState>({ kind: 'idle' });
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  function fresh(): Worker {
    worker.current?.terminate();
    worker.current = new Worker(new URL('./playground.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-dsa-playground' });
    return worker.current;
  }

  function run(includeCustom: boolean) {
    onSave(code);
    const cases: Array<{ name: string; raw: Readonly<Record<string, string>> }> = [
      ...def.examples.map((e) => ({ name: e.name, raw: e.raw })),
      // The learner's own test case, unless it is one of the examples already.
      ...(includeCustom && !def.examples.some((e) => def.fields.every((f) => (e.raw[f.name] ?? '').trim() === (customRaw[f.name] ?? '').trim())) ? [{ name: 'Your input', raw: customRaw }] : []),
    ];
    const parsed = cases.map((c) => ({ c, p: def.parse(c.raw) }));
    const runnable = parsed.filter((x) => x.p.ok);
    const w = fresh();
    const id = ++seq.current;
    setState({ kind: 'running' });
    const timer = setTimeout(() => {
      if (seq.current !== id) return;
      w.terminate();
      worker.current = null;
      setState({ kind: 'timeout' });
      onEvent?.({ kind: 'ran', summary: { verdict: 'timeout', passed: 0, total: cases.length } });
    }, PLAYGROUND_TIMEOUT_MS);
    w.onmessage = (e: MessageEvent<{ id: number; compileError?: string; results?: Array<{ ok: boolean; value?: unknown; error?: string; logs: string[] }> }>) => {
      if (e.data.id !== id) return;
      clearTimeout(timer);
      if (e.data.compileError !== undefined) {
        setState({ kind: 'compile-error', message: e.data.compileError });
        onEvent?.({ kind: 'ran', summary: { verdict: 'error', passed: 0, total: cases.length } });
        return;
      }
      const results = e.data.results ?? [];
      const views: CaseView[] = [];
      let r = 0;
      for (const { c, p } of parsed) {
        if (!p.ok) {
          views.push({ kind: 'invalid', name: c.name, raw: c.raw, error: p.errors.map((x) => x.message).join(' ') });
          continue;
        }
        const want = def.format(def.oracle(p.input));
        const res = results[r++];
        if (res === undefined) continue;
        if (!res.ok) {
          views.push({ kind: 'error', name: c.name, raw: c.raw, error: res.error ?? 'error', want, logs: res.logs });
          continue;
        }
        let got: string;
        try {
          got = def.format(res.value as never);
        } catch {
          got = `${JSON.stringify(res.value) ?? String(res.value)} — not the shape this problem returns`;
        }
        views.push({ kind: got === want ? 'pass' : 'fail', name: c.name, raw: c.raw, got, want, logs: res.logs });
      }
      setState({ kind: 'done', id, cases: views });
      const passedCount = views.filter((v) => v.kind === 'pass').length;
      onEvent?.({ kind: 'ran', summary: { verdict: views.some((v) => v.kind === 'error') ? 'error' : passedCount === views.length ? 'accepted' : 'wrong', passed: passedCount, total: views.length } });
      setConsoleLines(
        views.flatMap((v) => (v.kind === 'invalid' || v.logs.length === 0 ? [] : [{ kind: 'info' as const, text: `— console.log while running ${v.name} —` }, ...v.logs.map((text) => ({ kind: 'stdout' as const, text }))])),
      );
      const examples = views.slice(0, def.examples.length);
      if (examples.length === def.examples.length && examples.every((v) => v.kind === 'pass')) onAllPassed();
    };
    w.onerror = (ev) => {
      clearTimeout(timer);
      ev.preventDefault();
      setState({ kind: 'compile-error', message: ev.message || 'The worker could not start your code.' });
    };
    w.postMessage({ id, code, cases: runnable.map((x) => (x.p.ok ? x.p.input : null)) });
  }

  if (compiled !== null)
    return (
      <ForeignPractice
        def={def}
        language={compiled}
        onLanguageChange={setLanguage}
        onAllPassed={onAllPassed}
        customRaw={customRaw}
        {...(onCustomRaw === undefined ? {} : { onCustomRaw })}
        {...(onEvent === undefined ? {} : { onEvent })}
        headerEnd={headerEnd}
      />
    );

  if (framed)
    return (
      <FramedJs
        starter={pristineStarter()}
        def={def}
        code={code}
        drafts={drafts}
        language={language}
        setLanguage={setLanguage}
        fallback={fallback}
        state={state}
        run={run}
        consoleLines={consoleLines}
        clearConsole={() => setConsoleLines([])}
        resetRun={() => {
          setState({ kind: 'idle' });
          setConsoleLines([]);
        }}
        loadReference={() => {
          setCode(def.listing);
          setState({ kind: 'idle' });
        }}
        onSave={onSave}
        onAllPassed={onAllPassed}
        customRaw={customRaw}
        {...(onCustomRaw === undefined ? {} : { onCustomRaw })}
        {...(onEvent === undefined ? {} : { onEvent })}
        headerEnd={headerEnd}
      />
    );

  return (
    <div className="bplay">
      <p className="bplay__langs">
        Your code runs for real in a separate worker in this browser, and is kept here as a draft for each language.
      </p>
      {fallback !== null && (
        <p className="bplay__langs" role="note">
          This problem is not offered in {languageById(fallback.from).label}, so it opens in JavaScript. {fallback.reason}
        </p>
      )}
      <IdeWorkspace
        files={drafts.files}
        onFilesChange={drafts.update}
        language={language}
        onLanguageChange={setLanguage}
        label="Your solution"
        onRun={() => run(false)}
        consoleLines={consoleLines}
        onClearConsole={() => setConsoleLines([])}
        notes={drafts.saved ? undefined : <p>This browser is not keeping your draft (storage is full or blocked); copy your code somewhere before you leave.</p>}
        actions={
          <>
            <Button variant="primary" onClick={() => run(false)} loading={state.kind === 'running'}>
              Run the examples
            </Button>
            <Button onClick={() => run(true)} disabled={state.kind === 'running'}>
              Run with my input too
            </Button>
            <Button variant="quiet" onClick={() => { drafts.reset(); setState({ kind: 'idle' }); setConsoleLines([]); }}>
              Reset to starter
            </Button>
            <Button variant="quiet" onClick={() => { setCode(def.listing); setState({ kind: 'idle' }); }}>
              Load the reference
            </Button>
          </>
        }
      />
      <div className="bplay__out" aria-live="polite">
        {state.kind === 'running' && <StateMessage kind="loading" heading="Running your code…" />}
        {state.kind === 'timeout' && (
          <StateMessage kind="fault" heading={`Stopped after ${String(PLAYGROUND_TIMEOUT_MS / 1000)} seconds.`} next="Look for a loop whose condition never becomes false, then run it again.">
            <p>The worker running your code was terminated, so the page stayed responsive. No result is shown for a run that did not finish.</p>
          </StateMessage>
        )}
        {state.kind === 'compile-error' && (
          <StateMessage kind="fault" heading="Your code did not start." next="Fix the error below and run it again.">
            <pre className="bplay__err">{state.message}</pre>
          </StateMessage>
        )}
        {state.kind === 'done' && <RunCases key={state.id} cases={state.cases} fields={def.fields} />}
      </div>
      <JudgePanel def={def} code={code} onSave={onSave} onJudged={(all) => all && onAllPassed()} />
    </div>
  );
}

/** A run's cases as the shared result view reads them: Case 1…n for the examples, then the learner's own input. */
function RunCases({ cases, fields }: { cases: ReadonlyArray<CaseView>; fields: ReadonlyArray<{ readonly name: string; readonly label: string }> }) {
  let n = 0;
  const list: CaseResult[] = cases.map((c) => ({
    name: c.name === 'Your input' ? c.name : `Case ${String(++n)}`,
    ...(c.name === 'Your input' ? {} : { title: c.name }),
    status: c.kind === 'fail' ? 'wrong' : c.kind,
    input: fields.map((f) => ({ label: f.label, value: c.raw[f.name] ?? '' })),
    got: c.kind === 'pass' || c.kind === 'fail' ? c.got : null,
    expected: c.kind === 'invalid' ? null : c.want,
    message: c.kind === 'error' || c.kind === 'invalid' ? c.error : null,
    printed: c.kind === 'invalid' ? '' : c.logs.join('\n'),
    stderr: '',
  }));
  return <CaseResults cases={list} />;
}

type Drafts = ReturnType<typeof useDraftFiles>;

/** The JavaScript playground inside the problem page: same runs, same judge; laid out as editor + test panel. */
function FramedJs({
  def,
  code,
  drafts,
  starter,
  language,
  setLanguage,
  fallback,
  state,
  run,
  consoleLines,
  clearConsole,
  resetRun,
  loadReference,
  onSave,
  onAllPassed,
  customRaw,
  onCustomRaw,
  onEvent,
  headerEnd,
}: {
  def: AlgorithmDef<never, never>;
  code: string;
  drafts: Drafts;
  /** The untouched starter, so the panel can refuse to call an unedited starter a score. */
  starter: ReadonlyArray<SourceFile>;
  language: LanguageId;
  setLanguage: (l: LanguageId) => void;
  fallback: { from: LanguageId; reason: string } | null;
  state: RunState;
  run: (includeCustom: boolean) => void;
  consoleLines: ReadonlyArray<ConsoleLine>;
  clearConsole: () => void;
  resetRun: () => void;
  loadReference: () => void;
  onSave: (code: string) => void;
  onAllPassed: () => void;
  customRaw: Readonly<Record<string, string>>;
  onCustomRaw?: (next: Readonly<Record<string, string>>) => void;
  onEvent?: (e: PracticeEvent) => void;
  headerEnd?: ReactNode;
}) {
  const [tab, setTab] = useState('case');
  const [submitSummary, setSubmitSummary] = useState<RunSummary | null>(null);
  const [reveal, setReveal] = useState(0);
  const [simOpen, setSimOpen] = useState(false);
  const openSim = useContext(SimOpenContext);
  const j = useJudge({
    def,
    code,
    onSave,
    onJudged: (all) => all && onAllPassed(),
    onReport: (r) => {
      const summary: RunSummary =
        r.kind === 'judged' ? { verdict: r.passed === r.total ? 'accepted' : 'wrong', passed: r.passed, total: r.total } : { verdict: 'error', passed: 0, total: 0 };
      setSubmitSummary(summary);
      setTab('submit');
      setReveal((n) => n + 1);
      onEvent?.({ kind: 'submitted', summary, code, lang: 'javascript' });
    },
  });
  const parsed = def.parse(customRaw);
  const runBusy = state.kind === 'running';
  useRegisterActions('dsa-js', {
    busy: runBusy ? 'run' : j.busy === 'judge' ? 'submit' : j.busy === 'trace' ? 'simulate' : null,
    run: () => {
      setTab('results');
      setReveal((n) => n + 1);
      run(true);
    },
    submit: () => {
      setTab('submit');
      setReveal((n) => n + 1);
      // An untouched starter has no answer to judge: the hidden tests would still run, and a
      // share of them would still pass on an empty answer, which reads as progress the learner
      // has not made. The panel already says why (UNCHANGED_MESSAGE); pressing Submit opens it
      // rather than producing a number.
      if (isUntouchedStarter(drafts.files, starter)) return;
      j.send({ op: 'judge', problem: def.id, source: code });
    },
    simulate: () => {
      if (openSim !== null && parsed.ok) {
        onEvent?.({ kind: 'simulated' });
        openSim({ kind: 'mine', lang: 'javascript', source: code });
        return;
      }
      setSimOpen(true);
      // Never trace another input in place of one that cannot be read: say what is wrong with it.
      if (!parsed.ok) {
        j.reject(parsed.errors);
        return;
      }
      onEvent?.({ kind: 'simulated' });
      j.send({ op: 'trace', problem: def.id, source: code, raw: customRaw });
    },
  });
  const lastRun: RunSummary | null =
    state.kind === 'done'
      ? { verdict: state.cases.some((c) => c.kind === 'error') ? 'error' : state.cases.every((c) => c.kind === 'pass') ? 'accepted' : 'wrong', passed: state.cases.filter((c) => c.kind === 'pass').length, total: state.cases.length }
      : state.kind === 'timeout'
        ? { verdict: 'timeout', passed: 0, total: 0 }
        : state.kind === 'compile-error'
          ? { verdict: 'error', passed: 0, total: 0 }
          : null;
  const summary = tab === 'submit' || tab === 'growth' ? (submitSummary ?? lastRun) : (lastRun ?? submitSummary);

  return (
    <>
      <PracticeBench
        language={language}
        files={drafts.files}
        starter={starter}
        onFilesChange={(f) => {
          drafts.update(f);
          onEvent?.({ kind: 'edited' });
        }}
        onLanguageChange={setLanguage}
        onRun={() => {
          setTab('results');
        setReveal((n) => n + 1);
          run(true);
        }}
        headerEnd={headerEnd}
        draftSaved={drafts.saved}
        onReset={() => {
          drafts.reset();
          resetRun();
        }}
        moreTools={
          <Button variant="secondary" onClick={loadReference}>
            Load the reference
          </Button>
        }
        notes={
          fallback !== null ? (
            <p role="note">
              This problem is not offered in {languageById(fallback.from).label}, so it opens in JavaScript. {fallback.reason}
            </p>
          ) : undefined
        }
        summary={summary}
        tab={tab}
        onTab={setTab}
        reveal={reveal}
        fields={def.fields}
        parse={(raw) => def.parse(raw)}
        customRaw={customRaw}
        {...(onCustomRaw === undefined ? {} : { onCustomRaw })}
        tabs={[
          {
            id: 'results',
            label: 'Results',
            render: () => (
              <div className="bplay__out" aria-live="polite">
                {state.kind === 'idle' && <p className="pconsole__empty">Run checks your code on every example and on your test case.</p>}
                {state.kind === 'running' && <StateMessage kind="loading" heading="Running your code…" />}
                {state.kind === 'timeout' && (
                  <StateMessage kind="fault" heading={`Stopped after ${String(PLAYGROUND_TIMEOUT_MS / 1000)} seconds.`} next="Look for a loop whose condition never becomes false, then run it again.">
                    <p>The worker running your code was terminated, so the page stayed responsive. No result is shown for a run that did not finish.</p>
                  </StateMessage>
                )}
                {state.kind === 'compile-error' && (
                  <StateMessage kind="fault" heading="Your code did not start." next="Fix the error below and run it again.">
                    <pre className="bplay__err">{state.message}</pre>
                  </StateMessage>
                )}
                {state.kind === 'done' && <RunCases key={state.id} cases={state.cases} fields={def.fields} />}
              </div>
            ),
          },
          {
            id: 'submit',
            label: 'Submit result',
            render: () =>
              j.report === null && j.busy !== 'judge' && j.faultOp !== 'judge' ? (
                <p className="pconsole__empty">Submit runs every example and 40 hidden inputs, and shows the smallest failing input if one fails.</p>
              ) : (
                <JudgeOutput j={j} def={def} only="judge" />
              ),
          },
          {
            id: 'growth',
            label: 'Growth',
            render: () => (
              <div className="bplay__growth">
                <Button onClick={() => j.send({ op: 'growth', problem: def.id, source: code })} loading={j.busy === 'growth'} disabled={j.busy !== null && j.busy !== 'growth'}>
                  Measure growth
                </Button>
                <JudgeOutput j={j} def={def} only="growth" />
              </div>
            ),
          },
        ]}
        consoleLines={consoleLines}
        onClearConsole={clearConsole}
      />
      {simOpen && (
        <SimStage title={`Simulation of your code · ${def.title}`} onClose={() => setSimOpen(false)}>
          <JudgeOutput j={j} def={def} only="trace" />
        </SimStage>
      )}
    </>
  );
}
