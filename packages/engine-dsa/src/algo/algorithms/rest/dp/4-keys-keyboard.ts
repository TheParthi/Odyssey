import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 8;

const header = solveNote(
  'returns the most letters A that n key presses can put on the screen',
  'n, the number of key presses allowed',
  'A plain function is enough: one number in, one number out.',
  'Choosing between "add one" and "multiply what you have" under a fixed number of moves.',
);

function draw(v: Vars): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < dp.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && typeof v['i'] === 'number' && v['j'] + 3 <= v['i']) marks['j'] = v['j'];
    return arrayViz(dp, { marks, highlight: Object.values(marks) });
  }
  const cell = (x: unknown): string => (typeof x === 'number' ? S(x) : '');
  return gridViz([[cell(v['left']), cell(v['screen']), cell(v['buffer']), cell(v['most'])]], {
    rowLabels: ['this call'],
    colLabels: ['presses left', 'A on screen', 'A in clipboard', 'best found'],
    depsLabel: 'the state one call works from',
  });
}

export const fourKeysKeyboard = problem<In, number>({
  id: '4-keys-keyboard',
  title: '4 Keys Keyboard',
  source: restCredit(440, '4 Keys Keyboard', [
    tufPage('4-keys-keyboard', '4 Keys Keyboard'),
    doocs(651, '4 Keys Keyboard'),
    leetcode('4-keys-keyboard', 651, '4 Keys Keyboard'),
  ]),
  family: 'dp',
  catalogueIds: ['t0440'],
  fields: [{ name: 'n', label: 'Key presses n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows up to 50; eight keeps the plain search over every key sequence within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    return n.ok ? { ok: true, input: { n: n.input } } : n;
  },
  oracle({ n }) {
    const layers: Array<Map<string, [number, number]>> = Array.from({ length: n + 1 }, () => new Map());
    layers[0]?.set('0,0', [0, 0]);
    let best = 0;
    for (let t = 0; t <= n; t++) {
      for (const [screen, clip] of layers[t]?.values() ?? []) {
        best = Math.max(best, screen);
        const add = (at: number, s: number, c: number): void => {
          if (at <= n) layers[at]?.set(`${S(s)},${S(c)}`, [s, c]);
        };
        add(t + 1, screen + 1, clip);
        add(t + 1, screen + clip, clip);
        add(t + 2, screen, screen);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every sequence of key presses',
    idea: 'From a state (presses left, letters on screen, letters in the clipboard) try the three useful moves: type one A, paste the clipboard, or spend two presses on select-all + copy. Recurse and keep the best screen. The number of sequences grows exponentially.',
    watch: ['left', 'screen', 'buffer', 'most'],
    listing: `function solve({ n }) {
  function best(left, screen, buffer) {
    if (left === 0) {
      return screen;
    }
    let most = best(left - 1, screen + 1, buffer);
    if (buffer > 0) {
      most = Math.max(most, best(left - 1, screen + buffer, buffer));
    }
    if (left >= 2 && screen > 0) {
      most = Math.max(most, best(left - 2, screen, screen));
    }
    return most;
  }
  return best(n, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Declares best(left, screen, buffer): the most letters reachable from this state.', 'What happens next depends only on presses left, letters shown and letters copied.', 'Three numbers describe the whole state of the editor.', 'Keeping a "selected" flag for a lone select-all is pointless: it is only useful right before copy.', 'A recursion over the states of a small machine.'),
      N(3, 'Checks whether all presses are used up.', 'No presses left means the screen is final.', 'left equal to 0 ends the path.', 'Stopping early is never better: typing one more A always helps.', 'The base case of the search.'),
      N(4, 'Returns the letters on the screen.', 'That is the score of this sequence of presses.', 'Returns screen unchanged.', 'Returning 0 would ignore what was typed.', 'Scoring a finished path.'),
      N(6, 'Tries typing one A and keeps that as the best so far.', 'Typing is always possible and is a safe first answer.', 'One press used, one more letter on screen, clipboard unchanged.', 'Trying paste first would work just as well.', 'The "add one" move.'),
      N(7, 'Checks whether the clipboard holds anything.', 'Pasting an empty clipboard wastes a press.', 'buffer greater than 0.', 'Allowing empty pastes is still correct but explores useless paths.', 'Pruning a move that cannot help.'),
      N(8, 'Tries pasting the clipboard and keeps the better result.', 'Each paste adds the whole clipboard to the screen.', 'One press used, screen grows by buffer; Math.max keeps the best.', 'A separate variable per move would read the same.', 'The "add a block" move.'),
      N(10, 'Checks there are two presses left and something to copy.', 'Select-all and copy take two presses and only help when the screen is not empty.', 'left at least 2 and screen above 0.', 'Treating select-all and copy as separate moves doubles the search for nothing.', 'Pruning moves that cannot help.'),
      N(11, 'Tries select-all + copy and keeps the better result.', 'Copying makes later pastes add the whole current screen.', 'Two presses used, clipboard becomes screen, screen unchanged.', 'Copying without pasting afterwards never pays off, but the search finds that by itself.', 'The "multiply" set-up move.'),
      N(13, 'Returns the best screen reachable from this state.', 'All useful moves have been compared.', 'most holds the largest result.', 'Returning the key sequence would need a list carried along.', 'Ending a recursive step with its best value.'),
      N(15, 'Starts with n presses, an empty screen and an empty clipboard.', 'That is the editor at the start.', 'Calls best(n, 0, 0) once from solve.', 'Starting with one A already typed would need n - 1.', 'Kicking off a recursion from the start state.'),
    ],
    complexity: { time: 'O(3^n)', space: 'O(n)', reason: 'Each call may branch three ways, so the number of key sequences explored grows exponentially in n; the call stack is at most n deep.' },
  },
  optimal: {
    name: 'Best screen for each press count, by the last copy point',
    idea: 'dp[i] is the most letters with i presses. The last press is either a typed A (dp[i - 1] + 1), or part of a final run of pastes: after the best screen of j presses, select-all and copy take presses j + 1 and j + 2, and the remaining i - j - 2 pastes leave dp[j] · (i - j - 1) letters. Try every j.',
    watch: ['i', 'j', 'dp'],
    listing: `function solve({ n }) {
  const dp = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    dp[i] = dp[i - 1] + 1;
    for (let j = 1; j + 3 <= i; j++) {
      dp[i] = Math.max(dp[i], dp[j] * (i - j - 1));
    }
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Makes dp, one slot per number of presses from 0 to n.', 'Each count of presses has its own best screen, built from smaller counts.', 'All slots start at 0; dp[0] = 0 is the empty screen.', 'The plain search recomputes these values over and over instead.', 'Bottom-up dynamic programming over a count.'),
      N(3, 'Works out the best screen for i presses, from 1 to n.', 'dp[i] only needs dp of smaller counts, which are already done.', 'i runs upward from 1.', 'A memoised recursion on i fills the same table top-down.', 'The outer loop of a one-dimensional table.'),
      N(4, 'Takes "the last press typed an A" as the first candidate.', 'Typing is always possible, so dp[i - 1] + 1 is a safe lower bound.', 'One more letter than the best with one press fewer.', 'Starting dp[i] at 0 and listing typing as one more case is the same.', 'The simplest transition of the table.'),
      N(5, 'Tries every point j after which the final select-all and copy happen.', 'The best plan ends with copy-then-paste at some point, or with typing; j decides where.', 'j + 3 <= i leaves room for select-all, copy and at least one paste.', 'Known results say only j close to i can win, which shortens the loop, but trying every j is easy to trust.', 'Choosing the split point of a sequence.'),
      N(6, 'Keeps the better of the current best and "build dp[j], copy it, paste the rest".', 'After copy, each of the i - j - 2 pastes adds dp[j] letters, so the screen holds dp[j] · (i - j - 1).', 'Math.max with dp[j] times the number of copies of the block.', 'Simulating the pastes one by one would give the same number more slowly.', 'The multiply transition of the table.'),
      N(9, 'Returns the most letters with exactly n presses.', 'dp[n] has compared every way the last block of presses can be used.', 'Reads the last slot.', 'Taking the maximum of the whole table gives the same value, since dp only grows.', 'Reading the answer off a table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each press count i the inner loop tries up to i - 3 split points; the table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'A special keyboard has four keys: one types the letter A, one selects everything on the screen, one copies the selection to the clipboard, and one pastes the clipboard after the text on the screen. With exactly n key presses, what is the largest number of A\'s you can get on the screen?',
    inputFormat: 'n: the number of key presses you may make.',
    outputFormat: 'One whole number: the most letters A that can be on the screen after n presses.',
    intuition: 'For a few presses, just type. Later, copying costs two presses but turns every following paste into a whole block of letters. So a good plan is: build a screen, copy it, paste several times — and dp[i] tries every place for that last copy.',
    bruteForce: 'Search every sequence of moves (type, paste, select-all + copy) from the state (presses left, screen, clipboard): exponential in n.',
    optimal: 'dp[i] = max(dp[i - 1] + 1, dp[j] · (i - j - 1) for every j with j + 3 <= i). O(n²) time, O(n) memory.',
    edgeCases: ['n = 1 → 1: there is nothing to copy yet.', 'n up to 6 → typing alone is best: dp[i] = i.', 'n = 7 → 9: type 3, copy, paste twice.', 'Copying an empty screen never helps.'],
    mistakes: ['Counting select-all and copy as one press instead of two.', 'Forgetting that the copied block stays in the clipboard, so several pastes in a row each add it.', 'Using i - j - 2 instead of i - j - 1 as the multiplier (forgetting the original block on screen).'],
    hints: ['After the final copy, the rest of the presses are pastes. How many letters does each paste add?', 'If you knew the best screen for every smaller number of presses, which earlier count would you copy from?'],
    interview: 'Start with the move-by-move search, note that the state (screen, clipboard) is too wide to tabulate, then reframe on "where was the last copy" to get a one-dimensional table. Mention that only the last few split points matter if asked for O(n).',
  },
  examples: [
    { name: 'Two presses', raw: { n: '2' }, why: 'Too few presses to copy anything useful: type twice for 2.' },
    { name: 'Eight presses', raw: { n: '8' }, why: 'The largest allowed n here: 12, from typing 4, copying and pasting twice, or typing 3 and pasting three times.' },
    { name: 'One press', raw: { n: '1' }, why: 'The smallest case: only typing is possible, giving 1.' },
    { name: 'Copying is not yet worth it', raw: { n: '5' }, why: 'Every copy plan gives at most 4, so typing five A\'s (5) wins.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
