import { describe, expect, it } from 'vitest';
import { ProgramFaultError, runProgram } from './engine.js';
import { height, inOrder } from './invariants.js';
import { parseProgram } from './program.js';
import { canonical, verifyOperations } from './verify.js';
import type { Frame, Snapshot } from './types.js';

/**
 * The engine's own tests. No browser, no React, no DOM — `Q-G9`'s "engines independently
 * testable without the UI", and the reason every figure the DSA curriculum prints can be
 * re-measured on every run rather than trusted.
 */

const ops = (verb: string, values: ReadonlyArray<number>) =>
  values.map((v) => `${verb} ${String(v)}`).join('\n');

function run(structure: 'array' | 'list' | 'tree', source: string) {
  return runProgram({ structure, source });
}

function lastFrame(structure: 'array' | 'list' | 'tree', source: string): Frame {
  const steps = run(structure, source).result.timeline.steps;
  const last = steps.at(-1);
  if (last === undefined) throw new Error('no steps');
  return last.state.value;
}

function asTree(s: Snapshot): Extract<Snapshot, { kind: 'tree' }> {
  if (s.kind !== 'tree') throw new Error('expected a tree snapshot');
  return s;
}

describe('every reported value is minted by the engine, and names its witness', () => {
  it('tags the output and every step as real, with the engine identity', () => {
    const r = run('array', 'append 1');
    expect(r.result.output.provenance).toBe('real');
    if (r.result.output.provenance === 'real') {
      expect(r.result.output.engine).toBe('dsa-ref@1');
      expect(Date.parse(r.result.output.executedAt)).not.toBeNaN();
    }
    for (const step of r.result.timeline.steps) {
      expect(step.state.provenance).toBe('real');
    }
  });

  it('declares a reversible timeline, because every frame is retained', () => {
    expect(run('tree', ops('insert', [5, 3, 8])).result.timeline.reversible).toBe(true);
  });

  it('owns only real, and leaves the drawn layout to be derived elsewhere', () => {
    // The engine's snapshots carry no coordinates at all, which is what makes that true.
    const f = lastFrame('tree', ops('insert', [5, 3]));
    expect(JSON.stringify(f.snapshot)).not.toMatch(/\bx\b|\by\b|coord/i);
  });
});

describe('the dynamic array: growth is counted where it happens', () => {
  it('doubles capacity and charges real element moves for it', () => {
    const r = run('array', ops('append', [1, 2, 3, 4, 5, 6, 7, 8]));
    const c = r.result.output.value.finalCounters;
    // Capacity 2 -> 4 -> 8 is three allocations counting the first; the moves are 2 + 4.
    expect(c.allocations).toBe(3);
    expect(c.moves).toBe(6);
    expect(r.result.output.value.note).toBe('array holds [1, 2, 3, 4, 5, 6, 7, 8] in 8 slot(s)');
  });

  it('is amortised: 32 appends cost 30 moves, under one move per append', () => {
    const c = run('array', ops('append', Array.from({ length: 32 }, (_, i) => i + 1))).result
      .output.value.finalCounters;
    expect(c.moves).toBe(30);
    expect(c.allocations).toBe(5);
    expect(c.moves).toBeLessThan(32);
  });

  it('charges 34 moves for eight inserts at the front, against 6 for eight appends', () => {
    const front = run('array', Array.from({ length: 8 }, (_, i) => `insert 0 ${String(i + 1)}`).join('\n'));
    const back = run('array', ops('append', [1, 2, 3, 4, 5, 6, 7, 8]));
    expect(front.result.output.value.finalCounters.moves).toBe(34);
    expect(back.result.output.value.finalCounters.moves).toBe(6);
  });

  it('keeps length inside capacity and the used prefix gapless, after every step', () => {
    for (const step of run('array', ops('append', [1, 2, 3, 4, 5])).result.timeline.steps) {
      for (const inv of step.state.value.invariants) expect(inv.holds).toBe(true);
    }
  });
});

describe('searching: the measured gap between a walk and a halving', () => {
  const sorted = ops('append', Array.from({ length: 31 }, (_, i) => (i + 1) * 2));
  const baseline = run('array', sorted).result.output.value.finalCounters.comparisons;

  const comparisonsFor = (extra: string) =>
    run('array', `${sorted}\n${extra}`).result.output.value.finalCounters.comparisons - baseline;

  it('finds the last of 31 elements in 31 comparisons by walking', () => {
    expect(comparisonsFor('find 62')).toBe(31);
  });

  it('finds the same element in 5 comparisons by halving', () => {
    expect(comparisonsFor('bsearch 62')).toBe(5);
  });

  it('needs 1 comparison when the target is the midpoint', () => {
    expect(comparisonsFor('bsearch 32')).toBe(1);
  });

  it('still answers in 5 comparisons when the value is absent, and says it is absent', () => {
    const r = run('array', `${sorted}\nbsearch 7`);
    expect(r.result.output.value.finalCounters.comparisons - baseline).toBe(5);
    expect(r.result.output.value.answer).toBe(-1);
  });

  it('never exceeds ceil(log2(n+1)) comparisons across every element', () => {
    const bound = Math.ceil(Math.log2(32));
    for (let i = 0; i < 31; i++) {
      expect(comparisonsFor(`bsearch ${String((i + 1) * 2)}`)).toBeLessThanOrEqual(bound);
    }
  });

  it('REFUSES binary search on an unsorted array rather than answer confidently wrong', () => {
    const r = run('array', 'append 5\nappend 2\nappend 9\nbsearch 2');
    expect(r.result.refusals).toHaveLength(1);
    expect(r.result.refusals[0]?.reason).toContain('not sorted');
    // And it really did not run: no comparison was charged for it.
    const plain = run('array', 'append 5\nappend 2\nappend 9');
    expect(r.result.output.value.finalCounters.comparisons).toBe(
      plain.result.output.value.finalCounters.comparisons,
    );
  });

  it('REFUSES a read outside the elements that exist rather than invent a value', () => {
    const r = run('array', 'append 1\nget 9');
    expect(r.result.refusals).toHaveLength(1);
    expect(r.result.refusals[0]?.reason).toContain('declines rather than invent');
    expect(r.result.output.value.answer).toBeNull();
  });
});

describe('the linked list: the same line of code, two different costs', () => {
  it('pushes eight to the front with no reads at all', () => {
    const c = run('list', ops('push_front', [1, 2, 3, 4, 5, 6, 7, 8])).result.output.value
      .finalCounters;
    expect(c.reads).toBe(0);
    expect(c.links).toBe(8);
  });

  it('pushes eight to the back for 28 reads, which is 0+1+...+7', () => {
    const c = run('list', ops('push_back', [1, 2, 3, 4, 5, 6, 7, 8])).result.output.value
      .finalCounters;
    expect(c.reads).toBe(28);
    expect(c.reads).toBe((8 * 7) / 2);
  });

  it('builds the reverse order at the front and insertion order at the back', () => {
    expect(run('list', ops('push_front', [1, 2, 3])).result.output.value.note).toContain('3 → 2 → 1');
    expect(run('list', ops('push_back', [1, 2, 3])).result.output.value.note).toContain('1 → 2 → 3');
  });

  it('leaves no orphan and no cycle after a delete from the middle', () => {
    const f = lastFrame('list', `${ops('push_back', [1, 2, 3, 4])}\ndelete 3`);
    for (const inv of f.invariants) expect(inv.holds).toBe(true);
    if (f.snapshot.kind === 'list') expect(f.snapshot.nodes).toHaveLength(3);
  });
});

describe('the binary search tree: shape is the cost', () => {
  const balanced = ops('insert', [50, 30, 70, 20, 40, 60, 80]);
  const degenerate = ops('insert', [10, 20, 30, 40, 50, 60, 70]);

  it('costs 10 comparisons to build balanced and 21 to build degenerate', () => {
    expect(run('tree', balanced).result.output.value.finalCounters.comparisons).toBe(10);
    expect(run('tree', degenerate).result.output.value.finalCounters.comparisons).toBe(21);
  });

  it('reaches height 2 balanced and height 6 degenerate, from the same seven values', () => {
    expect(height(asTree(lastFrame('tree', balanced).snapshot))).toBe(2);
    expect(height(asTree(lastFrame('tree', degenerate).snapshot))).toBe(6);
  });

  it('searches the deepest value in 3 comparisons balanced and 7 degenerate', () => {
    expect(run('tree', `${balanced}\nsearch 80`).result.output.value.answer).toBe(3);
    expect(run('tree', `${degenerate}\nsearch 70`).result.output.value.answer).toBe(7);
  });

  it('sorts its in-order walk, which is the search-tree rule stated as an invariant', () => {
    expect(inOrder(asTree(lastFrame('tree', balanced).snapshot))).toEqual([
      20, 30, 40, 50, 60, 70, 80,
    ]);
  });
});

describe('the silent wrong: an accepted operation that corrupts the structure', () => {
  const seven = ops('insert', [50, 30, 70, 20, 40, 60, 80]);

  it('keeps the tree sorted when delete takes the smallest of the RIGHT subtree', () => {
    const f = lastFrame('tree', `${seven}\ndelete 50`);
    expect(inOrder(asTree(f.snapshot))).toEqual([20, 30, 40, 60, 70, 80]);
    expect(f.invariants.every((i) => i.holds)).toBe(true);
    expect(run('tree', `${seven}\ndelete 50`).result.output.value.intact).toBe(true);
  });

  it('breaks the order when it takes the smallest of the LEFT subtree instead', () => {
    const r = run('tree', `${seven}\ndelete_naive 50`);
    const f = lastFrame('tree', `${seven}\ndelete_naive 50`);
    // The operation SUCCEEDED. That is the point.
    expect(r.result.output.value.answer).toBe(true);
    expect(r.result.refusals).toHaveLength(0);
    // And it is still a tree: no cycle, nothing orphaned.
    const byName = new Map(f.invariants.map((i) => [i.name, i]));
    expect(byName.get('the tree has no cycle')?.holds).toBe(true);
    expect(byName.get('every node is reachable from the root')?.holds).toBe(true);
    // Only the ordering rule is gone, and only the invariant check notices.
    expect(byName.get('an in-order walk comes out sorted')?.holds).toBe(false);
    expect(inOrder(asTree(f.snapshot))).toEqual([30, 40, 20, 60, 70, 80]);
    expect(r.result.output.value.intact).toBe(false);
  });

  it('charges both deletes exactly the same, so cost cannot be used to spot the bug', () => {
    const good = run('tree', `${seven}\ndelete 50`).result.output.value.finalCounters;
    const bad = run('tree', `${seven}\ndelete_naive 50`).result.output.value.finalCounters;
    expect(bad).toEqual(good);
  });

  it('leaves a leaf delete identical either way, so the bug hides until two children', () => {
    const good = lastFrame('tree', `${seven}\ndelete 20`);
    const bad = lastFrame('tree', `${seven}\ndelete_naive 20`);
    expect(inOrder(asTree(bad.snapshot))).toEqual(inOrder(asTree(good.snapshot)));
    expect(bad.invariants.every((i) => i.holds)).toBe(true);
  });
});

describe('faults name the position in the learner own text', () => {
  it('reports an unknown verb at its real character offset', () => {
    const r = parseProgram({ structure: 'tree', source: 'insert 5\npush_front 3' });
    expect(r.fault?.offset).toBe(9);
    expect(r.fault?.message).toContain('push_front');
    expect(r.fault?.remedy).toContain('insert');
  });

  it('reports the wrong argument count at the verb', () => {
    const r = parseProgram({ structure: 'array', source: 'insert 3' });
    expect(r.fault?.message).toContain('2 argument(s); 1 given');
    expect(r.fault?.offset).toBe(0);
  });

  it('reports a non-numeric argument at the argument, not at the verb', () => {
    const r = parseProgram({ structure: 'tree', source: 'insert five' });
    expect(r.fault?.offset).toBe(7);
    expect(r.fault?.message).toContain('not a whole number');
  });

  it('ignores comments and blank lines', () => {
    const r = parseProgram({ structure: 'tree', source: '# build it\n\ninsert 5   # the root\n' });
    expect(r.fault).toBeUndefined();
    expect(r.ops).toHaveLength(1);
  });

  it('throws rather than run an empty program', () => {
    expect(() => runProgram({ structure: 'tree', source: '   ' })).toThrow(ProgramFaultError);
  });
});

describe('marking by execution, not by text', () => {
  it('passes a different sequence that reaches the same structure', () => {
    const ref = ['insert 2', 'insert 1', 'insert 3'];
    // Same tree, different order of the two leaves.
    const v = verifyOperations('tree', 'insert 2\ninsert 3\ninsert 1', ref);
    expect(v.kind).toBe('pass');
  });

  it('fails a sequence that reaches a different shape with identical contents', () => {
    const v = verifyOperations('tree', 'insert 1\ninsert 2\ninsert 3', [
      'insert 2',
      'insert 1',
      'insert 3',
    ]);
    expect(v.kind).toBe('fail');
    if (v.kind === 'fail') {
      expect(v.yours).toContain('h2');
      expect(v.wanted).toContain('h1');
    }
  });

  it('reports a parse fault with the engine own remedy rather than marking it wrong', () => {
    const v = verifyOperations('tree', 'insert five', ['insert 2']);
    expect(v.kind).toBe('fault');
    if (v.kind === 'fault') expect(v.message).toContain('not a whole number');
  });

  it('reports a refusal as a refusal, not as a wrong answer', () => {
    const v = verifyOperations('array', 'append 5\nappend 2\nbsearch 2', ['append 2', 'append 5']);
    expect(v.kind).toBe('refused');
    if (v.kind === 'refused') expect(v.reason).toContain('not sorted');
  });

  it('ignores allocation order, so node ids never affect the verdict', () => {
    expect(canonical(lastFrame('list', 'push_front 1\npush_front 2').snapshot)).toBe('list[2>1]');
    expect(canonical(lastFrame('list', 'push_back 2\npush_back 1').snapshot)).toBe('list[2>1]');
  });
});
