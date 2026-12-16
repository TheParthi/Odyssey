import { describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID } from '../registry.js';
import type { AlgorithmDef } from '../types.js';
import { CompileError, compileCounted, instrumentForCount } from './count.js';
import { fit, inputSize, measureGrowth } from './growth.js';
import { judge, starterCode } from './judge.js';
import { LexError, tokenize } from './lexer.js';
import { traceLearner, watchNames } from './trace-learner.js';

const def = (id: string): AlgorithmDef<unknown, unknown> => {
  const d = ALGORITHM_BY_ID.get(id);
  if (d === undefined) throw new Error(`no problem ${id}`);
  return d as unknown as AlgorithmDef<unknown, unknown>;
};

describe('lexer', () => {
  it('reads templates with nested ${…}, regexes, divisions and comments', () => {
    const src = "const a = `x${ {b: 1}.b }y${`z${2}`}`; // c\nconst r = /[/]+/g; const d = a / 2 / 3; /* e */";
    const kinds = tokenize(src).map((t) => `${t.kind}:${t.text}`);
    expect(kinds).toContain('comment:// c');
    expect(kinds).toContain('comment:/* e */');
    expect(kinds).toContain('regex:/[/]+/g');
    expect(kinds.filter((k) => k === 'punct:/')).toHaveLength(2);
    expect(kinds.some((k) => k.startsWith('template:`x${'))).toBe(true);
  });
  it('refuses an unclosed string with its offset', () => {
    expect(() => tokenize("const s = 'abc")).toThrow(LexError);
  });
});

describe('step counting', () => {
  it('counts loop tests, for…of items and calls', () => {
    const c = compileCounted(`function solve({ nums }) {
  let s = 0;
  for (let i = 0; i < nums.length; i++) s += nums[i];
  for (const x of nums) s += x;
  let k = 0;
  while (k < 2) k++;
  const f = (x) => { return x; };
  return f(s);
}`);
    const r = c.run({ nums: [1, 2, 3] });
    // solve 1 + for tests 4 + for…of items 3 + while tests 3 + arrow call 1 = 12
    expect(r).toMatchObject({ ok: true, output: 12, steps: 12 });
  });
  it('rewrites for…in as counted keys and keeps a classic for with an empty test', () => {
    const code = instrumentForCount('function solve(o) { let n = 0; for (const k in o) n++; for (;;) { if (n > 4) break; n++; } return n; }');
    expect(code).toContain('of __keys(');
    expect(code).toContain('; __t();');
    expect(compileCounted(code.replace(/__t\(\)|__keys\(|__it\(/g, (m) => m)).run({ a: 1, b: 2 })).toMatchObject({ ok: true });
  });
  it('charges built-ins that walk their length, and restores the prototypes even after a throw', () => {
    const sort = Array.prototype.sort;
    const includes = String.prototype.includes;
    const c = compileCounted('function solve({ nums }) { nums.sort((a, b) => a - b); if (nums.includes(99)) throw new Error("x"); return nums; }');
    const r = c.run({ nums: [4, 3, 2, 1, 99, 5, 6, 7] });
    expect(r.ok).toBe(false);
    expect(r.steps).toBeGreaterThan(8 * 3);
    expect(Array.prototype.sort).toBe(sort);
    expect(String.prototype.includes).toBe(includes);
  });
  it('stops an endless loop, even one that swallows the stop', () => {
    const c = compileCounted('function solve() { while (true) { try { while (true) {} } catch (e) {} } }');
    expect(c.run({}, { steps: 10_000, ms: 1_000 })).toMatchObject({ ok: false, kind: 'limit', reason: 'steps' });
  });
  it('reports runaway recursion as an error, not a crash', () => {
    const c = compileCounted('function solve({ n }) { function f(k) { return f(k + 1); } return f(n); }');
    expect(c.run({ n: 1 }, { steps: 100_000_000, ms: 5_000 })).toMatchObject({ ok: false });
  });
  it('refuses code without solve, and code that does not parse, with a line when known', () => {
    expect(() => compileCounted('function answer() { return 1; }')).toThrow(/solve/);
    try {
      compileCounted('function solve() {\n  return "x;\n}');
      throw new Error('should not compile');
    } catch (e) {
      expect(e).toBeInstanceOf(CompileError);
      expect((e as CompileError).line).toBe(2);
    }
  });
});

describe('judge', () => {
  it('passes the reference solution on every example and hidden test', () => {
    const d = def('two-sum');
    const r = judge(d, d.listing);
    expect(r).toMatchObject({ kind: 'judged', failure: null });
    if (r.kind === 'judged') expect(r.passed).toBe(r.total);
  });
  it('shrinks a wrong answer to a smaller failing input and shows expected beside got', () => {
    const d = def('kadane');
    // Wrong: ignores the first number.
    const wrong = 'function solve({ nums }) { let best = -Infinity, cur = 0; for (let i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); } return best; }';
    const r = judge(d, wrong);
    expect(r.kind).toBe('judged');
    if (r.kind !== 'judged' || r.failure === null) throw new Error('expected a failure');
    const { first, shrunk } = r.failure;
    expect(shrunk.status).not.toBe('pass');
    expect(shrunk.expected).not.toBe(shrunk.got);
    const size = (x: Readonly<Record<string, string>>): number => Object.values(x).join('').length;
    expect(size(shrunk.raw)).toBeLessThanOrEqual(size(first.raw));
    expect(d.parse(shrunk.raw).ok).toBe(true);
  });
  it('reports a too-slow or endless solution as over budget', () => {
    const d = def('two-sum');
    const r = judge(d, 'function solve() { for (;;) {} }', { budget: { steps: 50_000, ms: 500 } });
    if (r.kind !== 'judged' || r.failure === null) throw new Error('expected a failure');
    expect(r.failure.first.status).toBe('limit');
    expect(r.failure.first.message).toMatch(/Stopped after/);
  });
  it('gives starter code with the reference signature', () => {
    expect(starterCode(def('two-sum'))).toMatch(/^function solve\(\{ nums, target \}\) \{/);
  });
});

describe('growth', () => {
  it('measures sizes from arrays, strings, grids and lone numbers', () => {
    expect(inputSize({ nums: [1, 2, 3], k: 9 })).toBe(3);
    expect(inputSize({ grid: [[1, 2], [3, 4], [5, 6]] })).toBe(6);
    expect(inputSize({ s: 'abcd' })).toBe(4);
    expect(inputSize({ n: 12 })).toBe(12);
  });
  it('fits n, n² and exponential growth', () => {
    const pts = (f: (n: number) => number) => [2, 4, 6, 8, 10, 12].map((n) => ({ size: n, steps: f(n) }));
    expect(fit(pts((n) => 3 * n))?.label).toBe('about n');
    expect(fit(pts((n) => n * n))?.label).toBe('about n²');
    expect(fit(pts((n) => 2 ** n))?.shape).toBe('exponential');
  });
  it('tells the brute force from the optimal solution on the same inputs', () => {
    const d = def('two-sum');
    const brute = d.approaches?.find((a) => a.key === 'brute')?.listing ?? '';
    const g1 = measureGrowth(d, d.listing);
    const g2 = measureGrowth(d, brute);
    expect(g1.kind).toBe('measured');
    expect(g2.kind).toBe('measured');
    if (g1.kind === 'measured') expect(g1.verdict).toMatch(/like the optimal/);
    if (g2.kind === 'measured') expect(g2.verdict).toMatch(/like the brute force/);
  });
});

describe('tracing the learner’s code', () => {
  it('traces a one-statement-per-line solution and checks it against the oracle', () => {
    const d = def('average-of-all-elements-in-an-array');
    const src = '// my answer\nfunction solve({ nums }) {\n\n  let sum = 0;\n  for (const x of nums) {\n    sum += x; // add\n  }\n  return sum / nums.length;\n}\n';
    const r = traceLearner(d, src, { nums: '1, 2, 3, 6' });
    if (!r.ok || !('trace' in r)) throw new Error(JSON.stringify(r));
    expect(r.agrees).toBe(true);
    expect(r.listing.split('\n')[0]).toBe('function solve({ nums }) {');
    expect(r.trace.steps.length).toBeGreaterThan(4);
    expect(r.trace.steps.every((s) => s.line >= 1 && s.line <= r.listing.split('\n').length)).toBe(true);
  });
  it('refuses, with the line, code it cannot trace line by line', () => {
    const d = def('average-of-all-elements-in-an-array');
    const r = traceLearner(d, 'function solve({ nums }) {\n  let s = 0; for (const x of nums) s += x;\n  return s / nums.length;\n}', { nums: '1, 2' });
    expect(r).toMatchObject({ ok: false, line: 2 });
  });
  it('finds parameters and declared names to watch', () => {
    expect(watchNames('function solve({ nums, k }) { let best = 0; const [a, b] = [1, 2]; for (let i = 0; i < k; i++) {} return best; }')).toEqual(['nums', 'k', 'best', 'a', 'b', 'i']);
  });
});
