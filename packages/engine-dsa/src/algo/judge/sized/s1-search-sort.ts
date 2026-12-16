import type { SizedInput } from './types.js';

const int = (rand: () => number, lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
const strictlyIncreasing = (rand: () => number, n: number): number[] => {
  const out: number[] = [];
  let v = int(rand, -50, 0);
  for (let i = 0; i < n; i++) {
    v += int(rand, 1, 4);
    out.push(v);
  }
  return out;
};
/** n random values in [lo, hi]. */
const randList = (rand: () => number, n: number, lo: number, hi: number): number[] => Array.from({ length: n }, () => int(rand, lo, hi));
/** n random values in [lo, hi], sorted non-decreasing (repeats allowed). */
const sortedList = (rand: () => number, n: number, lo: number, hi: number): number[] => randList(rand, n, lo, hi).sort((a, b) => a - b);
/** n distinct values from [lo, hi] (needs n ≤ hi - lo + 1), sorted increasing; every subset equally likely. */
const distinctSorted = (rand: () => number, n: number, lo: number, hi: number): number[] => {
  const out: number[] = [];
  let need = n;
  for (let v = lo; v <= hi && need > 0; v++) {
    if (rand() * (hi - v + 1) < need) {
      out.push(v);
      need--;
    }
  }
  return out;
};
/** Turns a sorted list a random number of places to the right, as the rotated-array generators do. */
const rotate = (rand: () => number, vals: number[]): number[] => {
  const n = vals.length;
  const turn = rand() < 0.15 ? 0 : int(rand, 0, n - 1);
  return [...vals.slice(n - turn), ...vals.slice(0, n - turn)];
};
const pickOr = (rand: () => number, xs: ReadonlyArray<number>, p: number, other: () => number): number =>
  rand() < p && xs.length > 0 ? (xs[int(rand, 0, xs.length - 1)] ?? 0) : other();
/** An r × c grid with every row and every column non-decreasing: sort the rows, then the columns (which keeps the rows sorted). */
const sortedGrid = (rand: () => number, r: number, c: number, lo: number, hi: number): number[][] => {
  const g = Array.from({ length: r }, () => sortedList(rand, c, lo, hi));
  for (let j = 0; j < c; j++) {
    const col = g.map((row) => row[j] ?? 0).sort((a, b) => a - b);
    g.forEach((row, i) => {
      row[j] = col[i] ?? 0;
    });
  }
  return g;
};
/** A sorted list for the bound searches: non-decreasing (or strictly increasing) in -999..999, and a value that may or may not be in it. */
const boundInput = (rand: () => number, n: number, strict: boolean, field: 'x' | 'target'): Record<string, unknown> => {
  const nums = strict ? distinctSorted(rand, n, -999, 999) : sortedList(rand, n, -999, 999);
  return { nums, [field]: pickOr(rand, nums, 0.6, () => int(rand, -999, 999)) };
};

export const SIZED_S1: ReadonlyArray<SizedInput> = [
  {
    id: 'allocate-minimum-number-of-pages',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 20 : 1000;
      return { pages: randList(rand, n, 1, hi), m: rand() < 0.15 ? int(rand, 1, 10) : int(rand, 1, Math.min(n, 10)) };
    },
  },
  {
    id: 'array-upper-bound',
    sizes: [10, 40, 160, 640, 2560],
    make: (rand, n) => {
      const span = rand() < 0.6 ? 4 : 10000;
      const nums = sortedList(rand, n, -span, span);
      return { nums, target: Math.max(-10000, Math.min(10000, pickOr(rand, nums, 0.6, () => int(rand, -span - 1, span + 1)))) };
    },
  },
  {
    id: 'binary-search',
    sizes: [16, 64, 256, 1024, 4096, 16384],
    make: (rand, n) => {
      const nums = strictlyIncreasing(rand, n);
      return { nums, target: rand() < 0.5 ? (nums[int(rand, 0, n - 1)] ?? 0) : (nums[n - 1] ?? 0) + 1 };
    },
  },
  {
    id: 'book-allocation',
    sizes: [7, 14, 28, 56, 112, 224],
    make: (rand, n) => ({ pages: randList(rand, n, 1, 12), students: rand() < 0.15 ? int(rand, 1, 8) : int(rand, 1, Math.min(n, 8)) }),
  },
  {
    id: 'bubble-sort',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => ({ nums: Array.from({ length: n }, () => int(rand, -99, 99)) }),
  },
  {
    id: 'check-if-a-number-is-a-majority-element-in-a-sorted-array',
    sizes: [10, 40, 160, 640, 2560],
    make: (rand, n) => {
      const base = rand() < 0.2 ? 1_000_000_000 - 5 : 1;
      const nums = sortedList(rand, n, base, base + 4);
      return { nums, target: rand() < 0.8 ? base + int(rand, 0, 4) : int(rand, 1, 1_000_000_000) };
    },
  },
  {
    id: 'count-elements-having-at-least-k-greater-elements',
    sizes: [10, 20, 40, 80, 160, 320],
    make: (rand, n) => ({ nums: randList(rand, n, 1, rand() < 0.5 ? 5 : 1000), k: int(rand, 0, n - 1) }),
  },
  {
    id: 'count-inversions',
    sizes: [10, 20, 40, 80, 160, 320, 640],
    make: (rand, n) => ({ nums: randList(rand, n, -99, 99) }),
  },
  {
    id: 'count-occurrences-sorted',
    sizes: [12, 48, 192, 768, 3072],
    make: (rand, n) => {
      const top = rand() < 0.7 ? 5 : 99;
      const nums = sortedList(rand, n, 1, top);
      return { nums, target: pickOr(rand, nums, 0.6, () => int(rand, 1, Math.min(99, top + 1))) };
    },
  },
  {
    id: 'count-pairs-in-two-arrays',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 6 : 20;
      return { nums1: randList(rand, n, 1, hi), nums2: randList(rand, n, 1, hi) };
    },
  },
  {
    // n is the number of cells; the grid is as square as possible. Values fall by 2–3 per step away
    // from the one peak, so it stays the only peak, neighbours never tie, and values stay in 1..99.
    id: 'find-peak-2d',
    sizes: [25, 100, 225, 400, 625],
    make: (rand, n) => {
      const side = Math.round(Math.sqrt(n));
      const rows = side;
      const cols = Math.max(1, Math.round(n / side));
      const pr = int(rand, 0, rows - 1);
      const pc = int(rand, 0, cols - 1);
      return { mat: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => 99 - 2 * (Math.abs(r - pr) + Math.abs(c - pc)) - int(rand, 0, 1))) };
    },
  },
  {
    // n peaks, x 1..20 and y 1..10; about one in five repeats an earlier peak, as in the problem's own inputs.
    id: 'finding-the-number-of-visible-mountains',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => {
      const peaks: Array<[number, number]> = [];
      for (let k = 0; k < n; k++) {
        const prev = peaks[int(rand, 0, Math.max(0, k - 1))];
        if (k > 0 && rand() < 0.2 && prev !== undefined) peaks.push([prev[0], prev[1]]);
        else peaks.push([int(rand, 1, 20), int(rand, 1, rand() < 0.5 ? 4 : 10)]);
      }
      return { peaks };
    },
  },
  {
    id: 'first-last-occurrence',
    sizes: [16, 64, 256, 1024, 4096],
    make: (rand, n) => {
      const nums = sortedList(rand, n, -99, 99);
      return { nums, target: pickOr(rand, nums, 0.65, () => int(rand, -99, 99)) };
    },
  },
  {
    id: 'floor-ceil-sorted',
    sizes: [16, 64, 256, 1024, 4096],
    make: (rand, n) => {
      const nums = sortedList(rand, n, 1, 999);
      return { nums, x: pickOr(rand, nums, 0.4, () => int(rand, 1, 999)) };
    },
  },
  {
    id: 'kth-of-two-sorted',
    sizes: [8, 32, 128, 512, 2048],
    make: (rand, n) => {
      const hi = rand() < 0.4 ? 20 : 999;
      const m = int(rand, Math.ceil(n / 2), n);
      const a = sortedList(rand, m, 0, hi);
      const b = sortedList(rand, n, 0, hi);
      return { a, b, k: rand() < 0.15 ? 1 : rand() < 0.15 ? m + n : int(rand, 1, m + n) };
    },
  },
  {
    id: 'lower-bound',
    sizes: [20, 80, 320, 1280, 5120],
    make: (rand, n) => boundInput(rand, n, false, 'x'),
  },
  {
    // n is the side; rows and columns are odd so the cell count is odd.
    id: 'matrix-median',
    sizes: [5, 9, 17, 33, 65],
    make: (rand, n) => {
      const top = rand() < 0.3 ? 9 : 99;
      return { matrix: Array.from({ length: n }, () => sortedList(rand, n, 1, top)) };
    },
  },
  {
    id: 'maximum-coins-heroes-can-collect',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => {
      const top = rand() < 0.5 ? 10 : 100;
      const m = int(rand, Math.ceil(n / 2), n);
      return { heroes: randList(rand, n, 1, top), monsters: randList(rand, m, 1, top), coins: randList(rand, m, 1, 1000) };
    },
  },
  {
    id: 'median-two-sorted',
    sizes: [8, 32, 128, 512, 2048],
    make: (rand, n) => {
      const top = rand() < 0.3 ? 5 : 50;
      return { arr1: sortedList(rand, n, -top, top), arr2: sortedList(rand, int(rand, 0, n), -top, top) };
    },
  },
  {
    id: 'min-rotated',
    sizes: [12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: rotate(rand, distinctSorted(rand, n, -99, 99)) }),
  },
  {
    id: 'minimum-number-of-increasing-subsequence-to-be-removed',
    sizes: [10, 20, 40, 80, 160, 320],
    make: (rand, n) => ({ nums: randList(rand, n, 1, rand() < 0.3 ? 4 : 100) }),
  },
  {
    // n + 1 terms of a progression in 0..100,000, one inner term removed.
    id: 'missing-number-in-arithmetic-progression',
    sizes: [10, 40, 160, 640, 2560],
    make: (rand, n) => {
      const len = n + 1;
      const d = rand() < 0.1 ? 0 : int(rand, -15, 15);
      const lowStart = d < 0 ? -d * (len - 1) : 0;
      const a0 = lowStart + int(rand, 0, 200);
      const cut = int(rand, 1, len - 2);
      return { arr: Array.from({ length: len }, (_, i) => a0 + i * d).filter((_, i) => i !== cut) };
    },
  },
  {
    id: 'neighbours-within-k-distance',
    sizes: [8, 16, 32, 64, 128, 256],
    make: (rand, n) => {
      const span = rand() < 0.5 ? 10 : 1000;
      return { nums: randList(rand, n, -span, span), k: rand() < 0.15 ? int(rand, 0, 10000) : int(rand, 0, span < 100 ? 6 : 400) };
    },
  },
  {
    // n ranges, all different, 1 ≤ start < end ≤ 100.
    id: 'nested-ranges-check',
    sizes: [8, 16, 32, 64, 128, 256, 512],
    make: (rand, n) => {
      const span = n <= 40 && rand() < 0.6 ? 12 : 100;
      const seen = new Set<string>();
      const ranges: number[][] = [];
      while (ranges.length < n) {
        const a = int(rand, 1, span - 1);
        const b = int(rand, a + 1, span);
        const key = `${String(a)} ${String(b)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        ranges.push([a, b]);
      }
      return { ranges };
    },
  },
  {
    id: 'painters-partition',
    sizes: [6, 12, 24, 48, 96, 192],
    make: (rand, n) => ({ boards: randList(rand, n, 1, 15), painters: int(rand, 1, 6), time: int(rand, 1, 10) }),
  },
  {
    id: 'reverse-pairs',
    sizes: [10, 20, 40, 80, 160, 320, 640],
    make: (rand, n) => ({ nums: randList(rand, n, -99, 99) }),
  },
  {
    id: 'rotation-count',
    sizes: [12, 24, 48, 96, 192],
    make: (rand, n) => ({ nums: rotate(rand, distinctSorted(rand, n, -99, 99)) }),
  },
  {
    // n is the side; values 0 or 1, each row's 0s before its 1s.
    id: 'row-max-ones',
    sizes: [5, 10, 20, 40, 80],
    make: (rand, n) => {
      const none = rand() < 0.15;
      return {
        mat: Array.from({ length: n }, () => {
          const ones = none ? 0 : int(rand, 0, n);
          return Array.from({ length: n }, (_, j) => (j >= n - ones ? 1 : 0));
        }),
      };
    },
  },
  {
    // n is the side; every row starts above the end of the row before, values -99..99.
    id: 'search-2d-matrix',
    sizes: [5, 10, 20, 40, 80],
    make: (rand, n) => {
      const starts = distinctSorted(rand, n, -99, 99);
      const mat = starts.map((s, i) => sortedList(rand, n, s, (starts[i + 1] ?? 100) - 1).map((v, j) => (j === 0 ? s : v)).sort((a, b) => a - b));
      const all = mat.flat();
      return { mat, target: pickOr(rand, all, 0.5, () => int(rand, -99, 99)) };
    },
  },
  {
    // n is the side; every row and every column non-decreasing, values -99..99.
    id: 'search-2d-matrix-ii',
    sizes: [5, 10, 20, 40, 80],
    make: (rand, n) => {
      const matrix = sortedGrid(rand, n, n, -99, 99);
      return { matrix, target: pickOr(rand, matrix.flat(), 0.5, () => int(rand, -99, 99)) };
    },
  },
  {
    id: 'search-in-a-sorted-array-of-unknown-size',
    sizes: [12, 48, 192, 768, 3072],
    make: (rand, n) => {
      const secret = distinctSorted(rand, n, -10000, 10000);
      return { secret, target: pickOr(rand, secret, 0.5, () => int(rand, -10000, 10000)) };
    },
  },
  {
    id: 'search-insert',
    sizes: [20, 80, 320, 1280],
    make: (rand, n) => boundInput(rand, n, true, 'target'),
  },
  {
    id: 'search-rotated-i',
    sizes: [12, 24, 48, 96, 192],
    make: (rand, n) => {
      const nums = rotate(rand, distinctSorted(rand, n, -99, 99));
      return { nums, target: pickOr(rand, nums, 0.6, () => int(rand, -99, 99)) };
    },
  },
  {
    // n cells and n queries.
    id: 'shortest-distance-to-target-color',
    sizes: [10, 20, 40, 80, 160, 320, 640],
    make: (rand, n) => {
      const top = rand() < 0.3 ? 2 : 3;
      return { colors: randList(rand, n, 1, top), queries: Array.from({ length: n }, () => [int(rand, 0, n - 1), int(rand, 1, 3)]) };
    },
  },
  {
    // n is the (odd) length: (n - 1) / 2 values twice and one value once, all values distinct in -99..99.
    id: 'single-element-sorted',
    sizes: [11, 23, 47, 95, 191, 383],
    make: (rand, n) => {
      const k = (n - 1) / 2;
      const vals = distinctSorted(rand, k + 1, -99, 99);
      const lone = int(rand, 0, k);
      return { nums: vals.flatMap((v, j) => (j === lone ? [v] : [v, v])) };
    },
  },
  {
    id: 'sort-array-by-absolute-value',
    sizes: [10, 20, 40, 80, 160, 320],
    make: (rand, n) => {
      const hi = rand() < 0.5 ? 6 : 100;
      return { nums: randList(rand, n, -hi, hi) };
    },
  },
  {
    id: 'sort-characters-in-a-string',
    sizes: [20, 40, 80, 160, 320, 640],
    make: (rand, n) => {
      const pool = 'abzABZmQ09 _[!`';
      let s = '';
      for (let k = 0; k < n; k++) s += pool[int(rand, 0, pool.length - 1)] ?? 'a';
      return { s };
    },
  },
  {
    // The input is the number n itself.
    id: 'sqrt-floor',
    sizes: [40, 400, 4000, 40000, 400000, 4000000],
    make: (_rand, n) => ({ n }),
  },
  {
    id: 'tower',
    sizes: [10, 20, 40, 80, 160, 320, 640],
    make: (rand, n) => ({ nums: randList(rand, n, 1, rand() < 0.7 ? 9 : 1_000_000_000) }),
  },
  {
    id: 'upper-bound',
    sizes: [20, 80, 320, 1280, 5120],
    make: (rand, n) => boundInput(rand, n, false, 'x'),
  },
];
