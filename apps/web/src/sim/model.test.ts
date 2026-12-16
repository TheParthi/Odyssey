import { describe, expect, it } from 'vitest';
import { deriveRun, type RawStep } from './model.js';

/** Runs a bubble sort written the long way and records it as the tracers do: variables BEFORE each line. */
const SOURCE = `class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        for (int i = 0; i < n - 1; i++) {
            for (int j = 0; j < n - i - 1; j++) {
                if (nums[j] > nums[j + 1]) {
                    int temp = nums[j];
                    nums[j] = nums[j + 1];
                    nums[j + 1] = temp;
                }
            }
        }
        return nums;
    }
}`;

function record(input: number[]): RawStep[] {
  const nums = [...input];
  const steps: RawStep[] = [];
  const vars: Record<string, number | undefined> = {};
  const snap = (line: number) => steps.push({ line, vars: [['nums', `[${nums.join(', ')}]`], ...Object.entries(vars).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)] as const)] });
  snap(3);
  const n = nums.length;
  vars['n'] = n;
  for (let i = 0; i < n - 1; i++) {
    vars['i'] = i;
    for (let j = 0; j < n - i - 1; j++) {
      vars['j'] = j;
      snap(6);
      if ((nums[j] as number) > (nums[j + 1] as number)) {
        snap(7);
        const temp = nums[j] as number;
        vars['temp'] = temp;
        snap(8);
        nums[j] = nums[j + 1] as number;
        snap(9);
        nums[j + 1] = temp;
      }
    }
    vars['j'] = undefined;
  }
  snap(13);
  return steps;
}

describe('deriveRun', () => {
  const run = deriveRun(SOURCE, record([5, 2, 9, 1, 5, 6]));
  const types = (i: number) => run.frames[i]?.events.map((e) => e.type) ?? [];

  it('draws the array the code writes, and one frame per recorded line', () => {
    expect(run.refusal).toBeNull();
    expect(run.arrayName).toBe('nums');
    expect(run.frames).toHaveLength(record([5, 2, 9, 1, 5, 6]).length);
  });

  it('reads each comparison from the line and the values it saw', () => {
    const first = run.frames.find((f) => f.verdict !== null);
    expect(first?.verdict).toMatchObject({ left: 0, right: 1, leftValue: 5, rightValue: 2, op: '>', result: true });
    const all = run.frames.filter((f) => f.verdict !== null);
    // Bubble sort on six numbers with a shrinking range: 5 + 4 + 3 + 2 + 1 comparisons.
    expect(all).toHaveLength(15);
    expect(run.frames.at(-1)?.comparisons).toBe(15);
  });

  it('follows a swap through a temporary without inventing a state', () => {
    const k = run.frames.findIndex((f) => f.events.some((e) => e.type === 'VALUE_HELD'));
    expect(types(k)).toContain('VALUE_HELD');
    expect(run.frames[k]?.held).toMatchObject({ value: 5, name: 'temp', inArray: true });
    // The middle line: the recorded array really is 2, 2, ... and the stale copy is marked.
    expect(run.frames[k + 1]?.items.slice(0, 2).map((x) => x.value)).toEqual([2, 2]);
    expect(run.frames[k + 1]?.items[1]?.ghost).toBe(true);
    expect(run.frames[k + 1]?.held).toMatchObject({ value: 5, inArray: false });
    expect(types(k + 2)).toContain('SWAP_COMPLETED');
    expect(run.frames[k + 2]?.items.slice(0, 2).map((x) => x.value)).toEqual([2, 5]);
    // The element keeps its identity across the three lines.
    expect(run.frames[k + 2]?.items[1]?.id).toBe(run.frames[k]?.items[0]?.id);
    expect(run.frames[k + 2]?.held).toBeNull();
  });

  it('counts passes and swaps, and marks an element finished only when the code is done with it', () => {
    const end = run.frames.at(-1);
    expect(run.hasPasses).toBe(true);
    expect(end?.pass).toBe(5);
    expect(end?.items.map((x) => x.value)).toEqual([1, 2, 5, 5, 6, 9]);
    expect(end?.fixed.every(Boolean)).toBe(true);
    expect(end?.events.at(-1)).toMatchObject({ type: 'RUN_COMPLETED', sorted: true });
    const firstPassEnd = run.frames.find((f) => f.events.some((e) => e.type === 'PASS_COMPLETED'));
    expect(firstPassEnd?.fixed).toEqual([false, false, false, false, false, true]);
    // The real number of swaps this input needs.
    expect(end?.swaps).toBe(6);
  });

  it('refuses a run with no list of whole numbers', () => {
    expect(deriveRun('x = 1', [{ line: 1, vars: [['x', '1']] }]).refusal).not.toBeNull();
  });

  it('claims no comparison result behind a short-circuit', () => {
    const r = deriveRun('while (j > 0 && a[j - 1] > a[j]) {', [{ line: 1, vars: [['a', '[2, 1]'], ['j', '1']] }]);
    expect(r.frames[0]?.verdict).toBeNull();
  });
});

describe('a comparison of a sum of two elements', () => {
  const vars = (i: number, j: number): RawStep['vars'] => [['nums', '[1, 2, 4]'], ['target', '10'], ['i', String(i)], ['j', String(j)]];

  it('states the sum the code really tested, never one element alone', () => {
    const r = deriveRun('if (nums[i] + nums[j] == target) return 1;', [{ line: 1, vars: vars(1, 2) }, { line: 1, vars: vars(1, 2) }]);
    const f = r.frames.find((x) => x.verdict !== null);
    expect(f?.verdict).toMatchObject({ leftValue: 6, rightValue: 10, op: '==', result: false, other: 'target', pair: { a: 2, b: 4, sign: '+' } });
    expect(f?.active?.indices).toEqual([1, 2]);
    expect(f?.caption.what).toBe('Is 2 + 4 (that is 6) equal to target (10)?');
  });

  it('makes no claim when an element is only part of a larger expression', () => {
    const r = deriveRun('if (nums[i] * 2 + nums[j] == target) return 1;', [{ line: 1, vars: vars(0, 1) }, { line: 1, vars: vars(0, 1) }]);
    expect(r.frames.every((x) => x.verdict === null)).toBe(true);
  });
});
