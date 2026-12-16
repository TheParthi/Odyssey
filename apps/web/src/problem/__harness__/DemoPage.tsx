/**
 * HARNESS ONLY: not imported by the app. A reference composition of every problem-page part on a
 * fixture (Two Sum), used for screenshots and as the worked example studios copy when mounting.
 * The fixture's runner really executes the learner's JavaScript (new Function) and its trace is
 * really recorded while the brute force runs; nothing on screen is typed-in output.
 */
import { useCallback, useMemo, useState } from 'react';
import { IdeWorkspace } from '../../ide/IdeWorkspace.js';
import type { SourceFile } from '../../ide/runners/types.js';
import type { Viz } from '@odyssey/engine-dsa/algo';
import {
  ConsoleView,
  FullscreenButton,
  HiddenResults,
  IdeFooter,
  LeftTabs,
  NotesPanel,
  ProblemActions,
  ProblemBar,
  ProblemLayout,
  ProblemTab,
  SampleResults,
  STEP_PRESETS,
  SimulationFrame,
  SolutionTab,
  StepIndicator,
  SubmissionsList,
  TestCaseForm,
  TestPanel,
  Workbench,
  useBreakpoint,
  useExclusive,
  useProblemNote,
  useProblemShortcuts,
  useSubmissions,
  type HiddenResult,
  type ProblemTabSpec,
  type Raw,
  type RunSummary,
  type SampleResult,
  type SimResult,
  type SimStep,
  type SolutionTabSpec,
} from '../index.js';
import type { ConsoleLine } from '../../ide/IdeWorkspace.js';

const parse = (raw: Raw) => ({ nums: (raw.nums ?? '').split(',').map((s) => Number(s.trim())), target: Number(raw.target) });

function bruteTrace(raw: Raw): SimResult {
  const { nums, target } = parse(raw);
  if (nums.some(Number.isNaN) || Number.isNaN(target)) return { kind: 'refused', message: 'nums must be numbers separated by commas, and target a number.' };
  const steps: SimStep[] = [];
  const viz = (marks: Record<string, number>, highlight: number[]): Viz => ({ kind: 'array', values: nums, marks, highlight, range: null, best: null, settled: [] });
  for (let i = 0; i < nums.length; i++) {
    steps.push({ line: 2, explain: `Fix i = ${String(i)} (value ${String(nums[i])}).`, vars: [['i', String(i)], ['j', '-'], ['sum', '-']], picture: viz({ i }, [i]) });
    for (let j = i + 1; j < nums.length; j++) {
      const sum = (nums[i] ?? 0) + (nums[j] ?? 0);
      steps.push({ line: 4, explain: `nums[${String(i)}] + nums[${String(j)}] = ${String(sum)}; ${sum === target ? 'that is the target.' : `not ${String(target)}, keep going.`}`, vars: [['i', String(i)], ['j', String(j)], ['sum', String(sum)]], picture: viz({ i, j }, [i, j]) });
      if (sum === target) {
        steps.push({ line: 5, explain: `Return [${String(i)}, ${String(j)}].`, vars: [['i', String(i)], ['j', String(j)], ['sum', String(sum)]], picture: viz({ i, j }, [i, j]) });
        return { kind: 'steps', steps, truncated: false };
      }
    }
  }
  steps.push({ line: 9, explain: 'No pair adds up to the target.', vars: [], picture: viz({}, []) });
  return { kind: 'steps', steps, truncated: false };
}

function oracle(raw: Raw): string {
  const { nums, target } = parse(raw);
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if ((nums[i] ?? 0) + (nums[j] ?? 0) === target) return `[${String(i)},${String(j)}]`;
  return '[]';
}

const LISTING = `function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`;

const NOTES = [
  { line: 2, what: 'Pick the first number of the pair.', why: 'Every pair has a smaller index.', how: 'i walks the array once.', choice: 'A hash map would avoid the inner loop.', when: 'Small inputs, or as a first correct answer.' },
  { line: 4, what: 'Test the pair.', why: 'This is the only place the target is compared.', how: 'Adds the two values.', choice: 'Sorting + two pointers loses the original indices.', when: 'Always, in the brute force.' },
];

const SAMPLES: Raw[] = [
  { nums: '2, 7, 11, 15', target: '9' },
  { nums: '3, 2, 4', target: '6' },
];

const STARTER = `function twoSum(nums, target) {\n  // return the two indices\n  return [];\n}\n`;

function runJs(files: ReadonlyArray<SourceFile>, raw: Raw): { got: string; console: ConsoleLine[] } {
  const out: ConsoleLine[] = [];
  const log = (...a: unknown[]) => out.push({ kind: 'stdout', text: a.map(String).join(' ') });
  try {
    const fn = new Function('console', `${files[0]?.content ?? ''}\nreturn twoSum;`)({ log }) as (n: number[], t: number) => unknown;
    const { nums, target } = parse(raw);
    return { got: JSON.stringify(fn(nums, target)), console: out };
  } catch (e) {
    out.push({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    return { got: 'error', console: out };
  }
}

export function DemoPage({ initialSummary = null }: { initialSummary?: RunSummary | null }) {
  const bp = useBreakpoint();
  const [tab, setTab] = useState('problem');
  const [files, setFiles] = useState<SourceFile[]>([{ name: 'solution.js', content: STARTER }]);
  const [raw, setRaw] = useState<Raw>(SAMPLES[0] ?? {});
  const [panelOpen, setPanelOpen] = useState(bp !== 'phone' && true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [panelTab, setPanelTab] = useState('case');
  const [summary, setSummary] = useState<RunSummary | null>(initialSummary);
  const [samples, setSamples] = useState<SampleResult[]>(SAMPLES.map((s, i) => ({ name: `Sample ${String(i + 1)}`, input: `nums = [${s.nums ?? ''}], target = ${s.target ?? ''}`, expected: oracle(s), got: null, pass: null })));
  const [hidden, setHidden] = useState<HiddenResult | null>(null);
  const [consoleLines, setConsole] = useState<ConsoleLine[]>([]);
  const [sim, setSim] = useState<SimResult | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [star, setStar] = useState(false);
  const [done, setDone] = useState(false);
  const [step, setStep] = useState('understand');
  const [finished, setFinished] = useState<Set<string>>(new Set());
  const { busy, start } = useExclusive();
  const subs = useSubmissions('dsa', 'two-sum-demo');
  const note = useProblemNote('dsa', 'two-sum-demo');
  const attempted = summary !== null;

  const finish = (...ids: string[]) => setFinished((s) => new Set([...s, ...ids]));

  const run = useCallback(
    () =>
      void start('run', async () => {
        await new Promise((r) => setTimeout(r, 300));
        const results = SAMPLES.map((s, i) => {
          const r = runJs(files, s);
          return { name: `Sample ${String(i + 1)}`, input: `nums = [${s.nums ?? ''}], target = ${s.target ?? ''}`, expected: oracle(s), got: r.got, pass: r.got === oracle(s), console: r.console };
        });
        setSamples(results);
        setConsole(results.flatMap((r) => r.console));
        const passed = results.filter((r) => r.pass).length;
        setSummary({ verdict: passed === results.length ? 'accepted' : 'wrong', passed, total: results.length, time: 4 });
        setPanelTab('sample');
        setPanelOpen(true);
        finish('understand', 'plan', 'code', 'run');
        setStep('submit');
      }),
    [files, start],
  );
  const submit = useCallback(
    () =>
      void start('submit', async () => {
        await new Promise((r) => setTimeout(r, 400));
        const all = [...SAMPLES, { nums: '1, 5, 9, 4', target: '13' }, { nums: '0, 0', target: '0' }, { nums: '-3, 4, 3, 90', target: '0' }];
        const res = all.map((s) => ({ s, got: runJs(files, s).got, want: oracle(s) }));
        const fails = res.filter((r) => r.got !== r.want);
        const passed = res.length - fails.length;
        const first = fails[0];
        const hiddenRes = res.slice(SAMPLES.length);
        setHidden({ passed: hiddenRes.filter((r) => r.got === r.want).length, total: hiddenRes.length, ...(first === undefined ? {} : { smallestFailing: { input: `nums = [${first.s.nums ?? ''}], target = ${first.s.target ?? ''}`, expected: first.want, got: first.got } }) });
        const sum: RunSummary = { verdict: fails.length === 0 ? 'accepted' : 'wrong', passed, total: all.length, time: 9 };
        setSummary(sum);
        subs.add({ at: Date.now(), lang: 'javascript', verdict: sum.verdict, passed, total: all.length, code: files });
        setPanelTab('hidden');
        finish('understand', 'plan', 'code', 'run', 'submit');
        setStep('review');
      }),
    [files, start, subs],
  );
  const simulate = useCallback(
    () =>
      void start('simulate', async () => {
        await new Promise((r) => setTimeout(r, 200));
        setSim(bruteTrace(raw));
        setPanelTab('sim');
        setPanelOpen(true);
        finish('understand', 'plan', 'code', 'run');
      }),
    [raw, start],
  );

  const tabs = ['problem', 'solution', 'submissions', 'notes'];
  useProblemShortcuts({ run, submit, simulate, tab: (n) => setTab(tabs[n] ?? 'problem') });

  const problemSpec: ProblemTabSpec = useMemo(
    () => ({
      statement: (
        <>
          <p>
            Given an array of integers <code>nums</code> and an integer <code>target</code>, return the indices of the two numbers that add up to <code>target</code>.
          </p>
          <p>Each input has exactly one answer, and you may not use the same element twice. Return the answer in increasing index order.</p>
        </>
      ),
      meta: <>Arrays and hashing. Source: LeetCode 1</>,
      examples: [
        { input: [['nums', '[2, 7, 11, 15]'], ['target', '9']], output: '[0, 1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9.' },
        { input: [['nums', '[3, 2, 4]'], ['target', '6']], output: '[1, 2]' },
      ],
      constraints: ['2 ≤ nums.length ≤ 10⁴', '−10⁹ ≤ nums[i], target ≤ 10⁹', 'At most 20,000 recorded steps per run'],
      hints: ['Try every pair first. Is it correct? How many pairs are there?', 'For each number x, the partner you need is target − x.', 'A hash map from value to index finds that partner in one step.'],
      quiz: { inputs: [{ nums: '1, 5, 9, 4', target: '13' }, { nums: '0, 4, 3, 0', target: '0' }], answer: oracle, show: (r) => <>nums = [{r.nums}], target = {r.target}</> },
    }),
    [],
  );

  const solutionSpec: SolutionTabSpec = useMemo(
    () => ({
      approaches: [
        { key: 'brute', name: 'Brute force', listing: LISTING, notes: NOTES, complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops over n numbers test every pair once; only the two indices are stored.' }, simulate: bruteTrace },
      ],
      inputs: SAMPLES.map((s, i) => ({ name: `Example ${String(i + 1)}`, raw: s })),
    }),
    [],
  );

  const phone = bp === 'phone';
  const actions = <ProblemActions busy={busy} onRun={run} onSimulate={simulate} onSubmit={submit} language="javascript" />;
  const panelTabs = [
    { id: 'case', label: 'Test case', render: () => <TestCaseForm fields={[{ name: 'nums', label: 'nums', validate: (v) => (v.split(',').some((x) => Number.isNaN(Number(x.trim())) || x.trim() === '') ? 'Use numbers separated by commas, like 2, 7, 11.' : null) }, { name: 'target', label: 'target', validate: (v) => (v.trim() === '' || Number.isNaN(Number(v)) ? 'Use one number.' : null) }]} value={raw} onChange={setRaw} /> },
    { id: 'sample', label: 'Sample', render: () => <SampleResults samples={samples} /> },
    { id: 'hidden', label: 'Hidden results', render: () => <HiddenResults result={hidden} hiddenCount={3} /> },
    { id: 'console', label: 'Console', render: () => <ConsoleView lines={consoleLines} onClear={() => setConsole([])} /> },
    ...(sim === null ? [] : [{ id: 'sim', label: 'Simulation', render: () => <SimulationFrame heading="Your code on the test case" listing={files[0]?.content ?? ''} notes={[]} inputs={[{ name: 'Test case', raw }]} simulate={() => sim} /> }]),
  ];

  return (
    <ProblemLayout
      studio="dsa"
      fullscreen={fullscreen}
      onExitFullscreen={() => setFullscreen(false)}
      bar={
        <ProblemBar
          title="Two Sum"
          difficulty={{ tier: 1, label: 'Basic' }}
          back={{ label: 'Odyssey Sheet', href: '#/sheet' }}
          prev={{ title: 'Contains Duplicate', href: '#/dsa/problem-contains-duplicate' }}
          next={{ title: 'Valid Anagram', href: '#/dsa/problem-valid-anagram' }}
          star={{ on: star, toggle: () => setStar((s) => !s) }}
          done={{ on: done, toggle: () => setDone((d) => !d) }}
          actions={actions}
        />
      }
      steps={
        <StepIndicator
          steps={STEP_PRESETS.dsa}
          current={step}
          completed={finished}
          onSelect={(id) => {
            setStep(id);
            if (id === 'understand' || id === 'plan') setTab('problem');
            if (id === 'review') setTab('solution');
          }}
        />
      }
      left={
        <LeftTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'problem', label: 'Problem', render: () => <ProblemTab spec={problemSpec} hintsShown={note.note.hints} onRevealHint={note.revealHint} /> },
            { id: 'solution', label: 'Solution', render: () => <SolutionTab spec={solutionSpec} attempted={attempted} /> },
            { id: 'submissions', label: 'Submissions', render: () => <SubmissionsList list={subs.list} notice={subs.notice} saved={subs.saved} dropped={subs.dropped} onLoad={(s) => setFiles([...s.code])} /> },
            { id: 'notes', label: 'Notes & revision', render: () => <NotesPanel text={note.note.text} onText={note.setText} save={note.save} notice={note.notice} star={{ on: star, toggle: () => setStar((s) => !s) }} /> },
          ]}
        />
      }
      right={
        <Workbench
          sheet={phone}
          panelOpen={panelOpen}
          editor={
            <>
              <div className="pbench__corner">
                <FullscreenButton on={fullscreen} onToggle={() => setFullscreen((f) => !f)} />
              </div>
              <IdeWorkspace
                files={files}
                onFilesChange={setFiles}
                language="javascript"
                label="Your solution"
                onRun={run}
                actions={<IdeFooter files={files} activeFile="solution.js" language="javascript" canFormat onFormatted={setFiles} onReset={() => setFiles([{ name: 'solution.js', content: STARTER }])} draftSaved />}
              />
            </>
          }
          panel={<TestPanel tabs={panelTabs} tab={panelTab} onTab={setPanelTab} summary={summary} open={phone ? sheetOpen : panelOpen} onOpenChange={phone ? setSheetOpen : setPanelOpen} sheet={phone} />}
        />
      }
      phoneDock={<ProblemActions busy={busy} onRun={run} onSimulate={simulate} onSubmit={submit} language="javascript" compact />}
    />
  );
}
