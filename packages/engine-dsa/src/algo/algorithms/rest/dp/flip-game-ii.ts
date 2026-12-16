import type { Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, arrayViz, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 8;

const header = solveNote(
  'returns true when the player who moves first can always win the flipping game on board s',
  's, the row of + and - signs',
  'A plain function fits: the board is only read and a yes/no answer comes back.',
  'Two-player games where whoever cannot move loses, and both sides play perfectly.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['g'])) {
    const g = v['g'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['len'] === 'number' && v['len'] < g.length) marks['len'] = v['len'];
    if (typeof v['r'] === 'number' && v['r'] < g.length) marks['r'] = v['r'];
    return arrayViz(g, { marks, highlight: Object.values(marks) });
  }
  const board = typeof v['board'] === 'string' ? v['board'] : input.s;
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const rows = [{ label: 'board', text: board, hot: i >= 0 && i + 1 < board.length ? [i, i + 1] : [] }];
  if (typeof v['next'] === 'string') rows.push({ label: 'after move', text: v['next'], hot: i >= 0 ? [i, i + 1] : [] });
  return textViz(rows, 'the lit pair is the move being tried');
}

export const flipGameII = problem<In, boolean>({
  id: 'flip-game-ii',
  title: 'Flip Game II',
  source: restCredit(449, 'Flip Game II', [
    tufPage('flip-game-ii', 'Flip Game II'),
    doocs(294, 'Flip Game II'),
    leetcode('flip-game-ii', 294, 'Flip Game II'),
  ]),
  family: 'dp',
  catalogueIds: ['t0449'],
  fields: [{ name: 's', label: 'Board s', hint: `The characters + and - only, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} characters, each + or -. (The original allows 60; eight keeps the full game tree of the plain search within the step budget.)`,
  parse: (raw) => {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[+-]+$/, describe: 'the characters + and -' });
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  oracle({ s }) {
    const n = s.length;
    let start = 0;
    for (let k = 0; k < n; k++) if (s[k] === '+') start |= 1 << k;
    const win: boolean[] = [];
    for (let mask = 0; mask <= start; mask++) {
      let w = false;
      for (let k = 0; k + 1 < n; k++) {
        const pair = (1 << k) | (1 << (k + 1));
        if ((mask & pair) === pair && win[mask & ~pair] === false) w = true;
      }
      win.push(w);
    }
    return win[start] ?? false;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Search the whole game tree',
    idea: 'A board is a win for the player to move if some move leaves a board that is a loss for the opponent. Try every "++" pair, flip it, and ask the same question about the new board, recursively. The same boards are solved again and again.',
    watch: ['board', 'i', 'next'],
    listing: `function solve({ s }) {
  function canWin(board) {
    for (let i = 0; i + 1 < board.length; i++) {
      if (board[i] === '+' && board[i + 1] === '+') {
        const next = board.slice(0, i) + '--' + board.slice(i + 2);
        if (!canWin(next)) {
          return true;
        }
      }
    }
    return false;
  }
  return canWin(s);
}`,
    notes: [
      header,
      N(2, 'Declares canWin(board): can the player about to move force a win from this board?', 'The game looks the same for both players, so one question covers every turn.', 'The board string is the whole state of the game.', 'Tracking whose turn it is would double the work for nothing.', 'Minimax for a game where the loser is the one who cannot move.'),
      N(3, 'Looks at every neighbouring pair of positions.', 'Each "++" pair is one legal move.', 'i runs while i + 1 is still on the board.', 'Searching with indexOf("++", i) finds the same moves.', 'Listing the moves of a game state.'),
      N(4, 'Checks that both positions of the pair are +.', 'Only a "++" pair may be flipped.', 'board[i] and board[i + 1] must both be "+".', 'Comparing board.slice(i, i + 2) with "++" says the same.', 'Testing whether a move is legal.'),
      N(5, 'Builds the board after flipping this pair to "--".', 'The opponent will face this new board.', 'Everything before i, then "--", then everything after i + 1.', 'Turning the board into an array and changing two cells works too.', 'Making a move on an immutable state.'),
      N(6, 'Asks whether the opponent loses from the new board.', 'If they cannot win from it, this move wins for us.', 'Calls canWin on the new board and negates the answer.', 'Collecting all answers first would miss the chance to stop early.', 'The minimax rule: a position is winning if some move leads to a losing one.'),
      N(7, 'Reports a win: this move leaves the opponent stuck in a losing position.', 'One winning move is enough; the others need not be tried.', 'Returns true at once.', 'Trying all moves first and returning at the end gives the same answer more slowly.', 'Stopping as soon as a winning move is found.'),
      N(11, 'Reports a loss: no move (or no good move) exists.', 'Every move hands the opponent a winning position, or there is no move at all.', 'Returns false after the loop.', 'Returning the count of winning moves is a different question.', 'The default answer of a game search.'),
      N(13, 'Asks the question for the starting board.', 'The first player moves from s.', 'Calls canWin(s) once from solve.', 'Checking for "no moves at all" first is already covered by the loop.', 'Kicking off a game-tree search.'),
    ],
    complexity: { time: 'O(n!!)', space: 'O(n²)', reason: 'Each move removes two plus signs, so a path has at most n / 2 moves and the number of move orders grows like a double factorial; each level of the n / 2 deep stack holds a board of length n.' },
  },
  better: {
    name: 'Game-tree search with a memo of solved boards',
    idea: 'Different move orders often reach the same board. Store each board\'s answer in a map the first time it is decided, and return it straight away when the board comes up again.',
    watch: ['board', 'i', 'next', 'memo'],
    listing: `function solve({ s }) {
  const memo = new Map();
  function canWin(board) {
    if (memo.has(board)) {
      return memo.get(board);
    }
    for (let i = 0; i + 1 < board.length; i++) {
      if (board[i] === '+' && board[i + 1] === '+') {
        const next = board.slice(0, i) + '--' + board.slice(i + 2);
        if (!canWin(next)) {
          memo.set(board, true);
          return true;
        }
      }
    }
    memo.set(board, false);
    return false;
  }
  return canWin(s);
}`,
    notes: [
      header,
      N(2, 'Makes an empty map from board to answer.', 'A board reached by two move orders has the same answer both times.', 'new Map() keyed by the board string.', 'A plain object keyed by the string works the same way.', 'Memoising a recursion whose state is a string.'),
      N(3, 'Declares canWin(board), the same question as in the plain search.', 'Only the caching is new; the game logic is unchanged.', 'One parameter, the board string.', 'Encoding the board as a bit mask would make the keys smaller.', 'Any recursion that revisits states.'),
      N(4, 'Checks whether this board was decided before.', 'Then the whole subtree under it can be skipped.', 'memo.has(board).', 'Using memo.get and checking for undefined works too.', 'The cache lookup of memoised recursion.'),
      N(5, 'Returns the stored answer for this board.', 'It was worked out on an earlier visit.', 'memo.get(board) returns true or false.', 'Recomputing gives the same answer slowly.', 'A cache hit in memoised recursion.'),
      N(7, 'Looks at every neighbouring pair of positions.', 'Each "++" pair is one legal move.', 'i runs while i + 1 is on the board.', 'indexOf("++", i) jumps between moves instead.', 'Listing the moves of a state.'),
      N(8, 'Checks that both positions of the pair are +.', 'Only a "++" pair may be flipped.', 'Both characters must be "+".', 'A slice comparison says the same.', 'Testing whether a move is legal.'),
      N(9, 'Builds the board after flipping this pair.', 'The opponent will face this board.', 'Prefix, "--", suffix.', 'An array of characters would also work.', 'Making a move on an immutable state.'),
      N(10, 'Asks whether the opponent loses from the new board.', 'A move into a losing board wins.', 'Negates canWin(next), which may now be a cache hit.', 'Calling canWin for every move before deciding would lose the early stop.', 'The minimax rule.'),
      N(11, 'Records that this board is a win for the player to move.', 'The next visit to this board can answer at once.', 'memo.set(board, true).', 'Forgetting to store wins would leave half the work uncached.', 'Filling the cache before an early return.'),
      N(12, 'Reports a win for the player to move.', 'One winning move is enough.', 'Returns true straight away.', 'Finishing the loop first changes nothing but time.', 'Stopping at the first winning move.'),
      N(16, 'Records that this board is a loss for the player to move.', 'No move led to a losing board for the opponent.', 'memo.set(board, false).', 'Storing the number of moves tried instead would not answer the question.', 'Filling the cache after an exhaustive check.'),
      N(17, 'Reports a loss for the player to move.', 'Every move (if any) hands the opponent a win.', 'Returns false after the loop.', 'Throwing for "no moves" would be wrong: having no move is simply a loss.', 'The default answer of a game search.'),
      N(19, 'Asks the question for the starting board.', 'The first player moves from s.', 'Calls canWin(s) once from solve.', 'Pre-filling the memo is not needed; it fills itself.', 'Kicking off a memoised game search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n · n)', reason: 'At most 2^n different boards exist (each position + or -); each is decided once by scanning its n positions and building boards of length n. The map stores one entry per board seen.' },
  },
  optimal: {
    name: 'Split into runs and combine Grundy numbers',
    idea: 'A move only touches one run of plus signs and splits it into two smaller runs, so the board is a sum of independent games. Give each run length a Grundy number (the smallest value not reachable by one move), XOR the numbers of all runs, and the first player wins exactly when the XOR is not zero.',
    watch: ['runs', 'g', 'len', 'a', 'seen', 'm', 'r', 'total'],
    listing: `function solve({ s }) {
  const runs = s.split('-').map((part) => part.length);
  const top = Math.max(...runs);
  const g = new Array(top + 1).fill(0);
  for (let len = 2; len <= top; len++) {
    const seen = new Set();
    for (let a = 0; a + 2 <= len; a++) {
      seen.add(g[a] ^ g[len - 2 - a]);
    }
    let m = 0;
    while (seen.has(m)) {
      m++;
    }
    g[len] = m;
  }
  let total = 0;
  for (const r of runs) {
    total ^= g[r];
  }
  return total !== 0;
}`,
    notes: [
      header,
      N(2, 'Splits the board into the lengths of its runs of plus signs.', 'A move never crosses a minus sign, so each run is a separate little game.', 'split("-") cuts at every minus; the length of each piece is a run (empty pieces give 0).', 'Scanning with a counter would build the same list.', 'Breaking a game into independent parts.'),
      N(3, 'Finds the longest run.', 'Grundy numbers are needed for every length up to it.', 'Math.max over the run lengths.', 'Using s.length as the bound would also work, with a little extra work.', 'Sizing a table before filling it.'),
      N(4, 'Makes the Grundy table g, all 0 to start.', 'Runs of length 0 and 1 have no move, so their value is 0.', 'One slot per length from 0 to top.', 'A Map would also hold the values; an array is simpler.', 'Bottom-up table for game values.'),
      N(5, 'Works out the Grundy number of each run length from 2 up.', 'A run of len splits into two shorter runs, whose values are already known.', 'len runs from 2 to top.', 'Memoised recursion on len gives the same table top-down.', 'Filling a game-value table in size order.'),
      N(6, 'Starts an empty set of values reachable in one move.', 'The Grundy number is the smallest value not in this set.', 'A new Set for each length.', 'A boolean array sized len would also do.', 'Collecting options before taking a mex.'),
      N(7, 'Tries every place to flip two plus signs inside a run of len.', 'Flipping leaves a plus signs on the left and len - 2 - a on the right.', 'a runs from 0 to len - 2.', 'Only half the values of a are needed by symmetry, but all of them is simpler.', 'Listing the moves of a single game.'),
      N(8, 'Adds the value of the position left by this move.', 'Two independent runs are worth the XOR of their Grundy numbers.', 'g[a] XOR g[len - 2 - a] goes into the set.', 'Adding the two values instead of XOR-ing them is wrong for game sums.', 'The Sprague–Grundy sum rule.'),
      N(10, 'Starts the search for the smallest missing value at 0.', 'That missing value (the mex) is this length\'s Grundy number.', 'm = 0, then step up.', 'Sorting the set and scanning works but is longer.', 'Computing a mex.'),
      N(11, 'Keeps going while m is one of the reachable values.', 'The first m not in the set is the answer.', 'seen.has(m) checks membership.', 'A for loop with a break does the same.', 'The loop that finds a mex.'),
      N(12, 'Tries the next value.', 'm was reachable, so it cannot be the mex.', 'm grows by one each pass.', 'Jumping ahead is not safe: values in the set may have gaps.', 'Stepping a search counter.'),
      N(14, 'Stores the Grundy number of a run of len.', 'Longer runs will read it when they split.', 'Writes m into g[len].', 'Keeping only recent values would break: a split can leave any shorter length.', 'Filling one cell of the game-value table.'),
      N(16, 'Starts the XOR of all runs at 0.', '0 is the value of an empty game, so it is the neutral start.', 'Sets total to 0 before the loop.', 'Reducing the runs with ^ in one line does the same.', 'An accumulator for a game sum.'),
      N(17, 'Visits every run of plus signs.', 'The whole board is the sum of all its runs.', 'r takes each run length in turn.', 'Indexing runs with a counter works the same.', 'Combining independent sub-games.'),
      N(18, 'Folds this run\'s Grundy number into the total.', 'The value of a sum of games is the XOR of their values.', 'total ^= g[r], a bitwise XOR.', 'Adding would give wrong answers whenever two values share a bit.', 'The Sprague–Grundy sum rule.'),
      N(20, 'Answers true when the total is not zero.', 'A non-zero game value is a win for the player to move; zero is a loss.', 'Compares total with 0.', 'Returning total itself gives more information than the yes/no asked.', 'Reading the result of a Grundy computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each run length up to n tries about len split points, so the table costs O(n²); the table, the set and the run list are O(n).' },
  },
  teaching: {
    statement: 'Two players share a row of + and - signs and take turns. On a turn a player picks two neighbouring + signs and turns them both into -. A player who has no such pair on their turn loses. Both play perfectly. Decide whether the player who moves first can be sure to win.',
    inputFormat: 's: a string made only of the characters + and -.',
    outputFormat: 'true if the first player can force a win, false if the second player can always beat them.',
    intuition: 'A position is winning when some move leads to a losing position for the opponent. Searching that directly is slow, but the runs of + signs are independent games, and Sprague–Grundy theory combines them with XOR.',
    bruteForce: 'Recursively try every legal flip and check whether it leaves the opponent in a losing position; exponential, with many boards solved repeatedly.',
    optimal: 'Compute Grundy numbers for run lengths 0..n (mex over all splits), XOR them over the board\'s runs, and answer total != 0. O(n²) time, O(n) memory.',
    edgeCases: ['A single character → no move exists, so the first player loses.', 'No "++" anywhere (like "+-+-") → false at once.', 'A single run of 2 or 3 plus signs → the first player wins in one move.', 'Several separate runs must be combined, not judged one by one.'],
    mistakes: ['Returning true as soon as any move exists, without checking the reply.', 'Combining runs by adding Grundy numbers instead of XOR-ing them.', 'Forgetting that a flip in the middle of a run splits it into two runs.'],
    hints: ['When is a position winning, in terms of the positions one move away?', 'Can a move in one run of + signs change any other run?'],
    interview: 'Give the memoised backtracking first (the expected answer) and its cost; then mention that Sprague–Grundy numbers bring it to O(n²) — a strong follow-up if the interviewer asks for better.',
  },
  examples: [
    { name: 'Five in a row', raw: { s: '+++++' }, why: 'Every first move leaves a position the second player wins: false (the Grundy number of 5 is 0).' },
    { name: 'Two runs', raw: { s: '++-+++++' }, why: 'Runs of 2 and 5 have Grundy numbers 1 and 0; their XOR is 1, so the first player wins — by flipping the short run and leaving the lost run of 5.' },
    { name: 'Single character', raw: { s: '-' }, why: 'The smallest board: no pair to flip, so the first player loses.' },
    { name: 'No move at all', raw: { s: '+-+-+' }, why: 'Plus signs exist but none are neighbours: false at once.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const plus = rand() < 0.3 ? 0.95 : 0.7;
    return { s: Array.from({ length: n }, () => (rand() < plus ? '+' : '-')).join('') };
  },
});
