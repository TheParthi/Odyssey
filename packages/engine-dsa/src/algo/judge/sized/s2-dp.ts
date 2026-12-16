import type { SizedInput } from './types.js';

const int = (rand: () => number, lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
const ints = (rand: () => number, n: number, lo: number, hi: number): number[] => Array.from({ length: n }, () => int(rand, lo, hi));
const word = (rand: () => number, n: number, alphabet: string): string =>
  Array.from({ length: n }, () => alphabet[int(rand, 0, alphabet.length - 1)] ?? 'a').join('');
const grid = (rand: () => number, rows: number, cols: number, lo: number, hi: number): number[][] =>
  Array.from({ length: rows }, () => ints(rand, cols, lo, hi));
/** Two words over the alphabet, n letters in all, split about evenly. */
const pair = (rand: () => number, n: number, alphabet: string): [string, string] => {
  const m = Math.max(1, Math.min(n - 1, Math.round(n / 2) + int(rand, -1, 1)));
  return [word(rand, m, alphabet), word(rand, n - m, alphabet)];
};
const bits = (rand: () => number, rows: number, cols: number, p: number): number[][] =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? 1 : 0)));

export const SIZED_S2: ReadonlyArray<SizedInput> = [
  {
    id: 'burst-balloons',
    sizes: [4, 8, 16, 32, 64],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 20) }),
  },
  {
    id: 'cherry-pickup-ii',
    sizes: [3, 6, 12, 24, 48, 96],
    make: (rand, n) => ({ grid: grid(rand, n, int(rand, 2, 4), 0, rand() < 0.2 ? 1 : 99) }),
  },
  {
    id: 'climbing-stairs',
    sizes: [10, 20, 40, 80, 160, 320],
    make: (_rand, n) => ({ n }),
  },
  {
    id: 'count-lis',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => {
      const spread = rand() < 0.3 ? 4 : 50;
      return { nums: ints(rand, n, -spread, spread) };
    },
  },
  {
    id: 'count-partitions-difference',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: ints(rand, n, 0, 6), d: rand() < 0.2 ? 0 : int(rand, 0, Math.floor(2.5 * n)) }),
  },
  {
    id: 'count-square-submatrices',
    sizes: [5, 10, 20, 40, 80, 160],
    make: (rand, n) => ({ grid: bits(rand, n, int(rand, Math.ceil(n / 2), n), rand() < 0.3 ? 0.95 : 0.7) }),
  },
  {
    id: 'count-subsets-sum-k',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 10), k: int(rand, 1, Math.floor(2.5 * n)) }),
  },
  {
    id: 'distinct-subsequences',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => {
      const abc = rand() < 0.4 ? 'ab' : 'abc';
      return { s: word(rand, n, abc), t: word(rand, Math.max(1, Math.floor(n / 2)), abc) };
    },
  },
  {
    id: 'dungeon-game',
    sizes: [4, 8, 16, 32, 64, 128],
    make: (rand, n) => ({ dungeon: grid(rand, n, int(rand, Math.ceil(n / 2), n), -20, rand() < 0.3 ? 20 : 5) }),
  },
  {
    id: 'edit-distance',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => {
      const [start, target] = pair(rand, n, 'abcd');
      return { start, target };
    },
  },
  {
    id: 'frog-jump',
    sizes: [10, 20, 40, 80, 160, 320],
    make: (rand, n) => ({ heights: ints(rand, n, 0, 100) }),
  },
  {
    id: 'frog-jump-k',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => ({ heights: ints(rand, n, 0, 100), k: int(rand, 1, 10) }),
  },
  {
    id: 'house-robber-circular',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => ({ money: ints(rand, n, 0, 1000) }),
  },
  {
    id: 'knapsack-01',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ weights: ints(rand, n, 1, 8), values: ints(rand, n, 1, 30), capacity: int(rand, 1, Math.floor(2.5 * n)) }),
  },
  {
    id: 'lcs',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => {
      const [a, b] = pair(rand, n, 'abcd');
      return { a, b };
    },
  },
  {
    id: 'lis',
    sizes: [6, 24, 96, 384, 1536],
    make: (rand, n) => ({ nums: ints(rand, n, -50, 50) }),
  },
  {
    id: 'longest-bitonic',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => {
      const spread = rand() < 0.3 ? 4 : 50;
      return { arr: ints(rand, n, -spread, spread) };
    },
  },
  {
    id: 'longest-palindromic-subsequence',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ s: word(rand, n, rand() < 0.3 ? 'ab' : 'abc') }),
  },
  {
    id: 'longest-repeating-substring',
    sizes: [10, 20, 40, 80, 160],
    make: (rand, n) => ({ s: word(rand, n, rand() < 0.5 ? 'ab' : 'abcdefg') }),
  },
  {
    id: 'matrix-chain',
    sizes: [6, 12, 24, 48],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 20) }),
  },
  {
    id: 'max-product-subarray',
    sizes: [12, 24, 48, 96, 192, 384, 768],
    make: (rand, n) => ({ nums: ints(rand, n, -5, 5) }),
  },
  {
    id: 'max-sum-non-adjacent',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => ({ nums: ints(rand, n, 0, 1000) }),
  },
  {
    id: 'maximum-sum-increasing-subsequence',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => ({ arr: ints(rand, n, 1, rand() < 0.5 ? 10 : 1000) }),
  },
  {
    id: 'min-cost-climbing-stairs',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => {
      const top = rand() < 0.5 ? 9 : 99;
      return { cost: Array.from({ length: n }, () => (rand() < 0.15 ? 0 : int(rand, 0, top))) };
    },
  },
  {
    id: 'min-falling-path-sum',
    sizes: [4, 8, 16, 32, 64, 128],
    make: (rand, n) => ({ grid: grid(rand, n, int(rand, Math.ceil(n / 2), n), rand() < 0.3 ? 0 : -99, 99) }),
  },
  {
    id: 'min-insert-delete',
    sizes: [7, 14, 28, 56, 112, 224],
    make: (rand, n) => {
      const [str1, str2] = pair(rand, n, rand() < 0.2 ? 'ab' : 'abc');
      return { str1, str2 };
    },
  },
  {
    id: 'min-insertions-palindrome',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ s: word(rand, n, rand() < 0.3 ? 'ab' : 'abc') }),
  },
  {
    id: 'min-subset-difference',
    sizes: [5, 10, 20, 40, 80, 160],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 6) }),
  },
  {
    id: 'minimum-path-sum',
    sizes: [4, 8, 16, 32, 64, 128],
    make: (rand, n) => ({ grid: grid(rand, n, int(rand, Math.ceil(n / 2), n), 0, 9) }),
  },
  {
    id: 'ninja-training',
    sizes: [5, 10, 20, 40, 80, 160],
    make: (rand, n) => ({ points: grid(rand, n, 3, 0, 1000) }),
  },
  {
    id: 'paint-house',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ costs: grid(rand, n, 3, 1, rand() < 0.3 ? 4 : 20) }),
  },
  {
    id: 'palindrome-partitioning-ii',
    sizes: [6, 12, 24, 48],
    make: (rand, n) => ({ s: rand() < 0.15 ? 'q'.repeat(n) : word(rand, n, rand() < 0.5 ? 'ab' : 'abc') }),
  },
  {
    id: 'partition-array-max-sum',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ arr: ints(rand, n, 0, 20), k: rand() < 0.2 ? n : int(rand, 1, n) }),
  },
  {
    id: 'partition-equal-subset',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 5) }),
  },
  {
    id: 'rod-cutting',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => ({ price: ints(rand, n, 1, 40) }),
  },
  {
    id: 'shortest-common-supersequence',
    sizes: [7, 14, 28, 56, 112, 224],
    make: (rand, n) => {
      const [str1, str2] = pair(rand, n, rand() < 0.2 ? 'ab' : 'abc');
      return { str1, str2 };
    },
  },
  {
    id: 'stock-buy-sell',
    sizes: [16, 64, 256, 1024, 4096],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 999) }),
  },
  {
    id: 'stock-cooldown',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 100) }),
  },
  {
    id: 'stock-fee',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 100), fee: rand() < 0.15 ? int(rand, 0, 100) : int(rand, 0, 12) }),
  },
  {
    id: 'stock-ii',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 100) }),
  },
  {
    id: 'stock-iii',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 100) }),
  },
  {
    id: 'stock-iv',
    sizes: [6, 12, 24, 48, 96, 192, 384],
    make: (rand, n) => ({ prices: ints(rand, n, 0, 100), k: int(rand, 0, 2) }),
  },
  {
    id: 'subset-sum-target',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: ints(rand, n, 1, 10), target: rand() < 0.1 ? 0 : int(rand, 1, Math.floor(2.5 * n)) }),
  },
  {
    id: 'target-sum',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => {
      const nums = Array.from({ length: n }, () => (rand() < 0.15 ? 0 : int(rand, 0, 8)));
      const signed = nums.reduce((s, x) => s + (rand() < 0.5 ? x : -x), 0);
      return { nums, target: rand() < 0.6 && Math.abs(signed) <= 30 ? signed : int(rand, -30, 30) };
    },
  },
  {
    id: 'triangle-min-path',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => {
      const lo = rand() < 0.3 ? 0 : -99;
      return { triangle: Array.from({ length: n }, (_, i) => ints(rand, i + 1, lo, 99)) };
    },
  },
  {
    id: 'unique-paths',
    sizes: [5, 10, 20, 40, 80, 160],
    make: (rand, n) => {
      const other = int(rand, Math.ceil(n / 2), n);
      return rand() < 0.5 ? { m: n, n: other } : { m: other, n };
    },
  },
];

