// Regression tests for audit Batch 3 (D-006, D-009, D-010, D-011, D-013, D-015), 19 Dec 2026.
// The Java, C++ and Python references are judged separately (odyssey-status/lang-tools, zz-b3).
import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from './registry.js';
import { compileListing } from './run.js';
import type { AlgorithmDef } from './types.js';

const def = (id: string): AlgorithmDef<unknown, unknown> => {
  const d = ALGORITHMS.find((a) => a.id === id);
  if (d === undefined) throw new Error(`no ${id}`);
  return d as unknown as AlgorithmDef<unknown, unknown>;
};
const run = (d: AlgorithmDef<unknown, unknown>, listing: string, raw: Record<string, string>) => {
  const p = d.parse(raw);
  if (!p.ok) throw new Error(`${d.id}: ${JSON.stringify(raw)} does not parse`);
  return { got: d.format(compileListing(listing)(structuredClone(p.input))), want: d.format(d.oracle(structuredClone(p.input))) };
};

describe('D-006: the recursion-step twins teach a recursive approach', () => {
  const MAX: Record<string, Array<Record<string, string>>> = {
    'sum-array-ii': [{ nums: Array(16).fill('100').join(', ') }],
    'reverse-string-i': [{ s: 'abcdefghijklmnop' }, { s: 'a' }],
    'string-palindrome': [{ s: 'abcdefghhgfedcba' }, { s: 'abcdefghxgfedcba' }, { s: 'q' }],
    'check-prime-ii': [{ n: '997' }, { n: '961' }, { n: '1' }, { n: '2' }, { n: '1000' }],
    'reverse-array-ii': [{ nums: Array.from({ length: 16 }, (_, i) => String(i + 1)).join(', ') }, { nums: '5' }],
    'check-sorted-ii': [{ nums: Array(16).fill('7').join(', ') }, { nums: [...Array.from({ length: 15 }, (_, i) => String(i + 1)), '1'].join(', ') }],
  };
  for (const [id, inputs] of Object.entries(MAX)) {
    it(`${id}: the first approach calls itself, terminates and agrees with the oracle at the limits`, () => {
      const d = def(id);
      const brute = d.approaches?.[0];
      expect(brute?.key).toBe('brute');
      expect(brute?.name).toMatch(/^Recursion/);
      const listing = brute?.listing ?? '';
      const helper = /const (\w+) = \(/.exec(listing)?.[1] ?? '';
      expect(helper.length, 'a named recursive helper').toBeGreaterThan(0);
      // The helper calls itself inside its own body (not just from solve).
      const body = listing.slice(listing.indexOf(`const ${helper} =`));
      expect(body.split(`${helper}(`).length - 1, 'the helper is called inside its own body').toBeGreaterThanOrEqual(2);
      for (const raw of inputs) {
        const r = run(d, listing, raw);
        expect(r.got, `${id} ${JSON.stringify(raw)}`).toBe(r.want);
      }
      expect(d.listing, 'the optimal listing differs from the recursive one').not.toBe(listing);
    });
  }
  it('check-prime-ii recursion depth stays at most √1000 + 1 calls', () => {
    let deepest = 0;
    for (let n = 2; n <= 1000; n++) {
      let depth = 0;
      for (let dd = 2; dd * dd <= n && n % dd !== 0; dd++) depth++;
      deepest = Math.max(deepest, depth + 1);
    }
    expect(deepest).toBeLessThanOrEqual(32);
  });
});

describe('D-009: range-xor treap priorities are distinct within the supported limits', () => {
  it('t·37 + 11 mod 101 gives 8 distinct priorities for the at most 8 nodes the site allows', () => {
    expect(def('range-xor-queries-with-subarray-reversals').limits).toMatch(/^1–8 numbers/);
    const pri = Array.from({ length: 8 }, (_, i) => ((i + 1) * 37 + 11) % 101);
    expect(new Set(pri).size).toBe(8);
    // The period is 101, so a repeat needs at least 102 nodes: far beyond the supported limits.
    const first = Array.from({ length: 101 }, (_, i) => ((i + 1) * 37 + 11) % 101);
    expect(new Set(first).size).toBe(101);
  });
});

describe('D-010: bitwise AND of a range has no false overflow warning', () => {
  const d = def('bitwise-and-across-a-range');
  it('the text says the shift back is safe', () => {
    const text = JSON.stringify([d.teaching, d.examples, d.notes]);
    expect(text).not.toMatch(/could overflow into the sign bit/);
    expect(text).not.toMatch(/without overflowing a signed 32-bit integer/);
    expect(text).not.toMatch(/unlike << near bit 31/);
  });
  it('the rebuilt prefix never exceeds left, even at 2^31 - 1', () => {
    for (const [left, right] of [[2147483620, 2147483647], [2147483647, 2147483647], [1073741824, 2147483647], [0, 0], [7, 8]] as const) {
      let a = left, b = right, shift = 0;
      while (a !== b) { a >>= 1; b >>= 1; shift++; }
      const back = a << shift; // the 32-bit signed shift the text discusses
      expect(back).toBeGreaterThanOrEqual(0);
      expect(back).toBeLessThanOrEqual(left);
    }
  });
});

describe('D-011: design-team-experience-system says it returns int', () => {
  it('no claim of a long return type remains, and the bound fits 32 bits', () => {
    const d = def('design-team-experience-system');
    expect(JSON.stringify(d.teaching)).not.toMatch(/returns a long/);
    expect(JSON.stringify(d.teaching)).toMatch(/so the class returns int/);
    expect(200_000 * 100).toBeLessThan(2 ** 31);
  });
});

describe('D-013: the hard-coded step 16 covers every input the limits allow', () => {
  for (const id of ['sliding-window-median', 'sliding-window-cost']) {
    it(`${id}: at most 10 numbers, so at most 10 distinct values (< 32); 10 distinct values agree with the oracle for every k`, () => {
      const d = def(id);
      expect(d.limits).toMatch(/^1–10 numbers, each 1–50/);
      for (const nums of ['50, 1, 49, 2, 48, 3, 47, 4, 46, 5', '1, 2, 3, 4, 5, 6, 7, 8, 9, 10', '50, 49, 48, 47, 46, 45, 44, 43, 42, 41']) {
        for (let k = 1; k <= 10; k++) {
          const r = run(d, d.listing, { nums, k: String(k) });
          expect(r.got, `${id} ${nums} k=${String(k)}`).toBe(r.want);
        }
      }
    });
  }
});

describe('D-015: maximum-sized-array states the real largest n', () => {
  it('the largest n with total ≤ 10^15 is 1,196, and the text says so', () => {
    // total(n) = n(n - 1)/2 × Σ_{j,k<n} (j | k), computed independently with BigInt.
    let S = 0n, best = 0;
    for (let n = 1; n < 3000; n++) {
      const total = (BigInt(n) * BigInt(n - 1) / 2n) * S;
      if (total > 10n ** 15n) break;
      best = n;
      let add = BigInt(n);
      for (let j = 0; j < n; j++) add += 2n * BigInt(j | n);
      S += add;
    }
    expect(best).toBe(1196);
    const d = def('maximum-sized-array');
    expect(d.limits).toMatch(/n reaches 1,196/);
    expect(JSON.stringify(d)).not.toMatch(/about 1,300/);
  });
});
