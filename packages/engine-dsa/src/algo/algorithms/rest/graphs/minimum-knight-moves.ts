import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly x: number;
  readonly y: number;
}

const LIM = 4;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const header = solveNote(
  'returns the fewest knight moves from (0, 0) to (x, y) on an endless board',
  'x and y (the target square)',
  'A plain function; the search state lives in local variables.',
  'Fewest hops in any move-set puzzle: robot steps, game pieces, word or number transformations.',
);

const num = (v: unknown, d = 0): number => (typeof v === 'number' ? v : d);
const pairs = (v: unknown): Array<[number, number]> => (Array.isArray(v) ? v.filter((p): p is [number, number] => Array.isArray(p) && p.length === 2) : []);

/** The memo as a table over the folded quarter: row b from the top, column a. */
function memoPic(memo: Map<string, number>, v: Readonly<Record<string, unknown>>, input: In): Viz {
  const top = Math.max(Math.abs(input.x), Math.abs(input.y), 2);
  const xs = Array.from({ length: top + 1 }, (_, k) => k);
  const ys = xs.slice().reverse();
  const tx = Math.abs(input.x);
  const ty = Math.abs(input.y);
  const a = num(v['a'], -1);
  const b = num(v['b'], -1);
  const text = (p: number, q: number): string => {
    const d = memo.get(`${S(p)},${S(q)}`);
    if (d !== undefined) return S(d);
    if (p + q === 0) return '0';
    if (p + q === 2) return '2';
    return p === tx && q === ty ? 'T' : '';
  };
  return gridViz(
    ys.map((q) => xs.map((p) => text(p, q))),
    {
      rowLabels: ys.map((q) => `b=${S(q)}`),
      colLabels: xs.map((p) => `a=${S(p)}`),
      tones: ys.map((q) => xs.map((p): Tone => (p === tx && q === ty ? 'on' : memo.has(`${S(p)},${S(q)}`) ? 'done' : p + q === 0 || p + q === 2 ? 'muted' : 'plain'))),
      current: a >= 0 && b >= 0 && a <= top && b <= top ? ([top - b, a] as const) : null,
      deps: [],
      depsLabel: 'squares the answer is built from',
    },
  );
}

/** The fenced quarter of the board (folded target), rows from the top (largest y) down, columns left to right. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (v['memo'] instanceof Map) return memoPic(v['memo'] as Map<string, number>, v, input);
  const tx = Math.abs(input.x);
  const ty = Math.abs(input.y);
  const hi = Math.max(tx, ty) + 2;
  const lo = -1;
  const xs = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
  const ys = xs.slice().reverse();
  const seen = v['seen'] instanceof Map ? (v['seen'] as Map<string, number>) : new Map<string, number>();
  const cell = (a: number, b: number): string => {
    const d = seen.get(`${S(a)},${S(b)}`);
    if (d !== undefined) return S(d);
    return a === tx && b === ty ? 'T' : '';
  };
  const where = (a: number, b: number): readonly [number, number] | null => (a >= lo && a <= hi && b >= lo && b <= hi ? [hi - b, a - lo] : null);
  return gridViz(
    ys.map((b) => xs.map((a) => cell(a, b))),
    {
      rowLabels: ys.map((b) => `y=${S(b)}`),
      colLabels: xs.map((a) => S(a)),
      tones: ys.map((b) => xs.map((a): Tone => (a === tx && b === ty ? 'on' : seen.has(`${S(a)},${S(b)}`) ? 'done' : 'plain'))),
      current: where(num(v['cx']), num(v['cy'])),
      deps: pairs(v['next']).flatMap(([a, b]) => {
        const w = where(a, b);
        return w === null ? [] : [w];
      }),
      depsLabel: 'found for the next round',
    },
  );
}

export const minimumKnightMoves = problem<In, number>({
  id: 'minimum-knight-moves',
  title: 'Minimum Knight Moves',
  source: restCredit(253, 'Minimum Knight Moves', [
    tufPage('minimum-knight-moves', 'Minimum Knight Moves'),
    doocs(1197, 'Minimum Knight Moves'),
    leetcode('minimum-knight-moves', 1197, 'Minimum Knight Moves'),
  ]),
  family: 'graph',
  catalogueIds: ['t0253'],
  fields: [
    { name: 'x', label: 'Target x', hint: `A whole number from -${S(LIM)} to ${S(LIM)}.` },
    { name: 'y', label: 'Target y', hint: `A whole number from -${S(LIM)} to ${S(LIM)}.` },
  ],
  limits: `x and y from -${S(LIM)} to ${S(LIM)}. (The original allows |x| + |y| up to 300; this range already includes every awkward square near the start and keeps the breadth-first search to a few dozen squares.)`,
  parse(raw): Parsed<In> {
    const x = intValue(raw['x'], 'x', -LIM, LIM);
    if (!x.ok) return x;
    const y = intValue(raw['y'], 'y', -LIM, LIM);
    if (!y.ok) return y;
    return { ok: true, input: { x: x.input, y: y.input } };
  },
  oracle({ x, y }) {
    const far = 12;
    const dist = new Map<string, number>([['0,0', 0]]);
    const todo: Array<[number, number]> = [[0, 0]];
    for (let k = 0; k < todo.length; k++) {
      const [a, b] = todo[k] as [number, number];
      const d = dist.get(`${S(a)},${S(b)}`) ?? 0;
      if (a === x && b === y) return d;
      for (const [p, q] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const) {
        const key = `${S(a + p)},${S(b + q)}`;
        if (Math.abs(a + p) <= far && Math.abs(b + q) <= far && !dist.has(key)) {
          dist.set(key, d + 1);
          todo.push([a + p, b + q]);
        }
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Breadth-first search on one quarter of the board',
    idea: 'Treat every square as a node and every jump as an edge, and search outward from (0, 0) one round of jumps at a time; the first round that produces the target gives the answer. By symmetry only (|x|, |y|) needs searching, inside a fence from -1 to two squares past the target, so the search stays small and finite.',
    watch: ['seen', 'queue', 'next', 'steps', 'cx', 'cy', 'dx', 'dy', 'nx', 'ny'],
    say: {
      2: (_v, i) => `Folds x onto the positive side: tx = |${S(i.x)}| = ${S(Math.abs(i.x))}.`,
      3: (_v, i) => `Folds y onto the positive side: ty = |${S(i.y)}| = ${S(Math.abs(i.y))}.`,
      4: (_v, i) => `Sets the upper fence two past the target: top = ${S(Math.max(Math.abs(i.x), Math.abs(i.y)) + 2)}. The search stays between -1 and top.`,
    },
    listing: `function solve({ x, y }) {
  const tx = Math.abs(x);
  const ty = Math.abs(y);
  const top = Math.max(tx, ty) + 2;
  const moves = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const seen = new Map([['0,0', 0]]);
  let queue = [[0, 0]];
  let next = [];
  let steps = 0;
  let cx = 0;
  let cy = 0;
  let dx = 0;
  let dy = 0;
  let nx = 0;
  let ny = 0;
  if (tx === 0 && ty === 0) {
    return 0;
  }
  while (true) {
    next = [];
    for ([cx, cy] of queue) {
      for ([dx, dy] of moves) {
        nx = cx + dx;
        ny = cy + dy;
        if (nx < -1 || ny < -1 || nx > top || ny > top || seen.has(nx + ',' + ny)) {
          continue;
        }
        if (nx === tx && ny === ty) {
          return steps + 1;
        }
        seen.set(nx + ',' + ny, steps + 1);
        next.push([nx, ny]);
      }
    }
    queue = next;
    steps++;
  }
}`,
    notes: [
      header,
      N(2, 'Folds the target\'s x onto the positive side.', 'Mirroring the board left-right turns every route to (x, y) into one to (-x, y) of the same length.', 'Math.abs drops the sign.', 'Searching the real target needs the whole board around the origin, about four times the squares.', 'Using symmetry to shrink a search space.'),
      N(3, 'Folds the target\'s y onto the positive side.', 'Mirroring top-bottom works the same way for y.', 'Math.abs drops the sign.', 'Swapping x and y so that x ≥ y is a further fold some solutions add.', 'Using symmetry to shrink a search space.'),
      N(4, 'Sets the upper fence two squares past the target.', 'Shortest routes may overshoot a little and come back, but not far.', 'The larger of tx and ty, plus 2.', 'No upper fence also works; the search just touches more squares before finding the target.', 'Bounding a search on an unbounded space.'),
      N(5, 'Lists the eight knight jumps.', 'A knight moves two squares one way and one square at right angles.', 'Each pair is an x change and a y change.', 'Generating them from (1, 2) by swapping and flipping signs is shorter but harder to read.', 'Encoding a fixed move set.'),
      N(6, 'Records the start square with distance 0.', 'Squares already reached must never be queued again.', 'A Map from "x,y" text keys to the round they were reached in.', 'A 2D array shifted by one for the -1 row and column would be faster.', 'Visited marks on a board.'),
      N(7, 'Starts the current round with just the origin.', 'Round 0 contains only the square the knight stands on.', 'An array holding the pair [0, 0].', 'One flat queue with distances per square works the same way.', 'Level-by-level breadth-first search.'),
      N(8, 'Declares next, the squares found for the following round.', 'Squares reached in this round are expanded only in the next one.', 'An empty array, refilled each round.', 'A single queue plus a level per entry avoids the second array.', 'Level-by-level breadth-first search.'),
      N(9, 'Starts the round counter at 0.', 'The number of completed rounds is the number of jumps made so far.', 'A plain counter of rounds.', 'Storing the distance in every queue entry is the other common way.', 'Counting levels in breadth-first search.'),
      N(10, 'Declares cx, the x of the square being expanded.', 'All loop variables are declared up front so the trace shows them at every step.', 'Starts at 0, the origin.', 'A const inside the loop would vanish between steps.', 'Keeping loop variables visible for tracing.'),
      N(11, 'Declares cy, the y of the square being expanded.', 'Paired with cx to name the square.', 'Starts at 0, the origin.', 'Same choice as for cx.', 'Keeping loop variables visible for tracing.'),
      N(12, 'Declares dx, the x change of the jump being tried.', 'The jump loop unpacks each pair into dx and dy.', 'Starts at 0, meaning no jump yet.', 'for (const [dx, dy] of moves) is the usual form; it hides them between steps.', 'Keeping loop variables visible for tracing.'),
      N(13, 'Declares dy, the y change of the jump being tried.', 'Paired with dx to describe one jump.', 'Starts at 0, meaning no jump yet.', 'Same choice as for dx.', 'Keeping loop variables visible for tracing.'),
      N(14, 'Declares nx, the x of the square a jump lands on.', 'Each jump produces a candidate square.', 'Starts at 0 until the first jump.', 'Computing cx + dx inside every test would repeat it.', 'Keeping loop variables visible for tracing.'),
      N(15, 'Declares ny, the y of the square a jump lands on.', 'Paired with nx to name the landing square.', 'Starts at 0 until the first jump.', 'Same choice as for nx.', 'Keeping loop variables visible for tracing.'),
      N(16, 'Checks whether the target is the start square itself.', 'The search below only notices squares it jumps to, never the origin.', 'Compares both folded coordinates with 0.', 'Checking squares when they are taken out instead also covers it.', 'Handling the zero-distance case first.'),
      N(17, 'Returns 0: no jump is needed.', 'The knight already stands on the target.', 'A fixed value of zero.', 'Letting the search run would never return here.', 'The trivial case of a shortest-path search.'),
      N(19, 'Runs round after round until the target turns up.', 'Every square in the fenced quarter can be reached, so the loop ends at the return inside.', 'while (true); the exit is the return below.', 'while (queue.length > 0) would guard against an empty round as well.', 'A search whose target is known to be reachable.'),
      N(20, 'Empties next for the round about to be built.', 'It will hold only squares first reached in this round.', 'A fresh empty array.', 'Reusing the old array would mix rounds.', 'Starting a new level in breadth-first search.'),
      N(21, 'Takes each square of the current round.', 'Every square reached in k jumps is a starting point for k + 1 jumps.', 'Destructuring assigns each pair to the existing cx and cy.', 'A single queue with a head index processes the same squares in the same order.', 'Expanding one level of a breadth-first search.'),
      N(22, 'Tries each of the eight jumps from (cx, cy).', 'Each jump leads to a square one more move away.', 'Destructuring assigns each pair to the existing dx and dy.', 'Writing eight separate blocks would repeat the same tests.', 'Expanding a node with a fixed move set.'),
      N(23, 'Computes the landing x.', 'The jump shifts x by dx.', 'Adds dx to cx: cx + dx.', 'Storing whole positions as one number would need an encoding.', 'Move arithmetic on a board.'),
      N(24, 'Computes the landing y.', 'The jump shifts y by dy.', 'Adds dy to cy: cy + dy.', 'Same choice as for x above.', 'Move arithmetic on a board.'),
      N(25, 'Checks whether the landing square leaves the fenced quarter or was already reached.', 'Below -1 or past top a route only gets longer; a reached square already has its shortest distance.', 'Four fence tests and a Map lookup, joined with ||.', 'A lower fence of 0 is too tight: (1, 1) needs a detour through -1.', 'Bounds and visited checks in a board search.'),
      N(26, 'Skips this jump.', 'Nothing useful lies there.', 'continue moves on to the next jump.', 'Nesting the rest inside an if block reads the same.', 'Skipping useless moves.'),
      N(28, 'Checks whether this jump lands on the folded target.', 'Rounds run in order, so the first time the target is found is with the fewest jumps.', 'Compares both coordinates with tx and ty.', 'Checking when a square is taken out of the round costs one extra round of work.', 'Early exit from breadth-first search.'),
      N(29, 'Returns the number of jumps: this round plus one.', 'steps rounds were completed before; this jump is one more.', 'Adds one to the completed rounds: steps + 1.', 'Reading the target\'s entry from seen is equivalent.', 'Answering a shortest-path query.'),
      N(31, 'Records the landing square with its distance.', 'It must not be queued again, and the picture shows how far it is.', 'Map.set with the text key and steps + 1.', 'A Set would mark it without the distance.', 'Marking a node visited in breadth-first search.'),
      N(32, 'Adds the square to the next round.', 'Its own jumps are tried in the next round.', 'push appends the pair.', 'Pushing into the current round would mix distances.', 'Building the next level of a breadth-first search.'),
      N(35, 'Makes the next round the current one.', 'Every square of this round has been expanded.', 'Assigns next to queue.', 'With a single queue this swap is not needed.', 'Advancing to the next level in breadth-first search.'),
      N(36, 'Counts one more completed round.', 'Squares in the new current round are steps jumps away.', 'steps++ adds one.', 'Keeping distances in the queue would make this counter unnecessary.', 'Counting levels in breadth-first search.'),
    ],
    complexity: { time: 'O(m²)', space: 'O(m²)', reason: 'With m = max(|x|, |y|), the fenced quarter holds (m + 4)² squares; each is reached at most once and tries eight jumps, and the Map and rounds hold up to that many squares.' },
  },
  optimal: {
    name: 'Work backwards with memoised recursion',
    idea: 'Fold the target into the first quarter. From (a, b), the last move worth making toward the origin is one of the two jumps that shrink both coordinates: to (a − 1, b − 2) or (a − 2, b − 1), folded again. The origin needs 0 moves and the three squares with a + b = 2 need 2; every other answer is one more than the better of its two smaller cases, and a memo stops repeats.',
    watch: ['memo', 'a', 'b', 'key', 'moves'],
    listing: `function solve({ x, y }) {
  const memo = new Map();
  function best(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    if (a + b === 0) {
      return 0;
    }
    if (a + b === 2) {
      return 2;
    }
    const key = a + ',' + b;
    if (memo.has(key)) {
      return memo.get(key);
    }
    const moves = Math.min(best(a - 1, b - 2), best(a - 2, b - 1)) + 1;
    memo.set(key, moves);
    return moves;
  }
  return best(x, y);
}`,
    notes: [
      header,
      N(2, 'Creates the memo: answers already worked out, by square.', 'The two smaller cases often lead to the same squares; each should be solved once.', 'A Map from "a,b" text keys to move counts.', 'A 2D array indexed by a and b would work too, since a and b stay small and non-negative.', 'Memoising a recursive function.'),
      N(3, 'Defines best(a, b): fewest moves from the origin to (a, b).', 'The answer for a square is built from the answers for two closer squares.', 'An inner function, so it can read the memo without passing it around.', 'A bottom-up table over all squares up to the target would avoid recursion.', 'Top-down dynamic programming.'),
      N(4, 'Folds a onto the non-negative side.', 'Mirroring the board does not change the number of moves, and the two smaller cases can go below zero.', 'Math.abs drops the sign.', 'Folding only once at the start would miss the negative values the smaller cases produce.', 'Using symmetry to shrink a problem.'),
      N(5, 'Folds b onto the non-negative side.', 'The same mirror argument as for a.', 'Math.abs drops the sign.', 'Swapping so that a ≥ b is a further fold some solutions add.', 'Using symmetry to shrink a problem.'),
      N(6, 'Checks for the origin.', 'Standing on the target needs no move: the first base case.', 'a + b is 0 only when both are 0 after folding.', 'Checking a === 0 && b === 0 says the same.', 'The base case of a recursion.'),
      N(7, 'Returns 0 moves.', 'The knight is already there.', 'A fixed value of zero.', 'Nothing smaller exists, so no recursion is needed.', 'The base case of a recursion.'),
      N(9, 'Checks for (1, 1), (2, 0) and (0, 2).', 'These three squares need exactly 2 moves, and the rule below would get them wrong.', 'After folding, a + b === 2 means one of those three squares.', 'Listing the three squares one by one is clearer but longer.', 'Special base cases next to the origin.'),
      N(10, 'Returns 2 moves.', 'Each of these squares is two jumps away: (2, -1) then (-1, 2) reaches (1, 1), and (1, 2) then (1, -2) reaches (2, 0).', 'A fixed value of two.', 'A small BFS could confirm it; the value is known.', 'The base case of a recursion.'),
      N(12, 'Builds the memo key for this square.', 'The memo is looked up and filled under this key.', 'Joins a and b with a comma, e.g. "2,3".', 'a * 1000 + b as a number key works while b < 1000.', 'Turning a pair into a single map key.'),
      N(13, 'Checks whether this square was already solved.', 'Different routes of the recursion often reach the same square.', 'Map.has on the key.', 'Without the memo the work grows quickly with the target\'s distance.', 'The lookup step of memoisation.'),
      N(14, 'Returns the remembered answer.', 'It was computed once already; computing it again would give the same number.', 'Map.get on the key.', 'Recomputing is correct but repeats whole subtrees of calls.', 'Reusing a memoised result.'),
      N(16, 'Takes the better of the two backward jumps, plus one.', 'The last useful jump into (a, b) comes from (a − 1, b − 2) or (a − 2, b − 1) after folding; the target needs one more move than the cheaper of them.', 'Two recursive calls, Math.min, then + 1.', 'Trying all eight jumps backward would loop forever without a visited set.', 'The recurrence of a top-down DP.'),
      N(17, 'Stores the answer in the memo.', 'Later calls for the same square can return it at once.', 'Map.set with the key and moves.', 'Storing before the calls would leave a wrong value visible during recursion.', 'The store step of memoisation.'),
      N(18, 'Returns the answer for (a, b).', 'The caller needs it to compare with its other choice.', 'Returns the moves value just stored.', 'Returning memo.get(key) is the same value.', 'Finishing a recursive call.'),
      N(20, 'Asks for the answer at the real target.', 'best does all the work, including folding negative coordinates.', 'One call; its result is the answer.', 'Folding x and y here instead would also be fine, since best folds again.', 'Starting a top-down DP.'),
    ],
    complexity: { time: 'O(|x| × |y|)', space: 'O(|x| × |y|)', reason: 'Every square solved has coordinates no larger than the target\'s (or 2), so at most about (|x| + 1) × (|y| + 1) squares enter the memo, each solved once with two calls. The memo and the call stack take that much memory.' },
  },
  teaching: {
    statement: 'A knight stands on square (0, 0) of a chessboard that goes on forever in every direction. In one move it jumps two squares in one direction and one square at right angles to that. Return the smallest number of moves that brings it to square (x, y).',
    inputFormat: `x and y: whole numbers from -${S(LIM)} to ${S(LIM)} here, the target square's coordinates.`,
    outputFormat: 'One whole number: the fewest knight moves from (0, 0) to (x, y). Every square is reachable, so there is always an answer.',
    intuition: 'Squares are nodes and jumps are edges of equal length, so breadth-first search finds the fewest moves. The board is symmetric, so only |x| and |y| matter. Working backwards from the target, only the two jumps that bring both coordinates closer to zero are worth considering, except right next to the origin, where three squares need exactly 2 moves.',
    bruteForce: 'Breadth-first search from (0, 0) over the squares, folded to (|x|, |y|) and fenced from -1 to two past the target: up to (m + 4)² squares for m = max(|x|, |y|), each trying eight jumps. Without the fold it would cover about four times as many.',
    optimal: 'Memoised recursion: best(a, b) = 1 + min(best(|a − 1|, |b − 2|), best(|a − 2|, |b − 1|)), with 0 at the origin and 2 whenever a + b = 2. Each square up to the target is solved once: O(|x| × |y|), and in practice only a handful of squares. Bidirectional BFS and a closed-form formula are other known answers.',
    edgeCases: ['(0, 0) → 0 moves.', 'Negative coordinates give the same answer as their mirror images.', '(1, 1), (2, 0) and (0, 2) need 2 moves, (0, 1) needs 3 and (2, 2) needs 4, although all are very close.', 'Without the a + b = 2 base case the recursion gets (1, 1) wrong.'],
    mistakes: ['Folding the target into one quarter and then forbidding negative squares in a BFS: (1, 1) needs a detour below zero.', 'Using depth-first search, which finds a route but not the shortest.', 'Marking squares visited only when expanded, so the same square is queued many times.'],
    hints: ['Every move costs the same. Which search finds the fewest moves?', 'Does the answer for (-2, 3) differ from the one for (2, 3)?', 'Working backwards from (a, b), which two jumps bring both coordinates closer to zero?'],
    interview: 'Start with BFS on an implicit graph (squares as nodes), then use symmetry: fold into the first quadrant and either fence the BFS slightly below zero or switch to the memoised backward recursion with its two base cases. Mention bidirectional BFS for large targets, and that a closed form exists but is easy to get wrong near the origin.',
  },
  examples: [
    { name: 'The awkward diagonal', raw: { x: '-2', y: '2' }, why: '(2, 2) looks close but needs 4 moves; the breadth-first search explores the most squares here.' },
    { name: 'A repeated sub-square', raw: { x: '-3', y: '4' }, why: '(3, 4) needs 3 moves; the recursion reaches (0, 1) both through (2, 2) and through (1, 3), so the memo answers the second time.' },
    { name: 'Two jumps', raw: { x: '3', y: '-1' }, why: 'An L to (1, -2) then another to (3, -1): the search ends in its second round.' },
    { name: 'One square away is slow', raw: { x: '0', y: '-1' }, why: 'A neighbouring square needs 3 moves, since no single jump changes a coordinate by just 1 and nothing else.' },
    { name: 'Already there', raw: { x: '0', y: '0' }, why: 'The start is the target: 0 moves, before any search.' },
    { name: 'A single jump', raw: { x: '-1', y: '-2' }, why: 'The target is one of the eight first jumps.' },
  ],
  generate(rand) {
    const small = rand() < 0.8 ? randInt(rand, 1, 2) : LIM;
    return { x: S(randInt(rand, -small, small)), y: S(randInt(rand, -small, small)) };
  },
});
