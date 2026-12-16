import { describe, expect, it } from 'vitest';
import {
  describeGrowth,
  extractClasses,
  fitGrowth,
  instrumentCount,
  instrumentTrace,
  observeGraph,
  parseLearner,
  runCounted,
  runTraced,
  showText,
  topLevelFunctions,
} from './index.js';

describe('parse', () => {
  it('reports a syntax error with its line and column, without acorn’s suffix', () => {
    const r = parseLearner('function solve(a) {\n  return a +;\n}');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.line).toBe(2);
      expect(r.column).toBeGreaterThan(1);
      expect(r.message).not.toMatch(/\(\d+:\d+\)$/);
    }
  });
});

describe('counting', () => {
  it('counts one step per loop iteration and one per call', () => {
    const src = 'function solve(n) { let s = 0; for (let i = 0; i < n; i++) s += i; return s; }';
    const r = runCounted(src, 'solve', [10]);
    expect(r).toEqual({ kind: 'ok', value: 45, steps: 11 }); // 1 call + 10 iterations
  });

  it('counts recursive calls, arrows with expression bodies and while loops', () => {
    const fib = 'function solve(n) { return n < 2 ? n : solve(n - 1) + solve(n - 2); }';
    const r = runCounted(fib, 'solve', [10]);
    expect(r.kind === 'ok' && r.value).toBe(55);
    expect(r.kind === 'ok' && r.steps).toBe(177); // calls of naive fib(10)
    const arrow = 'const sq = x => x * x; function solve(a) { let i = 0, t = 0; while (i < a.length) t += sq(a[i++]); return t; }';
    expect(runCounted(arrow, 'solve', [[1, 2, 3]])).toEqual({ kind: 'ok', value: 14, steps: 1 + 3 + 3 });
  });

  it('is deterministic and grows as the code does: n vs n² counts separate', () => {
    const lin = 'function solve(n) { let c = 0; for (let i = 0; i < n; i++) c++; return c; }';
    const quad = 'function solve(n) { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c; }';
    const pts = (src: string) => [8, 16, 32, 64, 128].map((n) => {
      const r = runCounted(src, 'solve', [n]);
      return { n, steps: r.kind === 'ok' ? r.steps : -1 };
    });
    expect(pts(lin)).toEqual(pts(lin));
    const a = fitGrowth(pts(lin));
    const b = fitGrowth(pts(quad));
    expect(a?.exponent).toBeGreaterThan(0.9);
    expect(a?.exponent).toBeLessThan(1.1);
    expect(b?.exponent).toBeGreaterThan(1.9);
    expect(b?.exponent).toBeLessThan(2.1);
    expect(b === null ? '' : describeGrowth(b)).toContain('close to quadratic');
  });

  it('stops an infinite loop at the budget with a stated reason', () => {
    const r = runCounted('function solve() { while (true) {} }', 'solve', [], 1000);
    expect(r.kind).toBe('budget');
    expect(r.kind === 'budget' && r.message).toContain('1000');
  });

  it('refuses code that uses the reserved hook names', () => {
    const r = instrumentCount('function solve() { __ody_count = 0; }');
    expect(r.ok).toBe(false);
  });

  it('keeps line numbers: instrumentation adds no line breaks', () => {
    const src = 'function solve(a) {\n  for (const x of a)\n    if (x) return x;\n  return 0;\n}';
    for (const inst of [instrumentCount(src), instrumentTrace(src)]) {
      expect(inst.ok && inst.code.split('\n').length).toBe(src.split('\n').length);
    }
  });
});

describe('tracing the learner’s own code', () => {
  it('records the line and the variables in scope before each statement', () => {
    const src = ['function solve(a) {', '  let best = a[0];', '  for (let i = 1; i < a.length; i++) {', '    if (a[i] > best) best = a[i];', '  }', '  return best;', '}'].join('\n');
    const r = runTraced(src, 'solve', [[3, 9, 4]]);
    expect(r.kind).toBe('ok');
    if (r.kind !== 'ok') return;
    expect(r.value).toBe(9);
    const lines = r.steps.map((s) => s.line);
    expect(lines.slice(0, 3)).toEqual([2, 3, 4]);
    // `best` is in its temporal dead zone at line 2, so it is not shown there (and not faked).
    expect(r.steps[0]?.vars.map(([n]) => n)).toEqual(['a']);
    // At the last step (return) best is 9.
    const last = r.steps.at(-1);
    expect(last?.line).toBe(6);
    expect(last?.vars.find(([n]) => n === 'best')?.[1]).toEqual({ kind: 'primitive', text: '9' });
  });

  it('freezes each snapshot: a later mutation does not rewrite an earlier step', () => {
    const src = 'function solve(a) { a.push(1); a.push(2); return a.length; }';
    const r = runTraced(src, 'solve', [[]]);
    expect(r.kind === 'ok' && r.steps.map((s) => showText(s.vars[0]?.[1] ?? { kind: 'primitive', text: '' }))).toEqual(['[]', '[1]', '[1, 2]']);
  });

  it('shows `this` inside class methods, and wraps single-statement bodies', () => {
    const src = 'class C { constructor() { this.n = 0; } add() { if (this.n < 5) this.n++; else this.n = 0; } }\nfunction solve() { const c = new C(); c.add(); return c.n; }';
    const r = runTraced(src, 'solve', []);
    expect(r.kind === 'ok' && r.value).toBe(1);
    expect(r.kind === 'ok' && r.steps.some((s) => s.vars.some(([n, v]) => n === 'this' && showText(v) === 'C {n: 0}'))).toBe(true);
  });

  it('keeps labelled loops working', () => {
    const src = 'function solve(n) { let c = 0; outer: for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { if (j > i) continue outer; c++; } } return c; }';
    expect(runTraced(src, 'solve', [4])).toMatchObject({ kind: 'ok', value: 10 });
    expect(runCounted(src, 'solve', [4])).toMatchObject({ kind: 'ok', value: 10 });
  });

  it('stops recording at the trace budget and says so', () => {
    const r = runTraced('function solve() { let i = 0; while (i < 1e6) i++; return i; }', 'solve', [], 100);
    expect(r.kind).toBe('budget');
    expect(r.kind === 'budget' && r.steps.length).toBe(100);
  });
});

describe('reading classes', () => {
  const src = [
    'class Engine { start() { return true; } }',
    'class Car extends Vehicle {',
    '  #speed = 0;',
    '  constructor(name) { super(); this.name = name; this.engine = new Engine(); this.wheels = []; }',
    '  go() { this.#speed = 10; return this.engine.start(); }',
    '  label() { return this.name; }',
    '}',
    'const Garage = class { constructor() { this.cars = [new Car("a")]; } };',
    'function simulate(script) { return []; }',
  ].join('\n');

  it('extracts names, parents, methods, fields and what each method touches', () => {
    const r = extractClasses(src);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.classes.map((c) => c.name)).toEqual(['Engine', 'Car', 'Garage']);
    const car = r.classes[1];
    expect(car?.parent).toBe('Vehicle');
    expect(car?.fields.map((f) => f.name).sort()).toEqual(['#speed', 'engine', 'name', 'wheels']);
    expect(car?.fields.find((f) => f.name === 'engine')?.newOf).toBe('Engine');
    expect(car?.methods.find((m) => m.name === 'go')?.fieldsUsed).toEqual(['#speed', 'engine']);
    expect(car?.creates).toEqual(['Engine']);
    expect(r.classes[2]?.creates).toEqual(['Car']);
    expect(topLevelFunctions(src)).toEqual(['simulate']);
    expect(car?.methods.find((m) => m.kind === 'constructor')?.params).toEqual(['name']);
  });

  it('marks a method whose whole body is one throw, and reads parameter shapes', () => {
    const r = extractClasses('class Shape { area() { throw new Error("abstract"); } move(dx = 0, { y }, ...rest) { return dx; } }');
    const ms = r.ok ? r.classes[0]?.methods : [];
    expect(ms?.map((m) => [m.name, m.throwsOnly, m.params])).toEqual([
      ['area', true, []],
      ['move', false, ['dx', '{…}', '...rest']],
    ]);
  });

  it('observes which instance held which after a real run', () => {
    class Engine {}
    class Car {
      engine = new Engine();
    }
    class Garage {
      cars = [new Car(), new Car()];
      spare = new Engine();
    }
    const g = observeGraph([new Garage()], new Set(['Engine', 'Car', 'Garage']));
    expect(g.complete).toBe(true);
    const edges = g.edges.map((e) => `${e.from}.${e.field}->${e.to}${e.many ? '*' : ''}`).sort();
    expect(edges).toEqual(['Car.engine->Engine', 'Garage.cars->Car*', 'Garage.spare->Engine']);
  });
});
