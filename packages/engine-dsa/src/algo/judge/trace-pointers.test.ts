import { describe, expect, it } from 'vitest';
import { indexNames } from './trace-learner.js';

/** Only names used as positions are drawn as pointers; sums and keys that happen to be small are not. */
describe('indexNames', () => {
  it('leaves running sums out (Kadane)', () => {
    const src = 'function solve(nums) {\nlet best = nums[0];\nlet cur = 0;\nfor (let i = 0; i < nums.length; i++) {\ncur = Math.max(nums[i], cur + nums[i]);\nbest = Math.max(best, cur);\n}\nreturn best;\n}';
    expect([...indexNames(src, 'nums')]).toEqual(['i']);
  });
  it('leaves the key of an insertion sort out', () => {
    const src = 'function solve(a) {\nfor (let i = 1; i < a.length; i++) {\nconst key = a[i];\nlet j = i - 1;\nwhile (j >= 0 && a[j] > key) {\na[j + 1] = a[j];\nj--;\n}\na[j + 1] = key;\n}\nreturn a;\n}';
    const names = indexNames(src, 'a');
    expect(names.has('i') && names.has('j')).toBe(true);
    expect(names.has('key')).toBe(false);
  });
  it('keeps the bounds a middle is computed from (binary search)', () => {
    const src = 'function solve(nums) {\nlet lo = 0;\nlet hi = nums.length - 1;\nwhile (lo <= hi) {\nconst mid = (lo + hi) >> 1;\nif (nums[mid] < 5) lo = mid + 1;\nelse hi = mid - 1;\n}\nreturn lo;\n}';
    const names = indexNames(src, 'nums');
    expect(['lo', 'hi', 'mid'].every((n) => names.has(n))).toBe(true);
  });
});
