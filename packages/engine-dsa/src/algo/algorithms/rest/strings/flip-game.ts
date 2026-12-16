import type { Viz } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns every board that one legal move can produce, ordered by where the flip happens, left to right',
  's, the row of + and - signs',
  'A plain function fits: the board is read, never changed, and a list of new boards comes back.',
  'Generating the next positions of a game, the first step of any game-tree search.',
);

function draw(v: Vars, input: In): Viz {
  const rows: { label: string; text: string; hot: number[] }[] = [];
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const pair = i >= 0 && i + 1 < input.s.length ? [i, i + 1] : [];
  rows.push({ label: 's', text: input.s, hot: pair });
  if (typeof v['cand'] === 'string') {
    const j = typeof v['j'] === 'number' && v['j'] < input.s.length ? [v['j']] : [];
    rows.push({ label: 'cand', text: v['cand'], hot: j });
  }
  if (Array.isArray(v['res'])) {
    const res = v['res'].filter((x): x is string => typeof x === 'string');
    res.forEach((r, k) => rows.push({ label: `move ${S(k + 1)}`, text: r, hot: [] }));
  }
  return textViz(rows, 'the lit pair in s is the one being tried');
}

export const flipGame = problem<In, string[]>({
  id: 'flip-game',
  title: 'Flip Game',
  source: restCredit(651, 'Flip Game', [
    tufPage('flip-game', 'Flip Game'),
    doocs(293, 'Flip Game'),
    leetcode('flip-game', 293, 'Flip Game'),
  ]),
  family: 'string',
  catalogueIds: ['t0651'],
  fields: [{ name: 's', label: 'Board s', hint: `The characters + and - only, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} characters, each + or -. (The original allows 500; ten keeps every candidate board visible.)`,
  parse: (raw) => {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[+-]+$/, describe: 'the characters + and -' });
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  oracle({ s }) {
    const res: string[] = [];
    let at = s.indexOf('++');
    while (at !== -1) {
      const cells = s.split('');
      cells.splice(at, 2, '-', '-');
      res.push(cells.join(''));
      at = s.indexOf('++', at + 1);
    }
    return res;
  },
  format: (o) => JSON.stringify(o),
  pic: draw,
  brute: {
    name: 'Build every candidate, keep the legal ones',
    idea: 'For every neighbouring pair of positions, write out a whole new board with that pair set to "-", counting how many cells changed. Only a pair that was "++" changes exactly two cells, so keep the boards with two changes.',
    watch: ['i', 'j', 'ch', 'cand', 'diff', 'res'],
    listing: `function solve({ s }) {
  const res = [];
  for (let i = 0; i + 1 < s.length; i++) {
    let cand = '';
    let diff = 0;
    for (let j = 0; j < s.length; j++) {
      const ch = j === i || j === i + 1 ? '-' : s[j];
      if (ch !== s[j]) {
        diff++;
      }
      cand += ch;
    }
    if (diff === 2) {
      res.push(cand);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts res, the list of boards one move can reach.', 'Each legal move adds one board to this list.', 'An empty array that grows with push.', 'Counting moves only would need no list, but the problem wants the boards.', 'Collecting every result of a search.'),
      N(3, 'Picks the left cell i of a neighbouring pair.', 'A move always flips two cells side by side, so every pair is a candidate.', 'i stops while i + 1 is still on the board.', 'Running i to the last cell would make a pair that falls off the end.', 'Enumerating adjacent pairs.'),
      N(4, 'Starts cand, the candidate board, empty.', 'A whole new board is written out for this pair.', 'cand grows by one character per cell.', 'Slicing s around the pair builds it in one line, as the faster version does.', 'Building a candidate before judging it.'),
      N(5, 'Starts diff, the number of cells changed, at 0.', 'The candidate is legal only if exactly two cells changed.', 'diff counts cells where cand differs from s.', 'Checking the pair directly is simpler; counting shows why it works.', 'Validating a candidate by comparing it with the original.'),
      N(6, 'Walks every cell j of the board.', 'The candidate needs every cell written, not only the pair.', 'j runs from 0 to the last cell.', 'Copying only the pair would need the slicing idea.', 'Copying a whole structure cell by cell.'),
      N(7, 'Works out the candidate\'s cell ch: "-" on the pair, the old cell elsewhere.', 'The move sets both cells of the pair to "-" and leaves the rest alone.', 'A conditional expression picks between "-" and s[j].', 'An if / else on two lines would say the same.', 'Applying a change while copying.'),
      N(8, 'Checks whether this cell changed.', 'Only cells that went from "+" to "-" count as changes.', 'Compares the new cell with the old one.', 'Testing s[i] and s[i + 1] once would skip the counting.', 'Measuring the difference between two versions.'),
      N(9, 'Counts one more changed cell.', 'A pair that was "++" changes two cells; anything else changes fewer.', 'diff grows by one.', 'A boolean would not tell one change from two.', 'Counting differences.'),
      N(11, 'Appends the cell to the candidate board.', 'The board is written out left to right.', 'String concatenation adds ch at the end.', 'An array and a join would avoid repeated copying.', 'Building output one character at a time.'),
      N(13, 'Checks whether exactly two cells changed.', 'Two changes means the pair was "++", so the move was legal.', 'Compares diff with 2.', 'Checking s[i] === "+" && s[i + 1] === "+" says the same directly.', 'Keeping only valid candidates.'),
      N(14, 'Adds the legal board to res.', 'It is one of the positions the player can move to.', 'push keeps them in the order of i, left to right.', 'Any order is acceptable; left to right is fixed here so the answer is repeatable.', 'Recording a valid result.'),
      N(17, 'Returns every reachable board.', 'Every pair has been tried.', 'res may be empty when there is no "++" anywhere.', 'Returning only a count would answer a different question.', 'The end of a generate-and-test search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Each of n - 1 pairs writes out a full n-cell candidate; up to n - 1 boards of n cells may be kept.' },
  },
  optimal: {
    name: 'Flip only real "++" pairs',
    idea: 'Scan the neighbouring pairs once. Only when both cells are "+" is there a move, and then the new board is the part before the pair, "--", and the part after it. No board is built for a pair that cannot move.',
    watch: ['i', 'res'],
    listing: `function solve({ s }) {
  const res = [];
  for (let i = 0; i + 1 < s.length; i++) {
    if (s[i] === '+' && s[i + 1] === '+') {
      res.push(s.slice(0, i) + '--' + s.slice(i + 2));
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts res, the list of boards one move can reach.', 'Each legal move adds one board.', 'An empty array that grows with push.', 'A generator could yield boards one at a time instead.', 'Collecting every result of a scan.'),
      N(3, 'Picks the left cell i of each neighbouring pair.', 'A move flips two cells side by side, so every pair is looked at once.', 'i stops while i + 1 is still on the board.', 'Searching with indexOf("++") jumps straight to the next move.', 'Enumerating adjacent pairs.'),
      N(4, 'Checks that both cells of the pair are "+".', 'A move is only allowed on two pluses in a row.', 'Two comparisons joined by &&.', 'Comparing s.slice(i, i + 2) with "++" builds a small string each time.', 'Testing a sliding window of size two.'),
      N(5, 'Adds the board with this pair flipped to "--".', 'That board is one position the player can reach.', 'The part before i, then "--", then the part after i + 1.', 'Copying the board into an array and changing two cells is the same.', 'Building a modified copy with slices.'),
      N(8, 'Returns every reachable board, left to right.', 'All pairs have been checked.', 'An empty list means the player has no move.', 'Any order would be accepted; scanning order makes it repeatable.', 'The end of a single scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'The scan itself is O(n), but each of up to n - 1 moves copies an n-character board, and those boards are the answer.' },
  },
  teaching: {
    statement: 'A board is a row of "+" and "-" signs. A move picks two "+" signs that sit next to each other and turns both into "-". List every board that can result from exactly one move. Here the boards are listed by where the flipped pair is, from left to right; an empty list means no move is possible.',
    inputFormat: 's: a row of the characters + and -, at least one character long.',
    outputFormat: 'A list of boards (each the same length as s), ordered by the position of the flipped pair; [] when there is no move.',
    intuition: 'Every move is decided by one place: a pair of neighbouring "+" signs. So look at each neighbouring pair once, and for each "++" write down the board with that pair turned to "--".',
    bruteForce: 'For every neighbouring pair, write out a full board with the pair set to "-" and count changed cells; keep boards with exactly two changes: O(n²) time.',
    optimal: 'Scan the pairs and build a board with slices only for real "++" pairs: O(n) scan, O(n) per board produced, O(n²) at worst because the answer itself can be that big.',
    edgeCases: ['A one-character board has no pair, so the answer is [].', 'A board with no two "+" next to each other has no move.', 'Three "+" in a row give two different moves that overlap in the middle cell.', 'A board of all "+" gives n - 1 moves, the largest answer.'],
    mistakes: ['Letting i reach the last cell, so s[i + 1] reads past the end.', 'Changing the board in place and forgetting to change it back before the next move.', 'Skipping ahead by two after a move, which misses overlapping pairs like the second move in "+++".'],
    hints: ['What exactly decides whether a move exists at position i?', 'How can you build the new board without changing the original?'],
    interview: 'Ask whether the order of the boards matters (here: left to right). The scan is short; mention that the answer can hold about n boards of n characters, so O(n²) is the size of the output, not wasted work. The follow-up "can the first player always win?" needs backtracking with memoisation.',
  },
  examples: [
    { name: 'Two groups of pluses', raw: { s: '+++-++' }, why: 'Three moves: two overlapping ones in "+++" and one in "++": "--+-++", "+---++", "+++---".' },
    { name: 'One cell', raw: { s: '-' }, why: 'The smallest board has no pair at all, so the list is empty.' },
    { name: 'Pluses never side by side', raw: { s: '+-+-' }, why: 'Single pluses cannot be flipped; candidates change only one cell, so no move exists.' },
    { name: 'Exactly one move', raw: { s: '-++' }, why: 'The only "++" is at the end, giving the single board "---".' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? '++-' : '+-';
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
