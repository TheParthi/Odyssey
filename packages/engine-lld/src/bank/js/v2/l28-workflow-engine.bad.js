// Planted bug: AlwaysRun never waits, so the cleanup step runs in the first round before the steps it follows have finished.
// Workflow Engine (lld-28), v2: requirement change "A cleanup step must run whatever happens."
// A new AlwaysRun condition: waits for its dependencies, never skips. Runs and definitions are untouched.

class AllDepsOk {
  decide(deps) {
    if (deps.some(([, s]) => s === 'pending')) return { kind: 'wait' };
    const bad = deps.find(([, s]) => s !== 'ok');
    return bad === undefined ? { kind: 'run' } : { kind: 'skip', reason: `${bad[0]} not ok` };
  }
}

/** A compensation step: runs only if something it follows failed. */
class AnyDepFailed {
  decide(deps) {
    if (deps.some(([, s]) => s === 'pending')) return { kind: 'wait' };
    return deps.some(([, s]) => s === 'failed') ? { kind: 'run' } : { kind: 'skip', reason: 'nothing failed' };
  }
}

/** A cleanup step: once everything it follows is finished, it runs, whatever the outcome. */
class AlwaysRun {
  decide(deps) {
    return { kind: 'run' };
  }
}

class StepDefinition {
  constructor(id, after, retries, condition) {
    this.id = id;
    this.after = after;
    this.retries = retries;
    this.condition = condition;
  }
  dependsOn(other) {
    return this.after.includes(other);
  }
}

class WorkflowDefinition {
  constructor(name, steps) {
    this.levels = [];
    this.name = name;
    this.steps = steps;
    const ids = new Set();
    for (const s of steps) {
      if (ids.has(s.id)) throw new Error(`Duplicate step ${s.id}`);
      ids.add(s.id);
    }
    for (const s of steps) for (const d of s.after) if (!ids.has(d)) throw new Error(`Step ${s.id} depends on unknown step ${d}`);
    // Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.
    const placed = new Set();
    while (placed.size < steps.length) {
      const level = steps.filter((s) => !placed.has(s.id) && s.after.every((d) => placed.has(d))).map((s) => s.id);
      if (level.length === 0) throw new Error(`Cycle in ${name} among ${steps.filter((s) => !placed.has(s.id)).map((s) => s.id).join(', ')}`);
      for (const id of level) placed.add(id);
      this.levels.push(level);
    }
  }
  describe() {
    return `${this.name}: ${this.levels.map((l) => l.join(', ')).join(' → ')}`;
  }
}

class ScriptedExecutor {
  constructor(outcomes) {
    this.queues = new Map();
    for (const [k, v] of Object.entries(outcomes)) this.queues.set(k, [...v]);
  }
  execute(stepId) {
    return this.queues.get(stepId)?.shift() ?? 'ok';
  }
}

class WorkflowRun {
  constructor(id, def, executor) {
    this.states = new Map();
    this.failures = new Map();
    this.round = 0;
    this.id = id;
    this.def = def;
    this.executor = executor;
    for (const s of def.steps) {
      this.states.set(s.id, 'pending');
      this.failures.set(s.id, 0);
    }
  }
  state(id) {
    return this.states.get(id) ?? 'pending';
  }
  decide(s) {
    return s.condition.decide(s.after.map((d) => [d, this.state(d)]));
  }
  finished() {
    return [...this.states.values()].every((s) => s !== 'pending');
  }
  result() {
    if (!this.finished()) return 'running';
    const failed = this.def.steps.filter((s) => this.state(s.id) === 'failed').map((s) => s.id);
    return failed.length === 0 ? 'succeeded' : `failed (${failed.join(', ')})`;
  }
  /** One round: every step that is ready now runs once; then skips cascade until nothing changes. */
  advance() {
    this.round += 1;
    const ready = this.def.steps.filter((s) => this.state(s.id) === 'pending' && this.decide(s).kind === 'run');
    const ran = ready.map((s) => {
      if (this.executor.execute(s.id) === 'ok') {
        this.states.set(s.id, 'ok');
        return `${s.id} ok`;
      }
      const n = (this.failures.get(s.id) ?? 0) + 1;
      this.failures.set(s.id, n);
      if (n <= s.retries) return `${s.id} failed, retrying (${n} of ${s.retries})`;
      this.states.set(s.id, 'failed');
      return `${s.id} failed`;
    });
    const skipped = [];
    for (let changed = true; changed;) {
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
    return `${this.id} round ${this.round}: ${body}${this.finished() ? ` | ${this.id} ${this.result()}` : ''}`;
  }
  status() {
    return `${this.id} ${this.result().split(' ')[0] ?? ''} — ${this.def.steps.map((s) => `${s.id} ${this.state(s.id)}`).join(', ')}`;
  }
}

class WorkflowEngine {
  constructor() {
    this.defs = new Map();
    this.runs = new Map();
  }
  define(name, specs) {
    const steps = specs.map((s) => {
      if (!Number.isInteger(s.retries) || s.retries < 0) throw new Error('Retries must be a whole number of at least 0');
      return new StepDefinition(s.id, s.after, s.retries, s.runIf === 'any-failed' ? new AnyDepFailed() : s.runIf === 'always' ? new AlwaysRun() : new AllDepsOk());
    });
    const def = new WorkflowDefinition(name, steps);
    this.defs.set(name, def);
    return def.describe();
  }
  start(runId, workflow, outcomes) {
    const def = this.defs.get(workflow);
    if (def === undefined) throw new Error(`Unknown workflow ${workflow}`);
    for (const k of Object.keys(outcomes)) if (!def.steps.some((s) => s.id === k)) throw new Error(`Unknown step ${k} in outcomes`);
    if (this.runs.has(runId)) return `refused: run ${runId} already exists`;
    this.runs.set(runId, new WorkflowRun(runId, def, new ScriptedExecutor(outcomes)));
    return `${runId} started (${workflow})`;
  }
  step(runId) {
    const run = this.run(runId);
    if (run.finished()) return `refused: ${runId} already finished`;
    return run.advance();
  }
  status(runId) {
    return this.run(runId).status();
  }
  run(id) {
    const r = this.runs.get(id);
    if (r === undefined) throw new Error(`Unknown run ${id}`);
    return r;
  }
}

function simulate(ops) {
  const engine = new WorkflowEngine();
  return ops.map((o) => {
    switch (o.op) {
      case 'define': return engine.define(o.workflow, o.steps);
      case 'start': return engine.start(o.run, o.workflow, o.outcomes);
      case 'step': return engine.step(o.run);
      case 'status': return engine.status(o.run);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
