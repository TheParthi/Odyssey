import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const MAX_N = 5;
const MAX_K = 3;

const header = solveNote(
  'returns how many ways n fence posts can be painted with k colours so that no three posts in a row share a colour',
  'n (posts) and k (colours)',
  'A plain function is enough: two numbers in, one count out.',
  'Counting sequences that must avoid a run of repeats longer than a limit.',
);

const shade = (c: unknown): string => (typeof c === 'number' && c >= 0 ? `colour ${S(c)}` : '—');

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['memo'])) {
    const memo = v['memo'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < memo.length) marks['i'] = v['i'];
    return arrayViz(memo, { marks, highlight: Object.values(marks) });
  }
  if (typeof v['same'] === 'number' && typeof v['diff'] === 'number') {
    const row = typeof v['i'] === 'number' ? `posts 1..${S(Math.min(v['i'], input.n))}` : 'first two posts';
    return gridViz([[S(v['same']), S(v['diff'])]], { rowLabels: [row], colLabels: ['last two same', 'last two differ'], depsLabel: 'ways, split by whether the last two posts match' });
  }
  const i = typeof v['i'] === 'number' ? v['i'] : 0;
  return gridViz([[shade(v['a']), shade(v['b']), shade(v['c'])]], {
    rowLabels: [`post ${S(i)}`],
    colLabels: ['two back', 'one back', 'trying'],
    current: typeof v['c'] === 'number' ? [0, 2] : null,
    depsLabel: 'the colours of the last two posts decide what is allowed',
  });
}

export const paintFence = problem<In, number>({
  id: 'paint-fence',
  title: 'Paint Fence',
  source: restCredit(410, 'Paint Fence', [
    tufPage('paint-fence', 'Paint Fence'),
    doocs(276, 'Paint Fence'),
    leetcode('paint-fence', 276, 'Paint Fence'),
  ]),
  family: 'dp',
  catalogueIds: ['t0410'],
  fields: [
    { name: 'n', label: 'Posts n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'k', label: 'Colours k', hint: `A whole number from 1 to ${S(MAX_K)}.` },
  ],
  limits: `n from 1 to ${S(MAX_N)}, k from 1 to ${S(MAX_K)}. (The original allows 50 posts and 100,000 colours; these keep every coloring of the plain search within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    let count = 0;
    const total = k ** n;
    for (let code = 0; code < total; code++) {
      const posts: number[] = [];
      let x = code;
      for (let p = 0; p < n; p++) {
        posts.push(x % k);
        x = Math.floor(x / k);
      }
      let ok = true;
      for (let p = 2; p < n; p++) if (posts[p] === posts[p - 1] && posts[p] === posts[p - 2]) ok = false;
      if (ok) count++;
    }
    return count;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every colour on every post',
    idea: 'Paint the posts left to right. A colour is allowed unless it equals both of the two previous posts. Count every complete fence reached this way; the number of paths grows like k^n.',
    watch: ['i', 'a', 'b', 'c', 'ways'],
    listing: `function solve({ n, k }) {
  function paint(i, a, b) {
    if (i === n) {
      return 1;
    }
    let ways = 0;
    for (let c = 0; c < k; c++) {
      if (c !== a || c !== b) {
        ways += paint(i + 1, b, c);
      }
    }
    return ways;
  }
  return paint(0, -1, -2);
}`,
    notes: [
      header,
      N(2, 'Declares paint(i, a, b): the number of ways to finish from post i when the last two posts have colours a and b.', 'Only the two most recent colours can forbid a choice; older posts no longer matter.', 'i is the next post; a is two back, b is one back.', 'Carrying the whole fence would work but repeats information.', 'A counting recursion whose rule looks a fixed distance back.'),
      N(3, 'Checks whether every post has been painted.', 'A finished fence is one valid way.', 'i equal to n ends the path.', 'Counting at the last post instead would need a separate rule for it.', 'The base case of a counting recursion.'),
      N(4, 'Counts this finished fence as one way.', 'Each path that reaches the end is a different valid fence.', 'Returns 1, which the callers add up.', 'Returning 0 here would count nothing at all.', 'The unit value of a counting recursion.'),
      N(6, 'Starts this post\'s count at 0.', 'Ways from each allowed colour are added on top.', 'A plain zero accumulator.', 'Building a list of fences and taking its length would use far more memory.', 'Summing over choices.'),
      N(7, 'Tries each of the k colours for post i.', 'Any allowed colour starts its own group of fences.', 'c runs from 0 to k - 1.', 'Skipping the forbidden colour by arithmetic is possible but hides the rule.', 'Branching over every choice.'),
      N(8, 'Allows c unless it matches both of the last two posts.', 'Three posts in a row may not share a colour; two in a row may.', 'c !== a || c !== b is false only when a, b and c are all equal. The starting -1 and -2 never match.', 'Writing !(c === a && c === b) says the same thing.', 'Pruning a choice that breaks the rule.'),
      N(9, 'Adds every fence that continues with colour c.', 'After this post, the "last two" become b and c.', 'paint(i + 1, b, c) counts the rest; += adds it to ways.', 'Collecting the counts in a list and summing later is longer.', 'The sum rule of counting.'),
      N(12, 'Returns the number of ways from post i.', 'Every allowed colour has been counted.', 'ways is the total over the allowed colours.', 'Returning the fences themselves would be enumeration, not counting.', 'Ending a counting recursion.'),
      N(14, 'Starts at post 0 with two made-up previous colours.', '-1 and -2 are different from each other and from every real colour, so nothing is forbidden yet.', 'paint(0, -1, -2).', 'Any two values outside 0..k-1 would do; two different ones make the intent plain.', 'Kicking off a recursion with sentinel history.'),
    ],
    complexity: { time: 'O(k^n)', space: 'O(n)', reason: 'Almost every colour is allowed at every post, so the search visits close to k^n fences; the call stack is n deep.' },
  },
  better: {
    name: 'Recurrence on the last post, memoised',
    idea: 'Look at the last post: either it differs from the post before it (k - 1 choices on top of any valid fence of i - 1 posts), or it matches it, and then that pair must differ from the post before them (k - 1 choices on top of any valid fence of i - 2 posts). So ways(i) = (k - 1) · (ways(i - 1) + ways(i - 2)), cached.',
    watch: ['i', 'memo'],
    listing: `function solve({ n, k }) {
  const memo = new Array(n + 1).fill(-1);
  function ways(i) {
    if (i === 1) {
      return k;
    }
    if (i === 2) {
      return k * k;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    memo[i] = (k - 1) * (ways(i - 1) + ways(i - 2));
    return memo[i];
  }
  return ways(n);
}`,
    notes: [
      header,
      N(2, 'Makes a memo slot for every fence length from 0 to n, all -1.', 'Each length\'s count is needed more than once by the recurrence.', '-1 means "not worked out yet"; real counts are never negative.', 'A Map would also work; an array indexed by length is simpler.', 'Top-down dynamic programming on a one-number state.'),
      N(3, 'Declares ways(i): the number of valid fences of i posts.', 'Unlike the plain search, the count no longer needs the actual colours.', 'One parameter, the fence length.', 'Keeping the colours in the state would block caching.', 'A recurrence on the size of the problem.'),
      N(4, 'Checks for a fence of one post.', 'One post can take any colour.', 'Compares i with 1.', 'Starting the recurrence at i = 0 needs a made-up value for an empty fence.', 'The first base case of the recurrence.'),
      N(5, 'Returns k for one post.', 'Each of the k colours is a valid one-post fence.', 'Returns k directly.', 'Computing it by recursion would need more base cases.', 'A base case answer.'),
      N(7, 'Checks for a fence of two posts.', 'Two posts may share a colour, so every pair is allowed.', 'Compares i with 2.', 'Deriving it from ways(1) and ways(0) needs ways(0) = 1, which is less obvious.', 'The second base case of the recurrence.'),
      N(8, 'Returns k · k for two posts.', 'Every pair of colours is valid with only two posts.', 'Returns k * k, every ordered pair.', 'Listing the pairs would be counting by hand.', 'A base case answer.'),
      N(10, 'Checks whether this length was already counted.', 'ways(i - 2) is asked for again by the next call up.', 'Anything other than -1 is a finished count.', 'Without the check, the calls branch like Fibonacci.', 'The cache lookup of memoised recursion.'),
      N(11, 'Returns the stored count.', 'It was worked out once already.', 'Reads memo[i] straight back.', 'Recomputing would give the same number slowly.', 'A cache hit in memoised recursion.'),
      N(13, 'Counts fences of i posts from the two shorter lengths and stores it.', 'The last post either differs from the one before, or matches it and the pair differs from the post before them; both give k - 1 choices.', '(k - 1) · (ways(i - 1) + ways(i - 2)) is written into memo[i].', 'Splitting into "same" and "different" counts gives the same totals (the optimal approach).', 'The core recurrence of the problem.'),
      N(14, 'Returns the count for i posts.', 'The caller adds or multiplies it in.', 'Reads back memo[i].', 'Returning the expression directly would skip the cache write.', 'Ending a memoised call.'),
      N(16, 'Asks for the count for all n posts.', 'That is the question.', 'Calls ways(n) once from solve.', 'Filling the memo from 1 upward with a loop removes the recursion.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each length from 3 to n is computed once with constant work; the memo array and call stack are O(n).' },
  },
  optimal: {
    name: 'Bottom-up with "same" and "differ" counts',
    idea: 'Keep two counts: same = fences whose last two posts match, diff = fences whose last two posts differ. A new post that matches its neighbour can only follow a "diff" fence; a new post that differs can follow either, in k - 1 ways.',
    watch: ['i', 'nextSame', 'nextDiff', 'same', 'diff'],
    listing: `function solve({ n, k }) {
  if (n === 1) {
    return k;
  }
  let same = k;
  let diff = k * (k - 1);
  for (let i = 3; i <= n; i++) {
    const nextSame = diff;
    const nextDiff = (same + diff) * (k - 1);
    same = nextSame;
    diff = nextDiff;
  }
  return same + diff;
}`,
    notes: [
      header,
      N(2, 'Checks for a single post.', 'With one post there is no "last two" to talk about.', 'Compares n with 1.', 'Starting same = 0 and diff = k at one post would also work.', 'Handling the size the main loop does not cover.'),
      N(3, 'Returns k for a single post.', 'Any colour is fine on its own.', 'Returns k directly.', 'Running the loop would need different starting values.', 'A base case answer.'),
      N(5, 'Sets same to the two-post fences whose posts match.', 'There are k of them, one per colour.', 'same = k, one per colour.', 'An array [same, diff] would hold the same pair.', 'Seeding a two-state dynamic program.'),
      N(6, 'Sets diff to the two-post fences whose posts differ.', 'k choices for the first post and k - 1 for the second.', 'diff = k · (k - 1).', 'Computing it as k · k - same gives the same number.', 'Seeding the second state.'),
      N(7, 'Adds posts 3 to n one at a time.', 'Each new post only looks at the counts for the fence before it.', 'i runs from 3 to n; the loop is skipped when n is 2.', 'Recursing from n down gives the same numbers in reverse.', 'Bottom-up dynamic programming.'),
      N(8, 'Works out the new "same" count.', 'The new post may match its neighbour only if the two before it differed; the colour is then forced.', 'nextSame = diff.', 'Adding same here would allow three posts alike.', 'One transition of the two-state machine.'),
      N(9, 'Works out the new "differ" count.', 'Any fence can be extended by a colour different from the last post, in k - 1 ways.', '(same + diff) · (k - 1).', 'Using k instead of k - 1 would also count the matching colour.', 'The other transition.'),
      N(10, 'Rolls same forward.', 'The old value is no longer needed.', 'same = nextSame.', 'Assigning before computing nextDiff would use the wrong same.', 'Rolling the state forward.'),
      N(11, 'Rolls diff forward.', 'The old value is no longer needed.', 'diff = nextDiff.', '[same, diff] = [diff, (same + diff) * (k - 1)] does both at once.', 'Rolling the state forward.'),
      N(13, 'Returns every fence: those ending in a matching pair plus those that do not.', 'Every valid fence falls into exactly one of the two groups.', 'Adds same and diff together.', 'Returning only diff would drop fences ending in a matching pair.', 'Reading the answer off a split count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass from post 3 to post n with a few multiplications; only four numbers are kept.' },
  },
  teaching: {
    statement: 'A fence has n posts in a row and you have k paint colours. Every post gets exactly one colour. Two neighbouring posts may share a colour, but three posts in a row may not all be the same. Count the different ways to paint the fence.',
    inputFormat: 'n: the number of posts. k: the number of colours available.',
    outputFormat: 'One whole number: how many different paint jobs follow the rule.',
    intuition: 'Classify a fence by whether its last two posts match. A matching pair can only be added after a non-matching end, while a non-matching post can be added after anything. Two running counts are enough.',
    bruteForce: 'Paint post by post, trying every colour that does not make three alike, and count complete fences: about k^n paths.',
    optimal: 'Track same and diff for the fence so far; each new post sets same = old diff and diff = (old same + old diff) · (k - 1). O(n) time, O(1) memory.',
    edgeCases: ['n = 1 → k ways.', 'n = 2 → k · k ways, since two alike is allowed.', 'k = 1 and n ≥ 3 → 0 ways: three posts must share the only colour.', 'k = 1 and n ≤ 2 → exactly 1 way.'],
    mistakes: ['Forbidding two neighbours of the same colour (that is a different, stricter problem).', 'Starting the loop at post 2 and counting the second post twice.', 'Updating same before using the old same in diff.'],
    hints: ['Split the fences by whether their last two posts have the same colour.', 'If the last two posts match, what must be true about the post before them?'],
    interview: 'Derive ways(i) = (k - 1) · (ways(i - 1) + ways(i - 2)) by looking at the last post, then show it runs in O(n) time with two variables. Mention that large n needs a modulus or big integers.',
  },
  examples: [
    { name: 'Five posts, three colours', raw: { n: '5', k: '3' }, why: 'Long enough that the memo reuses a count: 180 fences.' },
    { name: 'One colour, three posts', raw: { n: '3', k: '1' }, why: 'Every post must be the only colour, giving three alike: 0 ways.' },
    { name: 'A single post', raw: { n: '1', k: '2' }, why: 'The smallest fence: 2 ways, one per colour.' },
    { name: 'Two posts', raw: { n: '2', k: '3' }, why: 'Two alike is allowed, so all 9 pairs count.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)), k: S(randInt(rand, 1, MAX_K)) };
  },
});
