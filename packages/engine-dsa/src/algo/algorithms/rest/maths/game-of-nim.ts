import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly piles: number[];
}

const MAX_TOTAL = 5;

const header = solveNote(
  'returns true when Alice, moving first, wins Nim on these piles with both players playing perfectly',
  'piles',
  'A plain function: the game state is just the list of pile sizes.',
  'Two-player take-away games, and as the base case of Sprague-Grundy theory for combining games.',
);

/** The XOR approach: each pile and the running XOR as bit rows. */
function xorPic(v: Vars, input: In): Viz {
  const rows = input.piles.map((p, k) => ({ label: `pile ${S(k)}`, value: p }));
  if (typeof v['x'] === 'number') rows.push({ label: 'x (XOR so far)', value: v['x'] });
  return { kind: 'bits', width: 3, rows, hot: typeof v['x'] === 'number' ? rows.length - 1 : null };
}

export const gameOfNim = problem<In, boolean>({
  id: 'game-of-nim',
  title: 'Game of Nim',
  source: restCredit(761, 'Game of Nim', [
    page('TakeUForward practice page: "Game of Nim"', 'https://takeuforward.org/practice/dsa/game-of-nim'),
    doocs(1908, 'Game of Nim'),
    leetcode('game-of-nim', 1908, 'Game of Nim'),
  ]),
  family: 'math',
  catalogueIds: ['t0761'],
  fields: [{ name: 'piles', label: 'Piles', hint: `1 to 7 pile sizes, each 1 to 7, separated by commas; at most ${S(MAX_TOTAL)} stones in all.` }],
  limits: `1–7 piles, each 1–7 stones, at most ${S(MAX_TOTAL)} stones in total. (The original has no total cap; the cap keeps the plain game-tree search, which is exponential, under the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['piles'], 'piles', { min: 1, max: 7, lo: 1, hi: 7 });
    if (!a.ok) return a;
    const total = a.input.reduce((s, x) => s + x, 0);
    if (total > MAX_TOTAL) return err('piles', `The piles hold ${S(total)} stones; at most ${S(MAX_TOTAL)} are allowed here so the full game search stays short.`);
    return { ok: true, input: { piles: a.input } };
  },
  oracle({ piles }) {
    const sizes = piles.map((p) => p + 1);
    const count = sizes.reduce((s, x) => s * x, 1);
    const win: boolean[] = [];
    for (let code = 0; code < count; code++) {
      const st: number[] = [];
      let c = code;
      for (const sz of sizes) {
        st.push(c % sz);
        c = Math.floor(c / sz);
      }
      let w = false;
      let place = 1;
      for (let k = 0; k < st.length && !w; k++) {
        for (let t = 1; t <= (st[k] ?? 0) && !w; t++) if (win[code - t * place] === false) w = true;
        place *= sizes[k] ?? 1;
      }
      win.push(w);
    }
    return win[count - 1] ?? false;
  },
  format: (o) => S(o),
  pic(v, input) {
    const st = Array.isArray(v['state']) ? nums(v['state']) : input.piles;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < st.length) marks['i'] = v['i'];
    return arrayViz(st, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Search the whole game tree',
    idea: 'A position is a win for the player to move if some move leads to a position that is a loss for the opponent; with no stones left there is no move, so it is a loss. Try every move recursively, with no memory of positions already solved, so the same position is solved again and again.',
    watch: ['state', 'i', 'take', 'next'],
    listing: `function solve({ piles }) {
  function canWin(state) {
    let next = false;
    for (let i = 0; i < state.length; i++) {
      for (let take = 1; take <= state[i]; take++) {
        state[i] -= take;
        next = canWin(state);
        state[i] += take;
        if (!next) {
          return true;
        }
      }
    }
    return false;
  }
  return canWin(piles.slice());
}`,
    notes: [
      header,
      N(2, 'Declares canWin: can the player to move win from this state?', 'Win or lose for one position depends on the positions one move away, so the question is recursive.', 'state is the list of pile sizes; the function changes and restores it.', 'Passing a fresh copy per move is simpler to read but copies the list every time.', 'Solving a game by recursion over positions.'),
      N(3, 'Declares next, the result for the opponent after a move.', 'Declaring it once per call keeps it visible in every step of this call.', 'Starts false; each tried move overwrites it.', 'Declaring it inside the loop would hide it between passes.', 'A per-call scratch variable for the recursive answer.'),
      N(4, 'Picks the pile i to take from.', 'A move may use any non-empty pile.', 'i runs over every pile index.', 'Skipping piles already at 0 happens naturally: the inner loop does not run for them.', 'Enumerating the first choice of a move.'),
      N(5, 'Picks how many stones to take from pile i.', 'A move takes at least one stone and at most the whole pile.', 'take runs from 1 to state[i].', 'Taking in the other order (whole pile first) finds the same answer.', 'Enumerating the second choice of a move.'),
      N(6, 'Makes the move: takes the stones off pile i.', 'The position after the move is what the opponent faces.', 'Changes state in place; it is put back two lines later.', 'Building a new array for each move costs a copy every time.', 'Make-move in a backtracking search.'),
      N(7, 'Asks whether the opponent can win from the new position.', 'The move is good exactly when the opponent cannot win after it.', 'A recursive call on the changed state.', 'Remembering answers in a map avoids solving the same position twice; that is the better approach.', 'Recursing into a child position of a game tree.'),
      N(8, 'Undoes the move: puts the stones back.', 'The next move to try starts from the same position.', 'Adds take back to pile i.', 'Without the undo, later moves would start from a wrong position.', 'Unmake-move in a backtracking search.'),
      N(9, 'Checks whether the opponent loses after that move.', 'One move into a losing position is enough to win.', 'next is false when the opponent cannot win.', 'Collecting all answers first and then checking wastes work.', 'The "exists a move to a losing position" rule.'),
      N(10, 'Returns true: this position is a win.', 'A winning move was found, so no other move needs trying.', 'Leaves the call early, with the state already restored.', 'Continuing the search would only confirm the same answer.', 'Short-circuiting a search once the answer is known.'),
      N(14, 'Returns false: every move hands the opponent a win.', 'No move reaches a losing position, which includes having no move at all.', 'With no stones left the loops do nothing and this line runs at once.', 'Returning true here would make empty boards winning, which breaks the rules.', 'The losing outcome of a game-tree node.'),
      N(16, 'Starts the search from Alice\'s position on a copy of piles.', 'Alice moves first, so the answer is canWin of the starting piles.', 'slice copies the list so the input is not changed during the search.', 'Passing piles itself works because moves are undone, but a copy is safer.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(m^m)', space: 'O(m)', reason: 'm = total stones. Each position can have up to m moves and a game lasts up to m moves, so the plain tree can reach about m^m nodes; the recursion is at most m calls deep.' },
  },
  better: {
    name: 'Game-tree search that remembers positions',
    idea: 'The same search, but each position is solved once: its piles are sorted into a key (pile order does not matter), and the answer is stored in a map. Later visits read the stored answer instead of searching again.',
    watch: ['key', 'state', 'i', 'take', 'next', 'result', 'memo.size'],
    listing: `function solve({ piles }) {
  const memo = new Map();
  function canWin(state) {
    const key = state.slice().sort((a, b) => a - b).join(',');
    if (memo.has(key)) {
      return memo.get(key);
    }
    let result = false;
    let next = false;
    for (let i = 0; i < state.length && !result; i++) {
      for (let take = 1; take <= state[i] && !result; take++) {
        state[i] -= take;
        next = canWin(state);
        state[i] += take;
        if (!next) {
          result = true;
        }
      }
    }
    memo.set(key, result);
    return result;
  }
  return canWin(piles.slice());
}`,
    notes: [
      header,
      N(2, 'Makes an empty map from position to answer.', 'Many move orders reach the same position; the map lets each be solved once.', 'Keys are position strings, values are true or false.', 'An array indexed by a mixed-radix code of the piles would also work.', 'Memoising a recursive search.'),
      N(3, 'Declares canWin: can the player to move win from this state?', 'The answer for a position depends on the positions one move away.', 'state is changed and restored by each tried move.', 'A bottom-up table over all positions does the same work without recursion.', 'Top-down dynamic programming over game positions.'),
      N(4, 'Builds the key: the pile sizes sorted and joined.', 'Piles 2,1 and 1,2 are the same game, so they should share one answer.', 'Sorts a copy, then joins with commas, e.g. "0,1,2".', 'Using the unsorted list as the key works but stores mirror positions separately.', 'Canonicalising a state before memoising it.'),
      N(5, 'Checks whether this position was solved before.', 'A stored answer saves a whole sub-search.', 'memo.has looks the key up in the map.', 'Checking memo.get(key) !== undefined is the same test.', 'The lookup step of memoisation.'),
      N(6, 'Returns the stored answer.', 'The position was already solved, so its answer is known.', 'Reads the true or false saved earlier.', 'Searching again would give the same answer at much higher cost.', 'Reusing a memoised result.'),
      N(8, 'Starts this position\'s answer as false (a loss).', 'It stays false unless some move leads to a losing position.', 'The loops stop as soon as it turns true.', 'Returning straight from the loop would skip storing the answer in the map.', 'A result flag that is filled in, then stored.'),
      N(9, 'Declares next, the result for the opponent after a move.', 'Declaring it before the loops keeps it visible in every step of this call.', 'Each tried move overwrites it.', 'Declaring it inside the loop would hide it between passes.', 'A per-call scratch variable for the recursive answer.'),
      N(10, 'Picks the pile i, stopping once a winning move is known.', 'A move may use any non-empty pile; after a win there is nothing left to try.', 'The && !result part ends the loop early.', 'A break inside the inner loop would leave only that loop.', 'Enumerating moves with early exit.'),
      N(11, 'Picks how many stones to take from pile i.', 'A move takes from 1 to all of the stones in that pile.', 'take runs from 1 to state[i], also stopping once result is true.', 'Trying larger takes first finds wins sooner on some inputs but not in general.', 'Enumerating the second choice of a move.'),
      N(12, 'Makes the move on the shared state.', 'The opponent will face the changed position.', 'Changes state in place; undone two lines later.', 'Copying the state per move is simpler but slower.', 'Make-move in a backtracking search.'),
      N(13, 'Asks whether the opponent can win from the new position.', 'The move is good exactly when the opponent cannot win after it.', 'A recursive call; it may answer at once from the map.', 'Nothing cheaper can tell a position\'s value except the XOR rule.', 'Recursing into a child position.'),
      N(14, 'Undoes the move.', 'The next move must start from the same position.', 'Adds take back to pile i.', 'Without the undo, later moves would start from a wrong position.', 'Unmake-move in a backtracking search.'),
      N(15, 'Checks whether the opponent loses after that move.', 'One move into a losing position makes this position a win.', 'next is false when the opponent cannot win.', 'Counting losing children instead would answer a different question.', 'The "exists a move to a losing position" rule.'),
      N(16, 'Marks this position as a win.', 'A winning move exists; the loop conditions now stop the search.', 'Sets result to true.', 'Returning here would skip saving the answer to the map.', 'Recording the outcome before memoising it.'),
      N(20, 'Stores this position\'s answer in the map.', 'Any later visit to the same position can reuse it.', 'memo.set(key, result) adds one entry.', 'Not storing losses would make them be searched again.', 'The store step of memoisation.'),
      N(21, 'Returns whether this position is a win.', 'The caller needs the answer to judge its own move.', 'true if a winning move was found, else false.', 'Returning the move found would answer "how", not "whether".', 'Returning a node\'s value in a game search.'),
      N(23, 'Starts the search from Alice\'s position on a copy of piles.', 'Alice moves first, so the answer is canWin of the starting piles.', 'slice copies the list so the input stays unchanged.', 'Passing piles itself works since moves are undone, but a copy is safer.', 'Kicking off a memoised search.'),
    ],
    complexity: { time: 'O(P·m)', space: 'O(P)', reason: 'P = number of different positions (at most the product of (pile + 1)), each solved once with up to m = total stones moves; the map holds one entry per position.' },
  },
  optimal: {
    name: 'XOR of the pile sizes',
    idea: 'Bouton\'s theorem: the player to move loses exactly when the XOR of all pile sizes is 0. From XOR 0 every move makes it non-zero, and from non-zero there is always a move back to 0, so Alice wins exactly when the XOR is not 0.',
    watch: ['p', 'x'],
    pic: xorPic,
    listing: `function solve({ piles }) {
  let x = 0;
  for (const p of piles) {
    x ^= p;
  }
  return x !== 0;
}`,
    notes: [
      header,
      N(2, 'Starts the running XOR at 0.', '0 is the neutral value: x ^ 0 = x.', 'x will hold the XOR of the piles seen so far.', 'Starting from piles[0] works but needs a separate first step.', 'Folding a list with XOR.'),
      N(3, 'Goes through every pile size p.', 'Every pile contributes to the XOR, in any order.', 'for … of reads the values directly.', 'An index loop does the same with more noise.', 'Visiting every element once.'),
      N(4, 'XORs this pile size p into x.', 'Each bit of x says whether an odd number of piles have that bit set.', 'x ^= p flips the bits of x where p has 1s.', 'Adding the sizes instead would lose the per-bit balance the theorem needs.', 'Combining Nim heaps by their XOR (nim-sum).'),
      N(6, 'Returns true when the XOR is not 0.', 'A non-zero nim-sum means the player to move, Alice, can always move to a zero nim-sum and win.', 'A comparison that gives true or false.', 'Returning x itself would give the Grundy value, not who wins.', 'Deciding an impartial game from its Grundy value.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One XOR per pile and a single running value, whatever the pile sizes are.' },
  },
  teaching: {
    statement: 'There are several piles of stones. Alice and Bob take turns, Alice first. On a turn a player picks one non-empty pile and removes one or more stones from it. A player who has no move (all piles empty) loses. With both playing perfectly, return true if Alice wins and false if Bob wins.',
    inputFormat: 'piles: a list of 1 to 7 whole numbers, each from 1 to 7 (here also at most 5 stones in total).',
    outputFormat: 'true if Alice, moving first, wins with perfect play; otherwise false.',
    intuition: 'A position is losing when every move leads to a winning one. For Nim the losing positions are exactly those whose pile sizes XOR to 0: any move breaks that balance, and from an unbalanced position one pile can always be cut to restore it.',
    bruteForce: 'Search every move recursively: a position wins if some move reaches a losing one. Without memory it re-solves the same positions many times and grows exponentially.',
    optimal: 'XOR all pile sizes; Alice wins exactly when the result is not 0. O(n) time, O(1) space. Remembering positions in a map is the middle step between the two.',
    edgeCases: ['One pile → Alice takes it all and wins (true).', 'Two equal piles → Bob copies every move on the other pile and wins (false).', 'All piles of 1 → the winner depends on whether the count is odd.', 'Pile order does not matter: 1,2 and 2,1 are the same game.'],
    mistakes: ['Adding the pile sizes and checking odd/even instead of XOR.', 'Forgetting to undo a move in the backtracking search.', 'Treating "cannot move" as a win; here the player with no move loses.'],
    hints: ['Who wins with two equal piles, and how?', 'Write the pile sizes in binary: what can a move do to the count of 1s in each column?'],
    interview: 'Start with the recursive win/lose definition and the game-tree search, add memoisation over sorted states, then state Bouton\'s XOR rule and sketch why it holds: from XOR 0 every move breaks it, from non-zero one move restores it.',
  },
  examples: [
    { name: 'Unequal piles', raw: { piles: '1, 3' }, why: '1 XOR 3 = 2 is not 0: Alice evens the piles to 1, 1 and wins.' },
    { name: 'Even number of single stones', raw: { piles: '1, 1, 1, 1' }, why: 'Four piles of one: every move removes a pile, so Bob takes the last stone; the XOR is 0.' },
    { name: 'One pile', raw: { piles: '5' }, why: 'The smallest number of piles: Alice takes all five stones at once.' },
    { name: 'Two equal piles', raw: { piles: '2, 2' }, why: 'Bob mirrors each move on the other pile, so Alice loses.' },
    { name: 'Odd singles plus a pair', raw: { piles: '1, 1, 1, 2' }, why: 'XOR is 1 ^ 1 ^ 1 ^ 2 = 3, so Alice wins by cutting the 2 down to 1; the largest search here.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const piles: number[] = [];
    let left = MAX_TOTAL;
    for (let k = 0; k < n && left > 0; k++) {
      const p = randInt(rand, 1, Math.min(7, left));
      piles.push(p);
      left -= p;
    }
    return { piles: piles.join(', ') };
  },
});
