import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns true when the first player wins the removal game on the binary string s, with both playing optimally',
  's',
  'A plain function is enough; the winner depends only on the string.',
  'Two-player games where a hidden invariant fixes the number of moves, so the winner is decided before play.',
);

/** The string being played on, with the pair or character in focus lit. */
function strPic(text: string, hot: ReadonlyArray<number>, done: ReadonlyArray<number>, label: string): Viz {
  return textViz([{ label, text: text === '' ? ' ' : text, hot: [...hot], done: [...done] }], 'characters, by index');
}

export const zeroOneGame = problem<In, boolean>({
  id: '01-game',
  title: '01 Game',
  source: restCredit(1174, '01 Game', [tufPage('01-game', '01 Game')]),
  family: 'math',
  catalogueIds: ['t1174'],
  fields: [{ name: 's', label: 'Binary string', hint: 'Only the characters 0 and 1, from 1 to 8 of them, e.g. 0110.' }],
  limits: '1–8 characters, each 0 or 1. (The original allows 100,000 characters; the short length keeps the full game search of the brute force small enough to watch.)',
  parse(raw): Parsed<In> {
    const w = word(raw['s'], 's', { min: 1, max: 8, alphabet: /^[01]+$/, describe: 'the characters 0 and 1' });
    if (!w.ok) return w;
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    let rest = s;
    let moves = 0;
    while (/01|10/.test(rest)) {
      rest = rest.replace(/01|10/, '');
      moves += 1;
    }
    return moves % 2 === 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = v['i'];
    const k = typeof i === 'number' && i < input.s.length ? i : input.s.length;
    return strPic(input.s, k < input.s.length ? [k] : [], Array.from({ length: k }, (_, p) => p), 's');
  },
  brute: {
    name: 'Search the whole game tree',
    idea: 'A position is winning if some move leads to a position that is losing for the opponent. Try every removable "01" or "10" pair, recurse on the shorter string, and remember the result of every string already solved. Correct for any rules, but the number of positions grows quickly with the length.',
    watch: ['t', 'i', 'next', 'other', 'result'],
    pic(v) {
      const t = typeof v['t'] === 'string' ? v['t'] : '';
      const i = v['i'];
      const hot = typeof i === 'number' && i + 1 < t.length ? [i, i + 1] : [];
      return strPic(t, hot, [], 'position');
    },
    listing: `function solve({ s }) {
  const memo = new Map();
  function wins(t) {
    if (memo.has(t)) {
      return memo.get(t);
    }
    let result = false;
    for (let i = 0; i + 1 < t.length; i++) {
      if (t[i] === t[i + 1]) {
        continue;
      }
      const next = t.slice(0, i) + t.slice(i + 2);
      const other = wins(next);
      if (!other) {
        result = true;
        break;
      }
    }
    memo.set(t, result);
    return result;
  }
  return wins(s);
}`,
    notes: [
      header,
      N(2, 'Creates a table of positions already solved.', 'The same shorter string can be reached by different move orders.', 'A Map from a string to true (player to move wins) or false.', 'Without it the search repeats whole subtrees many times.', 'Memoising a game search on its position.'),
      N(3, 'Enters wins(t): can the player about to move on t force a win?', 'The game state is just the current string, so it is the only argument.', 't is the string left after the moves so far.', 'Passing the move count as well is unnecessary, as the string decides everything.', 'Recursive win/lose evaluation of a game position.'),
      N(4, 'Checks whether this position was solved before.', 'A stored answer is reused instead of searched again.', 'memo.has(t) looks the string up.', 'Checking memo.get(t) !== undefined is equivalent.', 'The cache check at the start of a memoised call.'),
      N(5, 'Returns the stored answer for this position.', 'Searching it again would give the same result.', 'memo.get(t) is true or false.', 'Recomputing is correct but wastes time.', 'Answering from a cache.'),
      N(7, 'Assumes the player to move loses until a winning move is found.', 'With no move at all, the player to move loses.', 'result starts false and becomes true only for a winning move.', 'Collecting all moves and checking with some() is the same idea.', 'The default of a win/lose search.'),
      N(8, 'Tries every adjacent pair of characters.', 'Any "01" or "10" pair is a legal move.', 'i runs while i + 1 is still inside the string.', 'Scanning only the boundaries between runs of equal characters finds the same moves.', 'Enumerating the legal moves of a position.'),
      N(9, 'Checks whether the pair at i holds two equal characters.', 'Equal characters cannot be removed together.', 'Compares t[i] with t[i + 1].', 'Testing for difference and nesting the work would read the same.', 'Filtering out illegal moves.'),
      N(10, 'Skips to the next pair.', 'This pair is not a legal move.', 'continue jumps to the next value of i.', 'An else block around the rest would do the same.', 'Skipping an illegal move.'),
      N(12, 'Builds the string left after removing the pair.', 'This is the position the opponent will face.', 'Joins the part before i with the part after i + 1.', 'Splicing an array of characters works the same way.', 'Applying a move to produce the next position.'),
      N(13, 'Asks whether the opponent wins from that position.', 'A move is good exactly when it leaves the opponent in a losing position.', 'Recursive call wins(next); the opponent becomes the player to move.', 'A negamax-style return of !wins would merge this with the next line.', 'Recursing into a child of the game tree.'),
      N(14, 'Checks whether the opponent loses after this move.', 'One such move is enough to win.', '!other is true when the opponent has no winning reply.', 'Comparing other === false is the same test.', 'The win condition of minimax on true/false values.'),
      N(15, 'Marks this position as a win for the player to move.', 'A move into a losing position for the opponent has been found.', 'result = true records the verdict.', 'Returning true straight away would skip the memo update.', 'Recording a winning position.'),
      N(16, 'Stops trying further moves.', 'One winning move already decides the position.', 'break leaves the for loop.', 'Continuing would give the same answer with more work.', 'Cutting off a search once the answer is known.'),
      N(19, 'Saves the answer for this position.', 'Other move orders may reach the same string again.', 'memo.set(t, result).', 'Not saving is correct but slow.', 'Filling the cache after solving a position.'),
      N(20, 'Returns whether the player to move wins from t.', 'The caller uses it to judge its own move.', 'result is true or false.', 'Returning memo.get(t) gives the same value.', 'Returning a win/lose verdict.'),
      N(22, 'Solves the starting string with the first player to move.', 'The question is whether the first player wins.', 'wins(s) runs the whole search.', 'Starting from the end positions and working backwards is the bottom-up version.', 'The entry call of a game search.'),
    ],
    complexity: { time: 'O(2^n * n)', space: 'O(2^n)', reason: 'Each reachable position (a subsequence of the string) is solved once with O(n) work for its moves; there can be exponentially many of them.' },
  },
  optimal: {
    name: 'Count zeros and ones',
    idea: 'Every move removes exactly one 0 and one 1, and while both characters remain some 0 sits next to some 1, so a move always exists. The game therefore lasts exactly min(zeros, ones) moves whatever anyone does; the first player wins when that number is odd.',
    watch: ['i', 'zeros', 'ones', 'moves'],
    listing: `function solve({ s }) {
  let zeros = 0;
  let ones = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '0') {
      zeros++;
    } else {
      ones++;
    }
  }
  const moves = Math.min(zeros, ones);
  return moves % 2 === 1;
}`,
    notes: [
      header,
      N(2, 'Starts the count of zeros at 0.', 'The number of zeros limits how many moves can be made.', 'A plain counter, increased once per 0.', 'Counting only zeros and computing ones as length minus zeros also works.', 'Starting a character count.'),
      N(3, 'Starts the count of ones at 0.', 'The number of ones limits the moves just as the zeros do.', 'A plain counter, increased once per 1.', 'It could be derived as s.length - zeros at the end.', 'Starting a character count.'),
      N(4, 'Visits every character once.', 'Both counts need every character.', 'i runs over all indices of s.', 'A for...of loop over the characters works the same.', 'A single counting pass.'),
      N(5, 'Checks whether the character is a 0.', 'It decides which counter grows.', 'Compares s[i] with the character \'0\'.', 'Number(s[i]) and adding to ones works too.', 'Classifying one character.'),
      N(6, 'Counts one more zero.', 'This 0 can take part in one move.', 'zeros++ adds one.', 'Nothing simpler counts it.', 'Incrementing a counter.'),
      N(8, 'Counts one more one.', 'The string holds only 0 and 1, so anything else is a 1.', 'ones++ adds one.', 'Testing s[i] === \'1\' explicitly would also work.', 'Incrementing a counter.'),
      N(11, 'Works out how many moves the game will last.', 'Each move uses one 0 and one 1, and a move exists while both remain.', 'Math.min(zeros, ones) is the number of pairs that can be removed.', 'Simulating the game gives the same count but costs far more.', 'Replacing a game simulation with an invariant.'),
      N(12, 'Returns true when the number of moves is odd.', 'Players alternate, so the first player makes the last move exactly when the count is odd.', 'moves % 2 === 1 tests oddness.', '(moves & 1) === 1 is the bitwise equivalent.', 'Deciding the winner of a game of fixed length by parity.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass counts the two characters; only two counters and the move total are kept.' },
  },
  teaching: {
    statement: 'A string of 0s and 1s is shared by two players who move in turn. A move deletes two neighbouring characters that are different ("01" or "10"), and the pieces on either side close up. A player with no move available loses. If both play perfectly, does the first player win?',
    inputFormat: 's: a string of 1 to 8 characters, each 0 or 1.',
    outputFormat: 'true if the first player wins, false otherwise.',
    intuition: 'Look at what a move always does: it deletes one 0 and one 1. And while both kinds remain, some 0 touches some 1. So the number of moves is fixed in advance, and only its parity matters.',
    bruteForce: 'Search the game tree: a position is winning if some move leads to a losing position for the opponent, with a memo table for repeated strings. Exponential in the length.',
    optimal: 'Count zeros and ones. The game lasts min(zeros, ones) moves; the first player wins exactly when that is odd. O(n) time, O(1) space.',
    edgeCases: ['A single character: no move exists, so the first player loses.', 'All characters equal: no move at all, the first player loses.', 'Very long strings (the original allows 100,000): any search is hopeless, only counting works.'],
    mistakes: ['Thinking the choice of pair matters and trying to simulate clever play.', 'Counting only adjacent "01" or "10" pairs in the starting string instead of all zeros and ones.', 'Mixing up parity: an even number of moves means the second player makes the last move.'],
    hints: ['What does every move remove, regardless of where it is made?', 'If the string still has both a 0 and a 1, can a player ever be stuck?'],
    interview: 'Start by playing small cases, notice that each move removes one 0 and one 1, prove a move always exists while both remain, and conclude the game length is fixed. Interviewers like hearing the invariant stated before the code.',
  },
  examples: [
    { name: 'Odd number of pairs', raw: { s: '1101' }, why: 'One 0 and three 1s: exactly one move, so the first player wins.' },
    { name: 'Even number of pairs', raw: { s: '0110' }, why: 'Two 0s and two 1s: two moves, so the second player makes the last move.' },
    { name: 'Single character', raw: { s: '0' }, why: 'The smallest case: no move exists, so the first player loses at once.' },
    { name: 'Three pairs', raw: { s: '100101' }, why: 'Three 0s and three 1s: three moves whatever is chosen, so the first player wins.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, rand() < 0.4 ? 4 : 8);
    const bias = rand();
    let s = '';
    for (let k = 0; k < len; k++) s += rand() < bias ? '1' : '0';
    return { s };
  },
});
