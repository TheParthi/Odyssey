import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { asBlock, mapSystem, type Block } from './systemMap.js';

const c = (name: string, availability: number): Block => ({ kind: 'component', name, availability });
/** The sample of sd-001: load balancer, two redundant app servers, database. */
const CHECKOUT: Block = { kind: 'series', name: 'checkout', parts: [c('load balancer', 0.9999), { kind: 'parallel', name: 'app tier', parts: [c('app-1', 0.99), c('app-2', 0.99)] }, c('database', 0.999)] };

/** The reference solution's shape: a helper that recurses through a callback and returns a named result. */
const REFERENCE = `function availabilityOf(block, rec) {
  if (block.kind === 'component') {
    return block.availability;
  }
  const parts = block.parts.map((p) => availabilityOf(p, rec));
  const result = block.kind === 'series'
    ? parts.reduce((up, a) => up * a, 1)
    : 1 - parts.reduce((down, a) => down * (1 - a), 1);
  return result;
}
function solve(system, rec) {
  const availability = availabilityOf(system, rec);
  return availability;
}`;

/** A learner's shape: solve calls itself, and a group's answer is an expression, never a variable. */
const LEARNER = `function solve(b) {
  if (b.kind === 'component') return b.availability;
  const vals = b.parts.map(solve);
  if (b.kind === 'series') return vals.reduce((x, y) => x * y, 1);
  return 1 - vals.reduce((x, y) => x * (1 - y), 1);
}`;

/** No recursion over the drawing: one loop with its own stack. */
const LOOP = `function solve(b) {
  const order = [];
  const todo = [b];
  while (todo.length > 0) {
    const n = todo.pop();
    order.push(n);
    if (n.kind !== 'component') for (const p of n.parts) todo.push(p);
  }
  const got = new Map();
  for (let i = order.length - 1; i >= 0; i--) {
    const n = order[i];
    if (n.kind === 'component') got.set(n, n.availability);
    else if (n.kind === 'series') got.set(n, n.parts.reduce((x, p) => x * got.get(p), 1));
    else got.set(n, 1 - n.parts.reduce((x, p) => x * (1 - got.get(p)), 1));
  }
  return got.get(b);
}`;

/** A run that started: a source that does not compile is a mistake in the test itself. */
function traced(source: string, input: unknown) {
  const run = runTraced(source, 'solve', [structuredClone(input)]);
  if (run.kind === 'compile-error') throw new Error(`the test's source does not compile: ${run.message}`);
  return run;
}
function mapped(source: string, input: unknown) {
  const run = traced(source, input);
  const map = mapSystem(input, source, run.steps, { finished: run.kind === 'ok', answer: run.kind === 'ok' ? run.value : undefined, stopped: run.kind === 'error' });
  return { run, map };
}
/** The order in which blocks first became the one the code is on, by name. */
const visits = (m: NonNullable<ReturnType<typeof mapped>['map']>) => {
  const name = new Map(m.nodes.map((n) => [n.id, n.block.name]));
  const out: string[] = [];
  for (const s of m.steps) for (const id of s.entered) out.push(name.get(id)!);
  return out;
};
const valuesAtEnd = (m: NonNullable<ReturnType<typeof mapped>['map']>) => {
  const name = new Map(m.nodes.map((n) => [n.id, n.block.name]));
  return Object.fromEntries([...m.steps.at(-1)!.values].map(([id, v]) => [name.get(id)!, v === null ? null : Number(v)]));
};

describe('reading a run as a walk over a block diagram', () => {
  it('follows the reference shape block by block, in the order the code reached them', () => {
    const { run, map } = mapped(REFERENCE, CHECKOUT);
    expect(run.kind).toBe('ok');
    expect(map).not.toBeNull();
    if (map === null) return;
    expect(map.steps).toHaveLength(run.steps.length);
    expect(visits(map)).toEqual(['checkout', 'load balancer', 'app tier', 'app-1', 'app-2', 'database']);
    // Every block is entered exactly once.
    expect(map.steps.flatMap((s) => s.entered).sort()).toEqual(map.nodes.map((n) => n.id).sort());
    const id = (name: string) => map.nodes.find((n) => n.block.name === name)!.id;
    // While the code is on app-1, the two groups around it are waiting, outermost first.
    const onApp1 = map.steps.find((s) => s.active === id('app-1'))!;
    expect(onApp1.waiting).toEqual([id('checkout'), id('app tier')]);
    expect(onApp1.values.has(id('app-1'))).toBe(false);
    expect(Number(onApp1.values.get(id('load balancer')))).toBe(0.9999);
  });

  it('shows a number on a block only from the step after its call came back', () => {
    const { map } = mapped(REFERENCE, CHECKOUT);
    if (map === null) throw new Error('not mapped');
    const tier = map.nodes.find((n) => n.block.name === 'app tier')!.id;
    const first = map.steps.findIndex((s) => s.values.has(tier));
    expect(first).toBeGreaterThan(0);
    expect(map.steps[first]!.returned).toContain(tier);
    expect(map.steps[first - 1]!.active).toBe(tier);
    expect(Number(map.steps[first]!.values.get(tier))).toBeCloseTo(0.9999, 12);
    // Once shown it stays, and it never changes.
    for (const s of map.steps.slice(first)) expect(s.values.get(tier)).toBe(map.steps[first]!.values.get(tier));
  });

  it('ends a finished run with every call back and the run’s own answer on the whole system', () => {
    const { run, map } = mapped(REFERENCE, CHECKOUT);
    if (map === null || run.kind !== 'ok') throw new Error('not mapped');
    const end = map.steps.at(-1)!;
    expect(end.active).toBeNull();
    expect(end.failed).toBeNull();
    expect(valuesAtEnd(map)).toEqual({ checkout: run.value, 'load balancer': 0.9999, 'app tier': 0.9999, 'app-1': 0.99, 'app-2': 0.99, database: 0.999 });
  });

  it('reads a learner’s solve(b) that calls itself, taking a group’s number from the list its caller holds', () => {
    const { run, map } = mapped(LEARNER, CHECKOUT);
    if (map === null || run.kind !== 'ok') throw new Error('not mapped');
    expect(visits(map)).toEqual(['checkout', 'load balancer', 'app tier', 'app-1', 'app-2', 'database']);
    // "app tier" returns an expression, so its number comes from `vals` in the call on checkout,
    // which is trusted because the load balancer and the database sit in their places in it.
    expect(valuesAtEnd(map)).toEqual({ checkout: run.value, 'load balancer': 0.9999, 'app tier': 0.9999, 'app-1': 0.99, 'app-2': 0.99, database: 0.999 });
  });

  it('never works a number out for the code: what the run does not show stays unknown', () => {
    const hidden = LEARNER.replace('return b.availability;', 'return 1 * b.availability;');
    const { run, map } = mapped(hidden, CHECKOUT);
    if (map === null || run.kind !== 'ok') throw new Error('not mapped');
    // The blocks are still followed, but no return can be read and no list can be checked.
    expect(visits(map)).toHaveLength(6);
    expect(valuesAtEnd(map)).toEqual({ checkout: run.value, 'load balancer': null, 'app tier': null, 'app-1': null, 'app-2': null, database: null });
  });

  it('shows the code’s own number even when it is the wrong one', () => {
    const wrong = LEARNER.replace("if (b.kind === 'series') return vals.reduce((x, y) => x * y, 1);", "if (b.kind === 'series') return vals.reduce((x, y) => x + y, 0);");
    const { run, map } = mapped(wrong, CHECKOUT);
    if (map === null || run.kind !== 'ok') throw new Error('not mapped');
    expect(valuesAtEnd(map)['checkout']).toBe(run.value);
    expect(run.value).toBeCloseTo(0.9999 + 0.9999 + 0.999, 12);
  });

  it('tells two parts that are alike in every way apart by the order they were called in', () => {
    const twins: Block = { kind: 'parallel', name: 'pair', parts: [c('copy', 0.9), c('copy', 0.9)] };
    const { map } = mapped(REFERENCE, twins);
    if (map === null) throw new Error('not mapped');
    expect(map.steps.flatMap((s) => s.entered)).toEqual(['r', 'r.0', 'r.1']);
    const end = map.steps.at(-1)!;
    expect([Number(end.values.get('r.0')), Number(end.values.get('r.1'))]).toEqual([0.9, 0.9]);
    expect(Number(end.values.get('r'))).toBeCloseTo(0.99, 12);
  });

  it('takes a single component as a system of one block', () => {
    const { map } = mapped(REFERENCE, c('only', 0.95));
    if (map === null) throw new Error('not mapped');
    expect(map.nodes).toHaveLength(1);
    expect(valuesAtEnd(map)).toEqual({ only: 0.95 });
  });

  it('marks the block the code was on when it stopped, and keeps what came back before', () => {
    const strict = REFERENCE.replace("    return block.availability;", "    if (!(block.availability >= 0 && block.availability <= 1)) throw new Error(block.name + ': availability must be between 0 and 1');\n    return block.availability;");
    const bad: Block = { kind: 'series', name: 's', parts: [c('fine', 0.99), c('db', 99.9)] };
    const { run, map } = mapped(strict, bad);
    expect(run.kind).toBe('error');
    if (map === null) throw new Error('not mapped');
    const end = map.steps.at(-1)!;
    expect(end.failed).toBe('r.1');
    expect(end.active).toBe('r.1');
    expect([...end.values]).toEqual([['r.0', '0.99']]);
  });
});

describe('falling back to the call-stack picture', () => {
  it('does not map code that loops with its own stack instead of calling once for each block', () => {
    const { run, map } = mapped(LOOP, CHECKOUT);
    expect(run.kind).toBe('ok');
    expect(map).toBeNull();
  });

  it('does not map code that asks about the same block twice', () => {
    const twice = LEARNER.replace('const vals = b.parts.map(solve);', 'const first = solve(b.parts[0]);\n  const vals = b.parts.map(solve);');
    const { run, map } = mapped(twice, CHECKOUT);
    expect(run.kind).toBe('ok');
    expect(map).toBeNull();
  });

  it('does not map an input that is not a block diagram', () => {
    const src = 'function solve(input) { return input.servers.length; }';
    expect(mapped(src, { servers: [{ id: 'a' }] }).map).toBeNull();
    expect(asBlock({ kind: 'series', name: 's', parts: [{ kind: 'component', name: 'x' }] })).toBeNull();
    expect(asBlock({ kind: 'ring', name: 's', parts: [] })).toBeNull();
    expect(asBlock(null)).toBeNull();
    expect(asBlock(CHECKOUT)).toEqual(CHECKOUT);
  });

  it('does not map a run with no steps', () => {
    expect(mapSystem(CHECKOUT, REFERENCE, [], { finished: false })).toBeNull();
  });
});
