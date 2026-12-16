import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly preorder: ReadonlyArray<number>;
}

const MAX_LEN = 10;

const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

const header = solveNote(
  'returns true when the numbers could be the pre-order visit of some binary search tree, false otherwise',
  'preorder (distinct whole numbers in the order a pre-order walk would list them)',
  'A plain function over the array; no tree is ever built.',
  'Checking a serialized search tree before rebuilding it, so corrupt data is rejected early.',
);

export const verifyPreorderSequenceInBinarySearchTree = problem<In, boolean>({
  id: 'verify-preorder-sequence-in-binary-search-tree',
  title: 'Verify Preorder Sequence in Binary Search Tree',
  source: restCredit(447, 'Verify Preorder Sequence in Binary Search Tree', [
    tufPage('verify-preorder-sequence-in-binary-search-tree', 'Verify Preorder Sequence in Binary Search Tree'),
    doocs(255, 'Verify Preorder Sequence in Binary Search Tree'),
    leetcode('verify-preorder-sequence-in-binary-search-tree', 255, 'Verify Preorder Sequence in Binary Search Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0447'],
  fields: [
    {
      name: 'preorder',
      label: 'Pre-order sequence',
      hint: `1–${S(MAX_LEN)} different whole numbers from 1 to 99, separated by commas or spaces, e.g. 40, 18, 9, 27, 65.`,
    },
  ],
  limits: `1–${S(MAX_LEN)} distinct values from 1 to 99. (The original allows 10⁴ values up to 10⁴.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['preorder'], 'preorder', { min: 1, max: MAX_LEN, lo: 1, hi: 99 });
    if (!p.ok) return p;
    if (new Set(p.input).size !== p.input.length) return err('preorder', 'The values must all be different.');
    return { ok: true, input: { preorder: p.input } };
  },
  oracle({ preorder }) {
    // Build the only search tree with this insertion order, then compare its pre-order walk.
    interface T {
      v: number;
      l: T | null;
      r: T | null;
    }
    let root: T | null = null;
    for (const v of preorder) {
      const fresh: T = { v, l: null, r: null };
      if (root === null) {
        root = fresh;
        continue;
      }
      let at: T = root;
      for (;;) {
        if (v < at.v) {
          if (at.l === null) {
            at.l = fresh;
            break;
          }
          at = at.l;
        } else {
          if (at.r === null) {
            at.r = fresh;
            break;
          }
          at = at.r;
        }
      }
    }
    const out: number[] = [];
    const walk = (t: T | null): void => {
      if (t === null) return;
      out.push(t.v);
      walk(t.l);
      walk(t.r);
    };
    walk(root);
    return out.every((v, k) => v === preorder[k]);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const lo = num(v['lo']);
    const hi = num(v['hi']);
    const marks: Record<string, number> = {};
    for (const key of ['lo', 'j', 'k', 'i'] as const) {
      const x = num(v[key]);
      if (x !== null && x < input.preorder.length) marks[key] = x;
    }
    return arrayViz(input.preorder, {
      marks,
      range: lo !== null && hi !== null && lo < hi ? [lo, hi - 1] : null,
      highlight: num(v['i']) !== null ? [num(v['i']) ?? 0] : [],
    });
  },
  brute: {
    name: 'Split at the root and check both parts',
    idea: 'The first value of a segment is its root. Everything smaller that follows forms the left part and the rest must all be larger. Find the first larger value, make sure nothing after it is smaller, then check the left and right parts the same way. A lopsided sequence makes each level rescan almost everything: O(n²).',
    watch: ['lo', 'hi', 'root', 'j', 'k'],
    listing: `function solve({ preorder }) {
  function check(lo, hi) {
    if (lo >= hi) {
      return true;
    }
    let root = preorder[lo];
    let j = lo + 1;
    while (j < hi && preorder[j] < root) {
      j++;
    }
    let k = j;
    for (k = j; k < hi; k++) {
      if (preorder[k] < root) {
        return false;
      }
    }
    return check(lo + 1, j) && check(j, hi);
  }
  return check(0, preorder.length);
}`,
    notes: [
      header,
      N(2, 'Declares check, which tests the segment from lo up to (not including) hi.', 'A pre-order segment is a root followed by its left part and then its right part.', 'Recursive: test this split, then each part.', 'Rebuilding the tree and comparing walks also works but needs a whole tree.', 'Divide-and-conquer over a serialized tree.'),
      N(3, 'Checks for an empty segment.', 'An empty part is a valid (empty) subtree.', 'lo >= hi means no values are left.', 'Stopping at one value also works but needs a second base case.', 'The base case of a range recursion.'),
      N(4, 'Reports that an empty segment is fine.', 'Nothing in it can break the order.', 'Returns true to the caller.', 'Returning false would reject every leaf.', 'The neutral answer of an "all" check.'),
      N(6, 'Takes the segment\'s first value as its root.', 'Pre-order always lists a node before everything below it.', 'Reads preorder[lo].', 'Picking any other value would not match how pre-order is written.', 'Reading the root of a pre-order segment.'),
      N(7, 'Starts j just after the root.', 'j will stop at the first value larger than the root.', 'lo + 1 is the first value after the root.', 'A binary search cannot be used here: the segment is not sorted.', 'Scanning for a boundary.'),
      N(8, 'Moves j past every smaller value.', 'Those smaller values form the left subtree.', 'Stops at hi or at the first value larger than root.', 'Scanning from the right would find a different, wrong boundary.', 'Finding where the left part ends.'),
      N(9, 'Steps j forward by one.', 'This value belongs to the left part.', 'j++ moves to the next value.', 'Nothing simpler moves a scan forward.', 'Advancing a scan pointer.'),
      N(11, 'Declares k for the check of the right part.', 'Declared before the loop so the panel shows it throughout.', 'The for loop sets it to j at once.', 'for (let k ...) is the usual form.', 'Loop counters shown across passes.'),
      N(12, 'Visits every value after the boundary.', 'All of them belong to the right subtree and must be larger than root.', 'k runs from j to hi - 1.', 'Checking only the first of them would miss a smaller value further on.', 'Checking that a whole range passes a test.'),
      N(13, 'Checks for a value smaller than the root in the right part.', 'A smaller value cannot appear once the right subtree has started.', 'Compares preorder[k] with root.', 'Values are distinct, so "not larger" means "smaller".', 'Finding a violation.'),
      N(14, 'Reports that no search tree fits.', 'A value smaller than root came after a larger one.', 'Returns false at once.', 'Carrying on would only waste work.', 'Early exit on failure.'),
      N(17, 'Checks the left part, then the right part.', 'Both parts must be valid pre-orders of search trees too.', '&& skips the right part once the left has failed.', 'Checking right first gives the same answer.', 'Combining results of two recursive calls.'),
      N(19, 'Checks the whole sequence.', 'The full array is one segment: root plus both parts.', 'check(0, length).', 'Nothing simpler starts the recursion.', 'Starting a range recursion.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each call scans its whole segment; a lopsided sequence makes the segments shrink by one each level, so about n²/2 comparisons. The recursion can be n deep.' },
  },
  optimal: {
    name: 'Stack of open ancestors with a lower bound',
    idea: 'Read the values left to right, keeping a stack of nodes whose right subtree may still come (always decreasing from bottom to top) and low, the smallest value still allowed. A value larger than the stack top means we moved into someone\'s right subtree: pop every smaller ancestor and raise low to the last one popped. Any later value below low breaks the search-tree rule. Each value is pushed and popped at most once: O(n).',
    watch: ['i', 'x', 'low', 'stack'],
    listing: `function solve({ preorder }) {
  const stack = [];
  let low = 0;
  let i = 0;
  let x = 0;
  for (i = 0; i < preorder.length; i++) {
    x = preorder[i];
    if (x < low) {
      return false;
    }
    while (stack.length > 0 && stack[stack.length - 1] < x) {
      low = stack.pop();
    }
    stack.push(x);
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes stack, the values on the current path whose right side is still open.', 'A new value either goes under the top as a left child or closes some of them by entering a right subtree.', 'An empty array used as a stack; values on it always decrease upward.', 'Rebuilding the actual tree would cost more memory and code.', 'Monotonic stacks over a serialized tree.'),
      N(3, 'Starts low, the smallest value still allowed, at 0.', 'Every value here is at least 1, so 0 allows everything at first.', 'low only ever rises as right subtrees are entered.', 'Using -Infinity works the same in code but prints badly.', 'Keeping a running lower bound.'),
      N(4, 'Declares i, the position being read.', 'Declared before the loop so the panel shows it throughout.', 'The for loop sets it to 0.', 'for (let i ...) is the usual form.', 'Loop counters shown across passes.'),
      N(5, 'Declares x, the value being read.', 'Naming it keeps the conditions short.', 'Set at the top of each pass.', 'Writing preorder[i] everywhere also works but reads worse.', 'Holding the current element.'),
      N(6, 'Reads each value in pre-order.', 'Each value is placed in the imagined tree in turn.', 'i runs from 0 to the last index.', 'Recursion over ranges is the slower brute force.', 'A single left-to-right pass.'),
      N(7, 'Takes the value at position i.', 'It is the next node a pre-order walk would visit.', 'A plain read from the array.', 'Nothing simpler reads the current value.', 'Reading the current element.'),
      N(8, 'Checks whether x is below the allowed minimum.', 'Once a right subtree of v has started, no later value may be smaller than v.', 'Compares x with low.', 'Values are distinct, so equal never happens; < is enough.', 'Testing against a running bound.'),
      N(9, 'Reports that no search tree fits.', 'x would have to sit left of a node whose right side was already entered.', 'Returns false at once.', 'Carrying on would only waste work.', 'Early exit on failure.'),
      N(11, 'Pops while the stack top is smaller than x.', 'x is in the right subtree of the last ancestor smaller than it.', 'Stops at an empty stack or a larger top.', 'Popping only once would leave smaller ancestors open and miss violations.', 'Monotonic stack: pop smaller items.'),
      N(12, 'Raises low to the popped value.', 'Everything from now on is in that value\'s right side, so must be larger than it.', 'The last pop is the largest of those popped, so low ends at the right bound.', 'Keeping all popped values is unnecessary: only the largest bound matters.', 'Updating a bound from a stack pop.'),
      N(14, 'Pushes x as the newest open node.', 'Its own left and right subtrees may come next.', 'push adds it on top; the stack stays decreasing upward.', 'Pushing only when x is a left child would lose right-subtree roots.', 'Monotonic stack: push the current item.'),
      N(16, 'Reports that every value fitted.', 'No value ever fell below its bound, so a search tree with this pre-order exists.', 'Returns true after the loop.', 'Returning stack.length > 0 would say nothing useful.', 'Success after a full pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each value is pushed once and popped at most once, so the loop does about 2n stack moves; a decreasing sequence leaves all n values on the stack.' },
  },
  teaching: {
    statement: 'You are given a list of distinct numbers. Decide whether it could be the pre-order listing (node, then left subtree, then right subtree) of some binary search tree, where every left-side value is smaller than its node and every right-side value is larger. Return true or false.',
    inputFormat: 'preorder: distinct whole numbers separated by commas or spaces, e.g. 40, 18, 9, 27, 65.',
    outputFormat: 'true when some search tree has exactly this pre-order listing, otherwise false.',
    intuition: 'In pre-order, once a value larger than some ancestor shows up, the walk has entered that ancestor\'s right subtree and can never return to its left. So that ancestor becomes a floor: nothing later may be smaller. Track the floor with a stack of ancestors that still have an open right side.',
    bruteForce: 'Recursively split each segment at its root: smaller values then larger values. Check the larger part has no smaller value and recurse into both parts: O(n²) in the worst case.',
    optimal: 'One pass with a decreasing stack and a floor value low: pop smaller ancestors when a larger value arrives, raise low, and fail when a value drops below low: O(n) time.',
    edgeCases: [
      'A single value is always a valid pre-order.',
      'A strictly decreasing list is a left chain; a strictly increasing one is a right chain; both are valid.',
      'A small value after the right subtree has started, such as 40, 18, 27, 9, is invalid.',
      'Values are distinct, so no equal-value rule is needed.',
    ],
    mistakes: [
      'Checking only neighbouring pairs, which misses a violation against a far ancestor.',
      'Popping just one stack entry instead of every smaller one, so low ends too small.',
      'Forgetting that low only rises: resetting it per value lets violations through.',
    ],
    hints: [
      'After the walk moves into the right subtree of a node v, which values can still appear?',
      'Keep a stack of values whose right side has not started yet. What should happen when a larger value arrives?',
    ],
    interview: 'Ask whether values are distinct and whether the list may be empty. Present the divide-and-conquer check, then the one-pass stack with a floor. A follow-up asks for O(1) extra memory: reuse the input array as the stack.',
  },
  examples: [
    { name: 'Valid, both sides', raw: { preorder: '40, 18, 9, 27, 65, 52, 80' }, why: 'A balanced tree written in pre-order: every value stays above its floor, so true.' },
    { name: 'Too small after a right turn', raw: { preorder: '40, 18, 27, 9, 65' }, why: '27 enters the right side of 18, so 9 afterwards is below the floor 18: false.' },
    { name: 'Top-level violation', raw: { preorder: '30, 50, 20' }, why: '50 starts the right side of the root 30, then 20 is smaller than 30: false.' },
    { name: 'Single value', raw: { preorder: '7' }, why: 'One value is always a valid tree.' },
    { name: 'Left chain', raw: { preorder: '90, 70, 50, 30' }, why: 'A skewed tree: nothing is ever popped and the stack grows to the full length: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const vals = new Set<number>();
    while (vals.size < n) vals.add(randInt(rand, 1, rand() < 0.3 ? 20 : 99));
    const list = [...vals];
    if (rand() < 0.5) {
      // A real pre-order: insert into a search tree, then read it back node-left-right.
      interface T {
        v: number;
        l: T | null;
        r: T | null;
      }
      const ins = (t: T | null, v: number): T => {
        if (t === null) return { v, l: null, r: null };
        if (v < t.v) t.l = ins(t.l, v);
        else t.r = ins(t.r, v);
        return t;
      };
      let root: T | null = null;
      for (const v of list) root = ins(root, v);
      const out: number[] = [];
      const walk = (t: T | null): void => {
        if (t === null) return;
        out.push(t.v);
        walk(t.l);
        walk(t.r);
      };
      walk(root);
      if (rand() < 0.4 && out.length > 2) {
        const a = randInt(rand, 1, out.length - 1);
        const b = randInt(rand, 1, out.length - 1);
        [out[a], out[b]] = [out[b] ?? 0, out[a] ?? 0];
      }
      return { preorder: out.map(S).join(', ') };
    }
    return { preorder: list.map(S).join(', ') };
  },
});
