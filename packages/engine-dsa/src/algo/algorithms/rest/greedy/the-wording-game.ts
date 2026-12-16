import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly a: string[];
  readonly b: string[];
}

const header = solveNote(
  'returns true when Alice wins the word game against Bob with both playing their best, false when Bob wins',
  'a (Alice\'s sorted words) and b (Bob\'s sorted words)',
  'A plain function with the two word lists is all the game needs; no class or extra state object.',
  'Two-player games where each move must beat the last one, solved by search or by a greedy rule.',
);

function sortedWords(raw: string | undefined, field: string): Parsed<string[]> {
  const w = wordList(raw, field, { min: 1, max: 5, maxLen: 4 });
  if (!w.ok) return w;
  for (let i = 1; i < w.input.length; i++) {
    const before = w.input[i - 1] ?? '';
    const here = w.input[i] ?? '';
    if (before >= here) return err(field, `Words must be in alphabetical order with no repeats: "${here}" should come after "${before}".`);
  }
  return w;
}

/** Both players' words in two rows; the word on the table is green, the word being tried is lit. */
function wordsPic(v: Vars, input: In): Viz {
  const table = typeof v['last'] === 'string' ? v['last'] : typeof v['word'] === 'string' ? v['word'] : null;
  const tried = typeof v['w'] === 'string' ? v['w'] : null;
  const width = Math.max(input.a.length, input.b.length);
  const cells = [input.a, input.b].map((r) => Array.from({ length: width }, (_, j) => r[j] ?? ''));
  const tones = cells.map((r) => r.map((c) => (c === '' ? ('plain' as const) : c === tried ? ('on' as const) : c === table ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, { tones, rowLabels: ['Alice (a)', 'Bob (b)'], depsLabel: 'green: the word on the table; lit: the word being tried' });
}

/** Win/lose for every word, worked out from the largest word down (no search, no greedy). */
function oracle({ a, b }: In): boolean {
  const owned = [...a.map((w) => [w, 0] as const), ...b.map((w) => [w, 1] as const)].sort((x, y) => (x[0] < y[0] ? 1 : -1));
  const ownerWins = new Map<string, boolean>();
  for (const [w, who] of owned) {
    let wins = true;
    for (const [y, other] of owned) {
      if (other === who || y <= w) continue;
      const step = y.charCodeAt(0) - w.charCodeAt(0);
      if ((step === 0 || step === 1) && ownerWins.get(y) === true) wins = false;
    }
    ownerWins.set(w, wins);
  }
  return ownerWins.get(a[0] ?? '') === true;
}

export const theWordingGame = problem<In, boolean>({
  id: 'the-wording-game',
  title: 'The Wording Game',
  source: restCredit(806, 'The Wording Game', [
    page('TakeUForward practice page: "The Wording Game"', 'https://takeuforward.org/practice/dsa/the-wording-game'),
    doocs(2868, 'The Wording Game'),
    leetcode('the-wording-game', 2868, 'The Wording Game'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0806'],
  fields: [
    { name: 'a', label: 'Alice\'s words (a)', hint: '1 to 5 lowercase words of 1 to 4 letters, in alphabetical order, separated by commas.' },
    { name: 'b', label: 'Bob\'s words (b)', hint: '1 to 5 lowercase words of 1 to 4 letters, in alphabetical order, none of them also in a.' },
  ],
  limits: 'a and b: 1–5 words each, 1–4 lowercase letters per word, each list in alphabetical order, no word in both. (The original allows 100,000 words per player and a million letters in all; five words keeps the full game search on screen.)',
  parse(raw): Parsed<In> {
    const a = sortedWords(raw['a'], 'a');
    if (!a.ok) return a;
    const b = sortedWords(raw['b'], 'b');
    if (!b.ok) return b;
    const shared = b.input.find((w) => a.input.includes(w));
    if (shared !== undefined) return err('b', `"${shared}" is in both lists; every word must belong to only one player.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle,
  format: (o) => S(o),
  pic: wordsPic,
  brute: {
    name: 'Search the whole game tree',
    idea: 'After a word is played, the player to move wins if some legal reply leaves the opponent in a losing spot. Try every legal reply, recursively, until someone has no reply. Correct by definition, but the same positions are solved again and again.',
    watch: ['word', 'player', 'k', 'w', 'theyWin'],
    listing: `function solve({ a, b }) {
  const lists = [a, b];
  function wins(word, player) {
    const mine = lists[player];
    for (let k = 0; k < mine.length; k++) {
      const w = mine[k];
      if (w > word && (w[0] === word[0] || w.charCodeAt(0) === word.charCodeAt(0) + 1)) {
        const theyWin = wins(w, 1 - player);
        if (!theyWin) {
          return true;
        }
      }
    }
    return false;
  }
  return !wins(a[0], 1);
}`,
    notes: [
      header,
      N(2, 'Puts both word lists in one array, indexed by player number.', 'Player 0 is Alice and player 1 is Bob, so lists[player] is whoever is to move.', 'An array of the two input arrays; nothing is copied.', 'Two separate branches for Alice and Bob would duplicate the whole search.', 'Two-player searches that swap sides with 1 - player.'),
      N(3, 'Declares wins(word, player): can the player to move win after word was played?', 'A position is fully described by the last word and who must answer it.', 'It returns true when some reply forces a win, false when every reply loses or none exists.', 'Returning a score instead of true/false would be needed only for draws, which this game cannot have.', 'The win/lose recursion of every finite two-player game.'),
      N(4, 'Picks the word list of the player to move.', 'Only that player\'s own words may be played now.', 'lists[player] is a or b.', 'Passing the list as a parameter works too but hides which player it belongs to.', 'Choosing whose options to try in a game search.'),
      N(5, 'Tries each of the player\'s words in turn.', 'Any one of them might be the winning reply.', 'k runs over every index of the player\'s list.', 'Skipping words already played is not needed: a legal reply is always larger than every word before it.', 'Enumerating moves in a game tree.'),
      N(6, 'Takes the candidate reply w.', 'It is the word this pass judges.', 'Indexing the player\'s list at k.', 'Looping with for...of would give w directly; the index keeps the step visible.', 'Reading the move being tried.'),
      N(7, 'Checks that w is a legal reply: larger than word and starting with the same letter or the next one.', 'Those are the game\'s two rules for a "closely greater" word.', 'String > compares alphabetically; charCodeAt gives letter codes, so +1 is the next letter.', 'Comparing only first letters would miss that the word itself must also be larger.', 'Move legality in a word-chain game.'),
      N(8, 'Plays w and asks whether the opponent can then win.', 'If the opponent loses after w, w is a winning reply.', 'Recursion with the other player (1 - player) and w as the new last word.', 'An explicit stack of positions would do the same with more bookkeeping.', 'The recursive step of a game-tree search.'),
      N(9, 'Checks whether the opponent is stuck losing after w.', 'One winning reply is enough to win the position.', 'theyWin is false when every opponent reply fails.', 'Collecting all results first would waste work after a win is found.', 'Short-circuiting a game search on the first winning move.'),
      N(10, 'Reports that the player to move can win.', 'w is a reply the opponent cannot beat.', 'Returns true straight away; later words need no look.', 'Continuing the loop would give the same answer slower.', 'Stopping at the first winning move.'),
      N(14, 'Reports that the player to move loses.', 'No legal reply led to a win, or there was no legal reply at all.', 'Reached after the loop tried every word.', 'There is no draw, so false means a forced loss.', 'The base case "no good move" of a game search.'),
      N(16, 'Plays Alice\'s first word and returns whether Bob then loses.', 'Alice must open with her smallest word; she wins exactly when Bob cannot win from there.', 'wins(a[0], 1) asks about Bob; the ! flips it to Alice\'s result.', 'Letting Alice choose her opening word would be a different game.', 'Turning "the opponent loses" into "I win".'),
    ],
    complexity: { time: 'O(2^(m+n))', space: 'O(m+n)', reason: 'Every chain of rising words can be explored, and there are exponentially many; the recursion is at most m + n calls deep.' },
  },
  better: {
    name: 'Game search with memo',
    idea: 'A word belongs to one player only, so the last word alone fixes the position. Remember each word\'s win/lose answer in a map, so every position is solved once.',
    watch: ['word', 'player', 'k', 'w', 'theyWin', 'result', 'memo'],
    listing: `function solve({ a, b }) {
  const lists = [a, b];
  const memo = new Map();
  function wins(word, player) {
    if (memo.has(word)) {
      return memo.get(word);
    }
    const mine = lists[player];
    let result = false;
    for (let k = 0; k < mine.length; k++) {
      const w = mine[k];
      if (w > word && (w[0] === word[0] || w.charCodeAt(0) === word.charCodeAt(0) + 1)) {
        const theyWin = wins(w, 1 - player);
        if (!theyWin) {
          result = true;
          break;
        }
      }
    }
    memo.set(word, result);
    return result;
  }
  return !wins(a[0], 1);
}`,
    notes: [
      header,
      N(2, 'Puts both word lists in one array, indexed by player number.', 'lists[player] is the list of whoever must answer.', 'Player 0 is Alice, player 1 is Bob.', 'Separate code per player would double the listing.', 'Two-player searches that swap sides with 1 - player.'),
      N(3, 'Creates the memo: last word → can the player to move win.', 'The same word can be reached by different chains of play; its answer never changes.', 'A Map keyed by the word; words are unique across both lists, so the word also tells whose turn it is.', 'Keying by word and player together is safe too, just longer.', 'Memoizing a recursive game search.'),
      N(4, 'Declares wins(word, player) as before, now with a memory.', 'It answers whether the player to move after word can force a win.', 'Returns true or false and stores the answer.', 'A bottom-up table over words sorted from largest down would also work.', 'Top-down dynamic programming over game positions.'),
      N(5, 'Checks whether this position was solved already.', 'A second visit can reuse the answer instead of searching again.', 'memo.has looks the word up.', 'Without it the search is the brute force again.', 'The memo lookup at the top of a memoized recursion.'),
      N(6, 'Returns the remembered answer.', 'It was computed in full the first time.', 'memo.get gives the stored true or false.', 'Recomputing would give the same value slower.', 'Reusing a solved subproblem.'),
      N(8, 'Picks the word list of the player to move.', 'Only that player\'s words may answer.', 'lists[player] is a or b.', 'Passing the list itself would hide the player number.', 'Choosing whose moves to try.'),
      N(9, 'Starts the answer as "loses".', 'Unless a winning reply turns up, the player to move loses.', 'A plain false, set to true on the first winning reply.', 'Returning directly would skip storing the answer in the memo.', 'A default result that a search may overturn.'),
      N(10, 'Tries each of the player\'s words.', 'Any of them may be the winning reply.', 'k runs over the list\'s indices.', 'for...of would hide the position in the list.', 'Enumerating moves.'),
      N(11, 'Takes the candidate reply w.', 'It is the word this pass judges.', 'mine[k] from the player\'s list.', 'Indexing twice in the condition would be harder to read.', 'Reading the move being tried.'),
      N(12, 'Checks that w is larger and starts with the same letter or the next one.', 'Only such a word is a legal reply.', 'String comparison plus a comparison of first-letter codes.', 'A helper function legal(w, word) would read nicely but add a call per check.', 'Move legality in a word-chain game.'),
      N(13, 'Plays w and asks whether the opponent can then win.', 'A reply that leaves the opponent losing is a winning reply.', 'Recursion with 1 - player; memo hits make repeated positions free.', 'An explicit stack would need the same memo.', 'The recursive step of a memoized game search.'),
      N(14, 'Checks whether the opponent loses after w.', 'One such reply is enough.', 'theyWin is false when the opponent has no winning answer.', 'Checking all replies anyway would waste work.', 'Short-circuiting on the first winning move.'),
      N(15, 'Marks the position as won.', 'w is a reply the opponent cannot beat.', 'result becomes true.', 'Returning here would skip the memo store below.', 'Recording a win before saving it.'),
      N(16, 'Stops trying further words.', 'The answer is settled; more words cannot change it.', 'break leaves the for loop.', 'Letting the loop finish would only cost time.', 'Early exit from a search loop.'),
      N(20, 'Stores the answer for this word.', 'Later visits to the same position read it instead of searching.', 'memo.set with the final true or false.', 'Storing only wins would force losses to be recomputed.', 'Filling the memo after solving a subproblem.'),
      N(21, 'Returns whether the player to move wins.', 'The caller needs it to judge its own move.', 'result, now saved in the memo too.', 'Returning memo.get(word) would read back the same value.', 'Finishing a memoized call.'),
      N(23, 'Plays Alice\'s first word and returns whether Bob then loses.', 'Alice must open with a[0]; she wins exactly when Bob cannot.', '! flips Bob\'s result into Alice\'s.', 'Opening with any other word would be a different game.', 'Turning "the opponent loses" into "I win".'),
    ],
    complexity: { time: 'O((m+n)²)', space: 'O(m+n)', reason: 'Each of the m + n words is solved once, and solving one scans at most one player\'s whole list; the memo and the recursion hold O(m + n) entries.' },
  },
  optimal: {
    name: 'Greedy: always play your smallest legal word',
    idea: 'Each player keeps a pointer into their own sorted list. On a turn, walk the pointer forward past words that are not legal and play the first legal one. A skipped word can never become legal later, because the word on the table only grows. Whoever runs out of words first loses.',
    watch: ['pos', 'turn', 'last', 'w'],
    listing: `function solve({ a, b }) {
  const lists = [a, b];
  const pos = [1, 0];
  let turn = 1;
  let last = a[0];
  while (pos[turn] < lists[turn].length) {
    const w = lists[turn][pos[turn]];
    pos[turn]++;
    if (w > last && (w[0] === last[0] || w.charCodeAt(0) === last.charCodeAt(0) + 1)) {
      last = w;
      turn = 1 - turn;
    }
  }
  return turn === 1;
}`,
    notes: [
      header,
      N(2, 'Puts both word lists in one array, indexed by player number.', 'lists[turn] is the list of the player to move, with no branch per player.', 'Player 0 is Alice, player 1 is Bob.', 'Two copies of the turn logic would also work but are easy to get out of step.', 'Alternating-turn simulations.'),
      N(3, 'Sets each player\'s pointer: Alice at 1, Bob at 0.', 'Alice has already played a[0], so her next candidate is a[1]; Bob has played nothing.', 'pos[0] is Alice\'s next unread word, pos[1] is Bob\'s.', 'Removing played words from the arrays would cost a shift each time.', 'Two pointers that each only move forward.'),
      N(4, 'Gives the turn to Bob.', 'Alice opened with her first word, so Bob answers next.', 'turn is 0 for Alice, 1 for Bob.', 'A boolean aliceToMove reads the same but cannot index lists.', 'Turn tracking in a two-player simulation.'),
      N(5, 'Puts Alice\'s opening word on the table.', 'Every reply is judged against the last word played.', 'a[0], the smallest word in her sorted list.', 'Starting with an empty word would let Bob move first by mistake.', 'Seeding a simulation with the forced first move.'),
      N(6, 'Keeps going while the player to move still has unread words.', 'A player whose pointer reaches the end has no legal reply left and loses.', 'Compares the mover\'s pointer with the length of the mover\'s list.', 'Checking legality of every remaining word each turn would be quadratic.', 'The main loop of a pointer-driven simulation.'),
      N(7, 'Reads the mover\'s next unread word, w.', 'It is the smallest word this player could still play.', 'lists[turn][pos[turn]].', 'Binary search for the first legal word is possible but the pointer already moves at most m + n times in total.', 'Scanning forward with a pointer.'),
      N(8, 'Moves the mover\'s pointer past w.', 'Whether w is played now or skipped, it will never be usable again.', 'pos[turn] grows by one.', 'Advancing only on a skip would let a played word be read twice.', 'Consuming an item in a forward scan.'),
      N(9, 'Checks that w is larger than the last word and starts with the same letter or the next one.', 'Only then is w a legal reply; otherwise it is too small (and stays too small) or starts too far ahead.', 'String comparison plus a comparison of first-letter codes.', 'Searching all words for the best move is the game-tree search; the smallest legal word is always a best move.', 'Move legality in a word-chain game.'),
      N(10, 'Plays w: it becomes the word on the table.', 'Playing the smallest legal word keeps the opponent\'s choices no larger than any other move would, and keeps this player\'s bigger words for later.', 'last takes the value of w.', 'Playing a larger word can only help the opponent or waste a word.', 'The greedy choice in a turn-based game.'),
      N(11, 'Passes the turn to the other player.', 'After a legal move it is the opponent\'s turn to answer.', '1 - turn swaps 0 and 1.', 'turn ^= 1 does the same with a bit operation.', 'Alternating turns.'),
      N(14, 'Returns true if Bob is the one left without a move.', 'The loop stops when the player to move has run out of words; that player loses.', 'turn === 1 means Bob is stuck, so Alice wins.', 'Returning turn === 0 would report the loser instead of the winner.', 'Reading the result of a simulation from who is stuck.'),
    ],
    complexity: { time: 'O(m+n)', space: 'O(1)', reason: 'Each word is read at most once as a pointer moves past it, so there are at most m + n passes (each compares two short words); only two pointers and the last word are kept.' },
  },
  teaching: {
    statement: 'Alice and Bob each have a list of different lowercase words, sorted alphabetically. Alice must start by playing her smallest word. Then they take turns. A reply must be alphabetically larger than the last word played, and its first letter must be the same as that word\'s first letter or the very next letter of the alphabet. A player who has no legal reply loses. Both play as well as possible. Return true if Alice wins.',
    inputFormat: 'a: Alice\'s words, sorted, comma separated. b: Bob\'s words, sorted, comma separated. No word is in both lists.',
    outputFormat: 'true if Alice wins with best play from both sides, otherwise false.',
    intuition: 'The word on the table only ever grows, so a word too small now is too small forever. Among the legal replies, the smallest is never worse than a bigger one: it leaves the opponent no more options, and it keeps your bigger words for later. So each player just plays their next legal word in sorted order.',
    bruteForce: 'Search every possible line of play: a position is a win if some legal reply puts the opponent in a lost position. Exponential without memory; with a memo keyed by the last word it is O((m + n)²).',
    optimal: 'Two forward pointers, one per player. On each turn the mover skips illegal words and plays the first legal one; the player who runs out of words loses. O(m + n) time, O(1) extra memory.',
    edgeCases: ['One word each: Bob wins only if his word is a legal reply and Alice then has nothing left.', 'A word starting two letters later than the table word is never legal, and nor is anything after it in that list.', 'A reply may start with the same letter, as long as the whole word is larger.', 'All words are different, so a reply can never equal the word on the table.'],
    mistakes: ['Forgetting that Alice\'s first move is forced to be a[0].', 'Allowing any larger first letter instead of only the same or the next one.', 'Comparing only first letters and forgetting the whole word must be larger.', 'Returning who is stuck instead of who wins.'],
    hints: ['Once a word is too small to play, can it ever become playable later?', 'If you have two legal replies, is the larger one ever better for you?', 'Can each player\'s position in their own list be a single pointer that only moves forward?'],
    interview: 'Start by stating the win/lose recursion, then note that positions are just "last word", giving a memoized search. Then argue the greedy exchange: the smallest legal reply dominates every larger one. Finish with the two-pointer simulation, O(m + n).',
  },
  examples: [
    { name: 'Remembered position', raw: { a: 'ab, b', b: 'ac, ad' }, why: 'After Bob tries ac, Alice\'s reply b is solved; when Bob tries ad, the search meets b again and the memo answers. Bob loses either way, so Alice wins.' },
    { name: 'Bob runs Alice out', raw: { a: 'an, bed', b: 'ax, by' }, why: 'an, ax, bed, by: Bob always has an answer (same letter or the next one) and Alice runs out first, so the answer is false.' },
    { name: 'One word each', raw: { a: 'm', b: 'k' }, why: 'The smallest case: Bob\'s only word is smaller than Alice\'s, so he cannot reply and Alice wins.' },
    { name: 'Skipping words', raw: { a: 'fig, gem', b: 'ash, fog, hat' }, why: 'Bob must skip ash (too small) and plays fog; Alice answers gem; hat starts with the next letter after g and is larger, so Bob replies and Alice is out: false.' },
    { name: 'Two letters ahead is too far', raw: { a: 'bee', b: 'dot' }, why: 'd is two letters after b, so Bob has no legal reply: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const pool = new Set<string>();
    while (pool.size < n) pool.add(randWord(rand, randInt(rand, 1, rand() < 0.5 ? 2 : 4), rand() < 0.5 ? 'abc' : 'abcdef'));
    const words = [...pool];
    const na = randInt(rand, Math.max(1, n - 5), Math.min(5, n - 1));
    const a = words.slice(0, na).sort();
    const b = words.slice(na).sort();
    return { a: a.join(', '), b: b.join(', ') };
  },
});
