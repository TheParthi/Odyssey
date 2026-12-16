import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Query = [number, number, number];

interface In {
  readonly nums: number[];
  readonly queries: Query[];
}

type Out = number[];

const header = solveNote(
  'runs every query in order — set one value, XOR a range, or reverse a range — and returns the answers of the XOR queries',
  'nums and queries',
  'A plain function holds the whole simulation; the queries are applied one after another.',
  'Sequences that are edited (point changes, reversals) and asked about (range totals) in between.',
);

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query, one per line: "1 index value", "2 left right" or "3 left right".');
  if (lines.length > 6) return err('queries', `${S(lines.length)} queries is over the limit of 6.`);
  const out: Query[] = [];
  for (const [k, line] of lines.entries()) {
    const r = intList(line, 'queries', { min: 3, max: 3, lo: 0, hi: 63 });
    if (!r.ok) return err('queries', `Query ${S(k + 1)} ("${line}"): give exactly three whole numbers from 0 to 63.`);
    const [type = 0, x = 0, y = 0] = r.input;
    if (type < 1 || type > 3) return err('queries', `Query ${S(k + 1)}: the first number must be 1 (set), 2 (XOR) or 3 (reverse).`);
    if (x >= n) return err('queries', `Query ${S(k + 1)}: index ${S(x)} is outside the list of ${S(n)} numbers (0 to ${S(n - 1)}).`);
    if (type !== 1 && (y >= n || y < x)) return err('queries', `Query ${S(k + 1)}: the range needs 0 ≤ left ≤ right < ${S(n)}.`);
    out.push([type, x, y]);
  }
  return { ok: true, input: out };
}

/** The list after the first `count` queries, computed directly. */
function replay(input: In, count: number): number[] {
  let a = input.nums.slice();
  for (const [type, x, y] of input.queries.slice(0, count)) {
    if (type === 1) a[x] = y;
    if (type === 3) a = [...a.slice(0, x), ...a.slice(x, y + 1).reverse(), ...a.slice(y + 1)];
  }
  return a;
}

export const rangeXorQueriesWithSubarrayReversals = problem<In, Out>({
  id: 'range-xor-queries-with-subarray-reversals',
  title: 'Range XOR Queries With Subarray Reversals',
  source: restCredit(843, 'Range XOR Queries With Subarray Reversals', [
    page('TakeUForward practice page: "Range XOR Queries With Subarray Reversals"', 'https://takeuforward.org/practice/dsa/range-xor-queries-with-subarray-reversals'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0843'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 8 whole numbers from 0 to 63, separated by commas.' },
    { name: 'queries', label: 'Queries', hint: 'One per line, 0-based: "1 index value" sets a value, "2 left right" asks for the XOR of the range, "3 left right" reverses the range. 1 to 6 queries.', multiline: true },
  ],
  limits: '1–8 numbers, each 0–63; 1–6 queries, values 0–63. (The original allows 100,000 numbers and queries with values up to 10^9; small values keep every XOR readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 63 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    const answers: number[] = [];
    queries.forEach(([type], k) => {
      if (type !== 2) return;
      const [, l, r] = queries[k] ?? [0, 0, 0];
      answers.push(replay({ nums, queries }, k).slice(l, r + 1).reduce((s, v) => s ^ v, 0));
    });
    return answers;
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['a'])) {
      const a = v['a'] as number[];
      const marks: Record<string, number> = {};
      for (const key of ['i', 'lo', 'hi']) {
        const x = v[key];
        if (typeof x === 'number' && x >= 0 && x < a.length) marks[key] = x;
      }
      return arrayViz(a, { marks, highlight: Object.values(marks) });
    }
    return arrayViz(input.nums, {});
  },
  brute: {
    name: 'Edit a plain array directly',
    idea: 'Keep the numbers in an array. A set is one write, an XOR query walks the range, and a reversal swaps pairs from both ends inward. Each range query or reversal can cost the whole length n.',
    watch: ['type', 'x', 'y', 'a', 'i', 'acc', 'lo', 'hi', 'tmp', 'out'],
    listing: `function solve({ nums, queries }) {
  const a = nums.slice();
  const out = [];
  let acc = 0;
  let lo = 0;
  let hi = 0;
  let tmp = 0;
  for (const [type, x, y] of queries) {
    if (type === 1) {
      a[x] = y;
    } else if (type === 2) {
      acc = 0;
      for (let i = x; i <= y; i++) {
        acc ^= a[i];
      }
      out.push(acc);
    } else {
      lo = x;
      hi = y;
      while (lo < hi) {
        tmp = a[lo];
        a[lo] = a[hi];
        a[hi] = tmp;
        lo++;
        hi--;
      }
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Copies the numbers into a working array a.', 'Queries change the list; the caller\'s input must stay untouched.', 'slice makes a shallow copy.', 'Editing nums directly would change the input object.', 'Defensive copying before simulating.'),
      N(3, 'Starts the list of XOR answers.', 'Only type-2 queries produce output, in the order they appear.', 'An empty array that grows by one per XOR query.', 'Pushing a placeholder for other queries would not match the expected output.', 'Collecting the outputs of a sequence of queries.'),
      N(4, 'Declares acc, the running XOR of a range.', 'Each XOR query builds its answer here.', 'Set to 0 now; reset for each XOR query.', 'reduce over a slice does the same in one line.', 'Accumulating a range total.'),
      N(5, 'Declares lo, the left end of a reversal.', 'Reversal swaps from both ends toward the middle.', 'Set to 0 now; set from the query when needed.', 'slice + reverse + splice also works but builds new arrays.', 'Two-pointer in-place reversal.'),
      N(6, 'Declares hi, the right end of a reversal.', 'It moves left while lo moves right.', 'Set to 0 now; set from the query when needed.', 'The same choice as lo.', 'Two-pointer in-place reversal.'),
      N(7, 'Declares tmp for swapping two values.', 'A swap needs one value saved while the other is copied over it.', 'Set to 0; each swap overwrites it.', 'A destructuring swap does it in one line.', 'Swapping through a temporary.'),
      N(8, 'Takes the next query: its type and two numbers.', 'Queries must run in order because edits change later answers.', 'Destructures [type, x, y]; for type 1, x is the index and y the value.', 'Reordering queries would change the answers.', 'Replaying a scripted sequence of operations.'),
      N(9, 'Checks for a set query (type 1).', 'A set changes one value and gives no output.', 'Compares type with 1.', 'A map from types to handlers works too but hides the three cases.', 'Dispatching on an operation code.'),
      N(10, 'Writes the new value at index x.', 'That is all a set query does here.', 'A direct array write.', 'Nothing simpler sets it.', 'Point updates on a plain array.'),
      N(11, 'Checks for an XOR query (type 2).', 'An XOR query reads a range and produces one answer.', 'Taken only when the type is not 1.', 'Testing type === 3 first would work equally.', 'Dispatching on an operation code.'),
      N(12, 'Resets acc to 0 for this range.', '0 is the neutral value for XOR: v ^ 0 = v.', 'Back to 0 before the walk.', 'Starting at a[x] and the loop at x + 1 is the same.', 'Neutral starting values.'),
      N(13, 'Walks the range from x to y, i.', 'Every number in the range takes part in the XOR, both ends included.', 'i runs from x up to and including y.', 'Prefix XORs answer in O(1) but break as soon as a reversal moves values.', 'Scanning an inclusive range.'),
      N(14, 'XORs the value at i into acc.', 'XOR is associative, so folding the values one by one gives the range XOR.', 'The ^= operator combines bit by bit.', 'Adding instead of XOR would answer a different question.', 'Folding a range with an associative operation.'),
      N(16, 'Records the range XOR as the next answer.', 'Each type-2 query contributes one output value.', 'push appends it onto out.', 'Printing it instead would lose the single output list.', 'Collecting query answers.'),
      N(18, 'Sets lo to the left end of the range to reverse.', 'Reversal swaps the outermost pair first.', 'x from the query.', 'Nothing simpler starts the swap.', 'Two-pointer in-place reversal.'),
      N(19, 'Sets hi to the right end of the range to reverse.', 'It pairs with lo for the first swap.', 'y from the query.', 'Nothing simpler starts the swap.', 'Two-pointer in-place reversal.'),
      N(20, 'Keeps swapping while lo is left of hi.', 'When the pointers meet or cross, every pair has been swapped once.', 'lo < hi; a middle value (odd length) stays where it is.', 'Using lo <= hi swaps the middle with itself, harmless but wasted.', 'The loop of an in-place reversal.'),
      N(21, 'Saves the value at lo.', 'It is about to be overwritten.', 'tmp takes a[lo].', 'A destructuring swap hides this step.', 'Swapping through a temporary.'),
      N(22, 'Copies the value at hi into lo.', 'The right end moves to the left end.', 'A plain array write.', 'Nothing simpler copies it.', 'Swapping through a temporary.'),
      N(23, 'Puts the saved value into hi.', 'The left end moves to the right end; the pair is swapped.', 'A plain array write from tmp.', 'Nothing simpler finishes the swap.', 'Swapping through a temporary.'),
      N(24, 'Moves lo one step right.', 'The next pair inward is next.', 'lo grows by one.', 'Nothing simpler moves it.', 'Advancing a two-pointer squeeze.'),
      N(25, 'Moves hi one step left.', 'The next pair inward is next.', 'hi shrinks by one.', 'Nothing simpler moves it.', 'Advancing a two-pointer squeeze.'),
      N(29, 'Returns the answers of the XOR queries.', 'Every query has run.', 'out holds one number per type-2 query, possibly none.', 'Returning the final array would answer a different question.', 'The end of a query simulation.'),
    ],
    complexity: { time: 'O(n·q)', space: 'O(n)', reason: 'Each of the q queries may walk or reverse the whole array of n numbers; the working copy takes O(n).' },
  },
  optimal: {
    name: 'Implicit treap with XOR totals and lazy reversal',
    idea: 'Store the list as a treap keyed by position (an implicit treap): every node keeps its subtree size and the XOR of its subtree. Splitting by size cuts out any range in O(log n); its root holds the range XOR. A reversal only sets a "flip" mark on that root, pushed down later when a split or merge passes through. XOR does not care about order, so a flip never changes a total.',
    watch: ['q', 'x', 'y', 'root', 'mid', 't', 'k', 'pieces', 'out', 'lc', 'rc', 'agg', 'flip'],
    pic(v, input) {
      const q = v['q'];
      if (typeof q === 'number' && q < input.queries.length) {
        const [type, x, y] = input.queries[q] ?? [2, 0, 0];
        return arrayViz(replay(input, q), { range: [x, type === 1 ? x : y], highlight: [x] });
      }
      const i = v['i'];
      const built = typeof i === 'number' ? Array.from({ length: Math.min(i - 1, input.nums.length) }, (_, k) => k) : [];
      return arrayViz(input.nums, { settled: built });
    },
    listing: `function solve({ nums, queries }) {
  const val = [0, ...nums];
  const pri = val.map((v, t) => (t === 0 ? -1 : (t * 37 + 11) % 101));
  const lc = val.map(() => 0);
  const rc = val.map(() => 0);
  const size = val.map((v, t) => (t === 0 ? 0 : 1));
  const agg = val.slice();
  const flip = val.map(() => 0);
  let root = 0;
  let parts = [0, 0];
  let rest = [0, 0];
  let mid = 0;
  let type = 0;
  let x = 0;
  let y = 0;
  let last = 0;
  const out = [];
  for (let i = 1; i <= nums.length; i++) {
    root = merge(root, i);
  }
  for (let q = 0; q < queries.length; q++) {
    [type, x, y] = queries[q];
    last = type === 1 ? x : y;
    parts = split(root, x);
    rest = split(parts[1], last - x + 1);
    mid = rest[0];
    if (type === 1) {
      val[mid] = y;
      pull(mid);
    } else if (type === 2) {
      out.push(agg[mid]);
    } else {
      flip[mid] ^= 1;
    }
    root = merge(parts[0], merge(mid, rest[1]));
  }
  return out;
  function pull(t) {
    size[t] = size[lc[t]] + size[rc[t]] + 1;
    agg[t] = agg[lc[t]] ^ val[t] ^ agg[rc[t]];
  }
  function push(t) {
    if (flip[t] === 1) {
      const keep = lc[t];
      lc[t] = rc[t];
      rc[t] = keep;
      flip[lc[t]] ^= 1;
      flip[rc[t]] ^= 1;
      flip[t] = 0;
    }
  }
  function split(t, k) {
    let pieces = [0, 0];
    if (t === 0) {
      return pieces;
    }
    push(t);
    if (size[lc[t]] >= k) {
      pieces = split(lc[t], k);
      lc[t] = pieces[1];
      pull(t);
      return [pieces[0], t];
    }
    pieces = split(rc[t], k - size[lc[t]] - 1);
    rc[t] = pieces[0];
    pull(t);
    return [t, pieces[1]];
  }
  function merge(a, b) {
    if (a === 0 || b === 0) {
      return a + b;
    }
    if (pri[a] > pri[b]) {
      push(a);
      rc[a] = merge(rc[a], b);
      pull(a);
      return a;
    }
    push(b);
    lc[b] = merge(a, lc[b]);
    pull(b);
    return b;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the value table: node t holds val[t], with an empty node 0 in front.', 'Nodes are numbered 1..n in list order, and 0 means "no child".', 'Spreads nums after a 0 placeholder for the sentinel.', 'Linked node objects work in other languages; parallel arrays keep the data plain and printable.', 'Array-based trees with a sentinel.'),
      N(3, 'Gives every node a priority; the sentinel gets -1.', 'Priorities decide the tree shape; a real treap draws them at random.', 'A fixed formula keeps every run identical so the trace can be replayed.', 'Math.random balances better on average but changes the trace each run.', 'Treap priorities.'),
      N(4, 'Creates the left-child table, all 0 (no child).', 'Each node starts alone; merges will link them.', 'One entry per node, sentinel included.', 'Objects with l and r fields hold the same data.', 'Child pointers as indices.'),
      N(5, 'Creates the right-child table, all 0.', 'Each node starts alone; merges will link them.', 'One entry per node, sentinel included.', 'Same choice as the left table.', 'Child pointers as indices.'),
      N(6, 'Creates the subtree-size table: 1 for each node, 0 for the sentinel.', 'Sizes are how split finds positions.', 'A missing child (index 0) adds 0 to any size.', 'Storing positions directly would break on every reversal.', 'Order statistics in a tree.'),
      N(7, 'Creates the subtree-XOR table, starting as each node\'s own value.', 'A lone node\'s subtree XOR is its value; the sentinel\'s is 0.', 'A copy of the value table.', 'Recomputing XORs on demand would cost a whole subtree walk.', 'Subtree aggregates.'),
      N(8, 'Creates the flip-mark table, all 0.', 'A 1 means "this subtree still has to be mirrored".', 'Numbers 0 and 1 so ^= 1 toggles them.', 'Booleans with ! work the same.', 'Lazy marks on tree nodes.'),
      N(9, 'Starts with an empty treap, root = 0.', 'Nodes are merged in one by one.', '0 is the empty sentinel.', 'Building in O(n) with a stack is possible but harder to follow.', 'Starting an empty tree.'),
      N(10, 'Declares parts, the two pieces of the first split.', 'Every query cuts the list into before / range / after.', 'A pair of root indices.', 'A three-way split helper would hide the two cuts.', 'Holding the results of a split.'),
      N(11, 'Declares rest, the pieces of the second split.', 'The second cut separates the range from what comes after it.', 'A pair of root indices.', 'The same choice as for parts above.', 'Holding the results of a split.'),
      N(12, 'Declares mid, the root of the cut-out range.', 'All three query types act on this one subtree.', 'An index into the tables.', 'Using rest[0] everywhere works but reads worse.', 'Naming the piece being worked on.'),
      N(13, 'Declares type, the kind of the current query.', 'It decides set, XOR or reverse.', 'Set to 0 now; each query overwrites it.', 'A const inside the loop works but hides it between queries.', 'Loop variables declared up front.'),
      N(14, 'Declares x, the first number of the query.', 'It is the index (type 1) or the left end (types 2 and 3).', 'Set to 0 now; each query overwrites it.', 'A const inside the loop works but hides it between queries.', 'Loop variables declared up front.'),
      N(15, 'Declares y, the second number of the query.', 'It is the new value (type 1) or the right end (types 2 and 3).', 'Set to 0 now; each query overwrites it.', 'A const inside the loop works but hides it between queries.', 'Loop variables declared up front.'),
      N(16, 'Declares last, the right end of the affected range.', 'A set touches only position x; ranges end at y.', 'Set to 0 now; each query overwrites it.', 'Handling type 1 with its own code path would repeat the splits.', 'Loop variables declared up front.'),
      N(17, 'Starts the list of XOR answers.', 'Only type-2 queries produce output.', 'An empty array that grows per XOR query.', 'Nothing simpler collects them.', 'Collecting query answers.'),
      N(18, 'Walks the nodes 1..n to build the treap, i.', 'Each node is appended at the end of the sequence.', 'i runs from 1 to n, matching the node numbers.', 'Inserting by position with splits would work but costs more steps.', 'Building a tree from a list.'),
      N(19, 'Merges node i onto the right end of the treap.', 'Merging keeps the order: everything in root comes before node i.', 'merge returns the new root index.', 'Insert-by-split would do the same with one extra split.', 'Appending to an implicit treap.'),
      N(21, 'Takes the next query, q.', 'Queries must run in order because edits change later answers.', 'q runs over the query indices.', 'Reordering queries would change the answers.', 'Replaying a scripted sequence of operations.'),
      N(22, 'Reads the query\'s type and its two numbers.', 'For type 1 they are index and value; for types 2 and 3, left and right.', 'A destructuring assignment into the three variables.', 'Three separate reads do the same.', 'Unpacking an operation.'),
      N(23, 'Sets last, the right end of the affected range.', 'A set touches only position x; ranges end at y.', 'A ternary on the type.', 'Handling type 1 separately would repeat the splits.', 'Unifying point and range operations.'),
      N(24, 'Splits off the first x numbers.', 'parts[0] holds positions 0..x-1, parts[1] the rest.', 'split by size: k = x nodes go left.', 'A treap keyed by value could not cut by position.', 'Cutting an implicit treap.'),
      N(25, 'Splits the rest after the range\'s length.', 'rest[0] is exactly the range x..last; rest[1] is everything after.', 'k = last - x + 1 nodes go left.', 'One three-way split helper would do both cuts.', 'Cutting an implicit treap.'),
      N(26, 'Names the range\'s root mid.', 'The range is now one subtree with its own size and XOR.', 'mid takes the index rest[0].', 'Nothing simpler names it.', 'Isolating a range as a subtree.'),
      N(27, 'Checks for a set query.', 'The range is a single node whose value changes.', 'Compares type with 1.', 'A map from types to handlers would hide the three cases.', 'Dispatching on an operation code.'),
      N(28, 'Writes the new value into the single node.', 'The range x..x is exactly one node.', 'A plain table write.', 'Finding the node by descending avoids the splits but needs another walk.', 'Point update in an implicit treap.'),
      N(29, 'Recomputes the node\'s size and XOR.', 'Its XOR must now equal the new value.', 'pull reads its (empty) children and its value.', 'Setting agg[mid] = y directly is the same here.', 'Keeping subtree totals correct after a change.'),
      N(30, 'Checks for an XOR query.', 'The answer is already stored at the range\'s root.', 'Taken only when the type is not 1.', 'Testing type 3 first would work equally.', 'Dispatching on an operation code.'),
      N(31, 'Records the range\'s XOR as the next answer.', 'agg[mid] is the XOR of exactly the numbers x..y.', 'A single table read; flip marks do not affect XOR.', 'Walking the subtree would cost its size.', 'Range totals from a subtree aggregate.'),
      N(33, 'Toggles the flip mark on the range\'s root.', 'Reversing the range means mirroring its subtree; the mark delays that work.', 'Toggling twice cancels out, so ^= 1 is used rather than = 1.', 'Mirroring every node now costs the range\'s length.', 'Lazy propagation of a reversal.'),
      N(35, 'Glues the three pieces back together in order.', 'The next query must see one treap for the whole list.', 'merge(before, merge(range, after)).', 'Keeping three roots would complicate the next query.', 'Re-joining an implicit treap.'),
      N(37, 'Returns the answers of the XOR queries.', 'Every query has run.', 'out holds one number per type-2 query, possibly none.', 'Returning the final list would answer a different question.', 'The end of a query simulation.'),
      N(38, 'Enters pull for node t.', 'After a child changes, t\'s size and XOR must be recomputed.', 'Reads both children from the tables.', 'Recomputing whole subtrees would cost their size.', 'Maintaining subtree aggregates.'),
      N(39, 'Sets t\'s size: left size + right size + 1.', 'Sizes are how split finds positions.', 'The sentinel has size 0, so a missing child adds nothing.', 'Storing positions directly would break on every reversal.', 'Order statistics in a tree.'),
      N(40, 'Sets t\'s XOR: left XOR ^ own value ^ right XOR.', 'The subtree XOR is what a range query reads.', 'The sentinel\'s XOR is 0, the neutral value.', 'A sum or a max would use the same pattern with another operator.', 'Subtree aggregates in an augmented tree.'),
      N(42, 'Enters push for node t.', 'A pending flip must reach t\'s children before anyone walks below t.', 'Called before every descent in split and merge.', 'Forgetting to push sends a walk down the wrong side.', 'Pushing lazy marks down.'),
      N(43, 'Checks whether t carries a pending flip.', 'Only flipped nodes need any work.', 'Reads t\'s entry in the flip table.', 'Nothing simpler tests it.', 'Pushing lazy marks down.'),
      N(44, 'Saves t\'s left child.', 'The two children are about to be swapped.', 'keep holds the left index.', 'A destructuring swap does it in one line.', 'Swapping through a temporary.'),
      N(45, 'Moves the right child to the left.', 'Reversing a subtree mirrors it: right becomes left.', 'A plain table write.', 'Nothing simpler moves it.', 'Mirroring one tree node.'),
      N(46, 'Moves the saved left child to the right.', 'The swap at this level is complete.', 'A plain table write from keep.', 'Nothing simpler finishes it.', 'Mirroring a tree node.'),
      N(47, 'Passes the flip to the new left child.', 'Its own subtree must be mirrored too, later and lazily.', 'Toggles its mark; toggling the empty sentinel changes nothing that is read.', 'Mirroring the whole subtree now loses the laziness.', 'Pushing lazy marks down.'),
      N(48, 'Passes the flip to the new right child.', 'Its subtree must be mirrored too, later and lazily.', 'Toggles its mark with ^= 1.', 'The same choice as for the left child.', 'Pushing lazy marks down.'),
      N(49, 'Clears t\'s own flip mark.', 't itself is now in the right order.', 'Sets its mark back to 0.', 'Leaving it set would flip t again on the next visit.', 'Pushing lazy marks down.'),
      N(52, 'Enters split: cut tree t into its first k nodes and the rest.', 'Every query isolates its range by splitting.', 'Returns a pair [left root, right root].', 'A recursive helper is the shortest form; an iterative one exists.', 'Splitting an implicit treap by size.'),
      N(53, 'Starts pieces as an empty pair.', 'An empty tree splits into two empty trees.', '[0, 0] uses the sentinel for both.', 'Nothing simpler starts it.', 'Base values of a recursive split.'),
      N(54, 'Checks for the empty tree.', 'Recursion stops at a missing child.', 'Compares t with the sentinel 0.', 'Nothing simpler ends the recursion.', 'The base case of a tree recursion.'),
      N(55, 'Returns two empty pieces.', 'An empty tree has nothing to cut.', 'pieces is still [0, 0].', 'Nothing simpler returns it.', 'The base case of a tree recursion.'),
      N(57, 'Pushes t\'s pending flip down first.', 'The left and right children must be the real ones before choosing a side.', 'Calls push on that node first.', 'Skipping it would cut at the wrong positions.', 'Lazy marks before a descent.'),
      N(58, 'Checks whether all k nodes fit in t\'s left subtree.', 'Then t and its right subtree belong to the second piece.', 'Compares the left size with k.', 'Comparing with k - 1 would put t on the wrong side.', 'Choosing the side in a size split.'),
      N(59, 'Splits the left subtree into k nodes and the rest.', 'The cut point lies inside the left subtree.', 'Recursive call on the left child.', 'Nothing simpler finds the cut.', 'Recursive split.'),
      N(60, 'Hangs the leftover part of the left subtree under t.', 't keeps what comes after the cut on its left.', 'pieces[1] becomes t\'s left child.', 'Nothing simpler reattaches it.', 'Rebuilding after a split.'),
      N(61, 'Recomputes t\'s size and XOR.', 't lost part of its left subtree.', 'Calls pull on that node afterwards.', 'Skipping it leaves stale totals.', 'Keeping aggregates correct.'),
      N(62, 'Returns [first k nodes, t with the rest].', 'The first piece came from the left subtree; t heads the second.', 'A pair of node indices.', 'Nothing simpler returns them.', 'Recursive split.'),
      N(64, 'Splits the right subtree for the remaining count.', 't and its left subtree are all in the first piece, so fewer nodes are still needed.', 'k minus the left size minus t itself.', 'Forgetting the - 1 for t shifts the cut by one.', 'Recursive split.'),
      N(65, 'Hangs the first part of the right subtree under t.', 't keeps what comes before the cut on its right.', 'pieces[0] becomes t\'s right child.', 'Nothing simpler reattaches it.', 'Rebuilding after a split.'),
      N(66, 'Recomputes t\'s size and XOR.', 't lost part of its right subtree.', 'Calls pull on that node afterwards.', 'Skipping it leaves stale totals.', 'Keeping aggregates correct.'),
      N(67, 'Returns [t with the first part, the rest].', 't heads the first piece; the right piece came from the right subtree.', 'A pair of node indices.', 'Nothing simpler returns them.', 'Recursive split.'),
      N(69, 'Enters merge: join tree a and tree b, all of a first.', 'Every query glues its pieces back.', 'Returns the root of the joined tree.', 'An iterative merge exists but is longer.', 'Merging implicit treaps.'),
      N(70, 'Checks whether either tree is empty.', 'Joining with nothing gives the other tree.', 'Compares both with the sentinel.', 'Nothing simpler ends the recursion.', 'The base case of a tree recursion.'),
      N(71, 'Returns the non-empty tree (or 0).', 'One of a and b is 0, so a + b is the other.', 'Adding indices picks the non-zero one.', 'a === 0 ? b : a says the same more plainly.', 'The base case of a tree recursion.'),
      N(73, 'Checks which root has the higher priority.', 'The higher priority must stay on top to keep the heap shape.', 'Compares the two priorities.', 'Random priorities keep the tree shallow on average.', 'Heap order in a treap.'),
      N(74, 'Pushes a\'s pending flip down.', 'Its right child must be the real one before merging into it.', 'Calls push on that node first.', 'Skipping it would merge into the wrong side.', 'Lazy marks before a descent.'),
      N(75, 'Merges b into a\'s right subtree.', 'All of b comes after all of a, so it joins on a\'s right.', 'Recursive call; the result becomes a\'s right child.', 'Nothing simpler keeps the order.', 'Recursive merge.'),
      N(76, 'Recomputes a\'s size and XOR.', 'a\'s right subtree grew.', 'Calls pull on that node afterwards.', 'Skipping it leaves stale totals.', 'Keeping aggregates correct.'),
      N(77, 'Returns a as the new root.', 'a stayed on top.', 'A node index into the tables.', 'Nothing simpler returns it.', 'Recursive merge.'),
      N(79, 'Pushes b\'s pending flip down.', 'Its left child must be the real one before merging into it.', 'Calls push on that node first.', 'Skipping it would merge into the wrong side.', 'Lazy marks before a descent.'),
      N(80, 'Merges a into b\'s left subtree.', 'All of a comes before all of b, so it joins on b\'s left.', 'Recursive call; the result becomes b\'s left child.', 'Nothing simpler keeps the order.', 'Recursive merge.'),
      N(81, 'Recomputes b\'s size and XOR.', 'b\'s left subtree grew.', 'Calls pull on that node afterwards.', 'Skipping it leaves stale totals.', 'Keeping aggregates correct.'),
      N(82, 'Returns b as the new root.', 'b stayed on top.', 'A node index into the tables.', 'Nothing simpler returns it.', 'Recursive merge.'),
    ],
    complexity: { time: 'O((n + q) log n)', space: 'O(n)', reason: 'Building merges n nodes and each query does two splits and two merges, each O(log n) expected depth; the tables hold n + 1 entries each.' },
  },
  teaching: {
    statement: 'You get a list of numbers and a sequence of queries, applied in order. Query "1 i v" sets position i to v. Query "2 l r" asks for the XOR of the numbers at positions l to r. Query "3 l r" reverses the numbers at positions l to r. Positions start at 0 and ranges include both ends. Return the answers of the type-2 queries in order.',
    inputFormat: 'nums: the starting numbers. queries: one per line, three whole numbers each: type, then index and value (type 1) or left and right (types 2 and 3).',
    outputFormat: 'A list holding the XOR of each type-2 query, in query order (empty if there are none).',
    intuition: 'Prefix XORs or a segment tree answer range XORs fast, but a reversal moves values around. A treap keyed by position can cut any range out as one subtree; the subtree stores its XOR, and a reversal is just a lazy flip mark on that subtree — XOR ignores order, so the totals stay right.',
    bruteForce: 'Keep a plain array: set in O(1), XOR and reverse by walking the range: O(n) per query.',
    optimal: 'Implicit treap with subtree size, subtree XOR and a lazy flip flag: split out the range, act on its root, merge back: O(log n) expected per query.',
    edgeCases: ['No type-2 queries → the answer is an empty list.', 'A one-number list: every range is [0, 0].', 'Reversing a range of length 1 changes nothing.', 'Setting a value to 0, the neutral value of XOR.', 'Reversing the same range twice restores it (the flip marks cancel).'],
    mistakes: ['Using a prefix-XOR array, which goes stale after a reversal.', 'Forgetting to push the flip mark before descending, so a split cuts at the wrong place.', 'Getting the split count off by one: the range x..y has y - x + 1 numbers.'],
    hints: ['Which structure lets you cut out positions l..r as one piece and glue the pieces back?', 'Does reversing a range change its XOR? What, then, must a reversal actually update?'],
    interview: 'Start with the array simulation. Then explain why a segment tree alone cannot reverse, and introduce the implicit treap (or a splay tree / rope) with split, merge and a lazy reverse flag. Note that reversal does not change the XOR aggregate.',
  },
  examples: [
    { name: 'Mixed queries', raw: { nums: '5, 12, 7, 3, 9, 14', queries: '2 1 3\n3 0 4\n2 0 1\n1 2 6\n2 2 5' }, why: 'A reversal moves values, so the second XOR covers different numbers than before it; a set changes one more.' },
    { name: 'Single number', raw: { nums: '42', queries: '2 0 0\n3 0 0\n1 0 0\n2 0 0' }, why: 'The smallest list: every range is [0, 0]; setting the value to 0 makes the XOR 0.' },
    { name: 'Double reversal', raw: { nums: '1, 2, 4, 8, 16', queries: '3 1 4\n3 0 2\n3 0 2\n2 3 4' }, why: 'Reversing the same range twice cancels out; the XOR then reads values moved by the first reversal.' },
    { name: 'No XOR query', raw: { nums: '3, 6, 9', queries: '1 1 0\n3 0 2' }, why: 'Without a type-2 query the answer list is empty.' },
  ],
  generate(rand) {
    const big = rand() < 0.1;
    const n = randInt(rand, 1, big ? 8 : 4);
    const nums = Array.from({ length: n }, () => randInt(rand, 0, 63));
    const c = randInt(rand, 1, big ? 6 : 3);
    const qs: string[] = [];
    for (let k = 0; k < c; k++) {
      const type = randInt(rand, 1, 3);
      const l = randInt(rand, 0, n - 1);
      if (type === 1) qs.push(`1 ${S(l)} ${S(randInt(rand, 0, 63))}`);
      else qs.push(`${S(type)} ${S(l)} ${S(randInt(rand, l, n - 1))}`);
    }
    return { nums: nums.join(', '), queries: qs.join('\n') };
  },
});
