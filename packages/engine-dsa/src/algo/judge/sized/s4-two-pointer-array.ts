import type { SizedInput } from './types.js';

type Rand = () => number;

const int = (rand: Rand, lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
const list = (rand: Rand, n: number, lo: number, hi: number): number[] => Array.from({ length: n }, () => int(rand, lo, hi));
const sorted = (rand: Rand, n: number, lo: number, hi: number): number[] => list(rand, n, lo, hi).sort((a, b) => a - b);
const word = (rand: Rand, n: number, letters: string): string => {
  let s = '';
  for (let i = 0; i < n; i++) s += letters[Math.floor(rand() * letters.length)] ?? 'a';
  return s;
};
const bits = (rand: Rand, n: number, p: number): number[] => Array.from({ length: n }, () => (rand() < p ? 1 : 0));

/** Sizes for a linear optimal listing, starting at the problem's own limit. */
const linear = (limit: number): number[] => [limit, limit * 4, limit * 16, limit * 64, limit * 256];

export const SIZED_S4: ReadonlyArray<SizedInput> = [
  {
    id: '3sum-smaller',
    sizes: [10, 20, 40, 80, 160],
    make: (rand, n) => {
      const span = rand() < 0.5 ? 10 : 100;
      return { nums: list(rand, n, -span, span), target: int(rand, -Math.min(100, span * 2), Math.min(100, span * 2)) };
    },
  },
  {
    id: 'balanced-index',
    sizes: linear(10),
    make: (rand, n) => ({ nums: list(rand, n, 1, rand() < 0.6 ? 3 : 50) }),
  },
  {
    // Distinct values; the span widens with n only so that n distinct values exist (still inside ±100,000).
    id: 'binary-searchable-numbers-in-an-unsorted-array',
    sizes: linear(10),
    make: (rand, n) => {
      const span = rand() < 0.3 ? 100000 : Math.max(20, 2 * n);
      const seen = new Set<number>();
      while (seen.size < n) seen.add(int(rand, -span, span));
      const values = [...seen];
      if (rand() < 0.4) values.sort((a, b) => a - b);
      for (let k = 0; k < values.length && rand() < 0.6; k++) {
        const a = int(rand, 0, values.length - 1);
        const b = int(rand, 0, values.length - 1);
        const t = values[a] ?? 0;
        values[a] = values[b] ?? 0;
        values[b] = t;
      }
      return { nums: values };
    },
  },
  {
    id: 'char-replacement',
    sizes: linear(12),
    make: (rand, n) => ({ s: word(rand, n, rand() < 0.5 ? 'AB' : 'ABCD'), k: int(rand, 0, Math.max(3, n >> 2)) }),
  },
  {
    id: 'container-with-most-water',
    sizes: linear(10),
    make: (rand, n) => ({ height: list(rand, n, 0, rand() < 0.5 ? 9 : 100) }),
  },
  {
    id: 'finding-equilibrium-index-in-an-array',
    sizes: linear(10),
    make: (rand, n) => {
      const hi = rand() < 0.6 ? 5 : 100;
      return { nums: list(rand, n, -hi, hi) };
    },
  },
  {
    id: 'four-sum',
    sizes: [8, 16, 32, 64],
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 4 : 20;
      const nums = list(rand, n, -hi, hi);
      let target = int(rand, -hi * 2, hi * 2);
      if (rand() < 0.6) {
        const pool = [...nums];
        target = 0;
        for (let k = 0; k < 4; k++) target += pool.splice(int(rand, 0, pool.length - 1), 1)[0] ?? 0;
      }
      return { nums, target };
    },
  },
  {
    id: 'intersection-sorted',
    sizes: linear(8),
    make: (rand, n) => {
      const hi = rand() < 0.75 ? 6 : 60;
      return { nums1: sorted(rand, n, -hi, hi), nums2: sorted(rand, n, -hi, hi) };
    },
  },
  {
    id: 'kadane',
    sizes: linear(16),
    make: (rand, n) => ({ nums: list(rand, n, -20, 20) }),
  },
  {
    id: 'majority-element-ii',
    sizes: linear(12),
    make: (rand, n) => {
      const hi = rand() < 0.6 ? 3 : 99;
      return { nums: list(rand, n, -hi, hi) };
    },
  },
  {
    id: 'max-odd-numbers-in-k-window',
    sizes: linear(10),
    make: (rand, n) => ({ nums: list(rand, n, -20, 20), k: int(rand, 1, n) }),
  },
  {
    id: 'maximum-average-subarray-i',
    sizes: linear(10),
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 10 : 100;
      return { nums: list(rand, n, -hi, hi), k: int(rand, 1, n) };
    },
  },
  {
    id: 'maximum-product-of-three-numbers',
    sizes: linear(10),
    make: (rand, n) => {
      const hi = rand() < 0.6 ? 10 : 1000;
      return { nums: list(rand, n, -hi, hi) };
    },
  },
  {
    id: 'maximum-sum',
    sizes: linear(8),
    make: (rand, n) => ({ nums: list(rand, n, -20, 20) }),
  },
  {
    id: 'maximum-sum-circular-subarray',
    sizes: linear(10),
    make: (rand, n) => {
      const lo = rand() < 0.2 ? -50 : -20;
      const hi = rand() < 0.15 ? -1 : 30;
      return { nums: list(rand, n, lo, hi) };
    },
  },
  {
    id: 'maximum-sum-score-of-array',
    sizes: linear(10),
    make: (rand, n) => {
      const hi = rand() < 0.6 ? 10 : 100000;
      return { nums: list(rand, n, -hi, hi) };
    },
  },
  {
    // k stays a position below 10, as the problem's limits require.
    id: 'maximum-value-of-a-subarray',
    sizes: linear(10),
    make: (rand, n) => ({ nums: list(rand, n, 1, rand() < 0.5 ? 9 : 10000), k: int(rand, 0, Math.min(9, n - 1)) }),
  },
  {
    id: 'merge-operations-to-turn-array-into-a-palindrome',
    sizes: [7, 14, 28, 56],
    make: (rand, n) => ({ nums: list(rand, n, 1, rand() < 0.5 ? 3 : 20) }),
  },
  {
    id: 'min-window-subsequence',
    sizes: linear(12),
    make: (rand, n) => {
      const pool = rand() < 0.5 ? 'abc' : 'abcd';
      return { s1: word(rand, n, pool), s2: word(rand, int(rand, 1, 3), pool) };
    },
  },
  {
    // Target at most 500, as the problem's limits require.
    id: 'minimum-size-subarray-sum',
    sizes: linear(8),
    make: (rand, n) => {
      const nums = list(rand, n, 1, 20);
      const total = nums.reduce((a, b) => a + b, 0);
      return { target: int(rand, 1, Math.min(500, total)), nums };
    },
  },
  {
    id: 'minimum-swaps-to-group-all-1s-together',
    sizes: linear(12),
    make: (rand, n) => ({ data: bits(rand, n, rand()) }),
  },
  {
    id: 'nice-subarrays',
    sizes: linear(12),
    make: (rand, n) => ({ nums: list(rand, n, 1, 20), k: int(rand, 1, Math.min(n, Math.max(4, n >> 2))) }),
  },
  {
    // Every string stays over letters and digits; t is s with up to two edits (sometimes unrelated).
    id: 'one-edit-distance',
    sizes: linear(10),
    make: (rand, n) => {
      const ALPHABET = 'abcdeXY12';
      const pick = (): string => ALPHABET[int(rand, 0, ALPHABET.length - 1)] ?? 'a';
      const s = Array.from({ length: n }, pick).join('');
      let t = s;
      const edits = int(rand, 0, 2);
      for (let e = 0; e < edits; e++) {
        const kind = int(rand, 0, 2);
        const at = int(rand, 0, t.length);
        if (kind === 0 && t.length < n) t = t.slice(0, at) + pick() + t.slice(at);
        else if (kind === 1 && t.length > 0) t = t.slice(0, Math.min(at, t.length - 1)) + t.slice(Math.min(at, t.length - 1) + 1);
        else if (t.length > 0) {
          const p = Math.min(at, t.length - 1);
          t = t.slice(0, p) + pick() + t.slice(p + 1);
        }
      }
      if (rand() < 0.15) t = Array.from({ length: int(rand, 0, n) }, pick).join('');
      return rand() < 0.5 ? { s, t } : { s: t, t: s };
    },
  },
  {
    // Values from -2 to 2 (inside the -9..9 limit) so products of hundreds of factors stay finite and exact.
    id: 'product-of-array-except-self',
    sizes: [10, 40, 160, 640],
    make: (rand, n) => {
      const zeroChance = rand() < 0.5 ? 0 : 0.2 / Math.max(1, n / 10);
      return { nums: Array.from({ length: n }, () => (rand() < zeroChance ? 0 : int(rand, -2, 2) || 1)) };
    },
  },
  {
    id: 'remove-duplicates-sorted',
    sizes: linear(16),
    make: (rand, n) => ({ nums: sorted(rand, n, -99, 99) }),
  },
  {
    // Words from a small vocabulary, as the problem's own examples build them; both targets present.
    id: 'shortest-word-distance',
    sizes: linear(10),
    make: (rand, n) => {
      const vocab = Array.from({ length: int(rand, 2, 4) }, (_, k) => word(rand, int(rand, 1, 3), 'abc') + 'xyzw'.charAt(k));
      const wordsDict = Array.from({ length: n }, () => vocab[int(rand, 0, vocab.length - 1)] ?? 'a');
      const i = int(rand, 0, n - 1);
      let j = int(rand, 0, n - 2);
      if (j >= i) j++;
      const word1 = vocab[0] ?? 'ax';
      const word2 = vocab[1] ?? 'by';
      wordsDict[i] = word1;
      wordsDict[j] = word2;
      return { wordsDict, word1, word2 };
    },
  },
  {
    // Values from the full 32-bit range, mostly near 1..n + 1 as the problem's own generator draws them.
    id: 'smallest-missing-positive-number',
    sizes: linear(10),
    make: (rand, n) => ({
      nums: Array.from({ length: n }, (): number => {
        const r = rand();
        if (r < 0.06) return 2147483647;
        if (r < 0.1) return -2147483648;
        if (r < 0.75) return int(rand, 1, n + 1);
        return int(rand, -5, 15);
      }),
    }),
  },
  {
    id: 'substrings-all-three',
    sizes: linear(12),
    make: (rand, n) => ({ s: word(rand, n, rand() < 0.2 ? 'ab' : 'abc') }),
  },
  {
    id: 'three-sum',
    sizes: [12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: list(rand, n, -20, 20) }),
  },
  {
    id: 'two-sum-less-than-k',
    sizes: linear(10),
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 30 : 1000;
      return { nums: list(rand, n, 1, hi), k: int(rand, 1, Math.min(2000, hi * 2)) };
    },
  },
];
