import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Query = [string, number];

interface In {
  readonly nums: number[];
  readonly queries: Query[];
}

const header = solveNote(
  'answers each "?" query with the number whose factor chain is longest (smallest number on ties)',
  'nums (the starting numbers) and queries (a list of [operation, value] pairs)',
  'A function with small helper functions inside keeps the whole idea in one listing.',
  'Priority bookkeeping: a live collection where the "best" item is asked for and removed again and again.',
);

function parseQueries(raw: string | undefined, start: number): Parsed<Query[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('queries', 'Enter at least one query: "+ x" adds x, "?" asks for the best number, "-" removes it. Separate queries with commas.');
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > 8) return err('queries', `${S(parts.length)} queries is over the limit of 8.`);
  const out: Query[] = [];
  let size = start;
  for (const p of parts) {
    const add = /^\+\s*(\d+)$/.exec(p);
    if (add !== null) {
      const x = Number(add[1]);
      if (x < 1 || x > 100) return err('queries', `"${p}": added numbers must be from 1 to 100.`);
      out.push(['+', x]);
      size++;
    } else if (p === '?' || p === '-') {
      if (size === 0) return err('queries', `"${p}" comes when no numbers are left; "?" and "-" need at least one number present.`);
      out.push([p, 1]);
      if (p === '-') size--;
    } else {
      return err('queries', `"${p}" is not a query. Use "+ x", "?" or "-".`);
    }
  }
  if (!out.some(([op]) => op === '?')) return err('queries', 'Include at least one "?" query, otherwise there is nothing to answer.');
  return { ok: true, input: out };
}

/** Number of divisors by trying every candidate (the oracle's own, slow way). */
function divisorCount(x: number): number {
  let c = 0;
  for (let d = 1; d <= x; d++) if (x % d === 0) c++;
  return c;
}

function chainOf(x: number): number {
  let len = 0;
  let y = x;
  while (y !== divisorCount(y)) {
    y = divisorCount(y);
    len++;
  }
  return len;
}

function heapViz(v: Readonly<Record<string, unknown>>): Viz {
  const heap = Array.isArray(v['heap']) ? (v['heap'] as Array<[number, number]>) : [];
  const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
  const highlight: number[] = [];
  for (const k of ['c', 'p', 'pick', 'k']) {
    const at = v[k];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  return {
    kind: 'heap',
    values: heap.map((e) => e[1]),
    highlight,
    pending: heap.map((e) => `${S(e[1])}: chain ${S(e[0])}`),
    output: out,
  };
}

export const longestFactorChain = problem<In, number[]>({
  id: 'longest-factor-chain',
  title: 'Longest Factor Chain',
  source: restCredit(982, 'Longest Factor Chain', [tufPage('longest-factor-chain', 'Longest Factor Chain')]),
  family: 'heap',
  catalogueIds: ['t0982'],
  fields: [
    { name: 'nums', label: 'Starting numbers', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 8 of them.' },
    { name: 'queries', label: 'Queries', hint: '"+ x" adds x (1 to 100), "?" asks for the best number, "-" removes it. Separate with commas; 1 to 8 queries, at least one "?".' },
  ],
  limits: '1–8 starting numbers and 1–8 queries; numbers from 1 to 100. "?" and "-" only when a number is present, and at least one "?". (The original allows 100,000 numbers up to 100,000 and 100,000 queries; small values keep every divisor count readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    let live = [...nums];
    const answers: number[] = [];
    const rank = (x: number, y: number): number => chainOf(y) - chainOf(x) || x - y;
    for (const [op, x] of queries) {
      if (op === '+') {
        live = [...live, x];
        continue;
      }
      const best = [...live].sort(rank)[0] ?? 0;
      if (op === '?') answers.push(best);
      else live.splice(live.indexOf(best), 1);
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v) {
    if (Array.isArray(v['heap'])) return heapViz(v);
    const items = Array.isArray(v['items']) ? (v['items'] as Array<[number, number]>) : [];
    const marks: Record<string, number> = {};
    if (typeof v['best'] === 'number' && v['best'] < items.length) marks['best'] = v['best'];
    if (typeof v['i'] === 'number' && v['i'] < items.length) marks['i'] = v['i'];
    return arrayViz(items.map((e) => e[1]), { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Scan the whole list on every query',
    idea: 'Keep every number in a plain list next to its chain length. For "?" and "-", walk the whole list to find the longest chain (smallest number on ties). Each query costs a full scan, and each removal shifts the list.',
    watch: ['x', 'len', 'count', 'd', 'v', 'items', 'out', 'op', 'best', 'i'],
    listing: `function solve({ nums, queries }) {
  function chainLength(x) {
    let len = 0;
    while (x > 2) {
      let count = 0;
      for (let d = 1; d * d <= x; d++) {
        if (x % d === 0) {
          count += d * d === x ? 1 : 2;
        }
      }
      x = count;
      len++;
    }
    return len;
  }
  const items = [];
  for (const v of nums) {
    items.push([chainLength(v), v]);
  }
  const out = [];
  for (const [op, x] of queries) {
    if (op === '+') {
      items.push([chainLength(x), x]);
      continue;
    }
    let best = 0;
    for (let i = 1; i < items.length; i++) {
      if (items[i][0] > items[best][0] || (items[i][0] === items[best][0] && items[i][1] < items[best][1])) {
        best = i;
      }
    }
    if (op === '?') {
      out.push(items[best][1]);
    } else {
      items.splice(best, 1);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Declares chainLength, which counts the steps from x down to 2.', 'Every number is ranked by this length.', 'Each step replaces x with its number of divisors.', 'Computing it inside the query loop each time would repeat the work for every scan.', 'A small helper that scores an item.'),
      N(3, 'Starts the step count at 0.', 'A number already at 2 (or 1) has a chain of length 0.', 'A plain counter.', 'Recursion with a +1 per call works too but adds frames.', 'Counting the steps of an iteration.'),
      N(4, 'Keeps stepping while x is above 2.', 'Every number above 2 has fewer divisors than itself, so x keeps shrinking until it reaches 2; 1 and 2 map to themselves and stop the chain.', 'Re-tested after each replacement.', 'Stopping only at exactly 2 would loop forever on 1, which never changes.', 'Iterating a shrinking function to a fixed point.'),
      N(5, 'Starts this step\'s divisor count at 0.', 'The next value of x is how many divisors x has.', 'Reset for every step of the chain.', 'Nothing simpler.', 'Counting with a fresh counter per round.'),
      N(6, 'Tries every d whose square is at most x.', 'Divisors come in pairs d and x / d, and one of each pair is at most √x.', 'd runs from 1 while d * d <= x.', 'Trying every d up to x is simpler but takes x steps instead of √x.', 'Counting divisors in √x time.'),
      N(7, 'Checks whether d divides x.', 'Only divisors are counted.', 'The remainder x % d is 0 exactly for divisors.', 'Nothing simpler.', 'Divisibility test.'),
      N(8, 'Adds 2 for the pair d and x / d, or 1 when they are the same number.', 'For a perfect square, d = √x pairs with itself and must not be counted twice.', 'A conditional expression picks 1 or 2.', 'Counting d and x / d with two separate ifs is longer.', 'Pairing divisors around the square root.'),
      N(11, 'Replaces x with its divisor count.', 'That is one step of the chain.', 'A plain assignment to the parameter.', 'Using a second variable would leave x unchanged for the reader.', 'Advancing an iteration.'),
      N(12, 'Counts the step.', 'The chain length is the number of replacements.', 'len goes up by one.', 'Nothing simpler.', 'Counting iterations.'),
      N(14, 'Returns the chain length.', 'x has reached 2 (or was 1 or 2 already).', 'len holds the number of steps taken.', 'Remembering results would save repeats; the optimal version does.', 'Returning a computed score.'),
      N(16, 'Starts an empty list of [chain length, number] pairs.', 'Every live number is stored with its score.', 'A plain array with no order.', 'A heap would make each query cheaper; that is the optimal version.', 'The simplest possible collection.'),
      N(17, 'Takes each starting number v.', 'All of them are live before the first query.', 'A for-of loop over nums.', 'Nothing simpler.', 'Loading initial data.'),
      N(18, 'Stores v with its chain length.', 'Queries compare the length first and the number second.', 'push appends the pair to the end.', 'Storing only the number would force the chain to be recomputed in every scan.', 'Caching a score next to its item.'),
      N(20, 'Starts the list of answers.', 'Each "?" adds one number to it.', 'An empty array to fill in order.', 'Nothing simpler.', 'Collecting query results.'),
      N(21, 'Takes each query, split into op and x.', 'The operation decides what happens; x matters only for "+".', 'Array destructuring of the pair.', 'Indexing q[0] and q[1] works but reads worse.', 'Processing a stream of commands.'),
      N(22, 'Checks whether this is an "add" query.', 'Adding needs no search.', 'A string comparison.', 'A switch is not allowed in the listing.', 'Dispatching on the operation.'),
      N(23, 'Adds x with its chain length.', 'The new number joins the live list.', 'push appends the pair.', 'Nothing simpler.', 'Inserting into an unsorted list.'),
      N(24, 'Moves on to the next query.', 'The search below is only for "?" and "-".', 'continue skips the rest of the loop body.', 'An else block around the rest would nest the code deeper.', 'Early skip in a command loop.'),
      N(26, 'Assumes the first item is the best so far.', 'Every later item is compared with it.', 'best holds an index into items.', 'Starting with -1 would need an extra check.', 'Seeding a best-so-far search.'),
      N(27, 'Walks the remaining items.', 'The best item could be anywhere in the unsorted list.', 'i runs from 1 to the end.', 'A heap keeps the best at the front instead.', 'A full linear scan per query.'),
      N(28, 'Checks whether item i beats the current best.', 'A longer chain wins; on equal chains the smaller number wins.', 'Compares lengths first, then the numbers.', 'Packing both rules into one number key also works but hides the rules.', 'Comparing by two keys.'),
      N(29, 'Makes item i the best so far.', 'It wins under both rules.', 'Stores the index.', 'Nothing simpler.', 'Updating a running best.'),
      N(32, 'Checks whether this is a "?" query.', 'Asking reports the best; the other case removes it.', 'A string comparison.', 'Nothing simpler.', 'Choosing between report and remove.'),
      N(33, 'Records the best number as this query\'s answer.', '"?" leaves the list unchanged.', 'push appends it onto out.', 'Nothing simpler.', 'Answering a peek query.'),
      N(35, 'Removes the best item from the list.', '"-" takes it out for good.', 'splice removes one element at index best and shifts the rest.', 'Swapping with the last item and popping avoids the shift but changes the order.', 'Deleting from an array.'),
      N(38, 'Returns the answers to the "?" queries.', 'Every query has been handled in order.', 'out holds one number per "?".', 'Nothing else is needed.', 'The end of a command loop.'),
    ],
    complexity: { time: 'O((n + q)·√V·log V + q·(n + q))', space: 'O(n + q)', reason: 'Each insert computes a chain of a few divisor counts (√V each); each "?" or "-" scans the whole live list, which can hold up to n + q items. The list stores every live pair.' },
  },
  optimal: {
    name: 'Remembered chain lengths and a heap',
    idea: 'Remember each number\'s chain length in a map so repeats cost nothing, and keep the live numbers in a heap ordered by longest chain, then smallest number. "?" reads the top; "-" removes it in O(log n).',
    watch: ['memo', 'v', 'x', 'len', 'count', 'd', 'heap', 'c', 'p', 'up', 'last', 'pick', 'k', 'out', 'op'],
    listing: `function solve({ nums, queries }) {
  const memo = new Map();
  function chainLength(v) {
    if (memo.has(v)) {
      return memo.get(v);
    }
    let x = v;
    let len = 0;
    while (x > 2) {
      let count = 0;
      for (let d = 1; d * d <= x; d++) {
        count += x % d !== 0 ? 0 : d * d === x ? 1 : 2;
      }
      x = count;
      len++;
    }
    memo.set(v, len);
    return len;
  }
  const heap = [];
  function push(item) {
    heap.push(item);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      const up = heap[c][0] > heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] < heap[p][1]);
      if (!up) {
        break;
      }
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
    }
  }
  function pop() {
    const last = heap.pop();
    if (heap.length === 0) {
      return;
    }
    heap[0] = last;
    let c = 0;
    while (true) {
      let pick = c;
      for (const k of [2 * c + 1, 2 * c + 2]) {
        if (k < heap.length && (heap[k][0] > heap[pick][0] || (heap[k][0] === heap[pick][0] && heap[k][1] < heap[pick][1]))) {
          pick = k;
        }
      }
      if (pick === c) {
        break;
      }
      [heap[c], heap[pick]] = [heap[pick], heap[c]];
      c = pick;
    }
  }
  for (const v of nums) {
    push([chainLength(v), v]);
  }
  const out = [];
  for (const [op, x] of queries) {
    if (op === '+') {
      push([chainLength(x), x]);
    } else if (op === '?') {
      out.push(heap[0][1]);
    } else {
      pop();
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates memo, a map from a number to its chain length.', 'The same number can be added many times; its chain never changes.', 'A Map with number keys.', 'An array indexed by number works when values are small; a Map works for any.', 'Memoising a pure function.'),
      N(3, 'Declares chainLength, which returns v\'s chain length.', 'The heap orders numbers by this length.', 'Looks in memo first, otherwise computes and stores.', 'Precomputing every length up to the largest value with a divisor sieve also works.', 'A cached scoring helper.'),
      N(4, 'Checks whether v\'s length is already known.', 'A repeat costs one map lookup instead of a chain of divisor counts.', 'memo.has looks up the key.', 'Calling get and testing for undefined does the same in one call.', 'The cache check of memoisation.'),
      N(5, 'Returns the remembered length.', 'Nothing needs recomputing.', 'memo.get reads it.', 'Nothing simpler.', 'A cache hit, the cheap path.'),
      N(7, 'Copies v into x, the value that walks down the chain.', 'v must stay unchanged so it can be the memo key.', 'A plain copy of the number.', 'Changing v itself would store the length under the wrong key.', 'Keeping the original input for a cache key.'),
      N(8, 'Starts the step count at 0.', 'A number at 1 or 2 has a chain of length 0.', 'A plain counter.', 'Nothing simpler.', 'Counting the steps of an iteration.'),
      N(9, 'Keeps stepping while x is above 2.', 'Every number above 2 has fewer divisors than itself, so x shrinks to 2; 1 and 2 map to themselves.', 'Re-tested after each replacement.', 'Testing x !== 2 alone would loop forever on 1.', 'Iterating a shrinking function to a fixed point.'),
      N(10, 'Starts this step\'s divisor count at 0.', 'The next value of x is the number of divisors of x.', 'Reset for every step.', 'Nothing simpler.', 'A fresh counter per round.'),
      N(11, 'Tries every d whose square is at most x.', 'Divisors pair up as d and x / d, one of them at most √x.', 'd runs from 1 while d * d <= x.', 'Trying every d up to x costs x steps instead of √x.', 'Counting divisors in √x time.'),
      N(12, 'Adds 0 when d does not divide x, 2 for the pair d and x / d, or 1 when d is the square root.', 'Only divisors count, and a square root pairs with itself so it must count once.', 'A remainder of 0 marks a divisor; the nested conditional then picks 1 or 2.', 'An if around the addition says the same over three lines.', 'Counting divisors in pairs.'),
      N(14, 'Replaces x with its divisor count.', 'That is one step of the chain.', 'A plain assignment.', 'Nothing simpler.', 'Advancing an iteration.'),
      N(15, 'Counts the step.', 'The chain length is the number of replacements.', 'len goes up by one.', 'Nothing simpler.', 'Counting iterations.'),
      N(17, 'Remembers v\'s chain length.', 'The next time v appears, line 4 finds it.', 'memo.set stores the pair.', 'Storing every intermediate value of the chain too would save a little more.', 'Filling a cache.'),
      N(18, 'Returns the chain length.', 'The caller packs it with v for the heap.', 'len holds the steps taken.', 'Nothing simpler.', 'Returning a computed score.'),
      N(20, 'Creates the heap as an array of [chain length, number] pairs.', 'The best pair always sits at index 0.', 'Children of index i are 2i + 1 and 2i + 2.', 'A sorted list would make each insert O(n).', 'An array-backed binary heap.'),
      N(21, 'Declares push, which adds a pair to the heap.', 'Both starting numbers and "+" queries go in through it.', 'Appends, then moves the pair up while it beats its parent.', 'Re-sorting the whole array after each add costs O(n log n).', 'Heap insert (sift-up).'),
      N(22, 'Appends the new pair at the end.', 'The end is the only free slot that keeps the tree shape.', 'Array push onto the last slot.', 'Nothing simpler.', 'The first half of a heap insert.'),
      N(23, 'Sets c to the new pair\'s index.', 'The pair will climb from here.', 'The last index of the array.', 'Nothing simpler.', 'Tracking a moving item.'),
      N(24, 'Keeps climbing while c is not the root.', 'The root has no parent to compare with.', 'c > 0 means a parent exists.', 'Testing the order here too would call the comparison twice.', 'The sift-up loop.'),
      N(25, 'Finds the parent index p.', 'The pair is compared with its parent.', '(c - 1) >> 1 halves c - 1, rounding down.', 'Math.floor((c - 1) / 2) is the same.', 'Parent index in an array heap.'),
      N(26, 'Decides whether the pair beats its parent.', 'A longer chain wins; on equal chains the smaller number wins.', 'Length compared first, then the number.', 'One packed number key (length × big + (big - number)) also works but hides the rules.', 'A two-key comparison.'),
      N(27, 'Checks whether the pair should stop climbing.', 'Once the parent is at least as good, the heap order holds again.', 'Tests the result of line 28.', 'Nothing simpler.', 'The stopping test of sift-up.'),
      N(28, 'Stops the pair climbing.', 'The parent already outranks the pair.', 'break leaves the while loop.', 'Nothing simpler.', 'Ending a sift early.'),
      N(30, 'Swaps the pair with its parent.', 'The better item must sit above the worse one.', 'Destructuring assignment swaps two slots.', 'A temporary variable does the same in three lines.', 'The swap step of sift-up.'),
      N(31, 'Moves c up to the parent\'s slot.', 'The pair now lives there and may climb again.', 'c takes the value p.', 'Nothing simpler.', 'Following the moving item.'),
      N(34, 'Declares pop, which removes the top pair.', '"-" queries delete the current best.', 'Moves the last pair to the root, then sinks it.', 'Removing index 0 with shift would cost O(n) and break the heap.', 'Heap delete-top (sift-down).'),
      N(35, 'Takes the last pair off the end.', 'The tree must lose its last slot; that pair will refill the root.', 'Array pop returns it.', 'Nothing simpler.', 'The first half of a heap delete.'),
      N(36, 'Checks whether the heap is now empty.', 'If the removed last pair was the root itself, nothing is left to fix.', 'Tests the length.', 'Skipping this would put the removed pair back.', 'The single-item corner case of delete.'),
      N(37, 'Returns: the heap is empty.', 'There is nothing to reorder.', 'A bare return with no value.', 'Nothing simpler.', 'An early exit from a helper.'),
      N(39, 'Puts the last pair at the root.', 'The old best is overwritten, which removes it.', 'Assignment to index 0.', 'Nothing simpler.', 'Refilling the root before sinking.'),
      N(40, 'Starts the sink at the root, c = 0.', 'The moved pair is probably out of place.', 'c tracks its index.', 'Nothing simpler.', 'Tracking a moving item.'),
      N(41, 'Keeps sinking until the pair is in place.', 'The loop ends with break when no child is better.', 'while (true) with an exit inside.', 'A condition on child indices alone cannot tell whether a swap is needed.', 'The sift-down loop.'),
      N(42, 'Assumes the pair itself is the best of the three.', 'It is compared with both children.', 'pick holds the index of the best so far.', 'Nothing simpler.', 'Seeding a best-of-three choice.'),
      N(43, 'Takes each child index k of c.', 'Both children must be compared.', 'The children are 2c + 1 and 2c + 2.', 'Two separate ifs repeat the comparison code.', 'Visiting children in an array heap.'),
      N(44, 'Checks whether child k exists and beats the current pick.', 'The best of the three must end up on top.', 'k < heap.length guards a missing child; then length first, number second.', 'Nothing simpler.', 'A two-key comparison with a bounds check.'),
      N(45, 'Makes child k the pick.', 'It is the best seen among the three.', 'Stores the index.', 'Nothing simpler.', 'Updating a running best.'),
      N(48, 'Checks whether the pair is already the best of the three.', 'Then the heap order holds and the sink is over.', 'pick still equals c.', 'Nothing simpler.', 'The stopping test of sift-down.'),
      N(49, 'Stops the pair sinking.', 'Neither child outranks the pair.', 'break leaves the loop.', 'Nothing simpler.', 'Ending a sift once in place.'),
      N(51, 'Swaps the pair with its better child.', 'The better child must sit above.', 'Destructuring assignment swaps two slots.', 'Swapping with the worse child could break the order with the other child.', 'The swap step of sift-down.'),
      N(52, 'Moves c down to that child\'s slot.', 'The pair now lives there and may sink again.', 'c takes the value pick.', 'Nothing simpler.', 'Following the moving item.'),
      N(55, 'Takes each starting number v.', 'All start live before any query.', 'A for-of loop over nums.', 'Building the heap in O(n) from an array (heapify) is faster for large inputs.', 'Loading initial data.'),
      N(56, 'Pushes v with its chain length onto the heap.', 'The heap needs both parts to order the pairs.', 'chainLength runs (or hits memo), then push sifts up.', 'Nothing simpler.', 'Inserting a scored item.'),
      N(58, 'Starts the list of answers.', 'Each "?" adds one.', 'An empty array to fill in order.', 'Nothing simpler.', 'Collecting query results.'),
      N(59, 'Takes each query, split into op and x.', 'The operation decides what happens; x matters only for "+".', 'Array destructuring of the pair.', 'Nothing simpler.', 'Processing a stream of commands.'),
      N(60, 'Checks whether this is an "add" query.', 'Adding goes through push.', 'A string comparison.', 'A switch is not allowed in the listing.', 'Dispatching on the operation.'),
      N(61, 'Pushes x with its chain length.', 'The new number joins the heap in O(log n).', 'chainLength then push.', 'Nothing simpler.', 'Heap insert during a stream.'),
      N(62, 'Otherwise checks whether this is a "?" query.', 'Asking only reads the top.', 'A string comparison.', 'Nothing simpler.', 'The second branch of a three-way split.'),
      N(63, 'Records the number at the top of the heap.', 'The root is always the best pair.', 'heap[0][1] is the number of the root pair.', 'Scanning the heap array would waste the ordering.', 'A peek at the top of a heap.'),
      N(65, 'Removes the top pair.', 'A "-" query deletes the current best.', 'Calls the pop helper above.', 'Nothing simpler.', 'Heap delete-top.'),
      N(68, 'Returns the answers to the "?" queries.', 'Every query has been handled in order.', 'out holds one number per "?".', 'Nothing else is needed.', 'The end of a command loop.'),
    ],
    complexity: { time: 'O((n + q)·log(n + q) + D·√V)', space: 'O(n + q + D)', reason: 'Each push or pop moves along one root-to-leaf path of the heap, O(log size); "?" reads the root in O(1). Each of the D distinct numbers has its chain computed once (a few √V divisor counts) thanks to memo.' },
  },
  teaching: {
    statement: 'The factor chain of a number repeatedly replaces it with how many divisors it has, until it reaches 2 (which would map to itself forever). Its length is the number of replacements; 2 and 1 have length 0. Starting from a list of numbers, process queries in order: "+ x" adds x, "?" reports the number with the longest chain (the smaller number if several tie), and "-" removes that same number. Return the answers to the "?" queries.',
    inputFormat: 'nums: the starting numbers. queries: a list of "+ x", "?" or "-".',
    outputFormat: 'A list with one number per "?" query, in order.',
    intuition: 'A chain length never changes, so compute it once per distinct number. After that the task is "find and remove the maximum, repeatedly, while new items arrive": exactly what a heap is for.',
    bruteForce: 'Keep a plain list of [length, number] pairs and scan all of it for every "?" or "-": O(size) per query.',
    optimal: 'Remember lengths in a map and keep pairs in a heap ordered by longest chain, then smallest number: O(log size) per update and O(1) per "?".',
    edgeCases: ['1 maps to itself (it has one divisor), so its chain is defined here as 0, like 2.', 'Every prime p maps to 2 in one step, so all primes tie at length 1 and the smallest wins.', 'Removing the last number leaves an empty collection; a later "+" refills it.', 'The same number may be present several times; "-" removes only one copy.'],
    mistakes: ['Looping until x equals 2 and never stopping on 1.', 'Counting a square root divisor twice.', 'Breaking ties by the larger number instead of the smaller.', 'Recomputing chains inside every query instead of once per number.'],
    hints: ['Does a number\'s chain length ever change after it is added?', 'Which structure gives the maximum quickly and still lets you remove it and add new items?'],
    interview: 'Pin down the stopping rule (what happens to 1) and the tie rule. Then: memoise the chain, use a heap with a two-key comparison; mention a lazy-deletion heap if arbitrary removals were allowed.',
  },
  examples: [
    { name: 'Climbing and sinking', raw: { nums: '7, 9, 10, 12', queries: '?, -, ?, + 36, ?' }, why: 'Each new number has a longer chain than the last, so pushes climb; removing 12 makes the moved pair sink; 36 ties with 10 and loses on size.' },
    { name: 'Empty, then refilled', raw: { nums: '5', queries: '?, -, + 5, + 5, ?' }, why: 'Removing the only number empties the heap; adding 5 twice reuses the remembered chain and equal pairs do not swap.' },
    { name: 'Tie broken by the smaller number', raw: { nums: '8, 6', queries: '?, -, ?' }, why: '6 and 8 both need three steps (to 4, 3, 2), so 6 is reported and removed first.' },
    { name: 'Chains of length 0', raw: { nums: '1, 2, 3', queries: '?' }, why: '1 and 2 have length 0 and 3 has length 1, so 3 is the answer.' },
  ],
  generate(rand) {
    // Mostly a few small numbers: each new number's divisor counting is traced step by step.
    // One input in five still uses the full ranges (8 numbers, values up to 100).
    const big = rand() < 0.2;
    const value = (): number => randInt(rand, 1, big ? 100 : 30);
    const n = randInt(rand, 1, big ? 8 : 4);
    const nums = Array.from({ length: n }, value);
    const qs: string[] = [];
    let size = n;
    const target = randInt(rand, 1, big ? 6 : 4);
    while (qs.length < target) {
      const roll = rand();
      if (size === 0 || roll < 0.35) {
        qs.push(`+ ${S(value())}`);
        size++;
      } else if (roll < 0.7) {
        qs.push('?');
      } else {
        qs.push('-');
        size--;
      }
    }
    if (!qs.includes('?')) {
      if (size === 0) qs.push(`+ ${S(value())}`);
      qs.push('?');
    }
    return { nums: nums.join(', '), queries: qs.join(', ') };
  },
});
