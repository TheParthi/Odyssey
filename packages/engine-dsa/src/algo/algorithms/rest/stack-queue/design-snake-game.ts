import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Dir = 'U' | 'D' | 'L' | 'R';

interface In {
  readonly width: number;
  readonly height: number;
  readonly food: Array<[number, number]>;
  readonly moves: Dir[];
}

const MAX_SIDE = 6;
const MAX_FOOD = 5;
const MAX_MOVES = 10;
const DIRS: ReadonlyArray<Dir> = ['U', 'D', 'L', 'R'];
const STEP: Readonly<Record<Dir, readonly [number, number]>> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

const header = solveNote(
  'creates one SnakeGame on a width × height board with the food list, plays every move and returns the score after each',
  'width, height, food (cells in the order they appear) and moves (U, D, L or R)',
  'solve plays the judge: one game object, one move call per letter, results collected in order.',
  'Design and simulation questions where an object keeps a changing shape on a grid.',
);

function parseFood(raw: string | undefined, width: number, height: number): Parsed<Array<[number, number]>> {
  const items = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (items.length === 0) return err('food', 'Enter at least one food cell as "row col", separated by ; or new lines.');
  if (items.length > MAX_FOOD) return err('food', `${S(items.length)} food cells is over the limit of ${S(MAX_FOOD)}.`);
  const food: Array<[number, number]> = [];
  for (const [i, item] of items.entries()) {
    const parts = item.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Food ${S(i + 1)} ("${item}")`;
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return err('food', `${at} must be two whole numbers: row and column.`);
    const r = Number(parts[0]);
    const c = Number(parts[1]);
    if (r >= height) return err('food', `${at}: the row must be from 0 to ${S(height - 1)}.`);
    if (c >= width) return err('food', `${at}: the column must be from 0 to ${S(width - 1)}.`);
    food.push([r, c]);
  }
  return { ok: true, input: food };
}

function parseMoves(raw: string | undefined): Parsed<Dir[]> {
  const s = (raw ?? '').replace(/[\s,]+/g, '').toUpperCase();
  if (s.length === 0) return err('moves', 'Enter at least one move: U, D, L or R.');
  if (s.length > MAX_MOVES) return err('moves', `${S(s.length)} moves is over the limit of ${S(MAX_MOVES)}.`);
  if (!/^[UDLR]+$/.test(s)) return err('moves', 'Moves may only be the letters U, D, L and R.');
  return { ok: true, input: [...s] as Dir[] };
}

/** The board: snake body o, head H, the next food *, everything else a dot. */
function board(input: In, body: ReadonlyArray<readonly [number, number]>, eaten: number, cur: readonly [number, number] | null): Viz {
  const { width, height, food } = input;
  const cells = Array.from({ length: height }, () => Array.from({ length: width }, () => '.'));
  const tones = Array.from({ length: height }, () => Array.from({ length: width }, (): 'plain' | 'off' | 'on' | 'done' | 'muted' => 'plain'));
  const f = food[eaten];
  if (f !== undefined) {
    const row = cells[f[0]];
    const trow = tones[f[0]];
    if (row !== undefined && trow !== undefined) {
      row[f[1]] = '*';
      trow[f[1]] = 'off';
    }
  }
  body.forEach(([r, c], k) => {
    const row = cells[r];
    const trow = tones[r];
    if (row === undefined || trow === undefined || c < 0 || c >= width) return;
    const head = k === body.length - 1;
    row[c] = head ? 'H' : 'o';
    trow[c] = head ? 'done' : 'on';
  });
  const last = body[body.length - 1];
  const inside = cur !== null && cur[0] >= 0 && cur[0] < height && cur[1] >= 0 && cur[1] < width;
  return gridViz(cells, {
    tones,
    current: inside ? cur : last === undefined ? null : [last[0], last[1]],
    depsLabel: 'H head, o body, * next food',
  });
}

const numOf = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);
/** A field of the game: this.<name> inside a method, game.<name> (from the watched game object) in solve. */
const field = (v: Readonly<Record<string, unknown>>, name: string): unknown => {
  const own = v[`this.${name}`];
  if (own !== undefined) return own;
  const g = v['game'];
  return g !== null && typeof g === 'object' && !Array.isArray(g) ? (g as Record<string, unknown>)[name] : undefined;
};
const target = (v: Readonly<Record<string, unknown>>): readonly [number, number] | null => {
  const r = v['r'];
  const c = v['c'];
  return typeof r === 'number' && typeof c === 'number' ? [r, c] : null;
};

export const designSnakeGame = problem<In, number[]>({
  id: 'design-snake-game',
  title: 'Design Snake Game',
  source: restCredit(373, 'Design Snake Game', [
    tufPage('design-snake-game', 'Design Snake Game'),
    doocs(353, 'Design Snake Game'),
    leetcode('design-snake-game', 353, 'Design Snake Game'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0373'],
  fields: [
    { name: 'width', label: 'Width', hint: `Number of columns, 1 to ${S(MAX_SIDE)}.` },
    { name: 'height', label: 'Height', hint: `Number of rows, 1 to ${S(MAX_SIDE)}.` },
    { name: 'food', label: 'Food', hint: `1 to ${S(MAX_FOOD)} cells as "row col", separated by ; or new lines, in the order they appear.`, multiline: true },
    { name: 'moves', label: 'Moves', hint: `1 to ${S(MAX_MOVES)} letters U, D, L, R (spaces allowed).` },
  ],
  limits: `Board 1–${S(MAX_SIDE)} × 1–${S(MAX_SIDE)}; 1–${S(MAX_FOOD)} food cells inside the board; 1–${S(MAX_MOVES)} moves. (The original allows boards up to 10⁴ × 10⁴, 50 food cells and 10⁴ moves.)`,
  parse(raw) {
    const width = intValue(raw['width'], 'width', 1, MAX_SIDE);
    if (!width.ok) return width;
    const height = intValue(raw['height'], 'height', 1, MAX_SIDE);
    if (!height.ok) return height;
    const food = parseFood(raw['food'], width.input, height.input);
    if (!food.ok) return food;
    const moves = parseMoves(raw['moves']);
    if (!moves.ok) return moves;
    return { ok: true, input: { width: width.input, height: height.input, food: food.input, moves: moves.input } };
  },
  oracle({ width, height, food, moves }) {
    let snake = ['0,0'];
    let eaten = 0;
    let dead = false;
    return moves.map((d) => {
      if (dead) return -1;
      const [hr, hc] = (snake[snake.length - 1] ?? '0,0').split(',').map(Number) as [number, number];
      const r = hr + STEP[d][0];
      const c = hc + STEP[d][1];
      if (r < 0 || c < 0 || r >= height || c >= width) {
        dead = true;
        return -1;
      }
      const f = food[eaten];
      const eat = f !== undefined && f[0] === r && f[1] === c;
      const kept = eat ? snake : snake.slice(1);
      if (kept.includes(`${S(r)},${S(c)}`)) {
        dead = true;
        return -1;
      }
      snake = [...kept, `${S(r)},${S(c)}`];
      if (eat) eaten++;
      return eaten;
    });
  },
  format: (o) => o.map((x) => S(x)).join(', '),
  pic(v, input) {
    const rawBody = field(v, 'body');
    const keys = Array.isArray(rawBody) ? (rawBody as unknown[]) : [];
    const tail = numOf(field(v, 'tail'), 0);
    const body = keys
      .slice(tail)
      .filter((k): k is number => typeof k === 'number')
      .map((k) => [Math.floor(k / input.width), k % input.width] as const);
    return board(input, body, numOf(field(v, 'eaten'), 0), target(v));
  },
  brute: {
    name: 'Body as a list of cells, scanned on every move',
    idea: 'Keep the snake as a list of [row, col] cells from tail to head. Each move works out the new head, drops the tail unless food is eaten, then scans the whole body to see whether the head bites it. Correct, but the scan and the shift from the front both cost time proportional to the snake length.',
    watch: ['dir', 'hr', 'hc', 'r', 'c', 'next', 'br', 'bc', 'this.w', 'this.h', 'this.food', 'this.eaten', 'this.body', 'this.over', 'game', 'out'],
    pic(v, input) {
      const raw = field(v, 'body');
      const body = (Array.isArray(raw) ? (raw as unknown[]) : [])
        .filter((p): p is [number, number] => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number')
        .map(([r, c]) => [r, c] as const);
      return board(input, body, numOf(field(v, 'eaten'), 0), target(v));
    },
    listing: `function solve({ width, height, food, moves }) {
  const game = new SnakeGame(width, height, food);
  const out = [];
  for (const dir of moves) {
    out.push(game.move(dir));
  }
  return out;
}
class SnakeGame {
  constructor(width, height, food) {
    this.w = width;
    this.h = height;
    this.food = food;
    this.eaten = 0;
    this.body = [[0, 0]];
    this.over = false;
  }
  move(dir) {
    if (this.over) {
      return -1;
    }
    const [hr, hc] = this.body[this.body.length - 1];
    const r = hr + (dir === 'D' ? 1 : 0) - (dir === 'U' ? 1 : 0);
    const c = hc + (dir === 'R' ? 1 : 0) - (dir === 'L' ? 1 : 0);
    if (r < 0 || r >= this.h || c < 0 || c >= this.w) {
      this.over = true;
      return -1;
    }
    const next = this.food[this.eaten];
    if (next !== undefined && next[0] === r && next[1] === c) {
      this.eaten++;
    } else {
      this.body.shift();
    }
    for (const [br, bc] of this.body) {
      if (br === r && bc === c) {
        this.over = true;
        return -1;
      }
    }
    this.body.push([r, c]);
    return this.eaten;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SnakeGame object game for this board and food list.', 'Every move must act on the same snake, which remembers its body and score.', 'new runs the constructor once with the board size and food.', 'Loose variables in solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the move results.', 'The judge checks the value returned by every move.', 'Each move pushes the score or -1.', 'Keeping only the final score would hide when the game ended.', 'Collecting return values of repeated calls.'),
      N(4, 'Takes the next move direction dir.', 'Moves must be played in the order given.', 'for…of walks the move letters from first to last.', 'An index loop works too, but the index is not needed.', 'Replaying a script of commands.'),
      N(5, 'Plays the move and stores what it returns.', 'move returns the score after the move, or -1 once the game is over.', 'push appends the returned number to out.', 'Printing the board instead would leave nothing to compare.', 'One method call per command.'),
      N(7, 'Returns the result of every move.', 'All moves have been played.', 'out lines up with the move letters.', 'Stopping at the first -1 would change the expected answer length.', 'The end of a replayed command script.'),
      N(9, 'Declares the SnakeGame class.', 'The game state must live between move calls.', 'The body holds only methods; fields are set in the constructor.', 'A closure over the state would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a game is created with width, height and food.', 'The board and the food order are fixed for the whole game.', 'It stores them and places a one-cell snake at the top-left corner.', 'Passing the board to every move would repeat it needlessly.', 'Setting up a simulation\'s fixed settings and starting state.'),
      N(11, 'Saves the number of columns in this.w.', 'Every move checks the new head against the right and left edges.', 'A plain number property.', 'Reading width from the food list is impossible; it must be stored.', 'Storing board size for bounds checks.'),
      N(12, 'Saves the number of rows in this.h.', 'Every move checks the new head against the top and bottom edges.', 'A plain number property.', 'A single size field would not allow rectangular boards.', 'Storing board size for bounds checks.'),
      N(13, 'Keeps the food list in this.food.', 'Food appears one piece at a time, in this order.', 'Stores a reference; the list is only read.', 'Copying it into a queue and shifting would also work.', 'Holding a fixed script of future events.'),
      N(14, 'Starts this.eaten, the number of pieces eaten, at 0.', 'It is the score, and also the index of the food piece now on the board.', 'One counter serves both purposes.', 'A separate score and food pointer would always be equal.', 'Using a counter as a pointer into a list.'),
      N(15, 'Starts this.body with the single cell [0, 0].', 'The snake begins one cell long in the top-left corner.', 'A list of [row, col] pairs from tail (first) to head (last).', 'Storing the head first would make adding the head an unshift.', 'Representing a snake as an ordered list of cells.'),
      N(16, 'Starts this.over as false.', 'Once the snake dies, every later move must return -1.', 'A boolean checked at the start of each move.', 'Setting the body to empty would also mark it, but less clearly.', 'A game-over flag.'),
      N(18, 'Defines move(dir), called once per command.', 'This is the operation the judge calls.', 'It takes U, D, L or R and returns the score or -1.', 'Returning the whole board would answer a different question.', 'The step function of a simulation.'),
      N(19, 'Checks whether the game has already ended.', 'A dead snake cannot move again.', 'Reads the flag set when the snake hit a wall or itself.', 'Throwing an error instead would break the expected output.', 'Guarding a state machine\'s final state.'),
      N(20, 'Returns -1 for a move after the game ended.', 'The game stays over for all remaining moves.', 'Nothing about the snake changes.', 'Returning the last score would hide that the game is over.', 'Answering in a terminal state.'),
      N(22, 'Reads the head\'s row hr and column hc.', 'The new head is one step from the current head.', 'The head is the last pair in the list.', 'Keeping a separate head field would duplicate the last element.', 'Reading the front of a moving shape.'),
      N(23, 'Works out the new head row r: one down for D, one up for U.', 'Only U and D change the row.', 'Each comparison gives 1 or 0, so the expression adds or subtracts at most one.', 'A table of row and column steps per letter is tidier for many directions.', 'Turning a direction letter into a grid step.'),
      N(24, 'Works out the new head column c: one right for R, one left for L.', 'Only L and R change the column.', 'Same pattern as the row, with R and L.', 'A switch would be longer and is not allowed in these listings.', 'Turning a direction letter into a grid step.'),
      N(25, 'Checks whether the new head is off the board.', 'Leaving the board ends the game.', 'Rows must be 0 to h - 1, columns 0 to w - 1.', 'Wrapping around the edges would be a different game.', 'A grid bounds check.'),
      N(26, 'Marks the game as over after hitting a wall.', 'Later moves must also return -1.', 'Sets the flag to true.', 'Forgetting this would let a dead snake keep moving.', 'Entering a terminal state.'),
      N(27, 'Returns -1 for the move into the wall.', 'The snake died on this move.', 'Leaves before the body is changed.', 'Returning the score here would hide the crash.', 'Reporting failure of a simulation step.'),
      N(29, 'Looks up next, the food piece now on the board.', 'Only the piece at index eaten is visible; the rest appear later.', 'Indexing past the end gives undefined when all food is gone.', 'Removing eaten food from the list would also work but changes the input.', 'Peeking at the head of a queue of events.'),
      N(30, 'Checks whether the new head lands on that food.', 'Eating makes the snake grow, so the tail must stay.', 'Compares both coordinates; undefined means no food is left.', 'Comparing joined strings like "1,2" works but allocates.', 'Detecting an event at a grid cell.'),
      N(31, 'Counts the food as eaten.', 'The score goes up, and the next piece becomes the one on the board.', 'this.eaten++ moves the food pointer forward.', 'Removing the food from the list would change what later indexes mean.', 'Advancing a pointer through a queue of events.'),
      N(33, 'Drops the tail cell from the front of the list.', 'Without food the snake keeps its length: the head moves in, the tail moves out.', 'shift removes the first pair; on a JavaScript array this re-indexes the rest.', 'A head pointer into the array would make this O(1) (the optimal version).', 'Dequeuing the oldest cell of a moving shape.'),
      N(35, 'Takes each remaining body cell [br, bc].', 'The new head must not land on the snake itself.', 'for…of walks the whole body, tail first.', 'A set of occupied cells answers this in O(1) (the optimal version).', 'A linear collision scan.'),
      N(36, 'Checks whether this body cell is where the head is going.', 'Landing on the body means the snake bites itself.', 'Both coordinates must match.', 'Checking before the tail is dropped would wrongly kill a snake chasing its tail.', 'A cell equality test.'),
      N(37, 'Marks the game as over after the bite.', 'Later moves must also return -1.', 'Sets the flag to true.', 'Forgetting this would let a dead snake keep moving.', 'Entering a terminal state.'),
      N(38, 'Returns -1 for the biting move.', 'The snake died on this move.', 'Leaves without adding the new head.', 'Carrying on would leave an overlapping body.', 'Reporting failure of a simulation step.'),
      N(41, 'Adds the new head [r, c] at the end of the list.', 'The move succeeded, so the snake now occupies that cell.', 'push appends the pair; the list stays tail to head.', 'unshift with head-first order would cost O(n) per move.', 'Enqueuing the newest cell of a moving shape.'),
      N(42, 'Returns the score, the number of pieces eaten.', 'That is what each successful move reports.', 'this.eaten already counts this move\'s food, if any.', 'Returning the body length gives the same number plus one.', 'Reporting the state after a simulation step.'),
    ],
    complexity: { time: 'O(L) per move', space: 'O(L)', reason: 'Dropping the tail with shift and scanning the body for a bite both touch every cell of a snake of length L.' },
  },
  optimal: {
    name: 'Queue of cell numbers plus a set of occupied cells',
    idea: 'Number each cell r * width + c. Keep the snake as a queue of these numbers (head at the back, a tail pointer at the front) and also as a set. A move adds one number at the back and, unless food is eaten, removes one from the front; the set answers "is this cell part of the body?" in O(1). So every move costs O(1).',
    watch: ['dir', 'head', 'r', 'c', 'key', 'next', 'this.w', 'this.h', 'this.food', 'this.eaten', 'this.body', 'this.tail', 'this.cells', 'this.over', 'game', 'out'],
    listing: `function solve({ width, height, food, moves }) {
  const game = new SnakeGame(width, height, food);
  const out = [];
  for (const dir of moves) {
    out.push(game.move(dir));
  }
  return out;
}
class SnakeGame {
  constructor(width, height, food) {
    this.w = width;
    this.h = height;
    this.food = food;
    this.eaten = 0;
    this.body = [0];
    this.tail = 0;
    this.cells = new Set([0]);
    this.over = false;
  }
  move(dir) {
    if (this.over) {
      return -1;
    }
    const head = this.body[this.body.length - 1];
    const r = Math.floor(head / this.w) + (dir === 'D' ? 1 : 0) - (dir === 'U' ? 1 : 0);
    const c = (head % this.w) + (dir === 'R' ? 1 : 0) - (dir === 'L' ? 1 : 0);
    if (r < 0 || r >= this.h || c < 0 || c >= this.w) {
      this.over = true;
      return -1;
    }
    const key = r * this.w + c;
    const next = this.food[this.eaten];
    if (next !== undefined && next[0] === r && next[1] === c) {
      this.eaten++;
    } else {
      this.cells.delete(this.body[this.tail]);
      this.tail++;
    }
    if (this.cells.has(key)) {
      this.over = true;
      return -1;
    }
    this.body.push(key);
    this.cells.add(key);
    return this.eaten;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SnakeGame object game for this board and food list.', 'Every move must act on the same snake, which remembers its body and score.', 'new runs the constructor once with the board size and food.', 'Loose variables in solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the move results.', 'The judge checks the value returned by every move.', 'Each move pushes the score or -1.', 'Keeping only the final score would hide when the game ended.', 'Collecting return values of repeated calls.'),
      N(4, 'Takes the next move direction dir.', 'Moves must be played in the order given.', 'for…of walks the move letters from first to last.', 'An index loop works too, but the index is not needed.', 'Replaying a script of commands.'),
      N(5, 'Plays the move and stores what it returns.', 'move returns the score after the move, or -1 once the game is over.', 'push appends the returned number to out.', 'Printing the board instead would leave nothing to compare.', 'One method call per command.'),
      N(7, 'Returns the result of every move.', 'All moves have been played.', 'out lines up with the move letters.', 'Stopping at the first -1 would change the expected answer length.', 'The end of a replayed command script.'),
      N(9, 'Declares the SnakeGame class.', 'The game state must live between move calls.', 'The body holds only methods; fields are set in the constructor.', 'A closure over the state would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a game is created with width, height and food.', 'The board and the food order are fixed for the whole game.', 'It stores them and places a one-cell snake at cell 0, the top-left corner.', 'Passing the board to every move would repeat it needlessly.', 'Setting up a simulation\'s fixed settings and starting state.'),
      N(11, 'Saves the number of columns in this.w.', 'It bounds the columns and turns (row, col) into one cell number.', 'A plain number property.', 'Reading width from the food list is impossible; it must be stored.', 'Storing board size for bounds checks and cell numbering.'),
      N(12, 'Saves the number of rows in this.h.', 'Every move checks the new head against the top and bottom edges.', 'A plain number property.', 'A single size field would not allow rectangular boards.', 'Storing board size for bounds checks.'),
      N(13, 'Keeps the food list in this.food.', 'Food appears one piece at a time, in this order.', 'Stores a reference; the list is only read.', 'Copying it into a queue and shifting would also work.', 'Holding a fixed script of future events.'),
      N(14, 'Starts this.eaten, the number of pieces eaten, at 0.', 'It is the score, and also the index of the food piece now on the board.', 'One counter serves both purposes.', 'A separate score and food pointer would always be equal.', 'Using a counter as a pointer into a list.'),
      N(15, 'Starts this.body as the queue [0]: the snake is cell 0.', 'Cells are numbered r * width + c, so one number stands for one cell.', 'The array runs tail to head; the head is always the last entry.', 'Pairs [r, c] read more easily but cannot go into a Set by value.', 'Encoding grid cells as single integers.'),
      N(16, 'Starts this.tail, the index of the tail in this.body, at 0.', 'Moving an index forward removes the tail in O(1).', 'Entries before tail are no longer part of the snake.', 'Array shift() would re-index the whole array on every move.', 'An array used as a queue with a front pointer.'),
      N(17, 'Starts this.cells as the set {0} of occupied cells.', 'Checking whether the head bites the body must not scan the body.', 'A Set of cell numbers, kept equal to the live part of the queue.', 'A width × height boolean grid also works, at O(width × height) memory.', 'A hash set for O(1) collision checks.'),
      N(18, 'Starts this.over as false.', 'Once the snake dies, every later move must return -1.', 'A boolean checked at the start of each move.', 'Clearing the body would also mark it, but less clearly.', 'A game-over flag.'),
      N(20, 'Defines move(dir), called once per command.', 'This is the operation the judge calls.', 'It takes U, D, L or R and returns the score or -1.', 'Returning the whole board would answer a different question.', 'The step function of a simulation.'),
      N(21, 'Checks whether the game has already ended.', 'A dead snake cannot move again.', 'Reads the flag set when the snake hit a wall or itself.', 'Throwing an error instead would break the expected output.', 'Guarding a state machine\'s final state.'),
      N(22, 'Returns -1 for a move after the game ended.', 'The game stays over for all remaining moves.', 'Nothing about the snake changes.', 'Returning the last score would hide that the game is over.', 'Answering in a terminal state.'),
      N(24, 'Reads head, the cell number of the snake\'s head.', 'The new head is one step from the current one.', 'The head is the last entry of the queue.', 'Keeping a separate head field would duplicate the last entry.', 'Reading the back of a queue.'),
      N(25, 'Works out the new head row r: the head\'s row, one down for D, one up for U.', 'The row is the cell number divided by the width, rounded down.', 'Each comparison gives 1 or 0, so the row changes by at most one.', 'Storing row and column separately would skip the division.', 'Decoding a cell number and stepping on a grid.'),
      N(26, 'Works out the new head column c: the head\'s column, one right for R, one left for L.', 'The column is the remainder after dividing by the width.', 'c can become -1 or width, which the next line catches.', 'Stepping the cell number by ±1 directly would wrap across rows by mistake.', 'Decoding a cell number and stepping on a grid.'),
      N(27, 'Checks whether the new head is off the board.', 'Leaving the board ends the game.', 'Rows must be 0 to h - 1, columns 0 to w - 1.', 'Wrapping around the edges would be a different game.', 'A grid bounds check.'),
      N(28, 'Marks the game as over after hitting a wall.', 'Later moves must also return -1.', 'Sets the flag to true.', 'Forgetting this would let a dead snake keep moving.', 'Entering a terminal state.'),
      N(29, 'Returns -1 for the move into the wall.', 'The snake died on this move.', 'Leaves before the body is changed.', 'Returning the score here would hide the crash.', 'Reporting failure of a simulation step.'),
      N(31, 'Turns the new head into its cell number key.', 'The queue and the set both store cell numbers.', 'key = r * w + c is unique for every cell on the board.', 'A string like "r,c" works as a set key too but is slower to build.', 'Encoding a grid cell as one integer.'),
      N(32, 'Looks up next, the food piece now on the board.', 'Only the piece at index eaten is visible; the rest appear later.', 'Indexing past the end gives undefined when all food is gone.', 'Removing eaten food from the list would also work but changes the input.', 'Peeking at the head of a queue of events.'),
      N(33, 'Checks whether the new head lands on that food.', 'Eating makes the snake grow, so the tail must stay.', 'Compares both coordinates; undefined means no food is left.', 'Comparing cell numbers would need the food encoded the same way first.', 'Detecting an event at a grid cell.'),
      N(34, 'Counts the food as eaten.', 'The score goes up, and the next piece becomes the one on the board.', 'this.eaten++ moves the food pointer forward.', 'Removing the food from the list would change what later indexes mean.', 'Advancing a pointer through a queue of events.'),
      N(36, 'Removes the tail cell from the set of occupied cells.', 'The tail moves away this turn, so the head may enter that cell.', 'delete takes out the cell number at the tail pointer.', 'Doing this after the bite check would wrongly kill a snake chasing its tail.', 'Keeping a set in step with a queue.'),
      N(37, 'Moves the tail pointer forward by one.', 'The old tail is no longer part of the snake.', 'this.tail++ drops it from the queue in O(1).', 'shift() would do the same at O(L) cost on a JavaScript array.', 'Dequeuing with a front pointer.'),
      N(39, 'Checks whether the new head cell is already occupied by the body.', 'Landing on the body means the snake bites itself.', 'One set lookup, O(1) on average.', 'Scanning the queue would cost O(L) (the brute force).', 'An O(1) collision check with a hash set.'),
      N(40, 'Marks the game as over after the bite.', 'Later moves must also return -1.', 'Sets the flag to true.', 'Forgetting this would let a dead snake keep moving.', 'Entering a terminal state.'),
      N(41, 'Returns -1 for the biting move.', 'The snake died on this move.', 'Leaves without adding the new head.', 'Carrying on would leave an overlapping body.', 'Reporting failure of a simulation step.'),
      N(43, 'Adds the new head key at the back of the queue.', 'The move succeeded; the head is always the last entry.', 'push appends the cell number.', 'unshift with head-first order would cost O(L) per move.', 'Enqueuing the newest cell of a moving shape.'),
      N(44, 'Marks the new head cell as occupied.', 'The set must always match the cells of the snake.', 'add puts the cell number in the set.', 'Forgetting this would let the snake pass through its own head later.', 'Keeping a set in step with a queue.'),
      N(45, 'Returns the score, the number of pieces eaten.', 'That is what each successful move reports.', 'this.eaten already counts this move\'s food, if any.', 'Returning the body length gives the same number plus one.', 'Reporting the state after a simulation step.'),
    ],
    complexity: { time: 'O(1) per move', space: 'O(L + F)', reason: 'Each move does a fixed number of queue and set operations, O(1) on average; the queue and set hold the L body cells (the array also keeps passed entries here) and the food list holds F cells.' },
  },
  teaching: {
    statement: 'Design the game Snake on a board of height rows and width columns. The snake starts one cell long at the top-left cell (0, 0). Food appears one piece at a time, in the order of the food list; the next piece shows up only after the current one is eaten. Each move(dir) moves the head one cell up, down, left or right. If the head lands on the food, the snake grows by one (its tail stays) and the score goes up; otherwise the tail moves along too. The game ends when the head leaves the board or lands on the body; the tail cell it is leaving does not count. move returns the score, or -1 when the game has ended (and keeps returning -1 after that). The input is the board, the food and the moves; the output is the result of each move.',
    inputFormat: 'width and height: the board size. food: cells as "row col" in the order they appear. moves: a string of U, D, L, R.',
    outputFormat: 'The value returned by each move, in order, separated by commas: the score, or -1 once the game is over.',
    intuition: 'A moving snake is a queue: the head is added at one end and the tail leaves from the other, except when it eats. To test "does the head hit the body?" fast, keep the same cells in a hash set as well.',
    bruteForce: 'Store the body as a list of cells, drop the tail with shift and scan the whole body for a bite: O(L) per move for a snake of length L.',
    optimal: 'A queue of cell numbers (r * width + c) plus a set of occupied cells: remove the tail from both unless eating, check the set, add the head to both: O(1) per move.',
    edgeCases: ['A single piece of food: once it is eaten, no more food appears and the snake just moves.', 'The head may move into the cell the tail is leaving in the same move.', 'Reversing into the neck of a snake of length 3 or more is a bite.', 'Any move after the game ended returns -1, and a 1-wide board ends the game on the first sideways move.'],
    mistakes: ['Checking for a bite before removing the tail, which kills a snake that follows its own tail.', 'Removing the tail even when food is eaten, so the snake never grows.', 'Encoding a cell as r * height + c instead of r * width + c, which makes different cells collide.'],
    hints: ['Which end of the snake changes on every move, and which end changes only when it does not eat?', 'How can you answer "is this cell part of the snake?" without walking the whole body?'],
    interview: 'Clarify the start cell, what happens after game over and whether the tail cell is free on the move it leaves. Then give the deque plus hash set design, O(1) per move, and mention memory: a boolean grid replaces the set when the board is small, while the set is better on a huge sparse board.',
  },
  examples: [
    { name: 'Eat, grow and turn', raw: { width: '4', height: '3', food: '0 2; 1 2; 2 0', moves: 'R R D L L D' }, why: 'Two pieces are eaten in a row, so the snake grows before it turns; the last move down eats the third piece.' },
    { name: 'Into the wall', raw: { width: '2', height: '2', food: '1 1', moves: 'R R D' }, why: 'The second R leaves the board; the move after it also returns -1 because the game is over.' },
    { name: 'Chase the tail, then bite', raw: { width: '3', height: '3', food: '0 1; 0 2; 1 2', moves: 'R R D L U D' }, why: 'The U move enters the cell the tail is leaving and survives; the final D lands on the body.' },
    { name: 'One food, then just moving', raw: { width: '1', height: '3', food: '2 0', moves: 'D D U' }, why: 'The only piece of food is eaten; afterwards no food is left and a two-cell snake reverses safely into its old tail cell.' },
  ],
  generate(rand) {
    const width = randInt(rand, 1, 5);
    const height = randInt(rand, 1, 5);
    const n = randInt(rand, 1, MAX_MOVES);
    const moves: Dir[] = [];
    const path: Array<[number, number]> = [];
    let r = 0;
    let c = 0;
    for (let k = 0; k < n; k++) {
      const d = DIRS[randInt(rand, 0, DIRS.length - 1)] ?? 'R';
      moves.push(d);
      r += STEP[d][0];
      c += STEP[d][1];
      if (r >= 0 && r < height && c >= 0 && c < width) path.push([r, c]);
    }
    const count = randInt(rand, 1, MAX_FOOD);
    const food: Array<[number, number]> = [];
    for (let k = 0; k < count; k++) {
      const p = path[randInt(rand, 0, Math.max(0, path.length - 1))];
      food.push(p !== undefined && rand() < 0.7 ? p : [randInt(rand, 0, height - 1), randInt(rand, 0, width - 1)]);
    }
    return { width: S(width), height: S(height), food: food.map(([a, b]) => `${S(a)} ${S(b)}`).join('; '), moves: moves.join('') };
  },
});
