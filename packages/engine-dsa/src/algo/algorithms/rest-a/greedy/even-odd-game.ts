import type { Parsed } from '../../../types.js';
import { N, arrayViz, gfg, intList, nums, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

type Verdict = 'First' | 'Second' | 'Draw';

const MAX = 5;

const header = solveNote(
  'returns who wins the even-odd game on nums when both players play their best: "First", "Second" or "Draw"',
  'nums',
  'A plain function is enough; the answer is one word.',
  'Turn-based picking games where each player scores only some kinds of items.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const evenOddGame = problem<In, Verdict>({
  id: 'even-odd-game',
  title: 'Even-Odd Game',
  source: restCredit(1189, 'Even-Odd Game', [
    tufPage('even-odd-game', 'Even-Odd Game'),
    gfg('even-odd-game--153136', 'Even-Odd Game'),
    page('Codeforces 1472D "Even-Odd Game" (similar problem)', 'https://codeforces.com/problemset/problem/1472/D', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1189'],
  fields: [{ name: 'nums', label: 'Numbers', hint: `1 to ${String(MAX)} whole numbers from 1 to 1000, separated by commas.` }],
  limits: `1–${String(MAX)} numbers, each 1–1000. (The original allows up to 200,000 numbers up to 10^9; five keep the full game search watchable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums: list }) {
    const play = (left: number[], mine: number, theirs: number, firstToMove: boolean): number => {
      if (left.length === 0) {
        const f = firstToMove ? mine : theirs;
        const s = firstToMove ? theirs : mine;
        return f > s ? 1 : f < s ? -1 : 0;
      }
      const outcomes: number[] = left.map((x, k): number => {
        const rest = left.filter((_, j) => j !== k);
        const scores = firstToMove ? x % 2 === 0 : x % 2 === 1;
        return play(rest, theirs, mine + (scores ? x : 0), !firstToMove);
      });
      return firstToMove ? Math.max(...outcomes) : Math.min(...outcomes);
    };
    const r = play(list, 0, 0, true);
    return r > 0 ? 'First' : r < 0 ? 'Second' : 'Draw';
  },
  format: (o) => o,
  pic(v) {
    const a = nums(v['a']);
    const i = at(v['i']);
    const ok = i !== null && i < a.length;
    return arrayViz(a, { marks: ok ? { i } : {}, highlight: ok ? [i] : [] });
  },
  brute: {
    name: 'Search every order of play',
    idea: 'Let diff(mask) be the best "my score minus your score" the player to move can force when the numbers in mask are already taken. Try every remaining number: add its value if it scores for the mover, then subtract what the opponent can force afterwards. Memoising on mask gives 2^n positions.',
    watch: ['mask', 'first', 'i', 'gain', 'best'],
    pic: (v, input) => {
      const mask = at(v['mask']) ?? 0;
      const i = at(v['i']);
      const taken: number[] = [];
      input.nums.forEach((_, k) => {
        if (mask & (1 << k)) taken.push(k);
      });
      return arrayViz(input.nums, { settled: taken, marks: i === null || i >= input.nums.length ? {} : { i }, highlight: i === null || i >= input.nums.length ? [] : [i] });
    },
    listing: `function solve({ nums }) {
  const n = nums.length;
  const memo = new Map();
  function diff(mask, first) {
    if (mask === (1 << n) - 1) return 0;
    if (memo.has(mask)) return memo.get(mask);
    let best = -Infinity;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) continue;
      const x = nums[i];
      const gain = first ? (x % 2 === 0 ? x : 0) : (x % 2 === 1 ? x : 0);
      best = Math.max(best, gain - diff(mask | (1 << i), !first));
    }
    memo.set(mask, best);
    return best;
  }
  const d = diff(0, true);
  if (d > 0) return 'First';
  if (d < 0) return 'Second';
  return 'Draw';
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers, n.', 'The masks below use one bit per number, so n is needed often.', 'n is nums.length.', 'Reading nums.length each time works the same way.', 'Naming a size used in several places.'),
      N(3, 'Creates memo, a table of positions already solved.', 'The same set of taken numbers is reached by many orders of play.', 'A Map from mask to the best score difference for the player to move.', 'Without it the search visits n! orders instead of 2^n sets.', 'Memoised game search.'),
      N(4, 'Defines diff(mask, first): the best margin the player to move can force.', 'Comparing margins tells each player which move is best for them.', 'mask marks taken numbers with 1 bits; first is true on First\'s turn.', 'Searching win/draw/lose directly also works but needs both scores passed down.', 'Minimax on a score difference.'),
      N(5, 'Returns 0 when every number is taken.', 'No more points can be scored by either player.', 'The full mask (1 << n) - 1 has a 1 bit for every number.', 'Checking a count of taken numbers would need another variable.', 'The base case of a game search.'),
      N(6, 'Returns the stored answer if this set of taken numbers was solved before.', 'The turn is fixed by how many numbers are taken, so the mask alone decides the position.', 'memo.has checks the key; memo.get returns the stored margin.', 'Adding first to the key is harmless but not needed.', 'The cache check of a memoised recursion.'),
      N(7, 'Starts the best margin at minus infinity.', 'Any real move is better than none, so the first one replaces it.', 'best keeps the running maximum.', 'Starting at 0 would be wrong: a forced loss has a negative margin.', 'A running maximum with a sentinel.'),
      N(8, 'Tries each number i as this turn\'s pick.', 'The mover may take any number still on the table.', 'i runs over every index.', 'Trying only the largest even and odd numbers is the greedy idea, proved later.', 'Enumerating moves in a game search.'),
      N(9, 'Skips number i if it is already taken.', 'A number can be removed only once.', 'mask & (1 << i) is non-zero when bit i is set.', 'Keeping a list of remaining numbers avoids the check but costs copies.', 'Bitmask membership tests.'),
      N(10, 'Reads the value x of number i.', 'Its value and parity decide what the mover scores.', 'x is read from nums at index i.', 'Reading nums[i] in every expression works but is longer.', 'Naming the item under consideration.'),
      N(11, 'Works out how many points this pick gives the mover.', 'First scores only even numbers, Second only odd ones; other picks score nothing.', 'A nested conditional: on First\'s turn an even x counts, on Second\'s an odd x.', 'Two separate if statements would say the same thing over more lines.', 'Scoring rules that depend on whose turn it is.'),
      N(12, 'Keeps the best of the margins over all picks.', 'After this pick the opponent moves and forces their own best margin, which counts against the mover.', 'gain minus the opponent\'s diff on the new mask, with the turn flipped.', 'Tracking both scores separately needs a pair of numbers per position.', 'The negamax step of a zero-sum game.'),
      N(14, 'Stores this position\'s margin in memo.', 'If the same set of taken numbers appears again it is answered at once.', 'memo.set saves best under the mask.', 'Not storing it gives the same answer much more slowly.', 'Filling a cache after solving a subproblem.'),
      N(15, 'Returns the best margin for the player to move.', 'The caller subtracts it from its own gain.', 'best holds the maximum over every legal pick.', 'Returning the move itself would not let the caller score it.', 'The end of a minimax call.'),
      N(17, 'Solves the starting position with First to move.', 'Its margin, First\'s score minus Second\'s, decides the winner.', 'diff(0, true) starts with nothing taken.', 'Solving for Second and negating is equivalent.', 'Starting a game search at the initial position.'),
      N(18, 'Returns "First" if First ends with more points.', 'A positive margin means First wins under best play.', 'd > 0 compares the margin with zero.', 'Comparing the two scores directly needs both stored.', 'Turning a margin into a verdict.'),
      N(19, 'Returns "Second" if Second ends with more points.', 'A negative margin means Second scored more.', 'd < 0 compares the margin with zero.', 'An else branch would also work; separate ifs read clearly.', 'Turning a margin into a verdict.'),
      N(20, 'Returns "Draw" when the margin is zero.', 'Equal scores mean nobody wins.', 'Both earlier checks failed, so d is 0.', 'Testing d === 0 explicitly is the same.', 'The fall-through case of a three-way verdict.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n)', reason: 'There are 2^n sets of taken numbers, each trying up to n picks; the memo stores one margin per set.' },
  },
  optimal: {
    name: 'Both players grab the largest number left',
    idea: 'Taking the largest number is always best: if it scores for you, it is the most you can gain; if it would score for the opponent, taking it denies them the most. So sort from largest to smallest and let the players take turns down the list.',
    watch: ['a', 'i', 'diff'],
    listing: `function solve({ nums }) {
  const a = nums.slice().sort((x, y) => y - x);
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (i % 2 === 0 && a[i] % 2 === 0) {
      diff += a[i];
    } else if (i % 2 === 1 && a[i] % 2 === 1) {
      diff -= a[i];
    }
  }
  if (diff > 0) return 'First';
  if (diff < 0) return 'Second';
  return 'Draw';
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the numbers sorted from largest to smallest, a.', 'Under best play the numbers are taken in exactly this order.', 'slice copies; sort with y - x puts bigger numbers first.', 'A max-heap would give the same order one number at a time.', 'Greedy games where the largest item is always taken next.'),
      N(3, 'Starts the margin, First\'s points minus Second\'s, at zero.', 'Only the sign of the margin decides the winner.', 'diff goes up when First scores and down when Second scores.', 'Two separate scores work too; one margin needs one variable.', 'Tracking a zero-sum score as one difference.'),
      N(4, 'Walks the sorted numbers; turn i is First\'s when i is even.', 'Players alternate, First taking the 1st, 3rd, 5th largest and so on.', 'i runs from 0 to the last index.', 'Popping from the sorted array would also simulate the turns.', 'Simulating alternating turns over a sorted list.'),
      N(5, 'Checks whether it is First\'s turn and the number is even.', 'First scores only even numbers.', 'i % 2 === 0 means First moves; a[i] % 2 === 0 means the number is even.', 'Checking the turn in an outer if and parity inside works the same.', 'Scoring rules tied to both turn and item type.'),
      N(6, 'Adds the number to First\'s side of the margin.', 'First just scored that many points.', 'diff grows by a[i].', 'Adding to a separate first score would need a second variable.', 'Updating a zero-sum margin.'),
      N(7, 'Checks whether it is Second\'s turn and the number is odd.', 'Second scores only odd numbers.', 'i % 2 === 1 means Second moves; a[i] % 2 === 1 means the number is odd.', 'A plain else would wrongly score First\'s non-scoring picks for Second.', 'The second branch of a turn-dependent rule.'),
      N(8, 'Takes the number off the margin for Second.', 'Second just scored that many points.', 'diff shrinks by a[i].', 'Adding to a separate second score is equivalent.', 'Updating a zero-sum margin.'),
      N(11, 'Returns "First" if First ends ahead.', 'A positive margin means First has more points.', 'diff > 0 compares the margin with zero.', 'Comparing two scores directly is the same test.', 'Turning a margin into a verdict.'),
      N(12, 'Returns "Second" if Second ends ahead.', 'A negative margin means Second has more points.', 'diff < 0 compares the margin with zero.', 'An else-if chain would also work.', 'Turning a margin into a verdict.'),
      N(13, 'Returns "Draw" when the margin is zero.', 'Equal points mean nobody wins.', 'Both checks failed, so diff is 0.', 'Testing diff === 0 explicitly reads the same.', 'The fall-through case of a three-way verdict.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the walk after it is a single O(n) pass. The sorted copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'Two players, First and Second, take turns removing one number at a time from a list until it is empty; First moves first. When First removes an even number, she adds it to her score; an odd one gives her nothing. When Second removes an odd number, he adds it to his score; an even one gives him nothing. Both play perfectly. Return "First" if First ends with the higher score, "Second" if Second does, or "Draw" if the scores are equal.',
    inputFormat: 'nums: a list of positive whole numbers.',
    outputFormat: 'One word: First, Second or Draw.',
    intuition: 'On your turn the largest number left is the most important one: if it scores for you, it is the biggest gain available; if it scores for your opponent, removing it is the biggest loss you can deny them. Either way, taking it is at least as good as anything else.',
    bruteForce: 'Search the game: for each set of taken numbers, try every pick and keep the best score margin for the player to move. Memoised, that is 2^n positions with n picks each.',
    optimal: 'Sort from largest to smallest and alternate turns down the list, adding First\'s even picks and subtracting Second\'s odd picks: O(n log n) time.',
    edgeCases: ['One number: First takes it, scoring only if it is even; an odd one gives a draw.', 'All numbers odd: First never scores, so Second wins or it is a draw.', 'Large values: with up to 200,000 numbers near 10^9, the totals need 64-bit integers.'],
    mistakes: ['Letting each player take only numbers that score for them and ignoring the denial move.', 'Sorting in ascending order or numerically as text.', 'Using 32-bit integers for the scores in the original limits.'],
    hints: ['Suppose the largest number left is odd and it is First\'s turn. What happens if she leaves it?', 'Once both players always take the largest number, is there any choice left in the game?'],
    interview: 'Clarify the scoring rules and the three outcomes. Argue with an exchange: replacing any pick with the largest remaining number never makes the mover worse off. Then the code is a sort and one pass; mention overflow in fixed-size integer languages.',
  },
  examples: [
    { name: 'First wins with a small even', raw: { nums: '4, 9, 2' }, why: 'First takes 9 to deny Second, Second gets nothing from 4, and First scores 2 at the end.' },
    { name: 'All odd', raw: { nums: '1, 3, 5' }, why: 'First can never score; Second picks up 3 and wins.' },
    { name: 'Nobody scores', raw: { nums: '9, 8, 1' }, why: 'Every pick is a denial or a miss, so the scores stay 0 to 0: a draw.' },
    { name: 'Single odd number', raw: { nums: '7' }, why: 'The smallest input: First takes 7, which scores nothing, so it is a draw.' },
    { name: 'Mixed, four numbers', raw: { nums: '2, 4, 3, 1' }, why: 'Turns alternate down 4, 3, 2, 1: First gets 4 + 2, Second gets 3 + 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 9 : 1000;
    const list: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { nums: list.join(', ') };
  },
});
