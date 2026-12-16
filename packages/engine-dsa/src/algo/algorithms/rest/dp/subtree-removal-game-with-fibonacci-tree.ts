import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 12;

const header = solveNote(
  'returns true when Alice, moving first, can force a win on the Fibonacci tree of order n',
  'n, the order of the tree',
  'A plain function fits: one number in, one yes/no answer out.',
  'Impartial games on trees, solved with Grundy numbers instead of searching every position.',
);

function draw(v: Vars): Viz {
  if (Array.isArray(v['memo'])) {
    const memo = (v['memo'] as unknown[]).map((x) => (typeof x === 'number' ? x : -1));
    const marks: Record<string, number> = {};
    if (typeof v['m'] === 'number' && v['m'] < memo.length) marks['m'] = v['m'];
    return arrayViz(memo, { marks, highlight: Object.values(marks) });
  }
  if (typeof v['prev'] === 'number' && typeof v['cur'] === 'number') {
    const vals = [v['prev'], v['cur'], typeof v['next'] === 'number' ? v['next'] : 0];
    return arrayViz(vals, { marks: { prev: 0, cur: 1, next: 2 }, highlight: [1] });
  }
  const vals = [typeof v['left'] === 'number' ? v['left'] : 0, typeof v['right'] === 'number' ? v['right'] : 0];
  return arrayViz(vals, { marks: { 'left + 1': 0, 'right + 1': 1 }, highlight: typeof v['right'] === 'number' ? [0, 1] : typeof v['left'] === 'number' ? [0] : [] });
}

export const subtreeRemovalGameWithFibonacciTree = problem<In, boolean>({
  id: 'subtree-removal-game-with-fibonacci-tree',
  title: 'Subtree Removal Game with Fibonacci Tree',
  source: restCredit(277, 'Subtree Removal Game with Fibonacci Tree', [
    tufPage('subtree-removal-game-with-fibonacci-tree', 'Subtree Removal Game with Fibonacci Tree'),
    doocs(2005, 'Subtree Removal Game with Fibonacci Tree'),
    leetcode('subtree-removal-game-with-fibonacci-tree', 2005, 'Subtree Removal Game with Fibonacci Tree'),
  ]),
  family: 'dp',
  catalogueIds: ['t0277'],
  fields: [{ name: 'n', label: 'Order n', hint: `A whole number from 1 to ${S(MAX_N)}, the order of the Fibonacci tree.` }],
  limits: `1 ≤ n ≤ ${S(MAX_N)}. (The original allows n up to 100; ${S(MAX_N)} keeps the plain recursion, whose calls grow like Fibonacci numbers, within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    return n.ok ? { ok: true, input: { n: n.input } } : n;
  },
  oracle({ n }) {
    return n % 6 !== 1;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Grundy numbers by plain recursion',
    idea: 'Cutting a node removes its subtree, and whoever must take the root loses, so the game is "cut an edge, last cutter wins". A tree\'s Grundy number is the XOR of (child\'s Grundy + 1) over its children. Recurse straight from that rule; the first player wins when the root\'s value is not 0.',
    watch: ['m', 'left', 'right'],
    listing: `function solve({ n }) {
  function grundy(m) {
    if (m === 1) {
      return 0;
    }
    if (m === 2) {
      return 1;
    }
    const left = grundy(m - 2) + 1;
    const right = grundy(m - 1) + 1;
    return left ^ right;
  }
  return grundy(n) !== 0;
}`,
    notes: [
      header,
      N(2, 'Declares grundy(m): the Grundy number of the Fibonacci tree of order m.', 'Equal trees have equal values, and a whole tree\'s value tells who wins.', 'It follows the tree\'s own definition: order m = a root over order m - 2 and order m - 1.', 'Searching every position of the actual tree is correct but explodes in size.', 'Recursion that mirrors a recursive structure.'),
      N(3, 'Checks for the single-node tree, order 1.', 'A lone root has no move: the player to move must take the root and loses.', 'm equal to 1 is the smallest tree.', 'Treating order 0 (the empty tree) as a base case instead needs care: it is not a child at all.', 'The base case of a game recursion.'),
      N(4, 'Returns 0: a losing position for the player to move.', 'Grundy value 0 means "no winning move".', 'A plain zero: the mover has no move.', 'Returning false would lose the number needed for the XOR above.', 'The value of a finished game.'),
      N(6, 'Checks for order 2: a root with only one child, a single node.', 'Its left part, order 0, is empty, so it has one child only and the general rule would read an empty tree.', 'A plain test: m equal to 2.', 'Defining grundy(0) and skipping empty children inside the rule also works.', 'A second base case where the shape differs.'),
      N(7, 'Returns 1: the one child (value 0) plus 1.', 'Cutting that child leaves the opponent with only the root, so the mover wins.', 'XOR over one child is just (0 + 1).', 'Calling grundy(1) + 1 gives the same 1.', 'Applying the rule to a one-child tree.'),
      N(9, 'Gets the left child\'s value, plus one.', 'The edge to the left child turns the child\'s value v into v + 1 (the colon principle).', 'grundy(m - 2) is solved recursively, then 1 is added.', 'Memoising this call is what the better version does.', 'Combining a subtree with the edge above it.'),
      N(10, 'Gets the right child\'s value, plus one.', 'Same rule for the edge to the right child.', 'grundy(m - 1) is solved recursively, then 1 is added.', 'Memoising this call is what the better version does.', 'Combining a subtree with the edge above it.'),
      N(11, 'Combines the two children with XOR and returns it.', 'Two independent games side by side have the XOR of their Grundy values.', 'The ^ operator XORs the two numbers bit by bit.', 'Adding them would be wrong; only XOR combines games correctly.', 'The Sprague–Grundy sum of independent games.'),
      N(13, 'Returns whether the whole tree\'s value is not 0.', 'A non-zero Grundy value means the player to move, Alice, has a winning move.', 'grundy(n) !== 0 gives true or false.', 'Returning the number itself would answer a different question.', 'Turning a Grundy value into a winner.'),
    ],
    complexity: { time: 'O(φ^n)', space: 'O(n)', reason: 'grundy(m) calls grundy(m - 1) and grundy(m - 2), so the number of calls grows like the Fibonacci numbers (φ ≈ 1.618); the stack is n deep.' },
  },
  better: {
    name: 'Grundy numbers with a memo',
    idea: 'The plain recursion asks for the same orders again and again. Store grundy(m) the first time it is computed and reuse it: each order from 1 to n is solved once.',
    watch: ['memo', 'm'],
    listing: `function solve({ n }) {
  const memo = new Array(n + 1).fill(-1);
  function grundy(m) {
    if (m === 1) {
      return 0;
    }
    if (m === 2) {
      return 1;
    }
    if (memo[m] !== -1) {
      return memo[m];
    }
    memo[m] = (grundy(m - 2) + 1) ^ (grundy(m - 1) + 1);
    return memo[m];
  }
  return grundy(n) !== 0;
}`,
    notes: [
      header,
      N(2, 'Makes the memo: one slot per order 0..n, all -1.', 'Each order\'s Grundy value is worth computing only once.', '-1 means "not solved yet"; real values are never negative.', 'A Map keyed by m works the same way.', 'Top-down dynamic programming: memoising a recursion.'),
      N(3, 'Declares grundy(m): the Grundy number of the tree of order m.', 'The tree\'s value decides the winner.', 'Same rule as the plain recursion, with a memo check added.', 'Building the tree explicitly is never needed.', 'A memoised recursion over a recursive structure.'),
      N(4, 'Checks for the single-node tree, order 1.', 'A lone root has no move, so the mover loses.', 'A plain test: m equal to 1.', 'Storing it in the memo first would also work.', 'The base case of the recursion.'),
      N(5, 'Returns 0: a losing position.', 'Grundy value 0 means no winning move.', 'A plain zero: the mover has no move.', 'Returning false would lose the number needed for XOR.', 'The value of a finished game.'),
      N(7, 'Checks for order 2: a root with one single-node child.', 'Its left part is the empty tree, which is not a child at all.', 'A plain test: m equal to 2.', 'Defining grundy(0) and skipping empty children also works.', 'A second base case where the shape differs.'),
      N(8, 'Returns 1: one child of value 0, plus 1 for its edge.', 'Cutting the child leaves only the root for the opponent.', 'XOR over a single child is just (0 + 1).', 'grundy(1) + 1 gives the same value.', 'Applying the rule to a one-child tree.'),
      N(10, 'Checks whether grundy(m) is already in the memo.', 'Then the recursion below can be skipped.', 'Any value other than -1 is a stored answer.', 'Testing memo.has(m) on a Map is the same idea.', 'The lookup of a memoised call.'),
      N(11, 'Returns the stored value.', 'This is where the repeated work of the plain version is saved.', 'memo[m] already holds grundy(m).', 'Recomputing gives the same value, slowly.', 'A memo hit, the payoff of caching.'),
      N(13, 'Computes and stores (left + 1) XOR (right + 1).', 'The colon principle turns each child value v into v + 1; XOR combines the two independent parts.', 'Both recursive calls usually come straight from the memo.', 'Storing it after a separate return line is the same.', 'The memoised transition.'),
      N(14, 'Returns the value just stored.', 'The caller combines it with its own sibling.', 'memo[m] is read back.', 'Returning the expression itself would skip the read.', 'Finishing a memoised call.'),
      N(16, 'Returns whether the whole tree\'s value is not 0.', 'Non-zero means Alice, who moves first, can win.', 'grundy(n) !== 0 gives true or false.', 'Returning the number itself would answer a different question.', 'Turning a Grundy value into a winner.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each order from 3 to n is computed once with O(1) work; the memo and the stack each hold O(n) entries.' },
  },
  optimal: {
    name: 'Grundy numbers bottom-up with two variables',
    idea: 'grundy(m) needs only grundy(m - 1) and grundy(m - 2), like Fibonacci numbers. Start from order 1 (0) and order 2 (1) and roll two variables forward to order n. (The values follow a pattern: the result is false exactly when n mod 6 is 1.)',
    watch: ['m', 'prev', 'cur', 'next'],
    listing: `function solve({ n }) {
  if (n === 1) {
    return false;
  }
  let prev = 0;
  let cur = 1;
  let next = 0;
  let m = 3;
  for (m = 3; m <= n; m++) {
    next = (prev + 1) ^ (cur + 1);
    prev = cur;
    cur = next;
  }
  return cur !== 0;
}`,
    notes: [
      header,
      N(2, 'Checks for the single-node tree.', 'With only the root, Alice must remove it on her first move.', 'A plain test: n equal to 1.', 'Starting the rolling pair one step earlier would also cover it.', 'Handling the smallest input first.'),
      N(3, 'Returns false: Alice loses.', 'Her only move is to take the root, which loses.', 'A plain false: Bob wins.', 'Running the loop with no passes would give the wrong pair here.', 'An early exit for the base case.'),
      N(5, 'Starts prev at grundy(1) = 0.', 'The rolling pair begins at orders 1 and 2.', 'A single node has value 0.', 'An array of all values works but uses O(n) memory.', 'Seeding a two-term recurrence.'),
      N(6, 'Starts cur at grundy(2) = 1.', 'Order 2 is a root with one single-node child: (0 + 1).', 'cur always holds the value of the order just reached.', 'Computing it from the rule would read the empty tree as a child.', 'Seeding a two-term recurrence.'),
      N(7, 'Declares next, the value being built.', 'Declared once so the panel shows it every pass.', 'Set inside the loop.', 'const next inside the loop is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(8, 'Declares m, the order being computed.', 'Declared once so the panel shows it every pass.', 'The for loop sets it from 3 up.', 'let m inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(9, 'Walks the orders from 3 up to n.', 'Each order is built from the two orders below it.', 'm starts at 3 because orders 1 and 2 are already known.', 'Recursing from the top down needs a memo to be this fast.', 'Bottom-up order for a recurrence.'),
      N(10, 'Computes grundy(m) = (grundy(m - 2) + 1) XOR (grundy(m - 1) + 1).', 'Order m is a root over orders m - 2 and m - 1; each edge adds 1 and XOR combines them.', 'prev is grundy(m - 2), cur is grundy(m - 1).', 'Adding instead of XOR gives wrong winners.', 'The transition of the Grundy recurrence.'),
      N(11, 'Slides prev up to the old cur.', 'For the next order, the order two below is the current one.', 'A plain assignment.', 'Destructuring [prev, cur] = [cur, next] does both moves at once.', 'Rolling a two-variable window.'),
      N(12, 'Slides cur up to the new value.', 'cur must always hold the latest order\'s value.', 'A plain assignment.', 'Destructuring [prev, cur] = [cur, next] does both moves at once.', 'Rolling a two-variable window.'),
      N(14, 'Returns whether grundy(n) is not 0.', 'Non-zero means Alice, moving first, has a winning move.', 'After the loop, cur holds grundy(n).', 'n % 6 !== 1 gives the same answer once the pattern is proved.', 'Turning a Grundy value into a winner.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass from order 3 to n with constant work each; only three numbers are kept.' },
  },
  teaching: {
    statement: 'The Fibonacci tree of order 1 is a single node; order 2 is a root with one child (a single node); order m ≥ 3 is a root whose left subtree is order m - 2 and right subtree is order m - 1. Alice and Bob take turns, Alice first. A move removes any node together with everything below it. Whoever is forced to remove the root loses. Given n, return true if Alice wins with perfect play.',
    inputFormat: 'n: a positive whole number, the order of the tree.',
    outputFormat: 'true if Alice (who moves first) can force a win, false if Bob can.',
    intuition: 'Removing a node is cutting the edge above it, and taking the root is never wanted, so the game is "cut an edge; whoever cannot cut loses". For such tree games a tree\'s Grundy number is the XOR of (child value + 1) over its children, and the mover wins exactly when it is not 0.',
    bruteForce: 'Recurse on the tree\'s definition: grundy(m) = (grundy(m - 2) + 1) XOR (grundy(m - 1) + 1). Without a memo the calls grow like Fibonacci numbers, O(φ^n). (Searching every position of the real tree is far worse: the tree has exponentially many nodes.)',
    optimal: 'Roll the recurrence forward with two variables: O(n) time, O(1) memory. The values make a pattern: Alice loses exactly when n mod 6 is 1.',
    edgeCases: ['n = 1 → Alice must take the root at once: false.', 'n = 2 → Alice removes the single child; Bob is left with the root: true.', 'n = 7 and n = 13 → the Grundy value comes back to 0, so Bob wins.'],
    mistakes: ['Treating order 2 with the general rule and counting the empty left part as a child.', 'Adding the children\'s values instead of XORing them.', 'Forgetting the + 1 for the edge to each child (the colon principle).'],
    hints: ['Removing a node is like cutting the edge above it. What does a single edge above a subtree do to its game value?', 'Two subtrees are two games played side by side. How are their Grundy values combined?'],
    interview: 'Re-state the game as edge cutting with the last cutter winning, name Sprague–Grundy and the colon principle, then give the recurrence. Mention the memo or two-variable loop, and the n mod 6 pattern as a bonus once you have printed a few values.',
  },
  examples: [
    { name: 'Order 5', raw: { n: '5' }, why: 'grundy goes 0, 1, 3, 6, 3 for orders 1 to 5; 3 is not 0, so Alice wins (true). Order 3 is asked for twice, so the memo is reused.' },
    { name: 'Order 7: Bob wins', raw: { n: '7' }, why: 'The values continue 3, 0: the tree of order 7 has Grundy value 0, so Alice has no winning move (false).' },
    { name: 'A single node', raw: { n: '1' }, why: 'The smallest tree: Alice must remove the root straight away and loses (false).' },
    { name: 'Root with one child', raw: { n: '2' }, why: 'Alice removes the child and Bob is left with the root (true); the loop runs zero times.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
