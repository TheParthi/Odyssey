import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly sequences: number[][];
}

const MAX_N = 8;
const MAX_SEQ = 6;

/** True when `sub` appears in `full` in the same order (not necessarily side by side). */
function isSubsequence(sub: ReadonlyArray<number>, full: ReadonlyArray<number>): boolean {
  let k = 0;
  for (const x of full) if (k < sub.length && sub[k] === x) k++;
  return k === sub.length;
}

function sequenceLines(raw: string | undefined, nums: ReadonlyArray<number>): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('sequences', 'Enter at least one sequence: numbers separated by spaces, one sequence per line.');
  if (parts.length > MAX_SEQ) return err('sequences', `${S(parts.length)} sequences is over the limit of ${S(MAX_SEQ)}.`);
  const out: number[][] = [];
  const seen = new Set<string>();
  for (const [i, p] of parts.entries()) {
    const seq = intList(p, 'sequences', { min: 1, max: MAX_N, lo: 1, hi: nums.length });
    if (!seq.ok) return err('sequences', `Sequence ${S(i + 1)}: ${seq.errors[0]?.message ?? 'not a list of numbers.'}`);
    if (!isSubsequence(seq.input, nums)) return err('sequences', `Sequence ${S(i + 1)} (${seq.input.join(' ')}) must appear inside nums in the same order.`);
    const key = seq.input.join(' ');
    if (seen.has(key)) return err('sequences', `Sequence ${S(i + 1)} (${key}) is listed twice; each sequence must be different.`);
    seen.add(key);
    out.push(seq.input);
  }
  return { ok: true, input: out };
}

const header = solveNote(
  'returns true when nums is the one and only shortest sequence that contains every given sequence in order',
  'nums (a permutation of 1…n) and sequences (lists that each appear inside nums in order)',
  'A plain function is enough; the order rules are built inside it.',
  'Checking that partial orderings, such as build steps or event logs, pin down exactly one full order.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const where = (x: number | null): number | null => (x === null ? null : input.nums.indexOf(x) >= 0 ? input.nums.indexOf(x) : null);
  const marks: Record<string, number> = {};
  const pv = where(at(v['v']));
  const pw = where(at(v['w']));
  if (pv !== null) marks['v'] = pv;
  if (pw !== null) marks['w'] = pw;
  if (Array.isArray(v['placed'])) {
    const placed = (v['placed'] as unknown[]).flatMap((f, x) => (f === true ? [x] : []));
    return arrayViz(input.nums, { marks, settled: placed.map(where).filter((x): x is number => x !== null), highlight: Object.values(marks) });
  }
  const queued = list(v['queue']).map(where).filter((x): x is number => x !== null);
  return arrayViz(input.nums, { marks, highlight: queued });
}

export const sequenceReconstruction = problem<In, boolean>({
  id: 'sequence-reconstruction',
  title: 'Sequence Reconstruction',
  source: restCredit(588, 'Sequence Reconstruction', [
    tufPage('sequence-reconstruction', 'Sequence Reconstruction'),
    doocs(444, 'Sequence Reconstruction'),
    leetcode('sequence-reconstruction', 444, 'Sequence Reconstruction'),
  ]),
  family: 'graph',
  catalogueIds: ['t0588'],
  fields: [
    { name: 'nums', label: 'nums', hint: `The numbers 1 to n in some order, each once (n from 1 to ${S(MAX_N)}).` },
    { name: 'sequences', label: 'Sequences', hint: `One sequence per line, numbers separated by spaces. Each must appear inside nums in the same order; up to ${S(MAX_SEQ)} different sequences.`, multiline: true },
  ],
  limits: `n from 1 to ${S(MAX_N)}; 1–${S(MAX_SEQ)} different sequences of 1–${S(MAX_N)} numbers, each appearing inside nums in order. (The original allows n up to 10⁴ and 10⁵ numbers in all the sequences together.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 1, hi: MAX_N });
    if (!a.ok) return a;
    const sorted = [...a.input].sort((x, y) => x - y);
    if (sorted.some((x, i) => x !== i + 1)) return err('nums', `nums must hold each of 1 to ${S(a.input.length)} exactly once.`);
    const seqs = sequenceLines(raw['sequences'], a.input);
    if (!seqs.ok) return seqs;
    return { ok: true, input: { nums: a.input, sequences: seqs.input } };
  },
  oracle({ nums, sequences }) {
    const pairs = new Set<string>();
    for (const s of sequences) for (let i = 1; i < s.length; i++) pairs.add(`${S(s[i - 1] as number)}>${S(s[i] as number)}`);
    for (let i = 1; i < nums.length; i++) if (!pairs.has(`${S(nums[i - 1] as number)}>${S(nums[i] as number)}`)) return false;
    return true;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic,
  brute: {
    name: 'Count the orders that obey every sequence (stop at two)',
    idea: 'Turn each sequence into rules "x must come before y". Build orders of 1…n one number at a time, only adding a number whose required predecessors are already placed, and count the complete orders. nums is the unique answer exactly when there is one such order, so the search can stop once it finds a second.',
    watch: ['before', 's', 'p', 'placed', 'found', 'size', 'v'],
    listing: `function solve({ nums, sequences }) {
  const n = nums.length;
  const before = Array.from({ length: n + 1 }, () => []);
  let s = [];
  let p = 0;
  for (s of sequences) {
    for (p = 1; p < s.length; p++) {
      before[s[p]].push(s[p - 1]);
    }
  }
  const placed = new Array(n + 1).fill(false);
  let found = 0;
  function extend(size) {
    if (size === n) {
      found++;
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (found < 2 && !placed[v] && before[v].every((w) => placed[w])) {
        placed[v] = true;
        extend(size + 1);
        placed[v] = false;
      }
    }
  }
  extend(0);
  return found === 1;
}`,
    notes: [
      header,
      N(2, 'Stores n, how many numbers there are.', 'Orders are complete when they hold n numbers.', 'Reads nums.length once.', 'Reading nums.length each time is the same, just longer.', 'Naming the size of the input.'),
      N(3, 'Creates before[x], the numbers that must come right before x somewhere.', 'Each neighbouring pair in a sequence is an ordering rule.', 'n + 1 empty lists so numbers 1…n index directly (slot 0 unused).', 'Subtracting 1 everywhere would save one slot but clutter every line.', 'Storing ordering rules as a graph.'),
      N(4, 'Declares s, the sequence being read.', 'Declared before the loop so the picture can show it.', 'Starts as an empty array.', 'for (const s of …) would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(5, 'Declares p, the position inside s.', 'Each p names the pair s[p - 1], s[p].', 'Starts at 0; the loop sets it.', 'let inside the for header would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(6, 'Takes each sequence in turn.', 'Every sequence contributes its own rules.', 'for…of over sequences fills s.', 'An index loop works the same.', 'Reading every constraint.'),
      N(7, 'Walks over neighbouring pairs of s.', 'Only side-by-side pairs are needed; longer gaps follow from them.', 'p runs from 1 to the last index.', 'Adding a rule for every pair (not only neighbours) is correct but wasteful.', 'Turning a sequence into edges.'),
      N(8, 'Records that s[p - 1] must come before s[p].', 'Any valid order must respect this rule.', 'push adds s[p - 1] to before[s[p]].', 'A Set per number would drop repeated rules.', 'Adding a directed edge.'),
      N(11, 'Marks every number as not yet placed.', 'The search builds orders left to right.', 'n + 1 false values, slot 0 unused.', 'A bit mask works too for small n.', 'Tracking used items in backtracking.'),
      N(12, 'Starts the count of complete valid orders at 0.', 'The answer is whether exactly one exists.', 'A plain counter.', 'Collecting the orders themselves would cost memory for nothing.', 'Counting solutions in backtracking.'),
      N(13, 'Defines extend(size): add numbers until the order holds n of them.', 'Trying each allowed next number lists every valid order.', 'A nested recursive function; size is how many are placed.', 'Generating all n! permutations and filtering is far slower.', 'Backtracking over orders.'),
      N(14, 'Checks whether the order is complete.', 'A complete order obeying every rule is one valid answer.', 'Compares size with n.', 'Checking the rules only here (instead of while building) explores many dead ends.', 'The base case of a backtracking search.'),
      N(15, 'Counts one more valid order.', 'Two or more means nums is not the only answer.', 'found++ adds one.', 'Comparing the order with nums is unnecessary: nums is always valid.', 'Counting solutions.'),
      N(16, 'Goes back to try other choices.', 'This order is finished.', 'A bare return ends this call.', 'Returning a count instead of using found is another common shape.', 'Leaving a recursive call.'),
      N(18, 'Tries each number v as the next one.', 'Any number whose rules are met could come next.', 'v runs from 1 to n.', 'Keeping a list of ready numbers avoids scanning all n each time.', 'Listing choices in backtracking.'),
      N(19, 'Checks: fewer than two orders so far, v unused, and all of v\'s predecessors placed.', 'Only such a v can come next; after two orders the answer is known.', 'found < 2, placed[v] false, and every number in before[v] already placed.', 'Leaving out found < 2 would count every order, which can be n! of them.', 'Pruning a backtracking search.'),
      N(20, 'Places v as the next number.', 'The rest of the order is built after it.', 'Sets placed[v] to true.', 'Copying the placed array per call avoids the undo but costs more.', 'Making a choice in backtracking.'),
      N(21, 'Builds the rest of the order after v.', 'Every completion is counted inside.', 'Recursive call with size + 1.', 'An explicit stack would avoid recursion on huge inputs.', 'Recursing in backtracking.'),
      N(22, 'Removes v again.', 'The next choice at this position must start from the same state.', 'Sets placed[v] back to false.', 'Forgetting this undo makes later branches see v as used.', 'Undoing a choice in backtracking.'),
      N(26, 'Starts building orders from an empty one.', 'After it returns, found holds 0, 1 or 2.', 'One call with size 0.', 'A loop over first numbers does the same.', 'Kicking off a recursive search.'),
      N(27, 'Returns whether exactly one valid order exists.', 'nums is always valid, so one order means it is the only one.', 'Compares found with 1.', 'found < 2 would also accept 0, which cannot happen here.', 'Turning a count into a yes/no answer.'),
    ],
    complexity: { time: 'O(n·(n + L))', space: 'O(n + L)', reason: 'Because any valid partial order can be completed, the search walks at most two orders of n steps; each step scans n numbers and checks their rules (L rules in all).' },
  },
  optimal: {
    name: 'Topological sort that must never have a choice',
    idea: 'Turn neighbouring pairs into edges and run Kahn\'s topological sort. The order is unique exactly when, at every moment, only one number is ready (has no unplaced predecessor). If two are ever ready at once, they could swap, so nums is not the only answer.',
    watch: ['next', 'indeg', 's', 'p', 'queue', 'v', 'w'],
    listing: `function solve({ nums, sequences }) {
  const n = nums.length;
  const next = Array.from({ length: n + 1 }, () => []);
  const indeg = new Array(n + 1).fill(0);
  let s = [];
  let p = 0;
  for (s of sequences) {
    for (p = 1; p < s.length; p++) {
      next[s[p - 1]].push(s[p]);
      indeg[s[p]]++;
    }
  }
  const queue = [];
  let v = 0;
  let w = 0;
  for (v = 1; v <= n; v++) {
    if (indeg[v] === 0) {
      queue.push(v);
    }
  }
  while (queue.length > 0) {
    if (queue.length > 1) {
      return false;
    }
    v = queue.shift();
    for (w of next[v]) {
      indeg[w]--;
      if (indeg[w] === 0) {
        queue.push(w);
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Stores n, how many numbers there are.', 'The graph has one node per number 1…n.', 'Reads nums.length once.', 'Reading nums.length each time is the same, just longer.', 'Naming the size of the input.'),
      N(3, 'Creates next[x], the numbers that must come after x.', 'Kahn\'s algorithm follows edges forward from each placed number.', 'n + 1 empty lists, slot 0 unused, so numbers index directly.', 'Subtracting 1 everywhere would save a slot but clutter every line.', 'Adjacency lists of a directed graph.'),
      N(4, 'Creates indeg[x], how many rules still say something comes before x.', 'A number is ready to place when its count is 0.', 'An array of n + 1 zeros, slot 0 unused.', 'Recounting predecessors each time would be slower.', 'In-degrees for Kahn\'s algorithm.'),
      N(5, 'Declares s, the sequence being read.', 'Declared before the loop so the picture can show it.', 'Starts as an empty array.', 'for (const s of …) would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares p, the position inside s.', 'Each p names the pair s[p - 1], s[p].', 'Starts at 0; the loop sets it.', 'let inside the for header would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(7, 'Takes each sequence in turn.', 'Every sequence adds its own rules.', 'for…of over sequences fills s.', 'An index loop works the same.', 'Reading every constraint.'),
      N(8, 'Walks over neighbouring pairs of s.', 'Side-by-side pairs are the only rules needed.', 'p runs from 1 to the last index.', 'Adding every pair of the sequence is correct but quadratic.', 'Turning a sequence into edges.'),
      N(9, 'Adds the edge s[p - 1] → s[p].', 's[p - 1] must be placed before s[p].', 'push onto next[s[p - 1]].', 'A Set would drop repeated edges; counting them twice is also fine as long as indeg matches.', 'Adding a directed edge.'),
      N(10, 'Adds one to s[p]\'s count of predecessors.', 's[p] cannot be placed until s[p - 1] is.', 'indeg[s[p]]++ adds one to the count.', 'Forgetting this line makes every number look ready.', 'Counting in-degrees.'),
      N(13, 'Creates the queue of numbers ready to be placed.', 'Kahn\'s algorithm places only numbers with no waiting predecessor.', 'An empty array used first-in, first-out.', 'A stack works for plain topological sort; here only its size matters.', 'Kahn\'s ready queue.'),
      N(14, 'Declares v, the number being checked or placed.', 'Declared before the loops so the picture can show it.', 'Starts at 0; the loops set it.', 'A separate name per loop works too.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Declares w, a number that must follow v.', 'Its count drops when v is placed.', 'Starts at 0; the inner loop sets it.', 'for (const w of …) would hide it outside the loop.', 'Keeping loop variables visible for tracing.'),
      N(16, 'Checks every number for being ready at the start.', 'Numbers with no predecessors can go first.', 'v runs from 1 to n.', 'Scanning nums instead gives the same set in another order.', 'Seeding Kahn\'s algorithm.'),
      N(17, 'Checks whether v has no predecessor.', 'Only then may it be first.', 'Compares indeg[v] with 0.', 'A number missing from every sequence also has count 0 and is ready, which makes two choices.', 'Finding sources of a directed graph.'),
      N(18, 'Adds v to the ready queue.', 'It can be placed now.', 'push appends v to the queue.', 'unshift would change the order but not the size.', 'Enqueuing in Kahn\'s algorithm.'),
      N(21, 'Keeps going while some number is ready.', 'When none is left, every number has been placed.', 'Checks the queue length.', 'Counting placed numbers and comparing with n checks for cycles, which cannot occur here.', 'The main loop of Kahn\'s algorithm.'),
      N(22, 'Checks whether two or more numbers are ready at once.', 'Then either could come next, so more than one order fits every sequence.', 'Compares the queue length with 1.', 'Comparing the placed order with nums afterwards is the other common check.', 'Testing uniqueness of a topological order.'),
      N(23, 'Returns false: nums is not the only shortest answer.', 'Two ready numbers could swap places in a valid order.', 'Leaves the function at once.', 'Continuing would only confirm what is already known.', 'Failing fast once the answer is known.'),
      N(25, 'Takes the only ready number and places it.', 'It must come next in the one valid order.', 'shift removes and returns the first entry.', 'pop works equally since the queue holds one number.', 'Dequeuing in Kahn\'s algorithm.'),
      N(26, 'Looks at each number w that must follow v.', 'Placing v removes one waiting rule from each of them.', 'for…of over next[v], filling w.', 'Scanning all edges each time would cost L per placement.', 'Following edges from a placed node.'),
      N(27, 'Removes one predecessor from w\'s count.', 'v is placed, so that rule is satisfied.', 'indeg[w]-- subtracts one.', 'Removing edges from a list would be slower.', 'Updating in-degrees.'),
      N(28, 'Checks whether w has no predecessor left.', 'Then w is ready to be placed.', 'Compares indeg[w] with 0.', 'Checking before decrementing would be off by one.', 'Detecting newly ready nodes.'),
      N(29, 'Adds w to the ready queue.', 'It can come next.', 'push appends w to the queue.', 'Placing w immediately would skip the uniqueness check.', 'Enqueuing in Kahn\'s algorithm.'),
      N(33, 'Returns true: there was never a choice, so the order is unique.', 'nums fits every sequence, so the one forced order is nums itself.', 'A plain return of true.', 'Building the order and comparing it with nums is a safer check if inputs could break the promise.', 'The success end of a uniqueness test.'),
    ],
    complexity: { time: 'O(n + L)', space: 'O(n + L)', reason: 'Building the graph reads every number of every sequence once (L in all); Kahn\'s algorithm places each number once and follows each edge once. The edge lists hold up to L entries.' },
  },
  teaching: {
    statement: 'nums is an arrangement of the numbers 1 to n. You are also given some sequences, each of which appears inside nums in the same order (not necessarily side by side). Decide whether nums is the only shortest sequence that contains every given sequence in its order.',
    inputFormat: 'nums: the numbers 1 to n in some order. sequences: one or more lists of numbers, one per line, each appearing inside nums in order.',
    outputFormat: 'true if nums is the one and only shortest common supersequence of the sequences, otherwise false.',
    intuition: 'Each sequence says which number comes before which. Together these rules form a directed graph, and every valid arrangement is a topological order of it. nums is the only answer when the rules leave no freedom: at each step exactly one number is ready to come next.',
    bruteForce: 'Build orders one number at a time, adding only numbers whose predecessors are placed, and count the complete orders, stopping at two: about O(n·(n + L)).',
    optimal: 'Kahn\'s topological sort on the neighbouring-pair edges; answer false the moment two numbers are ready together: O(n + L) time and memory. Equivalently, every neighbouring pair of nums must appear side by side in some sequence.',
    edgeCases: ['n = 1 with the sequence [1]: the answer is true.', 'A number that appears in no sequence: it is ready from the start alongside another, so false.', 'Single-number sequences add no order rules.', 'The same pair appearing in several sequences must not break the counting.'],
    mistakes: ['Only checking that nums obeys the sequences, which is always true here, instead of checking uniqueness.', 'Forgetting numbers that appear in no sequence.', 'Adding rules for every pair in a sequence (quadratic) when neighbouring pairs are enough.'],
    hints: ['What does a single sequence tell you about which number may come next?', 'In a topological sort, when do you have a choice about which node goes next?'],
    interview: 'Clarify that each sequence is promised to fit inside nums. Model neighbouring pairs as edges, run Kahn\'s algorithm and fail when the queue ever holds two numbers. Mention the one-line check that each neighbouring pair of nums appears side by side in some sequence.',
  },
  examples: [
    { name: 'Rules pin down the order', raw: { nums: '3, 1, 4, 2', sequences: '3 1 4\n4 2' }, why: 'The pairs 3→1, 1→4 and 4→2 chain every number, so nums is the only answer.' },
    { name: 'Two numbers could swap', raw: { nums: '2, 4, 1, 3', sequences: '2 4\n2 1 3' }, why: 'Nothing orders 4 against 1, so after 2 both are ready: false.' },
    { name: 'One number', raw: { nums: '1', sequences: '1' }, why: 'The smallest case: one number, one single-number sequence: true.' },
    { name: 'A number left out', raw: { nums: '1, 2, 3', sequences: '1 2' }, why: '3 is in no sequence, so the shortest answer would not even contain it: false.' },
    { name: 'Repeated pairs', raw: { nums: '5, 2, 3, 1, 4', sequences: '5 2 3\n2 3 1\n5 1 4\n3 4' }, why: 'The pair 2→3 appears twice and 1 and 4 have two predecessors each; the order is still forced: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = nums[i] as number;
      nums[i] = nums[j] as number;
      nums[j] = t;
    }
    const seqs: number[][] = [];
    if (rand() < 0.45) {
      let start = 0;
      while (start < n && seqs.length < MAX_SEQ - 1) {
        const end = Math.min(n, start + randInt(rand, 1, 4));
        seqs.push(nums.slice(start === 0 ? 0 : start - 1, end));
        start = end;
      }
    }
    const extra = randInt(rand, seqs.length === 0 ? 1 : 0, 2);
    for (let e = 0; e < extra && seqs.length < MAX_SEQ; e++) {
      const pick = nums.filter(() => rand() < 0.6);
      seqs.push(pick.length > 0 ? pick : [nums[randInt(rand, 0, n - 1)] as number]);
    }
    const unique = [...new Map(seqs.map((q) => [q.join(' '), q])).values()];
    return { nums: nums.join(', '), sequences: unique.map((q) => q.join(' ')).join('\n') };
  },
});
