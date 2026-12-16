import { ALGORITHMS, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { runTraced } from '@odyssey/learner-js';
import { describe, expect, it } from 'vitest';
import { traceLearnerAnyStyle } from '../../../../packages/engine-dsa/src/algo/judge/index.js';
import { derivePattern, patternView, rowInWords } from './patternView.js';

type Def = AlgorithmDef<{ n: number }, string[]>;
const PATTERNS = ALGORITHMS.filter((a) => a.id.startsWith('pattern-')) as unknown as Def[];
const solid = (s: string | null) => (s ?? '').trimEnd();

function play(def: Def, source: string, n: number) {
  const t = traceLearnerAnyStyle(def as never, source, { n: String(n) }, runTraced, { together: true });
  if (!t.ok) throw new Error(`${def.id} could not be traced`);
  const expected = def.oracle({ n } as never);
  const run = derivePattern(t.listing, t.trace.steps as never, expected, (t.trace.output as string[]).join('\n'));
  if (run === null) throw new Error(`${def.id} has no page`);
  return { run, expected };
}

describe('pattern printing is drawn as the page it prints', () => {
  it('covers all 22 patterns', () => expect(PATTERNS).toHaveLength(22));

  for (const def of PATTERNS) {
    for (const [name, source] of [['optimal', def.listing], ['brute force', def.approaches?.[0]?.listing]] as const) {
      if (source === undefined) continue;
      it(`${def.id}, ${name}: the page only ever gains characters and ends as the answer`, () => {
        const { run, expected } = play(def, source, 4);
        let was: ReadonlyArray<string | null> = [];
        run.frames.forEach((f, i) => {
          f.rows.forEach((r, k) => {
            expect(solid(expected[k]!).startsWith(solid(r)), `step ${String(i)}, row ${String(k)}: "${String(r)}"`).toBe(true);
            expect(solid(r).length, `step ${String(i)}, row ${String(k)}`).toBeGreaterThanOrEqual(solid(was[k] ?? null).length);
          });
          was = f.rows;
        });
        expect(run.frames.at(-1)!.rows.map(solid)).toEqual(expected.map(solid));
        expect(run.views.at(-1)!.word).toBe('Finished');
      });
    }
  }

  it('puts the stars of a square down one at a time when the code does', () => {
    const def = PATTERNS.find((d) => d.id === 'pattern-1')!;
    const { run } = play(def, def.approaches![0]!.listing!, 3);
    expect(run.frames.filter((f) => f.row === 0 && f.fresh.length > 0 && f.pen !== null).map((f) => f.rows[0])).toEqual(['*', '**', '***']);
  });

  const step = (line: number, vars: Array<readonly [string, string]>) => ({ line, vars, viz: null });

  it('reads a Java array whose rows are not written yet', () => {
    const run = derivePattern('String[] rows = new String[n];\nfor (int r = 0; r < n; r++)\n  rows[r] = "*".repeat(n);\nreturn rows;', [
      step(3, [['n', '2'], ['rows', '[null, null]'], ['r', '0']]),
      step(3, [['n', '2'], ['rows', '["**", null]'], ['r', '1']]),
      step(4, [['n', '2'], ['rows', '["**", "**"]']]),
    ], ['**', '**'], '**\n**')!;
    expect(run.frames.map((f) => f.rows)).toEqual([['**', null], ['**', '**'], ['**', '**']]);
    expect(run.frames[0]!.rowLabel).toBe('r = 0');
  });

  it('shows every row at the end when one line builds them all', () => {
    const run = derivePattern('return ["*" * n for r in range(n)]', [step(1, [['n', '2']])], ['**', '**'], '["**", "**"]')!;
    expect(run.frames[0]!.rows).toEqual(['**', '**']);
  });

  it('shows what wrong code really prints', () => {
    const run = derivePattern('', [step(1, [['rows', '[]']]), step(2, [['rows', '["*"]']])], ['**', '**'], '*')!;
    expect(run.frames.at(-1)!.rows).toEqual(['*', null]);
  });

  it('leaves the picture to the general view when there are no rows', () => {
    expect(patternView('let x = 1;', [step(1, [['x', '1']])], ['*'], null)).toBeNull();
  });

  it('says a row in words', () => {
    expect(rowInWords('  ***')).toBe('2 spaces, then 3 stars');
    expect(rowInWords('*')).toBe('1 star');
  });
});
