import type { Parsed } from '../../../types.js';
import { N, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly piles: number[];
}

const TITLE = 'Sequential Nim Winner';
const MAX_N = 8;
const MAX_PILE = 4;

const header = solveNote(
  'decides whether the player who moves first wins when both play perfectly',
  'piles, the stone counts from the first pile to the last',
  'A plain function: the game state is small and nothing outlives the call.',
  'Impartial games where the move is forced onto one pile at a time.',
);

export const sequentialNimWinner = problem<In, boolean>({
  id: 'sequential-nim-winner',
  title: TITLE,
  source: restCredit(1275, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/sequential-nim-winner')]),
  family: 'math',
  catalogueIds: ['t1275'],
  fields: [{ name: 'piles', label: 'Piles', hint: `Stones in each pile, first pile first: whole numbers from 1 to ${String(MAX_PILE)}, separated by commas. 1 to ${String(MAX_N)} piles.` }],
  limits: `1–${String(MAX_N)} piles, each 1–${String(MAX_PILE)} stones. (The original allows 100,000 piles of up to 10^9 stones; small piles keep the game search readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['piles'], 'piles', { min: 1, max: MAX_N, lo: 1, hi: MAX_PILE });
    if (!a.ok) return a;
    return { ok: true, input: { piles: a.input } };
  },
  oracle({ piles }) {
    let moverWins = false;
    for (let i = piles.length - 1; i >= 0; i--) moverWins = piles[i] === 1 ? !moverWins : true;
    return moverWins;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    if (typeof v['i'] === 'number' && typeof v['r'] === 'number') {
      const i = v['i'];
      const r = v['r'];
      const values = input.piles.map((p, x): number => (x < i ? 0 : x === i ? r : p));
      return arrayViz(values, i < values.length ? { marks: { i }, highlight: [i] } : {});
    }
    if (typeof v['k'] === 'number') {
      const k = v['k'];
      const done = Array.from({ length: Math.min(k, input.piles.length) }, (_, x): number => x);
      return arrayViz(input.piles, k < input.piles.length ? { marks: { k }, highlight: [...done, k] } : { highlight: done });
    }
    return arrayViz(input.piles);
  },
  brute: {
    name: 'Game search with memory',
    idea: 'A state is (pile index i, stones r left in it). The mover wins if some move (take t stones) leads to a state where the opponent loses. Try every move recursively and remember each state\'s result so it is solved once.',
    watch: ['i', 'r', 'key', 'result', 't', 'next', 'memo'],
    listing: `function solve({ piles }) {
  const memo = new Map();
  function wins(i, r) {
    if (i === piles.length) {
      return false;
    }
    const key = i + ':' + r;
    if (memo.has(key)) {
      return memo.get(key);
    }
    let result = false;
    for (let t = 1; t <= r; t++) {
      const next = t === r ? wins(i + 1, piles[i + 1]) : wins(i, r - t);
      if (!next) {
        result = true;
        break;
      }
    }
    memo.set(key, result);
    return result;
  }
  return wins(0, piles[0]);
}`,
    notes: [
      header,
      N(2, 'Creates the memo of solved states.', 'The same (pile, stones left) state is reached by many move orders; solving it once saves work.', 'A Map from a text key "i:r" to true or false.', 'A 2D array sized by piles and stones works too but needs the largest pile first.', 'Memoised search over game states.'),
      N(3, 'Defines wins(i, r): does the player to move win with r stones left in pile i?', 'Only the current pile and its remaining stones matter; later piles are untouched.', 'i is the first non-empty pile, r its stones.', 'Passing a whole copy of the piles would make states harder to remember.', 'Encoding a game position compactly.'),
      N(4, 'Checks whether every pile is empty.', 'With no stones the player to move cannot move and loses.', 'i past the last pile means all piles are gone.', 'Checking r === 0 would need extra states for empty piles.', 'The terminal state of a game search.'),
      N(5, 'Reports a loss for the player to move.', 'A player who cannot move loses by the rules.', 'Returns false for the mover.', 'Returning 0 or 1 is the same idea with numbers.', 'Base case of a win/lose recursion.'),
      N(7, 'Builds the memo key of this state.', 'The Map needs one value that names (i, r).', 'Joins i and r with a colon, like "2:3".', 'i * 100 + r also works while r stays below 100.', 'Keying a memo by two numbers.'),
      N(8, 'Checks whether this state was solved before.', 'A solved state must not be searched again.', 'memo.has(key) answers yes or no.', 'Using memo.get and testing for undefined does the same.', 'The memo lookup of top-down dynamic programming.'),
      N(9, 'Returns the stored result.', 'The answer for this state is already known.', 'memo.get(key) gives true or false.', 'Recomputing would give the same value more slowly.', 'Reusing a memoised answer.'),
      N(11, 'Assumes the mover loses until a winning move is found.', 'A position is winning only if at least one move leaves the opponent losing.', 'result starts false.', 'Collecting all move results and using some() does the same.', 'The "exists a winning move" rule.'),
      N(12, 'Tries taking t stones, for every t from 1 to r.', 'The rules allow taking any positive number from the current pile.', 't runs from 1 up to all r stones.', 'Only t = r and t = r - 1 matter, which is the insight the optimal uses.', 'Enumerating moves in a game search.'),
      N(13, 'Finds whether the opponent wins after this move.', 'Taking all r stones moves play to the next pile; taking fewer keeps the same pile.', 'A ternary picks wins(i + 1, next pile) or wins(i, r - t).', 'Writing the two cases with if/else is the same, in more lines.', 'Recursing on the position after a move.'),
      N(14, 'Checks whether that move leaves the opponent losing.', 'Then this move wins for the current player.', '!next is true when the opponent loses.', 'Counting losing replies is unnecessary: one is enough.', 'Testing a move in a minimax search.'),
      N(15, 'Marks this state as winning.', 'A winning move exists.', 'result becomes true.', 'Returning true at once would skip storing it in the memo.', 'Recording a win.'),
      N(16, 'Stops trying other moves.', 'One winning move is enough; the rest cannot change the answer.', 'break leaves the for loop.', 'Trying all moves still gives the right answer but wastes time.', 'Cutting a search short once decided.'),
      N(19, 'Stores this state\'s result.', 'Any later visit to the same state can reuse it.', 'memo.set with the key built above.', 'Not storing it makes the search exponential.', 'Filling the memo after solving a state.'),
      N(20, 'Returns whether the mover wins here.', 'The caller uses it to judge its own move.', 'result is true or false.', 'Nothing else is needed from this state.', 'Returning a state\'s value in a game search.'),
      N(22, 'Asks whether the first player wins at the start.', 'The game starts at pile 0 with all its stones.', 'wins(0, piles[0]).', 'Searching from the end would be the bottom-up version.', 'Starting a game search at the initial position.'),
    ],
    complexity: { time: 'O(S · m)', space: 'O(S)', reason: 'There are S = total stones states, each tries up to m moves (m the largest pile), and the memo stores every state.' },
  },
  optimal: {
    name: 'Count the leading piles of one stone',
    idea: 'A pile of one stone is a forced move that just swaps turns. The first player who reaches a pile of two or more controls the rest of the game: they can take all or leave one, whichever hands the next pile to the right player. So only the number k of leading single-stone piles matters.',
    watch: ['k'],
    listing: `function solve({ piles }) {
  let k = 0;
  while (k < piles.length && piles[k] === 1) {
    k++;
  }
  if (k === piles.length) {
    return k % 2 === 1;
  }
  return k % 2 === 0;
}`,
    notes: [
      header,
      N(2, 'Starts the count of leading one-stone piles at zero.', 'These piles are forced moves; their number decides who reaches the first real choice.', 'k will also be the index of the first pile with two or more stones.', 'Counting all ones in the list would be wrong: only the leading ones are forced.', 'Measuring a forced prefix of a game.'),
      N(3, 'Walks forward while the piles hold exactly one stone.', 'Each such pile must be emptied in one move, so turns simply alternate.', 'Stops at the end of the list or at the first pile above one.', 'A for loop with a break expresses the same scan.', 'Scanning a prefix that meets a condition.'),
      N(4, 'Counts one more forced pile.', 'Another turn passes without any choice.', 'k grows by one with k++.', 'Nothing else needs to be stored about these piles.', 'Counting the length of a prefix.'),
      N(6, 'Checks whether every pile had just one stone.', 'Then no one ever has a choice and the game length is fixed.', 'k reached the end of the list.', 'Handling this case first keeps the last line simple.', 'Separating the all-forced game from the rest.'),
      N(7, 'With all piles single, the first player wins exactly when there is an odd number of them.', 'The first player takes pile 1, 3, 5, …; with an odd count they take the last stone.', 'k % 2 === 1 is true for odd k.', 'Simulating the moves one by one gives the same answer in O(n).', 'Parity of a fixed-length game.'),
      N(9, 'Otherwise the first player wins exactly when k is even.', 'With k even the first player meets the first big pile and, choosing to take all or leave one, can always keep control until the end.', 'k % 2 === 0 is true for even k.', 'A backward pass over all piles gives the same answer but reads every pile.', 'Who reaches the first free choice wins.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most one pass over the leading piles, often stopping at the first pile; only the counter k is kept.' },
  },
  teaching: {
    statement: 'Two players share a row of stone piles. On each turn a player must take one or more stones from the first pile that still has stones; they may not touch later piles until it is empty. The player who cannot move loses. Given the piles, decide whether the player who moves first wins with perfect play by both.',
    inputFormat: 'piles: the number of stones in each pile, from the first pile to the last (each at least 1).',
    outputFormat: 'true if the first player wins, false otherwise.',
    intuition: 'A pile of one stone gives no choice: it just passes the turn. A pile of two or more gives a choice between taking all (the opponent faces the next pile) and leaving one (the opponent is forced to take it, and you face the next pile). Whoever first meets such a pile can therefore pick who moves next, and keeps that power to the end.',
    bruteForce: 'Search the game: state (pile, stones left), win if some move leads to a losing state for the opponent, with a memo: about total-stones × largest-pile work.',
    optimal: 'Count the leading one-stone piles, k. If every pile is single, the first player wins when k is odd; otherwise the first player wins when k is even. O(n) time, O(1) memory.',
    edgeCases: ['A single pile of one stone → the first player takes it and wins.', 'A single pile of two or more → the first player takes all and wins.', 'All piles have one stone → the winner depends only on the number of piles.', 'Huge pile sizes do not matter: only "one" versus "more than one" counts, so no overflow can happen.'],
    mistakes: ['Using the XOR of the piles, as in ordinary Nim, which ignores the fixed order.', 'Counting all one-stone piles instead of only the leading run.', 'Forgetting the all-ones case, where the parity rule flips.'],
    hints: ['What choice does a player have on a pile with exactly one stone?', 'On a pile with two or more stones, which two moves are worth comparing?', 'Who is the first player to have a real choice?'],
    interview: 'Start with a small game search to show the pattern, then argue control: the first player facing a pile larger than one can always decide who faces the next pile. Point out that this is not normal Nim, so XOR does not apply.',
  },
  examples: [
    { name: 'Two forced piles, then a choice', raw: { piles: '1, 1, 3, 2' }, why: 'After two forced moves the first player meets the pile of three and keeps control: true.' },
    { name: 'All single stones, odd count', raw: { piles: '1, 1, 1' }, why: 'No choices at all; with three piles the first player takes the last stone: true.' },
    { name: 'One forced pile hands control away', raw: { piles: '1, 2, 2' }, why: 'The second player meets the first big pile, so the first player loses: false.' },
    { name: 'All single stones, even count', raw: { piles: '1, 1' }, why: 'The second player takes the last stone: false.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX_N);
    const ones = rand() < 0.6 ? 0.6 : 0.3;
    const piles = Array.from({ length: n }, (): number => (rand() < ones ? 1 : randInt(rand, 2, MAX_PILE)));
    return { piles: piles.join(', ') };
  },
});
