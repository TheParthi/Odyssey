import { ALGORITHMS, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { traceLearnerAnyStyle } from '../../../../packages/engine-dsa/src/algo/judge/index.js';
import { deriveRun } from './model.js';
import { deriveStructure, type StructStep } from './structure.js';
import { callTrees, dryRuns, nestedNodes, parentsOf } from './subjects.js';

type Def = AlgorithmDef<never, never>;

function run(id: string) {
  const def = ALGORITHMS.find((a) => a.id === id) as unknown as Def;
  const t = traceLearnerAnyStyle(def as never, def.listing!, def.examples[0]!.raw, runTraced, { together: true });
  if (!t.ok) throw new Error(`${id} could not be traced`);
  return { source: t.listing, steps: t.trace.steps as unknown as StructStep[] };
}
const step = (line: number, vars: Array<readonly [string, string]>, more: Partial<StructStep> = {}): StructStep => ({ line, vars, viz: null, ...more });

describe('child lists', () => {
  it('are a tree when every node but one has one parent', () => {
    expect(parentsOf([['1', '2'], [], ['3'], []])).toEqual([-1, 0, 0, 2]);
  });
  it('are not a tree with two parents, two roots, or a ring', () => {
    expect(parentsOf([['2'], ['2'], []])).toBeNull();
    expect(parentsOf([['1'], [], []])).toBeNull();
    expect(parentsOf([[], ['2'], ['1']])).toBeNull();
  });
  it('are drawn as balls joined to their parents', () => {
    const { source, steps } = run('diameter-of-n-ary-tree');
    const { world } = deriveStructure(source, steps).frames.at(-1)!;
    const nodes = world.objs.filter((o) => o.key.startsWith('children:') && o.shape === 'ball');
    expect(nodes.length).toBeGreaterThan(2);
    expect(world.links.filter((l) => l.key.startsWith('children/'))).toHaveLength(nodes.length - 1);
  });
});

describe('nodes shown as text', () => {
  it('give each node the children it lists, and say nothing where the text was cut', () => {
    expect(nestedNodes('Node {val: 8, children: [Node {val: 4, children: [Node {val: 11, children: ...}]}, Node {val: 9, children: []}]}')).toEqual([
      { id: '8', kids: ['4', '9'] },
      { id: '4', kids: ['11'] },
      { id: '9', kids: [] },
    ]);
  });
});

describe('recursion', () => {
  it('that branches is a tree: every call but the first hangs from the one that made it', () => {
    const { steps } = run('n-queens');
    const end = callTrees(steps)!.filter((t) => t !== null).at(-1)!;
    expect(end.nodes.length).toBeGreaterThan(4);
    expect(end.nodes.filter((n) => n.parent === -1)).toHaveLength(1);
  });
  it('that never branches stays a pile', () => {
    const call = (n: number) => ({ fn: 'fact', args: [['n', String(n)]] as const });
    const at = (...ns: number[]) => step(1, [], { stack: { depth: ns.length, frames: ns.map(call) } });
    expect(callTrees([at(3), at(3, 2), at(3, 2, 1), at(3, 2), at(3)])).toBeNull();
  });
  it('tells two calls at the same depth apart', () => {
    const call = (n: number) => ({ fn: 'fib', args: [['n', String(n)]] as const });
    const at = (...ns: number[]) => step(1, [], { stack: { depth: ns.length, frames: ns.map(call) } });
    const end = callTrees([at(2), at(2, 1), at(2, 0)])!.at(-1)!;
    expect(end.nodes.map((n) => [n.label, n.state])).toEqual([['2', 'open'], ['1', 'back'], ['0', 'now']]);
  });
});

describe('queens', () => {
  it('stand on a board, never two in one row or column', () => {
    const { source, steps } = run('n-queens');
    let most = 0;
    for (const f of deriveStructure(source, steps).frames) {
      const queens = f.world.objs.filter((o) => o.key.startsWith('board:') && o.label === '♛').map((o) => o.key.slice(6).split(','));
      expect(new Set(queens.map((q) => q[0])).size).toBe(queens.length);
      expect(new Set(queens.map((q) => q[1])).size).toBe(queens.length);
      most = Math.max(most, queens.length);
    }
    expect(most).toBe(4);
  });
});

describe('single values', () => {
  it('are a dry-run table with a line for each time round the loop', () => {
    const t = dryRuns('let a = 0;\nwhile (a < 2)\n  a++;', [step(2, [['a', '0'], ['b', '5']]), step(3, [['a', '0'], ['b', '5']]), step(2, [['a', '1'], ['b', '5']]), step(3, [['a', '1'], ['b', '5']]), step(2, [['a', '2'], ['b', '5']])])!;
    expect(t.at(-1)!.columns).toEqual(['a', 'b']);
    expect(t.at(-1)!.rows.at(-1)).toEqual(['2', '5']);
    expect(t.at(-1)!.rows.length).toBeGreaterThan(1);
  });
});

describe('a loop whose own line is recorded once', () => {
  it('still gets a line for each time round', () => {
    const src = 'int a = 0;\nfor (int k = 0; k < 3; k++)\n  a += k;\nreturn a;';
    const t = dryRuns(src, [step(2, [['a', '0']]), step(3, [['a', '0'], ['k', '0']]), step(3, [['a', '0'], ['k', '1']]), step(3, [['a', '1'], ['k', '2']]), step(4, [['a', '3']])])!;
    expect(t.at(-1)!.rows).toEqual([['0', '0'], ['0', '1'], ['1', '2'], ['3', '2']]);
  });
});

describe('binary search', () => {
  it('keeps the range still being searched', () => {
    const nums = '[1, 3, 5, 7]';
    const r = deriveRun('lo = 0\nif (nums[mid] < t) lo = mid + 1;', [step(2, [['nums', nums], ['lo', '0'], ['hi', '3'], ['mid', '1'], ['t', '7']]), step(2, [['nums', nums], ['lo', '2'], ['hi', '3'], ['mid', '2'], ['t', '7']])]);
    expect(r.frames[0]!.range).toEqual({ from: 2, to: 3 });
    expect(r.frames[0]!.pointers.map((p) => p.label)).toEqual(expect.arrayContaining(['lo', 'hi']));
  });
});
