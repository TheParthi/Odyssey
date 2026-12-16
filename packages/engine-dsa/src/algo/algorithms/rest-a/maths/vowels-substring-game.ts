import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 6;

const header = solveNote(
  'returns true when Alice, moving first, wins the vowel-removal game on s with both players playing their best',
  's (a string of lowercase letters)',
  'A plain function is enough; the answer is a single true or false.',
  'Two-player games where the first job is to find out which positions are wins.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const vowelsSubstringGame = problem<In, boolean>({
  id: 'vowels-substring-game',
  title: 'Vowels Substring Game',
  source: restCredit(1185, 'Vowels Substring Game', [tufPage('vowels-substring-game', 'Vowels Substring Game')]),
  family: 'math',
  catalogueIds: ['t1185'],
  fields: [{ name: 's', label: 'String s', hint: `1 to ${String(MAX)} lowercase letters.` }],
  limits: `s has 1–${String(MAX)} lowercase letters. (The original allows up to 100,000 letters; six keep the full game search small enough to watch.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX, alphabet: /^[a-z]+$/, describe: 'lowercase letters a to z' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const memo = new Map<string, boolean>();
    const go = (b: number[], turn: number): boolean => {
      const key = `${String(turn)}|${b.join('')}`;
      const seen = memo.get(key);
      if (seen !== undefined) return seen;
      const pre: number[] = [0];
      for (const x of b) pre.push((pre[pre.length - 1] ?? 0) + x);
      let win = false;
      for (let a = 0; a < b.length && !win; a++) {
        for (let z = a + 1; z <= b.length && !win; z++) {
          const odd = ((pre[z] ?? 0) - (pre[a] ?? 0)) % 2 === 1;
          if (odd === (turn === 0) && !go([...b.slice(0, a), ...b.slice(z)], 1 - turn)) win = true;
        }
      }
      memo.set(key, win);
      return win;
    };
    return go([...s].map((c): number => ('aeiou'.includes(c) ? 1 : 0)), 0);
  },
  format: (o) => String(o),
  pic(v, input) {
    const i = at(v['i']);
    const j = at(v['j']);
    const tv = v['t'];
    const t = typeof tv === 'string' ? tv : input.s;
    const hot: number[] = [];
    if (i !== null) for (let x = i; x <= (j ?? i); x++) if (x < t.length) hot.push(x);
    return textViz([{ label: 't', text: t, hot }], 'letters left in the game; the piece being tried is lit');
  },
  brute: {
    name: 'Play out every game (memoised search)',
    idea: 'Try every move: for each substring with the right vowel parity for the player to move, remove it and ask whether the other player then loses. A position is a win if some move leads to a losing position for the opponent. Positions are remembered so each is solved once, but the number of positions still grows exponentially.',
    watch: ['t', 'alice', 'i', 'j', 'vowels', 'result'],
    listing: `function solve({ s }) {
  const memo = new Map();
  function wins(t, alice) {
    const key = (alice ? 'A:' : 'B:') + t;
    if (memo.has(key)) return memo.get(key);
    let result = false;
    for (let i = 0; i < t.length && !result; i++) {
      let vowels = 0;
      for (let j = i; j < t.length && !result; j++) {
        if ('aeiou'.includes(t[j])) vowels++;
        if (vowels % 2 === (alice ? 1 : 0)) {
          result = !wins(t.slice(0, i) + t.slice(j + 1), !alice);
        }
      }
    }
    memo.set(key, result);
    return result;
  }
  return wins(s, true);
}`,
    notes: [
      header,
      N(2, 'Creates memo, a table of positions already solved.', 'The same leftover string can be reached by different move orders; solving it again wastes work.', 'A Map from a key (whose turn plus the string) to true or false.', 'Without it the search is still correct but repeats whole subtrees.', 'Memoised game search over positions.'),
      N(3, 'Defines wins(t, alice): can the player to move on string t force a win?', 'The game is a tree of positions; each needs its own answer.', 'alice is true on Alice\'s turn and false on Bob\'s; t is what is left of the string.', 'Tracking scores is not needed: the only goal is not to be stuck.', 'The win/lose recursion of any finite two-player game.'),
      N(4, 'Builds the key for this position.', 'A position depends on both the string and whose turn it is.', 'An A: or B: prefix is joined to the leftover string.', 'A nested Map per player would also work but needs two lookups.', 'Turning a game state into a memo key.'),
      N(5, 'Returns the stored answer if this position was solved before.', 'A solved position never changes its result.', 'memo.has checks the key; memo.get returns the stored true or false.', 'Skipping this check gives the plain exponential search.', 'The cache check at the top of a memoised recursion.'),
      N(6, 'Assumes the player to move loses until a winning move is found.', 'A player with no legal move, or only bad moves, loses.', 'result starts false and becomes true the moment a good move appears.', 'Collecting all move results and then checking is slower.', 'Searching for one winning move.'),
      N(7, 'Picks the start i of the piece to remove.', 'Any substring may be removed, so every start is a candidate.', 'i runs over t; the loop also stops early once result is true.', 'Stopping early is safe: one winning move is enough.', 'Enumerating substrings by start.'),
      N(8, 'Starts the vowel count of the piece at zero.', 'The piece grows letter by letter from i, so its vowel count is built up as it grows.', 'vowels counts the vowels in t[i..j].', 'Recounting each piece from scratch costs an extra loop.', 'An incremental count over growing substrings.'),
      N(9, 'Extends the piece to end at j.', 'Every end after the start gives a different substring to try.', 'j runs from i to the end of t, stopping early on a win.', 'Prefix sums of vowels would also give each piece\'s count.', 'Enumerating substrings by end.'),
      N(10, 'Adds one to the count if the new letter t[j] is a vowel.', 'The legality of a move depends only on how many vowels the piece holds.', 'The string \'aeiou\' contains every vowel; includes tests the letter.', 'A Set of vowels works the same way.', 'Classifying characters by membership.'),
      N(11, 'Checks that the piece has the right parity for this player.', 'Alice may only remove an odd number of vowels, Bob only an even number (zero counts as even).', 'vowels % 2 is 1 for odd; Alice needs 1, Bob needs 0.', 'Checking parity with & 1 is the same test.', 'Move legality in a game with parity rules.'),
      N(12, 'Removes the piece and asks whether the opponent then loses.', 'This move wins exactly when the position it leaves is a loss for the other player.', 'The left part t.slice(0, i) is joined to the right part t.slice(j + 1); the turn flips.', 'Storing the removed range instead of a new string would complicate the memo key.', 'The core step of win/lose game search.'),
      N(16, 'Stores this position\'s result in memo.', 'If the same position appears again, it is answered at once.', 'memo.set saves true or false under the key.', 'Storing only wins would need a second lookup for losses.', 'Filling a cache after solving a subproblem.'),
      N(17, 'Returns whether the player to move can win here.', 'The caller uses it to judge its own move.', 'result is true if some legal move left the opponent losing.', 'Returning a number of winning moves would answer a different question.', 'The end of a game-search call.'),
      N(19, 'Asks whether Alice, moving first on the whole string, can win.', 'That is exactly the question the problem asks.', 'wins(s, true) starts the search from the full string on Alice\'s turn.', 'Asking whether Bob wins and negating would need the turn flipped.', 'Starting a game search at the initial position.'),
    ],
    complexity: { time: 'O(2^n · n^2)', space: 'O(2^n)', reason: 'A position is any set of letters still left, up to 2^n of them, and each one tries every substring, about n^2 moves.' },
  },
  optimal: {
    name: 'Alice wins exactly when s has a vowel',
    idea: 'With no vowel, Alice has no legal first move and loses. With an odd number of vowels she removes the whole string and Bob is stuck. With an even, non-zero number she removes all vowels but the last one; whatever Bob removes must hold an even number of vowels, so that last vowel survives, and Alice then removes everything left. So only "is there a vowel?" matters.',
    watch: ['i'],
    listing: `function solve({ s }) {
  for (let i = 0; i < s.length; i++) {
    if ('aeiou'.includes(s[i])) return true;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Walks over every letter of s by index i.', 'One vowel anywhere decides the game for Alice.', 'i runs from 0 to the last index.', 'A regular expression test would do the same scan in one call.', 'Scanning for the existence of a property.'),
      N(3, 'Returns true at the first vowel found.', 'Any vowel gives Alice a winning plan, so nothing more needs checking.', 'The string \'aeiou\' contains every vowel; includes tests the letter s[i].', 'Counting all vowels first is not needed: only "at least one" matters.', 'Stopping a search as soon as the answer is known.'),
      N(5, 'Returns false when no letter was a vowel.', 'With no vowels Alice cannot remove an odd number of them, so she cannot move and loses.', 'The loop ended without finding a vowel.', 'Returning a count instead would mix two questions.', 'The "not found" ending of an existence scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the letters, stopping at the first vowel; nothing is stored apart from the index.' },
  },
  teaching: {
    statement: 'Alice and Bob play on a string of lowercase letters, Alice first, taking turns. On her turn Alice must cut out a non-empty run of neighbouring letters that contains an odd number of vowels (a, e, i, o, u). On his turn Bob must cut out a non-empty run that contains an even number of vowels; zero counts as even. After a cut the two remaining parts join up. A player who cannot make a legal cut loses. Return true if Alice wins when both play perfectly, otherwise false.',
    inputFormat: 's: a string of lowercase letters.',
    outputFormat: 'true if Alice wins, false if Bob wins.',
    intuition: 'Think about Alice\'s first move only. If the string has an odd number of vowels she can take everything at once. If it has an even number (at least two), she can leave exactly one vowel; Bob can never remove a single vowel on his own, so that vowel is still there on her next turn, and then she takes everything. If there are no vowels she cannot even start.',
    bruteForce: 'Search the whole game tree: a position is a win if some legal cut leaves the opponent in a losing position. With memoisation this is exponential in the length, about 2^n positions with n^2 cuts each.',
    optimal: 'Return whether s contains at least one vowel: O(n) time, O(1) space.',
    edgeCases: ['A single consonant: Alice has no legal move and loses.', 'A single vowel: Alice takes it and Bob faces an empty string.', 'No vowels at all, at any length: Alice loses at once.', 'An even number of vowels: still a win for Alice.'],
    mistakes: ['Assuming an even number of vowels means Alice loses.', 'Forgetting that zero vowels is an even count, so Bob can remove consonant-only pieces.', 'Simulating the game turn by turn with a fixed strategy instead of perfect play.'],
    hints: ['When can Alice not move at all on her first turn?', 'If the vowel count is even, can Alice leave Bob a string with exactly one vowel?'],
    interview: 'Clarify what counts as a vowel and that zero is even. Run a brute-force game search on tiny strings, spot the pattern, then prove it with Alice\'s two-move plan. The final code is a one-pass vowel check.',
  },
  examples: [
    { name: 'No vowels', raw: { s: 'xyz' }, why: 'Alice has no odd-vowel piece to remove, so she loses before the game starts.' },
    { name: 'One vowel inside', raw: { s: 'bat' }, why: 'One vowel is an odd count: Alice removes the whole string and wins.' },
    { name: 'Two vowels', raw: { s: 'tree' }, why: 'An even number of vowels; Alice still wins by leaving exactly one vowel behind.' },
    { name: 'Single consonant', raw: { s: 'q' }, why: 'The smallest input with no vowel.' },
    { name: 'Vowels split by consonants', raw: { s: 'boxeua' }, why: 'Four vowels spread out, so the search meets the same leftover strings by different move orders and reuses stored answers.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const letters = rand() < 0.3 ? 'bcdxyz' : rand() < 0.5 ? 'abxe' : 'aeiobt';
    return { s: randWord(rand, n, letters) };
  },
});
