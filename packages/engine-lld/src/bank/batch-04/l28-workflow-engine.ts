import { lldCredit, t, type LldProblem } from '../types.js';

export interface StepSpec {
  readonly id: string;
  readonly after: ReadonlyArray<string>;
  readonly retries: number;
  readonly runIf?: 'all-ok' | 'any-failed';
}

export type Outcome = 'ok' | 'fail';

export type FlowOp =
  | { readonly op: 'define'; readonly workflow: string; readonly steps: ReadonlyArray<StepSpec> }
  | { readonly op: 'start'; readonly run: string; readonly workflow: string; readonly outcomes: Readonly<Record<string, ReadonlyArray<Outcome>>> }
  | { readonly op: 'step'; readonly run: string }
  | { readonly op: 'status'; readonly run: string };

type StepState = 'pending' | 'ok' | 'failed' | 'skipped';
type Decision = { readonly kind: 'run' } | { readonly kind: 'wait' } | { readonly kind: 'skip'; readonly reason: string };

/** When a step may run, given its dependencies' states. */
interface RunCondition {
  decide(deps: ReadonlyArray<readonly [string, StepState]>): Decision;
}

class AllDepsOk implements RunCondition {
  decide(deps: ReadonlyArray<readonly [string, StepState]>): Decision {
    if (deps.some(([, s]) => s === 'pending')) return { kind: 'wait' };
    const bad = deps.find(([, s]) => s !== 'ok');
    return bad === undefined ? { kind: 'run' } : { kind: 'skip', reason: `${bad[0]} not ok` };
  }
}

/** A compensation step: runs only if something it follows failed. */
class AnyDepFailed implements RunCondition {
  decide(deps: ReadonlyArray<readonly [string, StepState]>): Decision {
    if (deps.some(([, s]) => s === 'pending')) return { kind: 'wait' };
    return deps.some(([, s]) => s === 'failed') ? { kind: 'run' } : { kind: 'skip', reason: 'nothing failed' };
  }
}

class StepDefinition {
  constructor(readonly id: string, readonly after: ReadonlyArray<string>, readonly retries: number, readonly condition: RunCondition) {}
  dependsOn(other: string): boolean {
    return this.after.includes(other);
  }
}

class WorkflowDefinition {
  readonly levels: string[][] = [];
  constructor(readonly name: string, readonly steps: ReadonlyArray<StepDefinition>) {
    const ids = new Set<string>();
    for (const s of steps) {
      if (ids.has(s.id)) throw new Error(`Duplicate step ${s.id}`);
      ids.add(s.id);
    }
    for (const s of steps) for (const d of s.after) if (!ids.has(d)) throw new Error(`Step ${s.id} depends on unknown step ${d}`);
    // Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.
    const placed = new Set<string>();
    while (placed.size < steps.length) {
      const level = steps.filter((s) => !placed.has(s.id) && s.after.every((d) => placed.has(d))).map((s) => s.id);
      if (level.length === 0) throw new Error(`Cycle in ${name} among ${steps.filter((s) => !placed.has(s.id)).map((s) => s.id).join(', ')}`);
      for (const id of level) placed.add(id);
      this.levels.push(level);
    }
  }
  describe(): string {
    return `${this.name}: ${this.levels.map((l) => l.join(', ')).join(' → ')}`;
  }
}

/** Runs one attempt of a step. */
interface StepExecutor {
  execute(stepId: string): Outcome;
}

class ScriptedExecutor implements StepExecutor {
  private readonly queues = new Map<string, Outcome[]>();
  constructor(outcomes: Readonly<Record<string, ReadonlyArray<Outcome>>>) {
    for (const [k, v] of Object.entries(outcomes)) this.queues.set(k, [...v]);
  }
  execute(stepId: string): Outcome {
    return this.queues.get(stepId)?.shift() ?? 'ok';
  }
}

class WorkflowRun {
  private readonly states = new Map<string, StepState>();
  private readonly failures = new Map<string, number>();
  private round = 0;
  constructor(readonly id: string, readonly def: WorkflowDefinition, private readonly executor: StepExecutor) {
    for (const s of def.steps) {
      this.states.set(s.id, 'pending');
      this.failures.set(s.id, 0);
    }
  }

  private state(id: string): StepState {
    return this.states.get(id) ?? 'pending';
  }
  private decide(s: StepDefinition): Decision {
    return s.condition.decide(s.after.map((d) => [d, this.state(d)] as const));
  }
  finished(): boolean {
    return [...this.states.values()].every((s) => s !== 'pending');
  }
  result(): string {
    if (!this.finished()) return 'running';
    const failed = this.def.steps.filter((s) => this.state(s.id) === 'failed').map((s) => s.id);
    return failed.length === 0 ? 'succeeded' : `failed (${failed.join(', ')})`;
  }

  /** One round: every step that is ready now runs once; then skips cascade until nothing changes. */
  advance(): string {
    this.round += 1;
    const ready = this.def.steps.filter((s) => this.state(s.id) === 'pending' && this.decide(s).kind === 'run');
    const ran = ready.map((s) => {
      if (this.executor.execute(s.id) === 'ok') {
        this.states.set(s.id, 'ok');
        return `${s.id} ok`;
      }
      const n = (this.failures.get(s.id) ?? 0) + 1;
      this.failures.set(s.id, n);
      if (n <= s.retries) return `${s.id} failed, retrying (${String(n)} of ${String(s.retries)})`;
      this.states.set(s.id, 'failed');
      return `${s.id} failed`;
    });
    const skipped: string[] = [];
    for (let changed = true; changed; ) {
      changed = false;
      for (const s of this.def.steps) {
        if (this.state(s.id) !== 'pending') continue;
        const d = this.decide(s);
        if (d.kind === 'skip') {
          this.states.set(s.id, 'skipped');
          skipped.push(`${s.id} skipped (${d.reason})`);
          changed = true;
        }
      }
    }
    const body = [ran.join(', '), ...(skipped.length > 0 ? [skipped.join(', ')] : [])].join('; ');
    return `${this.id} round ${String(this.round)}: ${body}${this.finished() ? ` | ${this.id} ${this.result()}` : ''}`;
  }

  status(): string {
    return `${this.id} ${this.result().split(' ')[0] ?? ''} — ${this.def.steps.map((s) => `${s.id} ${this.state(s.id)}`).join(', ')}`;
  }
}

class WorkflowEngine {
  private readonly defs = new Map<string, WorkflowDefinition>();
  private readonly runs = new Map<string, WorkflowRun>();

  define(name: string, specs: ReadonlyArray<StepSpec>): string {
    const steps = specs.map((s) => {
      if (!Number.isInteger(s.retries) || s.retries < 0) throw new Error('Retries must be a whole number of at least 0');
      return new StepDefinition(s.id, s.after, s.retries, s.runIf === 'any-failed' ? new AnyDepFailed() : new AllDepsOk());
    });
    const def = new WorkflowDefinition(name, steps);
    this.defs.set(name, def);
    return def.describe();
  }

  start(runId: string, workflow: string, outcomes: Readonly<Record<string, ReadonlyArray<Outcome>>>): string {
    const def = this.defs.get(workflow);
    if (def === undefined) throw new Error(`Unknown workflow ${workflow}`);
    for (const k of Object.keys(outcomes)) if (!def.steps.some((s) => s.id === k)) throw new Error(`Unknown step ${k} in outcomes`);
    if (this.runs.has(runId)) return `refused: run ${runId} already exists`;
    this.runs.set(runId, new WorkflowRun(runId, def, new ScriptedExecutor(outcomes)));
    return `${runId} started (${workflow})`;
  }

  step(runId: string): string {
    const run = this.run(runId);
    if (run.finished()) return `refused: ${runId} already finished`;
    return run.advance();
  }

  status(runId: string): string {
    return this.run(runId).status();
  }

  private run(id: string): WorkflowRun {
    const r = this.runs.get(id);
    if (r === undefined) throw new Error(`Unknown run ${id}`);
    return r;
  }
}

function simulate(ops: ReadonlyArray<FlowOp>): string[] {
  const engine = new WorkflowEngine();
  return ops.map((o) => {
    switch (o.op) {
      case 'define':
        return engine.define(o.workflow, o.steps);
      case 'start':
        return engine.start(o.run, o.workflow, o.outcomes);
      case 'step':
        return engine.step(o.run);
      case 'status':
        return engine.status(o.run);
    }
  });
}

const source = { number: 28, title: 'Workflow Engine', level: 'Advanced', origin: 'owner-brief' } as const;
const s = (id: string, after: string[], retries = 0, runIf?: 'any-failed'): StepSpec => (runIf === undefined ? { id, after, retries } : { id, after, retries, runIf });
const step = (run: string): FlowOp => ({ op: 'step', run });

export const l28: LldProblem<ReadonlyArray<FlowOp>, string[]> = {
  id: 'lld-28',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD workflow engine', url: 'https://www.techinterview.org/post/3233466769/lld-workflow-engine/' }]),
  statement:
    'Design a small workflow engine: a workflow is a DAG of steps, each running after the steps it depends on; definitions with cycles or unknown dependencies are rejected. A run advances in rounds — every ready step runs once per round — failed steps retry up to their limit, steps whose dependencies did not succeed are skipped, and compensation steps run only when something they follow failed.',
  functional: [
    'Define a workflow of steps with dependencies, retries and a run condition.',
    'Reject cycles and unknown dependencies; show the execution levels.',
    'Start runs with scripted step outcomes.',
    'Advance a run one round at a time; retry, fail, skip, compensate.',
    'Report a run’s status and final result.',
  ],
  nonFunctional: ['Deterministic: steps in a round are reported in definition order.', 'Run conditions and executors are pluggable.', 'A definition is validated once, before any run.'],
  clarifying: [
    { question: 'Are independent steps run in parallel?', assumption: 'Yes — every ready step runs in the same round.' },
    { question: 'Does a skipped dependency count as failure?', assumption: 'No: compensation runs only on a real failure.' },
    { question: 'Is a run that compensated a failure successful?', assumption: 'No; it is reported failed, naming the failed steps.' },
    { question: 'Where do step results come from?', assumption: 'An executor; here a scripted one (unscripted attempts succeed).' },
  ],
  entities: [
    { name: 'WorkflowEngine', responsibility: 'Facade: definitions and runs.' },
    { name: 'WorkflowDefinition', responsibility: 'Validated DAG and its execution levels.' },
    { name: 'StepDefinition', responsibility: 'Id, dependencies, retries, run condition.' },
    { name: 'WorkflowRun', responsibility: 'Per-step state, failures, rounds, result.' },
    { name: 'RunCondition', responsibility: 'Run, wait or skip given dependency states.' },
    { name: 'AllDepsOk', responsibility: 'Normal steps.' },
    { name: 'AnyDepFailed', responsibility: 'Compensation steps.' },
    { name: 'StepExecutor', responsibility: 'Performs one attempt.' },
    { name: 'ScriptedExecutor', responsibility: 'Returns scripted outcomes for tests.' },
  ],
  relationships: [
    { from: 'WorkflowEngine', to: 'WorkflowDefinition', kind: 'composition', multiplicity: '1 → 0..*', why: 'Registered workflows.' },
    { from: 'WorkflowEngine', to: 'WorkflowRun', kind: 'composition', multiplicity: '1 → 0..*', why: 'Runs by id.' },
    { from: 'WorkflowDefinition', to: 'StepDefinition', kind: 'composition', multiplicity: '1 → 1..*', why: 'The steps of the DAG.' },
    { from: 'StepDefinition', to: 'RunCondition', kind: 'association', multiplicity: '1 → 1', why: 'When the step may run.' },
    { from: 'WorkflowRun', to: 'WorkflowDefinition', kind: 'association', multiplicity: '0..* → 1', why: 'Many runs of one definition.' },
    { from: 'WorkflowRun', to: 'StepExecutor', kind: 'association', multiplicity: '1 → 1', why: 'Performs the attempts.' },
    { from: 'AllDepsOk', to: 'RunCondition', kind: 'realization', multiplicity: '', why: 'One run condition.' },
    { from: 'AnyDepFailed', to: 'RunCondition', kind: 'realization', multiplicity: '', why: 'One run condition.' },
    { from: 'ScriptedExecutor', to: 'StepExecutor', kind: 'realization', multiplicity: '', why: 'One way to run steps.' },
  ],
  model: {
    types: [
      t('eng', 'WorkflowEngine', 'class', ['define:workflows', 'start:workflows', 'step:workflows', 'status:workflows'], [['defs', 'def'], ['runs', 'run']]),
      t('def', 'WorkflowDefinition', 'class', ['describe:definition'], [['steps', 'sd']]),
      t('sd', 'StepDefinition', 'class', ['dependsOn:definition'], [['condition', 'cond']]),
      t('run', 'WorkflowRun', 'class', ['advance:execution', 'status:execution', 'finished:execution', 'result:execution'], [['def', 'def'], ['executor', 'exec']]),
      t('cond', 'RunCondition', 'interface', ['decide:conditions']),
      t('allok', 'AllDepsOk', 'class', ['decide:conditions'], [], ['cond']),
      t('anyf', 'AnyDepFailed', 'class', ['decide:conditions'], [], ['cond']),
      t('exec', 'StepExecutor', 'interface', ['execute:execution']),
      t('script', 'ScriptedExecutor', 'class', ['execute:execution'], [], ['exec']),
    ],
  },
  patterns: [
    { name: 'Strategy', where: 'RunCondition (all-ok / any-failed)', why: 'New conditions (always run, run on skip) are new classes, not new branches in the engine.' },
    { name: 'Separation of definition and execution', where: 'WorkflowDefinition vs WorkflowRun', why: 'One validated definition serves many independent runs.' },
    { name: 'Dependency injection', where: 'StepExecutor', why: 'Real executors call services; tests script outcomes.' },
  ],
  simulate,
  code: [
    { src: 'return bad === undefined ? { kind: \'run\' } : { kind: \'skip\', reason: `${bad[0]} not ok` };', what: 'Normal steps run only if every dependency succeeded.', why: 'No point indexing a file that failed to parse.', how: 'Pending dependencies mean wait.' },
    { src: "return deps.some(([, s]) => s === 'failed') ? { kind: 'run' } : { kind: 'skip', reason: 'nothing failed' };", what: 'Compensation runs only after a failure.', why: 'Refund only if shipping failed.', how: 'Skipped is not failed.' },
    { src: "// Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.", what: 'Validation and levels together.', why: 'A cycle shows up as a round where no step can be placed.', how: 'Levels are also the parallel stages.' },
    { src: 'const ready = this.def.steps.filter((s) => this.state(s.id) === \'pending\' && this.decide(s).kind === \'run\');', what: 'Ready set computed before anything runs.', why: 'A step finishing this round must not unlock its dependants in the same round.', how: 'That keeps rounds equal to levels in the happy path.' },
    { src: 'if (n <= s.retries) return `${s.id} failed, retrying (${String(n)} of ${String(s.retries)})`;', what: 'Retry keeps the step pending.', why: 'Transient failures are common.', how: 'It runs again next round.' },
    { src: 'for (let changed = true; changed; ) {', what: 'Skips cascade to a fixed point.', why: 'A skipped step makes its dependants skip too, in the same round.', how: 'Loop until nothing changes.' },
  ],
  sample: [{ op: 'define', workflow: 'W', steps: [s('a', []), s('b', ['a'])] }, { op: 'start', run: 'R1', workflow: 'W', outcomes: {} }, step('R1')],
  cases: [
    {
      name: 'levels, retry, parallel finish',
      kind: 'example',
      input: [{ op: 'define', workflow: 'W1', steps: [s('fetch', []), s('parse', ['fetch'], 1), s('index', ['parse']), s('notify', ['parse'])] }, { op: 'start', run: 'R1', workflow: 'W1', outcomes: { parse: ['fail', 'ok'] } }, step('R1'), step('R1'), { op: 'status', run: 'R1' }, step('R1'), step('R1')],
      expected: [
        'W1: fetch → parse → index, notify',
        'R1 started (W1)',
        'R1 round 1: fetch ok',
        'R1 round 2: parse failed, retrying (1 of 1)',
        'R1 running — fetch ok, parse pending, index pending, notify pending',
        'R1 round 3: parse ok',
        'R1 round 4: index ok, notify ok | R1 succeeded',
      ],
      why: 'parse may retry once; index and notify share a level and run in the same round.',
    },
    {
      name: 'compensation after a failure',
      kind: 'edge',
      input: [{ op: 'define', workflow: 'W2', steps: [s('charge', []), s('ship', ['charge']), s('refund', ['ship'], 0, 'any-failed'), s('email', ['ship'])] }, { op: 'start', run: 'R2', workflow: 'W2', outcomes: { ship: ['fail'] } }, step('R2'), step('R2'), step('R2')],
      expected: ['W2: charge → ship → refund, email', 'R2 started (W2)', 'R2 round 1: charge ok', 'R2 round 2: ship failed; email skipped (ship not ok)', 'R2 round 3: refund ok | R2 failed (ship)'],
      why: 'ship has no retries; email is skipped at once; refund runs because ship failed; the run still reports failure.',
    },
    {
      name: 'failure cascades, finished run, duplicate run',
      kind: 'failure',
      input: [{ op: 'define', workflow: 'W3', steps: [s('a', []), s('b', ['a'])] }, { op: 'start', run: 'R3', workflow: 'W3', outcomes: { a: ['fail'] } }, step('R3'), step('R3'), { op: 'start', run: 'R3', workflow: 'W3', outcomes: {} }, { op: 'status', run: 'R3' }],
      expected: ['W3: a → b', 'R3 started (W3)', 'R3 round 1: a failed; b skipped (a not ok) | R3 failed (a)', 'refused: R3 already finished', 'refused: run R3 already exists', 'R3 failed — a failed, b skipped'],
      why: 'The failure and the skip happen in one round, which finishes the run.',
    },
  ],
  invalid: [
    { name: 'cycle', input: [{ op: 'define', workflow: 'W', steps: [s('a', ['b']), s('b', ['a'])] }], error: 'Cycle in W', why: 'A cycle can never start.' },
    { name: 'unknown dependency', input: [{ op: 'define', workflow: 'W', steps: [s('a', ['zz'])] }], error: 'unknown step zz', why: 'Typo in the definition.' },
    { name: 'unknown workflow', input: [{ op: 'start', run: 'R1', workflow: 'nope', outcomes: {} }], error: 'Unknown workflow', why: 'Not defined.' },
  ],
  edgeCases: ['A compensation step when nothing failed (skipped, run succeeds).', 'A diamond: two branches joining one step.', 'A step with retries that fails every time.', 'A workflow with a single step.'],
  extensions: ['Persist run state after each round to resume after a crash.', 'Timeouts per step.', 'Fan-out over a list (map step).', 'Human approval steps that wait for an external signal.'],
  alternatives: [
    { name: 'Linear pipeline', tradeoff: 'Simpler; no parallel branches or joins.' },
    { name: 'Event-driven: each step completion triggers dependants immediately', tradeoff: 'Lower latency; harder to reason about and test than rounds.' },
  ],
  tradeoffs: [
    { decision: 'Execution model', chose: 'Rounds', gaveUp: 'Starting a dependant the instant its last dependency finishes.' },
    { decision: 'Result', chose: 'Compensated runs still fail', gaveUp: 'A softer “recovered” status.' },
  ],
  hints: [
    'How do you know a definition can ever finish?',
    'A step’s dependency failed. Which steps run, which are skipped, and when is that decided?',
    'Validate with Kahn’s algorithm; keep per-step states in a run; each round runs the ready set then cascades skips; a condition object decides run/wait/skip.',
  ],
  rubric: [
    { dimension: 'Validation', weak: 'None.', solid: 'Unknown deps.', strong: 'Cycles detected with a clear message; levels computed.' },
    { dimension: 'Execution', weak: 'Sequential list.', solid: 'Dependencies respected.', strong: 'Parallel ready set, retries, skip cascade.' },
    { dimension: 'Failure semantics', weak: 'Stop everything.', solid: 'Skip dependants.', strong: 'Compensation steps and honest final result.' },
    { dimension: 'Design', weak: 'One class.', solid: 'Definition/run split.', strong: 'Plus pluggable conditions and executors.' },
  ],
  requirementChanges: [
    { change: 'A cleanup step must run whatever happens.', impact: 'New condition.', response: 'An AlwaysRun condition: waits for dependencies, never skips.' },
    { change: 'Resume runs after a restart.', impact: 'State must survive.', response: 'Serialise WorkflowRun states and failure counts after each round; rebuild from storage.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'a → b → c; b has 2 retries and fails twice then succeeds. How many rounds to finish?', options: ['5', '3', '4'], answer: 0, why: 'a (1), b fails (2), b fails (3), b ok (4), c (5).' },
    { competency: 'applicative', prompt: 'Make “send receipt” run only after both payment and invoice succeed. Which condition and dependencies?', answer: 'Depends on both payment and invoice with the all-ok condition.', why: 'All-ok waits for both and skips if either fails.' },
  ],
};
