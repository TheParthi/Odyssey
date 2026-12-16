import { height, inOrder, runProgram, type Snapshot } from '@odyssey/engine-dsa';
import { lessonOrder } from '@odyssey/contracts';
import { describe, expect, it } from 'vitest';
import {
  COMPLEXITY_CLAIMS,
  DSA_CURRICULUM,
  LESSON_CLAIMS,
  LESSON_STRUCTURE,
  type DsaExercise,
} from './dsa-curriculum.js';

/**
 * Every figure the DSA curriculum prints, re-measured against the real engine.
 *
 * This is the control that makes ADR-0015 decision 1 safe to rely on. `real` for a data
 * structure rests on our own implementation being correct, so the figures in the prose are not
 * allowed to be a separate source of truth from the code: if an implementation detail changes —
 * the growth factor, the comparison site, the delete strategy — a lesson that still claims the
 * old number fails here rather than misleading a learner.
 *
 * The prose assertions are deliberately literal. A lesson that says "34 moves" is searched for
 * that exact string, so editing the number in one place and not the other is a build failure.
 */

const ALL = lessonOrder(DSA_CURRICULUM);
const LESSON = new Map(ALL.map(({ lesson }) => [lesson.id, lesson]));

function lesson(id: string) {
  const l = LESSON.get(id);
  if (l === undefined) throw new Error(`no lesson ${id}`);
  return l;
}

function prose(id: string): string {
  return lesson(id)
    .blocks.map((b) => b.body)
    .join('\n');
}

function exercise(lessonId: string, exerciseId: string): DsaExercise {
  const e = lesson(lessonId).exercises.find((x) => x.id === exerciseId);
  if (e === undefined) throw new Error(`no exercise ${exerciseId}`);
  return e;
}

/** The `expected` figure of a predict exercise, unwrapped. */
function predicted(lessonId: string, exerciseId: string): number {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'predict') throw new Error(`${exerciseId} is not a predict exercise`);
  return e.expected.value;
}

const ops = (verb: string, values: ReadonlyArray<number>) =>
  values.map((v) => `${verb} ${String(v)}`).join('\n');

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

function run(structure: 'array' | 'list' | 'tree', source: string) {
  return runProgram({ structure, source });
}

function counters(structure: 'array' | 'list' | 'tree', source: string) {
  return run(structure, source).result.output.value.finalCounters;
}

function finalSnapshot(structure: 'array' | 'list' | 'tree', source: string): Snapshot {
  const last = run(structure, source).result.timeline.steps.at(-1);
  if (last === undefined) throw new Error('no steps');
  return last.state.value.snapshot;
}

function asTree(s: Snapshot): Extract<Snapshot, { kind: 'tree' }> {
  if (s.kind !== 'tree') throw new Error('expected a tree');
  return s;
}

const BALANCED = ops('insert', [50, 30, 70, 20, 40, 60, 80]);
const DEGENERATE = ops('insert', [10, 20, 30, 40, 50, 60, 70]);
const SORTED_31 = ops('append', Array.from({ length: 31 }, (_, i) => (i + 1) * 2));

describe('the curriculum is well formed before any figure is checked', () => {
  it('has seven lessons in four units, in the order the prose cross-references', () => {
    expect(ALL).toHaveLength(7);
    expect(DSA_CURRICULUM.units).toHaveLength(4);
    expect(ALL.map(({ lesson: l }) => l.id)).toEqual([
      'dsa-01-array',
      'dsa-02-front-vs-back',
      'dsa-03-list',
      'dsa-04-binary-search',
      'dsa-05-bst',
      'dsa-06-shape',
      'dsa-07-silent-wrong',
    ]);
  });

  it('declares every lesson unreviewed, so the interface cannot claim otherwise', () => {
    for (const { lesson: l } of ALL) {
      expect(l.provenance.provenance).toBe('curated');
      expect(l.provenance.reviewedBy).toBeNull();
    }
  });

  it('gives every exercise a prompt, hints and an explanation', () => {
    for (const { lesson: l } of ALL) {
      expect(l.exercises.length).toBeGreaterThan(0);
      for (const e of l.exercises) {
        expect(e.prompt.length).toBeGreaterThan(10);
        expect(e.hints.length).toBeGreaterThan(0);
        expect(e.explanation.length).toBeGreaterThan(20);
      }
    }
  });

  it('uses unique ids throughout', () => {
    const ids = ALL.flatMap(({ lesson: l }) => [l.id, ...l.exercises.map((e) => e.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('declares a structure and at least one cited claim for every lesson', () => {
    for (const { lesson: l } of ALL) {
      expect(LESSON_STRUCTURE[l.id], l.id).toBeDefined();
      expect((LESSON_CLAIMS[l.id] ?? []).length, l.id).toBeGreaterThan(0);
    }
  });

  it('tags every asymptotic claim curated, cited and unreviewed — never real', () => {
    for (const [name, claim] of Object.entries(COMPLEXITY_CLAIMS)) {
      expect(claim.provenance, name).toBe('curated');
      if (claim.provenance === 'curated') {
        expect(claim.source, name).toContain('Introduction to Algorithms');
        expect(claim.reviewedBy, name).toBeNull();
      }
    }
  });

  it('starts every lesson with a program the engine will actually accept', () => {
    for (const { lesson: l } of ALL) {
      if (l.starter === undefined) continue;
      const structure = LESSON_STRUCTURE[l.id];
      expect(structure, l.id).toBeDefined();
      if (structure === undefined) continue;
      expect(() => run(structure, l.starter ?? ''), l.id).not.toThrow();
    }
  });
});

describe('dsa-01-array: capacity doubling, measured', () => {
  it('counts 14 moves for 16 appends, as the exercise predicts', () => {
    expect(counters('array', ops('append', upTo(16))).moves).toBe(14);
    expect(predicted('dsa-01-array', 'dsa-01-x1')).toBe(14);
  });

  it('counts 30 moves and 5 allocations for 32 appends, as the prose says', () => {
    const c = counters('array', ops('append', upTo(32)));
    expect(c.moves).toBe(30);
    expect(c.allocations).toBe(5);
    expect(prose('dsa-01-array')).toContain('**30 moves** and **5 allocations**');
  });

  it('shows amortisation as a measurement: fewer moves than appends', () => {
    expect(counters('array', ops('append', upTo(32))).moves).toBeLessThan(32);
    expect(prose('dsa-01-array')).toContain('2 + 4 + 8 + 16 = 30');
  });

  it('reaches [10, 20, 30] from the reference operations of the write exercise', () => {
    const e = exercise('dsa-01-array', 'dsa-01-x3');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    const snap = finalSnapshot('array', e.referenceOps.join('\n'));
    if (snap.kind !== 'array') throw new Error('expected an array');
    expect(snap.cells.filter((c) => c.value !== null).map((c) => c.value)).toEqual([10, 20, 30]);
  });
});

describe('dsa-02-front-vs-back: position is the cost', () => {
  it('counts 34 moves at the front and 6 at the back, as both prose and exercise say', () => {
    const front = counters('array', upTo(8).map((v) => `insert 0 ${String(v)}`).join('\n'));
    const back = counters('array', ops('append', upTo(8)));
    expect(front.moves).toBe(34);
    expect(back.moves).toBe(6);
    expect(predicted('dsa-02-front-vs-back', 'dsa-02-x1')).toBe(34);
    expect(prose('dsa-02-front-vs-back')).toContain('**34 moves**');
    expect(prose('dsa-02-front-vs-back')).toContain('it counts **6**');
  });

  it('decomposes 34 the way the explanation claims: 28 shifting plus 6 growth', () => {
    expect((8 * 7) / 2).toBe(28);
    expect(28 + counters('array', ops('append', upTo(8))).moves).toBe(34);
  });

  it('builds [3, 2, 1] from the reference front-insertions', () => {
    const e = exercise('dsa-02-front-vs-back', 'dsa-02-x2');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    const snap = finalSnapshot('array', e.referenceOps.join('\n'));
    if (snap.kind !== 'array') throw new Error('expected an array');
    expect(snap.cells.filter((c) => c.value !== null).map((c) => c.value)).toEqual([3, 2, 1]);
  });
});

describe('dsa-03-list: the same line, two costs', () => {
  it('counts 0 reads at the front and 28 at the back, as the prose says', () => {
    expect(counters('list', ops('push_front', upTo(8))).reads).toBe(0);
    expect(counters('list', ops('push_back', upTo(8))).reads).toBe(28);
    expect(predicted('dsa-03-list', 'dsa-03-x1')).toBe(28);
    expect(prose('dsa-03-list')).toContain('**0 reads**');
    expect(prose('dsa-03-list')).toContain('**28 reads**');
  });

  it('agrees with the 0+1+...+7 account in the explanation', () => {
    expect(counters('list', ops('push_back', upTo(8))).reads).toBe((8 * 7) / 2);
  });

  it('builds 1 → 2 → 3 from the reference push_front sequence', () => {
    const e = exercise('dsa-03-list', 'dsa-03-x3');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    expect(run('list', e.referenceOps.join('\n')).result.output.value.note).toContain('1 → 2 → 3');
  });
});

describe('dsa-04-binary-search: three kinds of claim about the same search', () => {
  const baseline = counters('array', SORTED_31).comparisons;
  const extra = (line: string) =>
    counters('array', `${SORTED_31}\n${line}`).comparisons - baseline;

  it('measures 31 comparisons walking and 5 halving, as the prose says', () => {
    expect(extra('find 62')).toBe(31);
    expect(extra('bsearch 62')).toBe(5);
    expect(predicted('dsa-04-binary-search', 'dsa-04-x1')).toBe(5);
    expect(prose('dsa-04-binary-search')).toContain('**31 comparisons**');
    expect(prose('dsa-04-binary-search')).toContain('in **5**');
  });

  it('measures 1 comparison at the midpoint and 5 for an absent value', () => {
    expect(extra('bsearch 32')).toBe(1);
    expect(extra('bsearch 7')).toBe(5);
    expect(run('array', `${SORTED_31}\nbsearch 7`).result.output.value.answer).toBe(-1);
    expect(prose('dsa-04-binary-search')).toContain('**1 comparison**');
  });

  it('agrees with the derived bound the lesson quotes: ceil(log2 32) = 5', () => {
    expect(Math.ceil(Math.log2(32))).toBe(5);
    expect(extra('bsearch 62')).toBe(Math.ceil(Math.log2(32)));
    expect(prose('dsa-04-binary-search')).toContain('log₂ 32 = 5');
  });

  it('never exceeds that bound for any element in the array', () => {
    for (let i = 0; i < 31; i++) {
      expect(extra(`bsearch ${String((i + 1) * 2)}`)).toBeLessThanOrEqual(5);
    }
  });

  it('refuses binary search on unsorted data rather than answer, as the caution says', () => {
    const r = run('array', 'append 5\nappend 2\nappend 9\nbsearch 2');
    expect(r.result.refusals).toHaveLength(1);
    expect(prose('dsa-04-binary-search')).toContain('refuses to run it');
  });

  it('builds a sorted [2, 4, 6, 8] from the reference operations and searches it', () => {
    const e = exercise('dsa-04-binary-search', 'dsa-04-x3');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    const r = run('array', e.referenceOps.join('\n'));
    expect(r.result.refusals).toHaveLength(0);
    expect(r.result.output.value.answer).toBe(3);
  });
});

describe('dsa-05-bst: shape as stored comparisons', () => {
  it('counts 10 comparisons and height 2 for the balanced build, as the prose says', () => {
    expect(counters('tree', BALANCED).comparisons).toBe(10);
    expect(height(asTree(finalSnapshot('tree', BALANCED)))).toBe(2);
    expect(prose('dsa-05-bst')).toContain('**10 comparisons**');
    expect(prose('dsa-05-bst')).toContain('**height 2**');
  });

  it('finds 80 in 3 comparisons, as prose and exercise both say', () => {
    expect(run('tree', `${BALANCED}\nsearch 80`).result.output.value.answer).toBe(3);
    expect(predicted('dsa-05-bst', 'dsa-05-x1')).toBe(3);
    expect(prose('dsa-05-bst')).toContain('**3 comparisons**');
  });

  it('walks out sorted even though nothing was inserted in order', () => {
    expect(inOrder(asTree(finalSnapshot('tree', BALANCED)))).toEqual([20, 30, 40, 50, 60, 70, 80]);
    expect(prose('dsa-05-bst')).toContain('20, 30, 40, 50, 60, 70, 80');
  });

  it('produces height 1 from the reference operations of the write exercise', () => {
    const e = exercise('dsa-05-bst', 'dsa-05-x3');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    const snap = asTree(finalSnapshot('tree', e.referenceOps.join('\n')));
    expect(height(snap)).toBe(1);
    expect(inOrder(snap)).toEqual([1, 2, 3]);
  });

  it('shows the alternative the explanation warns about: ascending gives height 2', () => {
    expect(height(asTree(finalSnapshot('tree', ops('insert', [1, 2, 3]))))).toBe(2);
  });
});

describe('dsa-06-shape: insertion order decides the height', () => {
  it('counts 21 comparisons and height 6 ascending, against 10 and 2 balanced', () => {
    expect(counters('tree', DEGENERATE).comparisons).toBe(21);
    expect(height(asTree(finalSnapshot('tree', DEGENERATE)))).toBe(6);
    expect(counters('tree', BALANCED).comparisons).toBe(10);
    expect(predicted('dsa-06-shape', 'dsa-06-x1')).toBe(21);
    expect(prose('dsa-06-shape')).toContain('**21 comparisons**');
    expect(prose('dsa-06-shape')).toContain('**height 6**');
    expect(prose('dsa-06-shape')).toContain('**10 comparisons**');
    expect(prose('dsa-06-shape')).toContain('**height 2**');
  });

  it('searches the deepest value in 7 against 3, as prose and exercise say', () => {
    expect(run('tree', `${DEGENERATE}\nsearch 70`).result.output.value.answer).toBe(7);
    expect(run('tree', `${BALANCED}\nsearch 80`).result.output.value.answer).toBe(3);
    expect(predicted('dsa-06-shape', 'dsa-06-x2')).toBe(7);
    expect(prose('dsa-06-shape')).toContain('**3 comparisons**');
    expect(prose('dsa-06-shape')).toContain('takes **7**');
  });

  it('agrees with the 0+1+...+6 account of the 21', () => {
    expect((7 * 6) / 2).toBe(21);
  });

  it('leaves every invariant holding on the chain, as the example claims', () => {
    const r = run('tree', DEGENERATE);
    expect(r.result.output.value.intact).toBe(true);
    const last = r.result.timeline.steps.at(-1);
    expect(last?.state.value.invariants.every((i) => i.holds)).toBe(true);
  });
});

describe('dsa-07-silent-wrong: accepted, cost-identical, and still wrong', () => {
  const SEVEN = BALANCED;

  it('promotes 60 and stays sorted when delete is correct', () => {
    const r = run('tree', `${SEVEN}\ndelete 50`);
    expect(inOrder(asTree(finalSnapshot('tree', `${SEVEN}\ndelete 50`)))).toEqual([
      20, 30, 40, 60, 70, 80,
    ]);
    expect(r.result.output.value.intact).toBe(true);
    expect(prose('dsa-07-silent-wrong')).toContain('**60**');
    expect(prose('dsa-07-silent-wrong')).toContain('20, 30, 40, 60, 70, 80');
  });

  it('promotes 20, succeeds, refuses nothing, and corrupts the order', () => {
    const r = run('tree', `${SEVEN}\ndelete_naive 50`);
    expect(r.result.output.value.answer).toBe(true);
    expect(r.result.refusals).toHaveLength(0);
    expect(r.result.output.value.intact).toBe(false);
    expect(inOrder(asTree(finalSnapshot('tree', `${SEVEN}\ndelete_naive 50`)))).toEqual([
      30, 40, 20, 60, 70, 80,
    ]);
    expect(prose('dsa-07-silent-wrong')).toContain('promotes **20**');
    expect(prose('dsa-07-silent-wrong')).toContain('**30, 40, 20, 60, 70, 80**');
  });

  it('breaks exactly one invariant of the three, as the predict exercise says', () => {
    const last = run('tree', `${SEVEN}\ndelete_naive 50`).result.timeline.steps.at(-1);
    const invariants = last?.state.value.invariants ?? [];
    expect(invariants).toHaveLength(3);
    expect(invariants.filter((i) => !i.holds)).toHaveLength(1);
    expect(invariants.find((i) => !i.holds)?.name).toBe('an in-order walk comes out sorted');
    expect(predicted('dsa-07-silent-wrong', 'dsa-07-x3')).toBe(1);
  });

  it('charges both deletes identically, as the caution claims', () => {
    expect(counters('tree', `${SEVEN}\ndelete_naive 50`)).toEqual(
      counters('tree', `${SEVEN}\ndelete 50`),
    );
    expect(prose('dsa-07-silent-wrong')).toContain('**exactly the same**');
  });

  it('repairs the starter when the reference operations are run instead', () => {
    const e = exercise('dsa-07-silent-wrong', 'dsa-07-x2');
    if (e.kind !== 'write-operations') throw new Error('wrong kind');
    const r = run('tree', e.referenceOps.join('\n'));
    expect(r.result.output.value.intact).toBe(true);
    // And the starter the learner is handed really is the broken one.
    expect(e.starter).toContain('delete_naive 50');
    expect(run('tree', e.starter ?? '').result.output.value.intact).toBe(false);
  });

  it('hides the bug on a leaf delete, so two children really are required', () => {
    expect(inOrder(asTree(finalSnapshot('tree', `${SEVEN}\ndelete_naive 20`)))).toEqual(
      inOrder(asTree(finalSnapshot('tree', `${SEVEN}\ndelete 20`))),
    );
  });
});
