import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
  readonly moves: number[];
}

const MAX_K = 8;
const MAX_N = 4;

const header = solveNote(
  'returns "First" if the player who moves first wins the token game with perfect play, otherwise "Second"',
  'n (how many move sizes), k (starting tokens) and moves (the allowed sizes, increasing)',
  'A plain function; the brute force nests a recursive helper, the DP fills one table.',
  'Two-player games with no luck and full information, where every position is a win or a loss.',
);

export const tokenGame = problem<In, string>({
  id: 'token-game',
  title: 'Token Game',
  source: restCredit(1182, 'Token Game', [tufPage('token-game', 'Token Game')]),
  family: 'dp',
  catalogueIds: ['t1182'],
  fields: [
    { name: 'n', label: 'Move sizes n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'k', label: 'Tokens k', hint: `A whole number from 1 to ${S(MAX_K)}: the pile at the start.` },
    { name: 'moves', label: 'Allowed moves', hint: 'Exactly n whole numbers in strictly increasing order, each from 1 to k, separated by commas.' },
  ],
  limits: `1–${S(MAX_N)} move sizes, 1–${S(MAX_K)} tokens, moves strictly increasing and each at most k. (The original allows 100 move sizes and 10^5 tokens; the brute force replays the game tree, so the playground keeps it tiny.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    const mv = intList(raw['moves'], 'moves', { min: 1, max: MAX_N, lo: 1, hi: MAX_K });
    if (!mv.ok) return mv;
    const moves = mv.input;
    if (moves.length !== n.input) return err('moves', `n is ${S(n.input)}, but ${S(moves.length)} move sizes were given.`);
    let previous = 0;
    for (const x of moves) {
      if (x > k.input) return err('moves', `Move ${S(x)} is larger than the ${S(k.input)} starting tokens.`);
      if (x <= previous) return err('moves', 'The move sizes must be strictly increasing.');
      previous = x;
    }
    return { ok: true, input: { n: n.input, k: k.input, moves } };
  },
  oracle({ k, moves }) {
    const reachedFromLoss: boolean[] = Array.from({ length: k + 1 }, (): boolean => false);
    for (let t = 0; t <= k; t++) {
      if (reachedFromLoss[t]) continue;
      for (const x of moves) if (t + x <= k) reachedFromLoss[t + x] = true;
    }
    return reachedFromLoss[k] ? 'First' : 'Second';
  },
  format: (o) => o,
  pic(v, input) {
    if (Array.isArray(v['win'])) {
      const win = (v['win'] as boolean[]).map((b): number => (b ? 1 : 0));
      const t = typeof v['t'] === 'number' && v['t'] <= input.k ? v['t'] : null;
      return arrayViz(win, { marks: t === null ? {} : { t }, highlight: t === null ? [] : [t] });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.n ? v['i'] : null;
    return arrayViz(input.moves, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i] });
  },
  brute: {
    name: 'Search the game tree',
    idea: 'A pile is a win for the player to move if some allowed move leaves a pile that is a loss for the opponent. Ask that question recursively for every move. Correct, but the same piles are re-solved again and again, so the work grows exponentially with k.',
    watch: ['tokens', 'i', 'rival'],
    listing: `function solve({ n, k, moves }) {
  function wins(tokens) {
    for (let i = 0; i < n; i++) {
      if (moves[i] > tokens) {
        break;
      }
      const rival = wins(tokens - moves[i]);
      if (!rival) {
        return true;
      }
    }
    return false;
  }
  return wins(k) ? 'First' : 'Second';
}`,
    notes: [
      header,
      N(2, 'Defines wins(tokens): can the player to move win from this pile?', 'Perfect play means a pile is winning exactly when some move hands the opponent a losing pile.', 'Each call tries every allowed move and asks the same question one level deeper.', 'A memo table keyed by tokens removes the repeats; that is the DP below.', 'Minimax for win/lose games.'),
      N(3, 'Tries the move sizes one by one, smallest first.', 'Any one winning move is enough, so they are tried until one works.', 'i walks over the n allowed sizes.', 'Trying larger moves first would find a win just as well.', 'Looping over the choices of a game position.'),
      N(4, 'Checks whether this move needs more tokens than the pile holds.', 'A move cannot take more tokens than exist.', 'moves is increasing, so every later size is too big as well.', 'Using continue instead of break would also be correct but slower.', 'Cutting a sorted list of options short.'),
      N(5, 'Stops trying moves for this pile.', 'All remaining sizes are larger still, so none of them is possible.', 'break leaves the for loop.', 'With no possible move at all, the loop ends and the pile is a loss.', 'Early exit from a sorted scan.'),
      N(7, 'Asks whether the opponent wins after this move.', 'After the move it is the opponent\'s turn with tokens - moves[i] left.', 'A recursive call for the smaller pile, stored in rival.', 'Calling it inside the if would run the search twice for the record.', 'Evaluating a child position in a game tree.'),
      N(8, 'Checks whether the opponent loses from there.', 'A move into a losing pile for the opponent wins the game.', '!rival is true when the opponent has no winning reply.', 'Looking for a pile the opponent wins would answer the opposite question.', 'The minimax rule for two outcomes.'),
      N(9, 'Reports this pile as a win.', 'One winning move is enough; the other moves do not matter.', 'return true ends the loop and the call.', 'Counting winning moves would answer a different question.', 'Short-circuiting a search once an answer is found.'),
      N(12, 'Reports this pile as a loss.', 'Every possible move hands the opponent a win, or no move exists.', 'Reached only when the loop finished without returning.', 'An explicit "no move" check is not needed; the empty loop covers it.', 'The default answer of an "exists" search.'),
      N(14, 'Turns the result for k tokens into a player name.', 'The first player moves from the full pile.', 'A conditional expression picks First or Second.', 'Returning the boolean would leave the naming to the caller.', 'Formatting the answer of a game question.'),
    ],
    complexity: { time: 'O(n^k)', space: 'O(k)', reason: 'Without memory the same piles are re-solved, so the game tree has up to about n^k branches; the recursion is at most k deep.' },
  },
  optimal: {
    name: 'Win/lose table from small piles up',
    idea: 'win[t] says whether the player to move wins with t tokens. win[0] is a loss (no move). For each t from 1 to k, t is a win if some allowed move lands on a losing pile. Each pile is decided once.',
    watch: ['win', 't', 'i'],
    listing: `function solve({ n, k, moves }) {
  const win = Array(k + 1).fill(false);
  for (let t = 1; t <= k; t++) {
    for (let i = 0; i < n; i++) {
      if (moves[i] > t) {
        break;
      }
      if (!win[t - moves[i]]) {
        win[t] = true;
        break;
      }
    }
  }
  return win[k] ? 'First' : 'Second';
}`,
    notes: [
      header,
      N(2, 'Creates win, with every pile marked a loss for now.', 'win[t] will say whether the player to move wins with t tokens; win[0] stays a loss.', 'An array of k + 1 false values.', 'Storing "losing" instead would only flip every test.', 'The table of a game DP.'),
      N(3, 'Decides pile t, from 1 token up to k.', 'Every move lands on a smaller pile, which is already decided.', 't grows by one each pass.', 'Recursion with a memo reaches the same table top-down.', 'Bottom-up order for a DP whose moves only shrink the state.'),
      N(4, 'Tries each allowed move on pile t.', 'One move to a losing pile is enough to make t a win.', 'i walks over the n sizes, smallest first.', 'Testing every move without breaking gives the same result, slower.', 'Looping over the transitions of a state.'),
      N(5, 'Checks whether this move is larger than the pile.', 'A move cannot take more tokens than t.', 'moves is increasing, so later sizes are too large as well.', 'continue would also be correct but checks pointless sizes.', 'Cutting a sorted list of options short.'),
      N(6, 'Stops trying moves for this pile.', 'No remaining move fits; if none worked, t stays a loss.', 'break leaves the inner loop.', 'Leaving the loop running would only repeat the failed test.', 'Early exit from a sorted scan.'),
      N(8, 'Checks whether the move lands on a losing pile.', 'Handing the opponent a losing pile wins the game.', 'win[t - moves[i]] was filled in an earlier pass.', 'Looking up a pile above t would read an undecided cell.', 'The transition of a win/lose DP.'),
      N(9, 'Marks pile t as a win.', 'The player to move has a winning move from here.', 'A plain assignment into the table.', 'Recording which move wins would allow printing a strategy.', 'Filling a game DP table.'),
      N(10, 'Stops looking at more moves for pile t.', 'One winning move is enough.', 'break leaves the inner loop; the outer loop goes on to t + 1.', 'Without it the result is the same, with extra steps.', 'Short-circuiting once a state is settled.'),
      N(14, 'Turns win[k] into a player name.', 'The first player moves from the full pile of k tokens.', 'A conditional expression picks First or Second.', 'Returning the boolean would leave the naming to the caller.', 'Reading the answer from a DP table.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'Each of the k piles tries at most n moves; the table holds k + 1 booleans.' },
  },
  teaching: {
    statement: 'A pile has k tokens. Two players take turns; the first player starts. On a turn a player removes exactly x tokens, where x is one of the n allowed sizes and x is at most the tokens left. A player who cannot move loses. Both play perfectly. Say which player wins: "First" or "Second".',
    inputFormat: 'n: how many move sizes. k: the starting tokens. moves: the n allowed sizes, strictly increasing, each from 1 to k.',
    outputFormat: 'The word First or the word Second.',
    intuition: 'Only the number of tokens left matters, not how the game got there. A pile is a win if you can move to a pile that is a loss for the opponent, and a loss if every move (or no move) gives the opponent a win.',
    bruteForce: 'Recursively try every move and every reply: correct, but exponential in k because the same piles are solved many times.',
    optimal: 'Fill win[0..k] from small to large: win[t] is true if some move x ≤ t has win[t - x] false. O(n · k) time, O(k) memory.',
    edgeCases: ['A pile smaller than the smallest move → the player to move cannot move and loses (pile 0 always is such a pile).', 'moves = [1] → the players alternate one token each; the first player wins when k is odd.', 'k = 1 with a move of size 1 → the first player takes it and wins.', 'Losing piles often repeat in a cycle, but the table finds them without guessing a pattern.'],
    mistakes: ['Treating win[0] as a win; with no tokens the player to move has no move and loses.', 'Marking t a win when some move leads to a winning pile (it must lead to a losing one).', 'Forgetting that a move larger than the pile is not allowed.'],
    hints: ['With 0 tokens, who wins?', 'If every move from t leaves the opponent a winning pile, what is t?'],
    interview: 'Name the idea (win/lose positions, the base case of a Nim-like game), derive the rule, then the bottom-up table. Mention that with k up to 10^5 and n up to 100 this is 10^7 cheap steps.',
  },
  examples: [
    { name: 'Second player wins', raw: { n: '2', k: '5', moves: '2, 3' }, why: 'Piles 0 and 1 are losses (no move); 2, 3 and 4 are wins; from 5 every move gives the opponent a win.' },
    { name: 'One token, one move', raw: { n: '1', k: '1', moves: '1' }, why: 'The first player takes the only token and the second cannot move.' },
    { name: 'Three move sizes', raw: { n: '3', k: '7', moves: '1, 3, 4' }, why: 'Losing piles are 0, 2 and 7 here, so the first player loses from 7.' },
    { name: 'Odd pile, single step', raw: { n: '1', k: '5', moves: '1' }, why: 'Taking one token at a time, the first player takes the last of an odd pile.' },
  ],
  generate(rand) {
    const k = rand() < 0.3 ? randInt(rand, 1, 4) : randInt(rand, 1, MAX_K);
    const n = randInt(rand, 1, Math.min(MAX_N, k));
    const pool: number[] = Array.from({ length: k }, (_, x): number => x + 1);
    const moves: number[] = [];
    for (let x = 0; x < n; x++) moves.push(...pool.splice(randInt(rand, 0, pool.length - 1), 1));
    moves.sort((a, b) => a - b);
    return { n: S(n), k: S(k), moves: moves.join(', ') };
  },
});
