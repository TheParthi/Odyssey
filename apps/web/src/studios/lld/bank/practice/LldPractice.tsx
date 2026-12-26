import {
  LLD_CONTRACTS,
  LLD_HARNESS,
  PRINCIPLE_NAMES,
  checkNamedPatterns,
  fromCode,
  judgeScenarios,
  lldStarter,
  structuralReview,
  type Principle,
  type RunResult,
  type ScenarioReport,
  type ScenarioResult,
  type lldBank,
} from '@odyssey/engine-lld';
import { readCpp } from '@odyssey/engine-lld/cpp';
import { readJava } from '@odyssey/engine-lld/java';
import { readPy } from '@odyssey/engine-lld/python';
import { readJs } from '@odyssey/engine-lld/js';
import type { CodeClass, CreatorMap } from '@odyssey/engine-lld';
import { Button, Icon, ProvenanceMark, StateMessage } from '@odyssey/ui';
import { HAS_SERVER } from '../../../../account/apiBase.js';
import { useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PracticeBench, isUntouchedStarter, type PracticeEvent } from '../../../../problem/PracticeBench.js';
import { useInProblemFrame, useRegisterActions } from '../../../../problem/actionsContext.js';
import type { RunSummary } from '../../../../problem/types.js';
import { IdeWorkspace, type ConsoleLine } from '../../../../ide/IdeWorkspace.js';
import { useDraftFiles } from '../../../../ide/drafts.js';
import type { LanguageId } from '../../../../ide/languages.js';
import { useLanguagePreference } from '../../../../ide/languagePreference.js';
import { CPP_LIMITS } from '../../../../ide/runners/cpp/cppRunner.js';
import { JAVA_LIMITS } from '../../../../ide/runners/java/javaRunner.js';
import { PYTHON_LIMITS } from '../../../../ide/runners/python/pythonRunner.js';
import type { CompilerMessage, LanguageRunner, RunnerProgress, SourceFile } from '../../../../ide/runners/types.js';
import { DesignSimContext } from '../../../../sim/DesignSim.js';
import { ClassDiagram } from './ClassDiagram.js';
import { JS_ENTRY_FILE, joinFiles, where as whereIn } from './files.js';
import type { Observation, ScriptRun } from './jsRun.js';
import { JS_TIMEOUT_MS, PER_SCRIPT_MS, createCppRunner, createJavaRunner, createPythonRunner, runCompiled, runJsInWorker, type Batch } from './runners.js';
import { OwnProgram } from './OwnProgram.js';
import { readWay, writeWay, type Way } from '../way.js';
import './practice.css';
import './terminal.css';

/**
 * "Write your own design" for one LLD problem (STUDIO-DEPTH-PLAN 3.4, L-1 to L-5).
 *
 * The learner writes classes of their own plus `simulate(script)`. Run scenarios / Submit run it
 * for real (JavaScript in a worker, C++ with the in-browser clang, Java with TeaVM javac) and engine-lld's
 * `judgeScenarios` compares each output with the expected one: those verdicts are `real`. The
 * diagram, the structural questions and the pattern shapes are computed from the learner's code
 * (`derived`); the run-time edges come from one extra watching run and are shown only when that
 * run behaved exactly like the judged one.
 */

type Problem = lldBank.LldProblem<never, never>;
type Lang = LanguageId;
type Compiled = Exclude<Lang, 'javascript'>;

/**
 * What differs between the languages run by an in-browser toolchain on this page. Python is not
 * compiled, but it goes through the same runner contract; `did` and `doing` word it honestly.
 */
const COMPILED = {
  cpp: { name: 'C++', did: 'compiled by clang', doing: 'Compiling with clang (this takes several seconds)…', limits: CPP_LIMITS, create: createCppRunner, harness: LLD_HARNESS.cpp },
  java: { name: 'Java', did: 'compiled by TeaVM javac', doing: 'Compiling with TeaVM javac (usually under a second)…', limits: JAVA_LIMITS, create: createJavaRunner, harness: LLD_HARNESS.java },
  python: { name: 'Python', did: 'checked and run by CPython 3.14 (Pyodide)', doing: 'Checking your code with CPython…', limits: PYTHON_LIMITS, create: createPythonRunner, harness: LLD_HARNESS.python },
} as const satisfies Record<Compiled, unknown>;
type Mode = 'run' | 'submit';

/** The learner's classes as a language reader saw them, and how to name a line of one of them. */
type Read =
  | { readonly ok: true; readonly classes: ReadonlyArray<CodeClass>; readonly creatorMaps: ReadonlyArray<CreatorMap>; readonly at: (line: number | null | undefined, className: string) => string }
  | { readonly ok: false; readonly message: string; readonly place: string };

function readDesign(files: ReadonlyArray<SourceFile>, lang: Lang): Read {
  if (lang === 'javascript') {
    const j = joinFiles(files);
    const r = readJs(j.source);
    return r.ok ? { ok: true, classes: r.classes, creatorMaps: r.creatorMaps, at: (line) => whereIn(j, line) } : { ok: false, message: r.message, place: whereIn(j, r.line) };
  }
  const r = lang === 'cpp' ? readCpp(files) : lang === 'java' ? readJava(files) : readPy(files);
  if (!r.ok) return { ok: false, message: r.message, place: r.file === undefined ? 'your files' : `${r.file}${r.line === undefined ? '' : `:${String(r.line)}`}` };
  // C++, Java and Python lines are per file; fileOf says which file each class is in.
  return {
    ok: true,
    classes: r.classes,
    creatorMaps: r.creatorMaps,
    at: (line, cls) => (line === null || line === undefined || line <= 0 ? 'no line' : `${r.fileOf[cls] ?? COMPILED[lang].harness.entryFile}:${String(line)}`),
  };
}

type Outcome =
  | { readonly kind: 'judged'; readonly mode: Mode; readonly report: ScenarioReport; readonly runs: ReadonlyArray<ScriptRun>; readonly observation: Observation | null; readonly compileMs?: number }
  | { readonly kind: 'compile-error'; readonly message: string; readonly line: number | null }
  | { readonly kind: 'stopped'; readonly reason: string };

const STATUS_WORDS: Record<ScenarioResult['status'], string> = {
  pass: 'Passed',
  wrong: 'Different output',
  error: 'Threw an error',
  limit: 'Stopped by the step or time budget',
  'not-refused': 'Not refused',
  'wrong-refusal': 'Refused, with a different message',
};

const KIND_WORDS: Record<ScenarioResult['kind'], string> = { example: 'example', edge: 'edge case', failure: 'failure case', invalid: 'must be refused' };

const json = (v: unknown): string => {
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
};

function principleName(p: Principle | 'coupling' | 'size'): string {
  if (p === 'coupling') return 'Coupling';
  if (p === 'size') return 'Size';
  return PRINCIPLE_NAMES[p];
}

function progressText(p: RunnerProgress | null, mode: Mode, lang: Compiled): string {
  const L = COMPILED[lang];
  if (p === null) return mode === 'submit' ? 'Running every scenario…' : 'Running the example scenarios…';
  if (p.phase === 'downloading')
    return p.fromCache
      ? `Loading the ${L.name} compiler from this browser’s storage…`
      : `Downloading the ${L.name} compiler (first use only): ${(p.loadedBytes / 1048576).toFixed(1)} MB${p.totalBytes === null ? '' : ` of ${(p.totalBytes / 1048576).toFixed(1)} MB`}…`;
  if (p.phase === 'compiling') return L.doing;
  return `Running scenario ${String(p.done)} of ${String(p.total)}…`;
}

function Provenance({ kind, children }: { kind: 'real' | 'derived'; children: string }) {
  return (
    <p className="lpx__prov">
      <ProvenanceMark provenance={kind} /> <strong>{kind}</strong>: {children}
    </p>
  );
}

function ScenarioItem({ r, where }: { r: ScenarioResult; where: (line: number | undefined) => string }) {
  const script = Array.isArray(r.script) ? (r.script as unknown[]) : null;
  return (
    <li className="lpx-scen" data-status={r.status}>
      <p className="lpx-scen__h">
        <span className="lpx-scen__status">{STATUS_WORDS[r.status]}</span> — {r.name} <span className="lpx__muted">({KIND_WORDS[r.kind]})</span>
      </p>
      {r.status !== 'pass' && (
        <div className="lpx-scen__body">
          {r.status === 'wrong' && r.firstDiff !== undefined && (
            <>
              <p>
                The first differing step is <strong>step {r.firstDiff.index + 1}</strong>
                {script !== null && script[r.firstDiff.index] !== undefined ? ', the operation:' : ' (past the end of the script).'}
              </p>
              {script !== null && script[r.firstDiff.index] !== undefined && <pre className="lpx__code">{json(script[r.firstDiff.index])}</pre>}
              <dl className="lpx__dl">
                <dt>Expected</dt>
                <dd>{json(r.firstDiff.expected)}</dd>
                <dt>Your program</dt>
                <dd>{json(r.firstDiff.got)}</dd>
              </dl>
            </>
          )}
          {r.status === 'wrong' && r.firstDiff === undefined && (
            <dl className="lpx__dl">
              <dt>Expected</dt>
              <dd>{json(r.expected)}</dd>
              <dt>Your program</dt>
              <dd>{json(r.got)}</dd>
            </dl>
          )}
          {(r.status === 'error' || r.status === 'limit') && (
            <p>
              {r.error}
              {r.line !== undefined ? ` (at ${where(r.line)})` : ''}
            </p>
          )}
          {r.status === 'not-refused' && <p>It ran to the end without refusing. A refusal whose message contains “{String(r.expected)}” was expected.</p>}
          {r.status === 'wrong-refusal' && (
            <dl className="lpx__dl">
              <dt>Your message</dt>
              <dd>
                {r.error}
                {r.line !== undefined ? ` (at ${where(r.line)})` : ''}
              </dd>
              <dt>Must contain</dt>
              <dd>{String(r.expected)}</dd>
            </dl>
          )}
          <p className="lpx__muted">Why this scenario: {r.why}</p>
        </div>
      )}
    </li>
  );
}

function Contract({ problem, lang }: { problem: Problem; lang: Lang }) {
  const c = LLD_CONTRACTS[problem.id];
  if (c === undefined) return <StateMessage kind="refusal" heading="This problem has no stated contract yet, so it cannot be practised here." />;
  return (
    <div className="lpx__contract">
      <h4 className="lpx__h4">What your program must provide</h4>
      <p className="u-measure">
        One function, <code>simulate(script)</code>, and any classes you design behind it. A script is a list of operations; each scenario calls simulate once.
      </p>
      <div className="lpx__scroll" tabIndex={0} role="region" aria-label="Operations a script can contain">
        <table className="lpx__table">
          <thead>
            <tr>
              <th scope="col">Operation</th>
              <th scope="col">Fields</th>
              <th scope="col">What it does</th>
            </tr>
          </thead>
          <tbody>
            {c.ops.map((o) => (
              <tr key={o.op}>
                <th scope="row" className="u-mono">
                  {o.op}
                </th>
                <td className="u-mono">{o.fields === '' ? '—' : o.fields}</td>
                <td>{o.does}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="lpx__dl lpx__dl--wide">
        <dt>Returns</dt>
        <dd>{c.output}</dd>
        <dt>Refusing</dt>
        <dd>
          {c.refusal}
          {lang !== 'javascript' && <> In {COMPILED[lang].name} here: {COMPILED[lang].harness.refuseHow}</>}
        </dd>
        <dt>A hint you may ignore</dt>
        <dd>
          The reference design uses the classes <span className="u-mono">{c.classes.join(', ')}</span>. Your design does not have to.
        </dd>
      </dl>
    </div>
  );
}

/**
 * DESIGN-BACKLOG §4.4: the generated starter opens with a seven-line wall of refusal wording that
 * wraps badly in a pane-width editor. The same rules are on the Problem tab (Requirements → "Must
 * be refused", with the exact text each message has to contain) and in the "?" notes, so the file
 * keeps one short pointer line. Nothing else in the starter is touched, including the class hint.
 */
export function shortenStarterHead(content: string): string {
  const lines = content.split('\n');
  const start = lines.findIndex((l) => /^\s*(\/\/|#)\s*To refuse an invalid script,/.test(l));
  if (start < 0) return content;
  const classesAt = lines.findIndex((l, i) => i > start && /A starting point for your classes/.test(l));
  let end = classesAt >= 0 ? classesAt : start;
  if (classesAt < 0) while (end < lines.length && /^\s*(\/\/|#)\s/.test(lines[end] ?? '')) end += 1;
  const prefix = (lines[start] ?? '').trimStart().startsWith('#') ? '#' : '//';
  return [...lines.slice(0, start), `${prefix} Invalid scripts must be refused: see Requirements → "Must be refused" for the wording.`, ...lines.slice(end)].join('\n');
}

interface PracticeProps {
  readonly problem: Problem;
  /** Problem page only: real events for steps and submissions. */
  readonly onEvent?: (e: PracticeEvent) => void;
  /** Problem page only: fullscreen, at the IDE header's end. */
  readonly headerEnd?: ReactNode;
}

/** The two ways to practise: a program of one's own, run in a terminal, or one Odyssey can check. */
export function LldPractice(props: PracticeProps) {
  const framed = useInProblemFrame();
  const [way, setWay] = useState<Way>(readWay);
  const picked = useRef(false);
  if (!framed) return <CheckedDesign {...props} />;
  const pick = (next: Way) => {
    picked.current = next !== way;
    setWay(next);
    writeWay(next);
  };
  const one = (id: Way, name: string, title: string) => (
    <button
      type="button"
      className="lpways__one"
      aria-pressed={way === id}
      title={title}
      // The other editor is a new one: the keyboard stays on the button that was pressed.
      ref={(el) => {
        if (el === null || way !== id || !picked.current) return;
        picked.current = false;
        el.focus({ preventScroll: true });
      }}
      onClick={() => pick(id)}
    >
      {name}
    </button>
  );
  const ways = (
    <div className="lpways" role="group" aria-label="How to practise">
      {one('own', 'Your own program', 'Any classes, any format. Run it and type into it, as in an interview.')}
      {one('checked', 'Auto-checked', 'Any classes behind one fixed function, so the tests can be checked for you.')}
    </div>
  );
  return way === 'own' ? <OwnProgram {...props} ways={ways} /> : <CheckedDesign {...props} ways={ways} />;
}

function CheckedDesign({ problem, onEvent, headerEnd, ways }: PracticeProps & { readonly ways?: ReactNode }) {
  const framed = useInProblemFrame();
  const [tab, setTab] = useState('results');
  const [reveal, setReveal] = useState(0);
  const contract = LLD_CONTRACTS[problem.id];
  const [lang, setLang] = useLanguagePreference();
  const starter = (): SourceFile[] => {
    if (contract === undefined) return [{ name: JS_ENTRY_FILE, content: '' }];
    if (lang !== 'javascript') {
      const f = lldStarter(contract, lang);
      return [{ name: f.name, content: shortenStarterHead(f.content) }];
    }
    return [{ name: JS_ENTRY_FILE, content: contract.starter }];
  };
  const drafts = useDraftFiles('lld', problem.id, lang, starter);
  const [busy, setBusy] = useState<Mode | null>(null);
  const [progress, setProgress] = useState<RunnerProgress | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [messages, setMessages] = useState<ReadonlyArray<CompilerMessage>>([]);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const cancel = useRef<(() => void) | null>(null);
  const compiled = useRef<{ readonly lang: Compiled; readonly runner: LanguageRunner } | null>(null);

  const codeKey = useMemo(() => json(drafts.files), [drafts.files]);
  const joined = useMemo(() => joinFiles(drafts.files), [drafts.files]);
  const where = (line: number | null | undefined) => (lang === 'javascript' ? whereIn(joined, line) : line === null || line === undefined ? 'no line' : `line ${String(line)}`);

  useEffect(
    () => () => {
      cancel.current?.();
      compiled.current?.runner.cancel();
    },
    [],
  );
  // A result belongs to the code it ran on: edit the code and the old verdicts go.
  useEffect(() => {
    setOutcome(null);
    setMessages([]);
  }, [codeKey, lang]);

  async function go(mode: Mode) {
    if (busy !== null) return;
    const cases = mode === 'run' ? problem.cases.filter((c) => c.kind === 'example') : problem.cases;
    const invalid = mode === 'run' ? [] : problem.invalid;
    const sub = { ...problem, cases, invalid } as Problem;
    const scripts: unknown[] = [...cases.map((c) => c.input as unknown), ...invalid.map((v) => v.input as unknown)];
    setBusy(mode);
    setProgress(null);
    setOutcome(null);
    setMessages([]);
    let batch: Batch;
    try {
      if (lang === 'javascript') {
        const job = runJsInWorker(joined.source, scripts);
        cancel.current = job.cancel;
        batch = await job.done;
      } else {
        if (compiled.current?.lang !== lang) {
          compiled.current?.runner.cancel();
          compiled.current = { lang, runner: COMPILED[lang].create() };
        }
        const r = compiled.current.runner;
        cancel.current = () => r.cancel();
        batch = await runCompiled(lang, r, drafts.files, scripts, setProgress);
      }
      if (batch.kind === 'stopped') {
        setOutcome({ kind: 'stopped', reason: batch.reason });
        onEvent?.({ kind: 'ran', summary: { verdict: 'timeout', passed: 0, total: cases.length } });
      }
      else if (batch.kind === 'compile-error') {
        setOutcome({ kind: 'compile-error', message: batch.message, line: batch.line });
        onEvent?.({ kind: 'ran', summary: { verdict: 'error', passed: 0, total: cases.length } });
        if (lang === 'javascript' && batch.line !== null) {
          const at = joined.locate(batch.line);
          setMessages([{ file: at?.file ?? JS_ENTRY_FILE, line: at?.line ?? 0, column: 0, severity: 'error', message: batch.message }]);
        } else setMessages(batch.messages.filter((m) => m.severity === 'error' || drafts.files.some((f) => f.name === m.file)));
      } else {
        const byScript = new Map<unknown, RunResult>(scripts.map((s, i) => [s, (batch.kind === 'ran' ? batch.runs[i] : undefined) ?? { ok: false, error: 'This scenario did not run.' }]));
        const report = await judgeScenarios(sub, (s) => byScript.get(s) ?? { ok: false, error: 'This scenario did not run.' });
        setOutcome({ kind: 'judged', mode, report, runs: batch.runs, observation: batch.observation, ...(batch.compileMs === undefined ? {} : { compileMs: batch.compileMs }) });
        const summary: RunSummary = { verdict: report.passed === report.total ? 'accepted' : 'wrong', passed: report.passed, total: report.total };
        if (mode === 'submit') onEvent?.({ kind: 'submitted', summary, code: drafts.files.map((f) => `// ${f.name}\n${f.content}`).join('\n'), lang });
        else onEvent?.({ kind: 'ran', summary });
        setMessages(batch.messages.filter((m) => drafts.files.some((f) => f.name === m.file)));
        setConsoleLines(
          report.results.flatMap((r, i) => {
            const printed = batch.kind === 'ran' ? (batch.runs[i]?.printed ?? []) : [];
            return printed.length === 0 ? [] : [{ kind: 'info' as const, text: `— printed while running “${r.name}” (not judged) —` }, ...printed.map((text) => ({ kind: 'stdout' as const, text }))];
          }),
        );
      }
    } finally {
      cancel.current = null;
      setBusy(null);
      setProgress(null);
    }
  }

  // Derived from the code itself (JavaScript only): the classes, then diagram, review and pattern shapes.
  const deferredFiles = useDeferredValue(drafts.files);
  const read = useMemo(() => readDesign(deferredFiles, lang), [deferredFiles, lang]);
  const observation = outcome?.kind === 'judged' ? outcome.observation : null;
  const runEdges = observation?.status === 'shown' ? observation.edges : [];
  const runCalls = observation?.status === 'shown' ? observation.calls : [];
  const derived = useMemo(() => {
    if (!read.ok) return null;
    const fc = fromCode(read.classes, observation?.status === 'shown' ? { observed: runEdges, runComplete: observation.complete } : {});
    const review = structuralReview(read.classes, { observed: runEdges, calls: runCalls });
    const patterns = checkNamedPatterns(
      problem.patterns.map((p) => p.name),
      read.classes,
      { edges: runEdges, calls: runCalls, creatorMaps: read.creatorMaps },
    );
    return { fc, review, patterns };
    // runEdges/runCalls are derived from observation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, observation, problem.patterns]);

  const openSim = useContext(DesignSimContext);
  useRegisterActions(
    'lld',
    contract === undefined
      ? null
      : {
          busy: busy === 'run' ? 'run' : busy === 'submit' ? 'submit' : null,
          run: () => {
            setTab('results');
            setReveal((n) => n + 1);
            void go('run');
          },
          submit: () => {
            setTab('results');
            setReveal((n) => n + 1);
      // An untouched starter has no answer to judge: the hidden tests would still run, and a
      // share of them would still pass on an empty answer, which reads as progress the learner
      // has not made. The panel already says why (UNCHANGED_MESSAGE); pressing Submit opens it
      // rather than producing a number.
            if (isUntouchedStarter(drafts.files, starter())) return;
            void go('submit');
          },
          ...(openSim === null
            ? {}
            : {
                simulate: () => {
                  onEvent?.({ kind: 'simulated' });
                  openSim({ kind: 'mine', language: { javascript: 'JavaScript', java: 'Java', cpp: 'C++', python: 'Python' }[lang as 'java'] ?? lang, source: lang === 'javascript' ? joinFiles(drafts.files).source : drafts.files.map((f) => f.content).join('\n'), files: drafts.files });
                },
              }),
        },
  );

  if (contract === undefined) return <StateMessage kind="refusal" heading="This problem has no stated contract yet, so it cannot be practised here." />;

  const report = outcome?.kind === 'judged' ? outcome.report : null;

  const editorNotes = (
          lang === 'javascript' ? (
            <p className="lpx__muted u-measure">
              Several files are joined into one program: the other files in tab order, then {JS_ENTRY_FILE} last. Each scenario starts the program afresh. Steps are counted (one per loop iteration and function call) and a scenario stops after 5,000,000; the whole run stops after {JS_TIMEOUT_MS / 1000} seconds.
              {drafts.saved ? '' : ' This browser refused to store your draft, so it will be lost when you leave the page.'}
            </p>
          ) : (
            <div className="lpx__notes">
              <p className="lpx__muted u-measure">
                {lang === 'cpp'
                  ? `Put a class you want to use from ${LLD_HARNESS.cpp.entryFile} in a header (.hpp) and #include it; every .cpp file is compiled and linked together. Each scenario runs the compiled program afresh, with ${String(PER_SCRIPT_MS / 1000)} s per scenario. A hidden main.cpp reads the script from standard input and calls your simulate; it is compiled in but not shown.`
                  : lang === 'python'
                  ? `Your files are importable modules next to ${LLD_HARNESS.python.entryFile} (import them by name); odyssey.py is provided. Each scenario runs the program afresh, with ${String(PER_SCRIPT_MS / 1000)} s per scenario. A hidden main file passes the script to your simulate (as sys.argv[1]); it is run but not shown.`
                  : `Every .java file is compiled together, in the default package (no package line). Each scenario runs the compiled program afresh, with ${String(PER_SCRIPT_MS / 1000)} s per scenario. A hidden Main.java receives the script (as args[0]: this Java has no standard input) and calls your Simulation.simulate; it is compiled in but not shown.`}
                {drafts.saved ? '' : ' This browser refused to store your draft, so it will be lost when you leave the page.'}
              </p>
              <details className="lpx__details">
                <summary>Files Odyssey provides (read-only)</summary>
                <p className="lpx__muted u-measure">The editor cannot show read-only files yet, so they are shown here. They are compiled with your code.</p>
                {COMPILED[lang].harness.provided.map((f) => (
                  <div key={f.name}>
                    <p className="u-mono">{f.name}</p>
                    <pre className="lpx__code lpx__code--file" tabIndex={0} aria-label={`${f.name}, read-only`}>
                      {f.content}
                    </pre>
                  </div>
                ))}
              </details>
              <details className="lpx__details">
                <summary>What {COMPILED[lang].name} can and cannot do here</summary>
                <ul>
                  {COMPILED[lang].limits.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </details>
            </div>
          )
  );
  const newFile = (name: string) =>
          lang === 'javascript'
            ? `class ${name.replace(/\.js$/, '')} {\n  constructor() {\n  }\n}\n`
            : lang === 'python'
              ? `class ${name.replace(/\.py$/, '')}:
    pass
`
              : lang === 'java'
              ? `class ${name.replace(/\.java$/, '')} {\n}\n`
              : /\.(hpp|h)$/.test(name)
              ? `#pragma once\n\nclass ${name.replace(/\.(hpp|h)$/, '')} {\n public:\n};\n`
              : `// ${name}\n`;
  const results = (
      <section className="lpx__results" aria-label="Scenario results" aria-live="polite">
        {busy !== null && <StateMessage kind="loading" heading={lang !== 'javascript' ? progressText(progress, busy, lang) : busy === 'submit' ? 'Running every scenario…' : 'Running the example scenarios…'} />}
        {outcome?.kind === 'stopped' && (
          <StateMessage kind="fault" heading="That run did not finish." next="Fix the code, then try again.">
            <p>{outcome.reason}</p>
          </StateMessage>
        )}
        {outcome?.kind === 'compile-error' && (
          <StateMessage kind="fault" heading="Your program did not start." next={lang !== 'javascript' ? 'The compiler’s messages are listed above and marked in the editor.' : 'The line is marked in the editor.'}>
            <pre className="lpx__code">
              {outcome.line === null ? '' : `${where(outcome.line)}: `}
              {outcome.message}
            </pre>
          </StateMessage>
        )}
        {report !== null && outcome?.kind === 'judged' && (
          <div className="lpx-report" data-passed={report.passed === report.total}>
            <p className="lpx-report__summary">
              <strong>
                {report.passed === report.total
                  ? `Passed all ${String(report.total)} ${outcome.mode === 'run' ? 'example ' : ''}scenario${report.total === 1 ? '' : 's'}.`
                  : `Passed ${String(report.passed)} of ${String(report.total)} ${outcome.mode === 'run' ? 'example ' : ''}scenarios.`}
              </strong>
              {outcome.mode === 'run' && ' Submit runs every scenario, including the edge, failure and must-refuse ones.'}
            </p>
            <Provenance kind="real">
              {lang !== 'javascript'
                ? `your program was ${COMPILED[lang].did} in this browser${outcome.compileMs === undefined ? '' : ` in ${(outcome.compileMs / 1000).toFixed(1)} s`} and run once per scenario; each output was compared with the expected one.`
                : 'your program ran once per scenario in this browser, and each output was compared with the expected one.'}
            </Provenance>
            <ol className="lpx-report__list">
              {report.results.map((r, i) => (
                <ScenarioItem key={`${r.name}-${String(i)}`} r={r} where={(l) => where(l)} />
              ))}
            </ol>
          </div>
        )}
      </section>
  );
  const derivedView = (
      <section className="lpx__derived" aria-labelledby={`lpx-derived-${problem.id}`}>
        <h4 className="lpx__h4" id={`lpx-derived-${problem.id}`}>
          Your design, read from your code
        </h4>
        {!read.ok ? (
          <StateMessage kind="refusal" heading="Your code could not be read, so there is no diagram yet.">
            <p>
              {read.place}: {read.message}
            </p>
          </StateMessage>
        ) : derived === null ? null : (
          <>
            <Provenance kind="derived">
              the diagram, the questions and the pattern shapes are computed from your code. They are structural facts, not a grade.
            </Provenance>
            <p className="lpx__muted u-measure">
              {lang !== 'javascript'
                ? `No run-time edges for ${COMPILED[lang].name}: only what the code declares is drawn.`
                : observation === null
                ? 'Run scenarios or Submit to add the references seen at run time.'
                : observation.status === 'shown'
                  ? `Dotted edges and the calls below were seen in one extra run that watched your objects on the same ${outcome?.kind === 'judged' && outcome.mode === 'run' ? 'example ' : ''}scripts (real); its outputs equalled the judged run's. A reference only set on a path no scenario took is not seen.${observation.complete ? '' : ' The walk over your objects stopped at its limit, so some references may be missing.'}${observation.skipped.length > 0 ? ` Not watched: ${observation.skipped.join(', ')}.` : ''}`
                  : `No run edges or calls are shown: ${observation.reason}`}
            </p>
            <h5 className="lpx__h5">Class diagram</h5>
            <ClassDiagram diagram={derived.fc.diagram} where={(l, c) => (read.ok ? read.at(l, c) : '')} watched={lang === 'javascript'} caption={lang === 'javascript' ? 'Drawn from your code. Each relation says whether it is declared (with its line) or was only seen at run time.' : `Drawn from your ${COMPILED[lang].name} code. Every relation is declared, with its file and line: ${COMPILED[lang].name} programs are not watched at run time here, so there are no run-time edges.`} />
            {derived.fc.notes.length > 0 && (
              <ul className="lpx__muted lpx__list u-measure" aria-label="What the diagram can and cannot show">
                {derived.fc.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
            {runCalls.length > 0 && (
              <>
                <h5 className="lpx__h5">Calls seen at run time</h5>
                <div className="lpx__scroll" tabIndex={0} role="region" aria-label="Calls between your classes seen at run time">
                  <table className="lpx__table">
                    <thead>
                      <tr>
                        <th scope="col">Caller</th>
                        <th scope="col">Called</th>
                        <th scope="col">Times</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...runCalls]
                        .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to) || a.method.localeCompare(b.method))
                        .map((c) => (
                          <tr key={`${c.from}|${c.to}|${c.method}`}>
                            <th scope="row" className="u-mono">
                              {c.from}
                            </th>
                            <td className="u-mono">
                              {c.to}.{c.method}()
                            </td>
                            <td>{c.count}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <h5 className="lpx__h5">Questions to consider</h5>
            {derived.review.findings.length === 0 ? (
              <p className="u-measure">The structural checks raise no question about these classes. That is a fact about their structure, not a verdict that the design is good.</p>
            ) : (
              <ul className="lpx__cards">
                {derived.review.findings.map((f, i) => (
                  <li key={`${f.className}-${String(i)}`} className="lpx__card">
                    <p className="lpx__card-h">{f.consider}</p>
                    <p className="lpx__muted">
                      {principleName(f.principle)}. Evidence: {f.observed} ({read.ok ? read.at(f.line, f.className) : ''})
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <details className="lpx__details">
              <summary>The counts behind these questions</summary>
              <div className="lpx__scroll" tabIndex={0} role="region" aria-label="Counted facts per class">
                <table className="lpx__table">
                  <thead>
                    <tr>
                      <th scope="col">Class</th>
                      <th scope="col">Public methods</th>
                      <th scope="col">Fields</th>
                      <th scope="col">Method groups sharing fields</th>
                      <th scope="col">Uses</th>
                      <th scope="col">Used by</th>
                      <th scope="col">Type checks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {derived.review.metrics.map((m) => (
                      <tr key={m.className}>
                        <th scope="row" className="u-mono">
                          {m.className}
                        </th>
                        <td>{m.methods}</td>
                        <td>{m.fields}</td>
                        <td>{m.cohesionGroups}</td>
                        <td>{m.fanOut}</td>
                        <td>{m.fanIn}</td>
                        <td>{m.typeChecks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            <h5 className="lpx__h5">Pattern shapes the reference names</h5>
            <p className="lpx__muted u-measure">Each check looks for a structure in your classes. “Shape present” means the structure is there; it does not say the pattern is used well, and your design does not need these patterns to pass.</p>
            {derived.patterns.length === 0 ? (
              <p className="u-measure">The reference names no pattern for this problem.</p>
            ) : (
              <ul className="lpx__cards">
                {derived.patterns.map((r) => (
                  <li key={r.name} className="lpx__card" data-shape={r.checked ? r.status : 'not-checked'}>
                    <p className="lpx__card-h">
                      {r.name}: <span className="lpx__shape">{r.checked ? (r.status === 'present' ? 'shape present' : 'shape not present') : 'not checked'}</span>
                    </p>
                    {r.checked ? (
                      <>
                        <p className="lpx__muted">Looked for: {r.looksFor}</p>
                        {r.evidence.length > 0 && (
                          <ul className="lpx__list">
                            {r.evidence.map((e, i) => (
                              <li key={`${e.className}-${String(e.line)}-${String(i)}`}>
                                <span className="u-mono">{e.className}</span> ({read.ok ? read.at(e.line, e.className) : ''}): {e.text}
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <p className="lpx__muted">{r.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
  );
  const fixedFile = lang === 'javascript' ? JS_ENTRY_FILE : COMPILED[lang].harness.entryFile;
  const changeLang = (next: LanguageId) => {
    cancel.current?.();
    setConsoleLines([]);
    setLang(next);
  };

  if (framed) {
    const summary: RunSummary | null =
      outcome === null ? null : outcome.kind === 'judged' ? { verdict: outcome.report.passed === outcome.report.total ? 'accepted' : 'wrong', passed: outcome.report.passed, total: outcome.report.total } : { verdict: outcome.kind === 'stopped' ? 'timeout' : 'error', passed: 0, total: 0 };
    return (
      <PracticeBench
        language={lang}
        files={drafts.files}
        starter={starter()}
        onFilesChange={(f) => {
          drafts.update(f);
          onEvent?.({ kind: 'edited' });
        }}
        onLanguageChange={changeLang}
        onRun={() => {
          setTab('results');
          setReveal((n) => n + 1);
          void go('run');
        }}
        headerEnd={headerEnd}
        foot={ways}
        draftSaved={drafts.saved}
        messages={messages}
        allowFiles
        fixedFiles={[fixedFile]}
        newFile={newFile}
        notes={
          <details className="lpx__howrun">
            <summary>
              <span className="lpx__howrun-chev" aria-hidden="true">
                <Icon name="chevron" size={14} />
              </span>
              How your files are run
            </summary>
            <div className="lpx__howrun-body">{editorNotes}</div>
          </details>
        }
        onReset={() => {
          drafts.reset();
          setOutcome(null);
          setConsoleLines([]);
        }}
        extraTools={
          busy !== null ? (
            <Button variant="quiet" onClick={() => cancel.current?.()}>
              Stop
            </Button>
          ) : undefined
        }
        summary={summary}
        tab={tab}
        onTab={setTab}
        reveal={reveal}
        label="Your design"
        tabs={[
          { id: 'results', label: 'Scenarios', render: () => (busy === null && outcome === null ? <p className="pconsole__empty">Run plays the example scenarios; Submit plays every scenario, including edge, failure and must-refuse ones.</p> : results) },
          { id: 'design', label: 'Your design', render: () => derivedView },
          { id: 'contract', label: 'Contract', render: () => <Contract problem={problem} lang={lang} /> },
        ]}
        consoleLines={consoleLines}
        onClearConsole={() => setConsoleLines([])}
      />
    );
  }

  return (
    <div className="lpx">
      <p className="u-measure">
        Design your own classes and write <code>simulate(script)</code>. <strong>Run scenarios</strong> runs the example scenarios; <strong>Submit</strong> runs every scenario, including edge cases, failure cases and scripts that must be refused. Your code runs in this browser{HAS_SERVER ? ', and is saved to your account' : ' and nothing is sent anywhere'}.
      </p>
      <Contract problem={problem} lang={lang} />

      <h4 className="lpx__h4">Your design</h4>
      <IdeWorkspace
        files={drafts.files}
        onFilesChange={drafts.update}
        language={lang}
        onLanguageChange={changeLang}
        label="Your design"
        onRun={() => void go('run')}
        messages={messages}
        consoleLines={consoleLines}
        onClearConsole={() => setConsoleLines([])}
        allowFiles
        fixedFiles={[fixedFile]}
        newFile={newFile}
        notes={editorNotes}
        actions={
          <>
            <Button variant="primary" onClick={() => void go('run')} loading={busy === 'run'} disabled={busy === 'submit'}>
              Run scenarios
            </Button>
            <Button onClick={() => void go('submit')} loading={busy === 'submit'} disabled={busy === 'run'}>
              Submit
            </Button>
            {busy !== null && (
              <Button variant="quiet" onClick={() => cancel.current?.()}>
                Stop
              </Button>
            )}
            <Button
              variant="quiet"
              onClick={() => {
                drafts.reset();
                setOutcome(null);
                setConsoleLines([]);
              }}
              disabled={busy !== null}
            >
              Reset to starter
            </Button>
          </>
        }
      />

{results}
{derivedView}    </div>
  );
}
