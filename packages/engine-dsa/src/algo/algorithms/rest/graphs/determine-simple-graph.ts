import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly degrees: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns true when some simple undirected graph gives every vertex exactly its listed degree',
  'degrees (one wanted degree per vertex)',
  'A plain function working on a sorted copy; the input list is not changed.',
  'Checking whether a requested network (every node with a given number of links) can be built at all.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const d = Array.isArray(v['d']) ? (v['d'] as number[]) : input.degrees;
  const marks: Record<string, number> = {};
  const i = num(v['i']);
  if (i >= 0 && i < d.length) marks['i'] = i;
  const k = num(v['k']);
  if (Array.isArray(v['pre']) && k >= 1 && k <= d.length) marks['k'] = k - 1;
  const j = num(v['j']);
  if (Array.isArray(v['pre']) && j >= 1 && j <= d.length) marks['j'] = j - 1;
  const top = num(v['top']);
  const range: [number, number] | null = !Array.isArray(v['pre']) && top > 0 ? [0, Math.min(top, d.length) - 1] : null;
  return arrayViz(d, { marks, highlight: Object.values(marks), range });
}

/** Can the degrees be met? Plain backtracking: vertex 0 picks its partners among the rest, and so on. */
function buildable(degrees: ReadonlyArray<number>): boolean {
  const left = [...degrees];
  const n = left.length;
  const go = (u: number): boolean => {
    if (u === n) return true;
    const need = left[u] ?? 0;
    const pick = (from: number, still: number): boolean => {
      if (still === 0) return go(u + 1);
      for (let w = from; w < n; w++) {
        if ((left[w] ?? 0) > 0) {
          left[w] = (left[w] ?? 0) - 1;
          if (pick(w + 1, still - 1)) return true;
          left[w] = (left[w] ?? 0) + 1;
        }
      }
      return false;
    };
    left[u] = 0;
    const ok = pick(u + 1, need);
    left[u] = need;
    return ok;
  };
  return go(0);
}

export const determineSimpleGraph = problem<In, boolean>({
  id: 'determine-simple-graph',
  title: 'Determine Simple Graph',
  source: restCredit(841, 'Determine Simple Graph', [
    page('TakeUForward practice page: "Determine Simple Graph"', 'https://takeuforward.org/practice/dsa/determine-simple-graph'),
  ]),
  family: 'graph',
  catalogueIds: ['t0841'],
  fields: [
    { name: 'degrees', label: 'Degrees', hint: `One wanted degree per vertex, separated by commas: 1 to ${S(MAX_N)} numbers, each from 0 to (number of vertices − 1).` },
  ],
  limits: `1–${S(MAX_N)} vertices; each degree from 0 to n − 1. (The original allows 10^5 vertices.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['degrees'], 'degrees', { min: 1, max: MAX_N, lo: 0, hi: MAX_N - 1 });
    if (!a.ok) return a;
    const big = a.input.find((x) => x > a.input.length - 1);
    if (big !== undefined) return err('degrees', `${S(big)} is too large: with ${S(a.input.length)} vertices a degree can be at most ${S(a.input.length - 1)}.`);
    return { ok: true, input: { degrees: a.input } };
  },
  oracle({ degrees }) {
    return buildable(degrees);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic,
  brute: {
    name: 'Havel–Hakimi: build the graph greedily',
    idea: 'Take the vertex with the largest remaining degree t and join it to the t vertices with the next largest degrees, lowering each by one. Repeat on what is left. If a vertex ever needs more partners than exist, or would join one whose degree is already 0, no simple graph exists. Re-sorting every round makes it O(n² log n).',
    watch: ['d', 'top', 'i'],
    listing: `function solve({ degrees }) {
  const d = degrees.slice();
  let top = 0, i = 0;
  while (d.length > 0) {
    d.sort((a, b) => b - a);
    top = d.shift();
    if (top > d.length || d[top - 1] === 0) {
      return false;
    }
    for (i = 0; i < top; i++) {
      d[i]--;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Copies the degrees into d.', 'The rounds below remove and lower entries, and the caller\'s list must stay intact.', 'slice makes a shallow copy of the numbers.', 'Working on degrees itself would change the input.', 'Working on a copy of data you will consume.'),
      N(3, 'Declares top (the degree being placed) and the loop index i.', 'Declared early, both can be shown on every step.', 'One let statement setting both to 0.', 'Declaring them inside the loop hides them between rounds.', 'Keeping loop variables visible for tracing.'),
      N(4, 'Keeps going while some vertex is still unplaced.', 'Each round settles exactly one vertex.', 'Tests the length of d.', 'Stopping when the largest degree is 0 would finish a little earlier.', 'A greedy loop that removes one item per round.'),
      N(5, 'Sorts the remaining degrees from largest to smallest.', 'The greedy rule needs the largest one and its largest partners at the front.', 'sort with b − a puts bigger numbers first, comparing as numbers.', 'A bucket count of degrees would avoid sorting every round.', 'Re-ranking after every greedy step.'),
      N(6, 'Removes the largest degree and calls it top.', 'This vertex is placed now: it must be joined to top others.', 'shift takes the first entry off the sorted list.', 'Placing the smallest vertex first is not safe; the largest first is what the theorem proves correct.', 'Taking the most demanding item first.'),
      N(7, 'Checks whether top partners can be found.', 'There must be at least top other vertices, and the top-th largest must still want an edge (not be 0).', 'd is sorted, so if d[top − 1] is 0 so is everything after it; for top = 0 the read is undefined and harmless.', 'Lowering first and checking for negatives afterwards catches the same failure one step later.', 'Refusing an impossible greedy move.'),
      N(8, 'Returns false: no simple graph has these degrees.', 'The Havel–Hakimi theorem says the sequence works only if this greedy move works.', 'Ends the search with false.', 'Backtracking over other partner choices would be correct but exponential.', 'Rejecting an impossible request early.'),
      N(10, 'Visits the top largest remaining degrees.', 'These are the vertices the placed vertex joins.', 'i runs from 0 to top − 1 over the sorted list.', 'Choosing other partners can fail where the largest ones would succeed.', 'Applying a greedy choice.'),
      N(11, 'Lowers partner i\'s remaining degree by one.', 'The new edge uses up one of its wanted edges.', 'd[i]-- subtracts one in place.', 'Recording the edge too would give an actual graph as proof.', 'Consuming capacity in a greedy assignment.'),
      N(14, 'Returns true: every vertex was placed.', 'Each round succeeded, so the edges chosen form a simple graph with these degrees.', 'Reached only when d is empty.', 'Returning the edges chosen would show the graph itself.', 'The success end of a greedy construction.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'There are n rounds; each sorts up to n numbers (O(n log n)) and lowers up to n of them. The copy d holds n numbers.' },
  },
  optimal: {
    name: 'Erdős–Gallai check with prefix sums',
    idea: 'Sort the degrees from largest to smallest. A simple graph exists exactly when the total is even and, for every k, the k largest degrees add up to at most k(k − 1) plus the sum of min(d, k) over the other vertices. Prefix sums and a pointer that only moves left check every k in one pass.',
    watch: ['d', 'pre', 'k', 'j', 'rhs'],
    listing: `function solve({ degrees }) {
  const d = degrees.slice().sort((a, b) => b - a);
  const n = d.length;
  const pre = [0];
  let k = 0, j = n, rhs = 0;
  for (k = 0; k < n; k++) {
    pre.push(pre[k] + d[k]);
  }
  if (pre[n] % 2 === 1) {
    return false;
  }
  for (k = 1; k <= n; k++) {
    while (j > 0 && d[j - 1] < k) {
      j--;
    }
    rhs = k * (k - 1) + k * Math.max(0, j - k) + pre[n] - pre[Math.max(j, k)];
    if (pre[k] > rhs) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the degrees sorted from largest to smallest, d.', 'The condition talks about "the k largest degrees", which become the first k entries.', 'slice copies, then sort with b − a orders numbers descending.', 'Counting sort would make this O(n), since degrees are below n.', 'Preparing data for a prefix-sum test.'),
      N(3, 'Reads the number of vertices n.', 'The loops and the total need it.', 'The length of d.', 'Using degrees.length is the same number.', 'Setting up a scan.'),
      N(4, 'Starts the prefix sums with pre[0] = 0.', 'pre[k] will be the sum of the k largest degrees.', 'An array holding one 0; the loop appends the rest.', 'Recomputing each sum from scratch would cost O(n) per k.', 'Prefix sums for fast range totals.'),
      N(5, 'Declares k, the pointer j and the right-hand side rhs.', 'Declared early, they can be shown on every step.', 'k starts at 0, j at n (everything counted as "big"), rhs at 0.', 'Declaring them in the loops hides them between passes.', 'Keeping loop variables visible for tracing.'),
      N(6, 'Walks the sorted degrees once.', 'Each prefix sum needs the one before it.', 'k runs from 0 to n − 1.', 'reduce could build them, but a loop shows each step.', 'Building prefix sums.'),
      N(7, 'Appends the sum of the first k + 1 degrees.', 'pre[k + 1] = pre[k] + d[k].', 'push adds the new running total.', 'Storing sums in place over d would lose the degrees needed later.', 'Building prefix sums.'),
      N(9, 'Checks whether the total degree is odd.', 'Every edge adds 2 to the total (one to each end), so an odd total is impossible.', 'pre[n] is the total; % 2 gives its remainder.', 'Leaving the parity to the main test would miss it: Erdős–Gallai needs an even total as a separate rule.', 'The handshake rule: degrees add up to twice the edges.'),
      N(10, 'Returns false: an odd total cannot come from edges.', 'No graph at all, simple or not, has an odd degree total.', 'Ends with false.', 'Continuing would only waste work.', 'Rejecting early on a parity rule.'),
      N(12, 'Tries every k, the size of the "top group".', 'The theorem needs the inequality for each k from 1 to n.', 'k runs from 1 to n.', 'Checking only k up to the largest degree is enough, a small saving.', 'The main loop of the Erdős–Gallai test.'),
      N(13, 'Moves j left while the degree before it is below k.', 'Afterwards j counts the vertices whose degree is at least k.', 'k only grows, so j only moves left: n steps in total over the whole loop.', 'A binary search for each k would cost O(log n) per k.', 'A monotone pointer replacing repeated searches.'),
      N(14, 'Shrinks the "degree ≥ k" block by one.', 'd[j − 1] is below k, so it no longer counts as big.', 'j decreases by one.', 'Recounting from scratch for every k would cost O(n) each.', 'Advancing a monotone pointer.'),
      N(16, 'Computes the most edge-ends the top k vertices can possibly use.', 'They can be joined to each other at most k(k − 1)/2 times (k(k − 1) ends), and each other vertex v can take min(d_v, k) more.', 'Among indexes k..n − 1, the ones below j have d ≥ k and give k each; the rest give their own degree, read from the prefix sums.', 'Summing min(d_v, k) with a loop for each k is the simple O(n²) version.', 'Bounding a demand by the capacity available.'),
      N(17, 'Checks whether the top k want more than that.', 'If they do, no simple graph can satisfy them.', 'Compares the prefix sum pre[k] with rhs.', 'Checking ≥ instead of > would wrongly reject sequences that fit exactly.', 'Testing a necessary condition.'),
      N(18, 'Returns false: the k largest degrees are too greedy.', 'This k breaks the Erdős–Gallai condition.', 'Ends with false.', 'Collecting every failing k would explain more but is not asked.', 'Rejecting at the first violated condition.'),
      N(21, 'Returns true: the sequence is graphical.', 'Even total plus every inequality holding is enough, by the Erdős–Gallai theorem.', 'Reached only after all k pass.', 'Actually building the graph (Havel–Hakimi) would give a witness, at more cost.', 'The success end of a theorem check.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n); the prefix sums and the k loop are O(n), since j moves left at most n times in total. The copy and prefix sums hold O(n) numbers.' },
  },
  teaching: {
    statement: 'You are given a list of n wanted degrees, one per vertex. Decide whether a simple undirected graph exists in which vertex i has exactly degrees[i] edges. Simple means no edge from a vertex to itself and at most one edge between any two vertices.',
    inputFormat: 'degrees: n whole numbers (1 to 8 of them here), each from 0 to n − 1.',
    outputFormat: 'true if such a simple graph exists, false if no simple graph has these degrees.',
    intuition: 'Two quick facts rule out many lists: the total must be even (each edge gives two ends), and a vertex cannot want more edges than there are other vertices willing to take one. Havel–Hakimi turns the second idea into a greedy build; Erdős–Gallai turns it into a set of inequalities you can check after sorting.',
    bruteForce: 'Havel–Hakimi: repeatedly sort, take the largest degree t, join it to the next t largest and lower them by one; fail if that is impossible. O(n² log n).',
    optimal: 'Erdős–Gallai: sort descending, check the even total, then for every k check that the k largest add up to at most k(k − 1) + Σ min(d_i, k) over the rest, using prefix sums and a moving pointer: O(n log n) (O(n) with counting sort).',
    edgeCases: ['A single vertex with degree 0 → true (one lonely vertex).', 'All degrees 0 → true: the graph with no edges.', 'An odd total, like 1, 1, 1 → false.', 'An even total can still fail: 3, 3, 1, 1 needs too many edges among the two big vertices.'],
    mistakes: ['Checking only that the total is even.', 'Forgetting "simple": with repeated edges allowed, 2, 0 would be possible with a self-loop; here it is not.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['Each edge adds how much to the sum of all degrees?', 'The vertex with the largest degree has to be joined to someone: who is the safest choice?', 'For the k most demanding vertices, how many of their edge-ends can the rest of the graph absorb?'],
    interview: 'Name the two classic tools: Havel–Hakimi (constructive, easy to explain, O(n² log n) or O(n²) with buckets) and Erdős–Gallai (a pure check, O(n log n) after sorting). Start with the parity test either way.',
  },
  examples: [
    { name: 'A buildable sequence', raw: { degrees: '2, 3, 1, 2, 2' }, why: 'Total 10 is even and every check passes; Havel–Hakimi takes several rounds and finishes with all zeros: true.' },
    { name: 'Even total, still impossible', raw: { degrees: '1, 3, 3, 1' }, why: 'The two vertices of degree 3 must each touch all three others, so the degree-1 vertices would get two edges each: false.' },
    { name: 'Odd total', raw: { degrees: '1, 1, 1' }, why: 'Three edge-ends cannot be paired into edges: false at the parity check.' },
    { name: 'One isolated vertex', raw: { degrees: '0' }, why: 'The smallest case: a single vertex with no edges is a simple graph: true.' },
    { name: 'Triangle plus a loner', raw: { degrees: '2, 0, 2, 2' }, why: 'Three vertices form a triangle and one has no edges; the zero moves the pointer j: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    if (rand() < 0.5) {
      const deg = new Array<number>(n).fill(0);
      const p = rand();
      for (let u = 0; u < n; u++) {
        for (let v = u + 1; v < n; v++) {
          if (rand() < p) {
            deg[u] = (deg[u] ?? 0) + 1;
            deg[v] = (deg[v] ?? 0) + 1;
          }
        }
      }
      return { degrees: deg.join(', ') };
    }
    return { degrees: Array.from({ length: n }, () => S(randInt(rand, 0, n - 1))).join(', ') };
  },
});
