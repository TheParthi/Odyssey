import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Kind = 'add' | 'top' | 'reset';
type Op = [Kind, number, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const INT = /^\d+$/;

const header = solveNote(
  'creates one Leaderboard, runs every operation in order and returns what each call answered (null for addScore and reset)',
  'ops (a list of [operation, first argument, second argument] triples)',
  'solve stands in for the judge: it builds the object once and calls one method per operation line.',
  'Design questions, where a class is driven by a script of calls and every answer is checked.',
);

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "add player score", "top K" or "reset player", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const players = new Set<number>();
  const out: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const kind = (t[0] ?? '').toLowerCase();
    const at = `Operation ${S(i + 1)} ("${line}")`;
    if (kind !== 'add' && kind !== 'top' && kind !== 'reset') return err('ops', `${at} must start with add, top or reset.`);
    const want = kind === 'add' ? 3 : 2;
    if (t.length !== want || !t.slice(1).every((x) => INT.test(x))) return err('ops', `${at}: ${kind === 'add' ? 'add needs a player id and a score' : `${kind} needs one whole number`}.`);
    const x = Number(t[1]);
    const y = kind === 'add' ? Number(t[2]) : 0;
    if (kind === 'add') {
      if (x < 1 || x > 9) return err('ops', `${at}: the player id must be from 1 to 9.`);
      if (y < 1 || y > 100) return err('ops', `${at}: the score must be from 1 to 100.`);
      players.add(x);
    } else if (kind === 'top') {
      if (x < 1 || x > players.size) return err('ops', `${at}: K must be from 1 to the number of players on the board (${S(players.size)} now).`);
    } else {
      if (!players.has(x)) return err('ops', `${at}: player ${S(x)} is not on the board, so it cannot be reset.`);
      players.delete(x);
    }
    out.push([kind as Kind, x, y]);
  }
  return { ok: true, input: out };
}

/** Player → score after the first `count` operations. */
function boardAfter(ops: ReadonlyArray<Op>, count: number): Map<number, number> {
  const m = new Map<number, number>();
  for (const [kind, x, y] of ops.slice(0, count)) {
    if (kind === 'add') m.set(x, (m.get(x) ?? 0) + y);
    else if (kind === 'reset') m.delete(x);
  }
  return m;
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const live = v['this.score'];
  const map = live instanceof Map ? (live as Map<number, number>) : boardAfter(input.ops, Array.isArray(v['out']) ? v['out'].length : 0);
  const values = Array.isArray(v['this.sorted']) ? (v['this.sorted'] as number[]) : Array.isArray(v['all']) ? (v['all'] as number[]) : [...map.values()].sort((p, q) => p - q);
  const marks: Record<string, number> = {};
  for (const name of ['lo', 'mid', 't']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < values.length) marks[name] = x;
  }
  const who = v['playerId'];
  return {
    kind: 'hash',
    values: [...values],
    marks,
    highlight: Object.values(marks),
    table: [...map].map(([k, s]) => ({ key: `player ${S(k)}`, value: S(s) })),
    hot: typeof who === 'number' ? `player ${S(who)}` : null,
    found: typeof who === 'number' ? map.has(who) : null,
  };
}

const driverNotes = [
  header,
  N(2, 'Creates the Leaderboard object, board.', 'Every operation is a method call on this one object.', 'new runs the constructor, which sets up empty storage.', 'Plain functions over a global map would hide the class the problem asks for.', 'The first call of any design problem: build the object.'),
  N(3, 'Starts an empty list, out, for the answer of each call.', 'The judge checks every call\'s answer in order.', 'Each pass of the loop pushes one answer.', 'Printing inside the loop would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next operation and its two arguments.', 'Operations must run in the given order.', 'Destructuring splits each [op, x, y] triple; y is unused except by add.', 'Indexing op[0], op[1], op[2] works but reads worse.', 'Replaying a script of method calls.'),
  N(5, 'Checks whether this operation is addScore.', 'Each operation maps to a different method.', 'The name is compared with add.', 'A lookup table from name to method would also dispatch it.', 'Routing a command to its handler.'),
  N(6, 'Calls addScore(player, score) and stores its answer (null).', 'addScore returns nothing, which the judge records as null.', 'The method updates the board; push saves the null.', 'Skipping the push would misalign answers with operations.', 'Running a void method in a call script.'),
  N(7, 'Takes the branch for a top(K) query.', 'The operation was not add, so it may be top.', 'The name is compared with top.', 'A separate if would test top even after an add ran.', 'The second arm of a command dispatch.'),
  N(8, 'Calls top(K) and stores the sum it returns.', 'This is the only call whose answer is a number.', 'x holds K for this operation.', 'Computing the sum here instead would bypass the class.', 'Running a query method in a call script.'),
  N(10, 'Calls reset(player) and stores its answer (null).', 'Neither add nor top, so this is reset.', 'x holds the player id.', 'Dropping the answer would shift every later one.', 'The last arm of a command dispatch.'),
  N(13, 'Returns the answers, one per operation.', 'Every call has run.', 'out holds null or a sum per operation.', 'Returning only the top answers would lose their positions.', 'The end of a replayed call script.'),
  N(15, 'Declares the Leaderboard class.', 'The problem asks for an object that remembers scores between calls.', 'The class body holds only methods; storage is set in the constructor.', 'A closure returning functions would also work in JavaScript.', 'Design questions that keep state behind methods.'),
  N(16, 'Runs when a new Leaderboard is created.', 'The board must start empty.', 'Takes no arguments.', 'Lazy creation on the first add is possible but needs extra checks.', 'Setting up an object\'s state once.'),
  N(17, 'Creates the map from player id to total score.', 'Adding to a player needs their current total in O(1).', 'A Map keyed by player id.', 'An array indexed by id works for small ids but wastes room for sparse ones.', 'Hash map for per-key totals.'),
];

const DRIVER = `function solve({ ops }) {
  const board = new Leaderboard();
  const out = [];
  for (const [op, x, y] of ops) {
    if (op === 'add') {
      out.push(board.addScore(x, y));
    } else if (op === 'top') {
      out.push(board.top(x));
    } else {
      out.push(board.reset(x));
    }
  }
  return out;
}
class Leaderboard {
  constructor() {
    this.score = new Map();`;

export const designALeaderboard = problem<In, Array<number | null>>({
  id: 'design-a-leaderboard',
  title: 'Design a Leaderboard',
  source: restCredit(403, 'Design a Leaderboard', [
    page('TakeUForward practice page: "Design a Leaderboard"', 'https://takeuforward.org/practice/dsa/design-a-leaderboard'),
    doocs(1244, 'Design A Leaderboard'),
    leetcode('design-a-leaderboard', 1244, 'Design A Leaderboard'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0403'],
  fields: [
    { name: 'ops', label: 'Operations', hint: 'One per line: "add player score", "top K" or "reset player". Players 1–9, scores 1–100, K at most the players on the board, reset only a player on the board. 1 to 8 operations.', multiline: true },
  ],
  limits: '1–8 operations; player ids 1–9; scores 1–100; top K between 1 and the number of players on the board; reset only a player on the board. (The original allows ids and K up to 10⁴ and 1000 calls; eight keeps every step readable.)',
  parse(raw): Parsed<In> {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  oracle({ ops }) {
    const total: Record<string, number> = {};
    return ops.map(([kind, x, y]) => {
      if (kind === 'add') {
        total[S(x)] = (total[S(x)] ?? 0) + y;
        return null;
      }
      if (kind === 'reset') {
        delete total[S(x)];
        return null;
      }
      const left = Object.values(total);
      let sum = 0;
      for (let r = 0; r < x; r++) {
        const big = Math.max(...left);
        sum += big;
        left.splice(left.indexOf(big), 1);
      }
      return sum;
    });
  },
  format: (o) => `[${o.map((x) => (x === null ? 'null' : S(x))).join(', ')}]`,
  pic,
  brute: {
    name: 'Map of totals, sort on every top',
    idea: 'Keep only a map from player to total score, so adding and resetting are O(1). For top(K), copy all the totals, sort them from high to low and add the first K. Simple, but every top query pays a full O(n log n) sort.',
    watch: ['op', 'x', 'y', 'out', 'playerId', 'this.score', 'all', 't', 'sum'],
    listing: `${DRIVER}
  }
  addScore(playerId, score) {
    this.score.set(playerId, (this.score.get(playerId) ?? 0) + score);
    return null;
  }
  top(K) {
    const all = [...this.score.values()].sort((p, q) => q - p);
    let sum = 0;
    for (let t = 0; t < K; t++) {
      sum += all[t];
    }
    return sum;
  }
  reset(playerId) {
    this.score.delete(playerId);
    return null;
  }
}`,
    notes: [
      ...driverNotes,
      N(19, 'Defines addScore(playerId, score).', 'Scores arrive one game at a time and pile up per player.', 'Receives the player id and the points to add.', 'Replacing the score instead of adding would break the rule.', 'An accumulate-by-key method.'),
      N(20, 'Adds score to the player\'s total; a new player starts from 0.', 'The board stores one running total per player.', 'get(...) ?? 0 handles a player not seen yet; set writes the new total.', 'A has() check then two branches does the same in more lines.', 'Incrementing a counter in a map.'),
      N(21, 'Returns null, since addScore answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answer list plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
      N(23, 'Defines top(K), the sum of the K best totals.', 'This is the query the board exists for.', 'Receives K, which never exceeds the number of players.', 'Keeping the K best only would fail when a later add changes them.', 'A query method over all stored values.'),
      N(24, 'Copies every total and sorts them from highest to lowest.', 'The best K are then simply the first K.', 'The spread copies the map values; sort with q - p orders them descending.', 'Default sort would order numbers as text (100 before 25).', 'Sort-then-take, the plainest top-K method.'),
      N(25, 'Starts the running sum at 0.', 'The answer is a sum of K values.', 'A plain number that grows by each added total.', 'reduce over a slice would do it in one line.', 'Summing a prefix.'),
      N(26, 'Steps t over the first K totals.', 'Exactly the K best are needed.', 't runs from 0 to K - 1.', 'Looping over all and stopping early adds a check.', 'Walking a prefix of a sorted list.'),
      N(27, 'Adds the t-th best total.', 'Each of the K best counts once.', 'all[t] is the t-th largest.', 'Adding all[K - 1 - t] would give the same sum in reverse.', 'Accumulating a sum.'),
      N(29, 'Returns the sum of the K best totals.', 'That is what top(K) must answer.', 'sum holds the total.', 'Returning the list of scores is a different question.', 'Answering a query.'),
      N(31, 'Defines reset(playerId).', 'A reset wipes the player\'s total.', 'Receives the id of a player that is on the board.', 'Setting the score to 0 would leave a 0 that top could count.', 'A remove-by-key method.'),
      N(32, 'Removes the player from the map.', 'A reset player no longer counts for top.', 'Map.delete drops the key.', 'Keeping a 0 total could make top count a phantom player.', 'Deleting a key from a hash map.'),
      N(33, 'Returns null, since reset answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answers plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'addScore and reset are O(1) map operations, but each top(K) copies and sorts all n totals, O(n log n). The map and the copy take O(n) memory.' },
  },
  optimal: {
    name: 'Map of totals plus an ordered list of scores',
    idea: 'Keep the map from player to total and, beside it, every total in a list kept sorted (an ordered multiset, here a sorted array with binary-search insert and remove). addScore removes the old total and inserts the new one; reset removes one; top(K) adds the last K entries without sorting anything.',
    watch: ['op', 'x', 'y', 'out', 'playerId', 'this.score', 'this.sorted', 'old', 'v', 'lo', 'hi', 'mid', 't', 'sum'],
    listing: `${DRIVER}
    this.sorted = [];
  }
  addScore(playerId, score) {
    const old = this.score.get(playerId) ?? 0;
    if (old > 0) {
      this.removeValue(old);
    }
    this.score.set(playerId, old + score);
    this.insertValue(old + score);
    return null;
  }
  top(K) {
    let sum = 0;
    for (let t = this.sorted.length - K; t < this.sorted.length; t++) {
      sum += this.sorted[t];
    }
    return sum;
  }
  reset(playerId) {
    this.removeValue(this.score.get(playerId));
    this.score.delete(playerId);
    return null;
  }
  lowerBound(v) {
    let lo = 0;
    let hi = this.sorted.length;
    let mid = 0;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      if (this.sorted[mid] < v) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    return lo;
  }
  insertValue(v) {
    this.sorted.splice(this.lowerBound(v), 0, v);
  }
  removeValue(v) {
    this.sorted.splice(this.lowerBound(v), 1);
  }
}`,
    notes: [
      ...driverNotes,
      N(18, 'Creates the ordered list of all totals, smallest first.', 'top(K) can then read the K largest straight off the end.', 'A plain array kept sorted on every change; it plays the role of an ordered multiset (a balanced tree in Java or C++).', 'A heap gives the largest fast but cannot remove an arbitrary old total cheaply.', 'An ordered set beside a hash map.'),
      N(20, 'Defines addScore(playerId, score).', 'Scores pile up per player, and the ordered list must follow every change.', 'Receives the player id and the points to add.', 'Updating only the map would leave the ordered list stale.', 'Keeping two structures in step.'),
      N(21, 'Reads the player\'s current total, 0 for a new player.', 'The old total must leave the ordered list before the new one goes in.', 'get(...) ?? 0 handles a player not on the board.', 'Two separate has/get calls do the same in more lines.', 'Read-modify-write on a map.'),
      N(22, 'Checks whether the player already had a total.', 'Scores are at least 1, so a total of 0 means the player is new.', 'Compares old with 0.', 'this.score.has(playerId) is an equal test.', 'Branching on "new key or existing key".'),
      N(23, 'Removes the old total from the ordered list.', 'The player\'s total is about to change; the stale value must go.', 'removeValue finds one copy by binary search and cuts it out.', 'Leaving it in would count the player twice in top.', 'Update = delete old + insert new in an ordered set.'),
      N(25, 'Stores the new total in the map.', 'Later adds and resets need the current total.', 'Map.set overwrites the old value.', 'Storing a list of games per player would make every lookup slower.', 'Writing back a running total.'),
      N(26, 'Inserts the new total into the ordered list.', 'top(K) must see the up-to-date total in the right place.', 'insertValue finds the slot by binary search and splices the value in.', 'Pushing then sorting would cost O(n log n) per add.', 'Ordered insert into a sorted list.'),
      N(27, 'Returns null, since addScore answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answers plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
      N(29, 'Defines top(K), the sum of the K best totals.', 'The query reads the K best totals.', 'Receives K, which never exceeds the number of players.', 'Sorting here, as the brute force does, is the cost being avoided.', 'A query over an ordered structure.'),
      N(30, 'Starts the running sum at 0.', 'The answer is the sum of K values.', 'A plain number that grows by each added total.', 'reduce over a slice also works.', 'Summing a range.'),
      N(31, 'Steps t over the last K positions of the ordered list.', 'The list is ascending, so its last K entries are the K largest totals.', 't runs from length - K up to length - 1.', 'Keeping the list descending would let t start at 0; either way works.', 'Reading the top of an ordered set.'),
      N(32, 'Adds the total at position t.', 'Each of the K best counts once.', 'this.sorted[t] is one of the K largest.', 'Popping values would destroy the board.', 'Accumulating a sum.'),
      N(34, 'Returns the sum of the K best totals.', 'That is what top(K) answers.', 'sum holds the total.', 'Returning the scores themselves answers a different question.', 'Answering a query.'),
      N(36, 'Defines reset(playerId).', 'A reset takes the player off the board.', 'Receives an id that is on the board.', 'Setting the total to 0 would leave a 0 in the ordered list.', 'Removing a key from both structures.'),
      N(37, 'Removes the player\'s total from the ordered list.', 'A reset player must not count in top any more.', 'Looks up the total in the map, then removeValue cuts one copy out.', 'Deleting from the map first would lose the value to remove.', 'Delete from an ordered set by value.'),
      N(38, 'Removes the player from the map.', 'The player is off the board; a later add starts from 0.', 'Map.delete drops the key.', 'Keeping a 0 entry would make the next add think the player exists.', 'Deleting a key from a hash map.'),
      N(39, 'Returns null, since reset answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answers plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
      N(41, 'Defines lowerBound(v): the first position whose value is not below v.', 'Both insert and remove need the place where v sits or belongs.', 'A binary search over the ordered list.', 'A linear scan would find it too, in O(n) steps.', 'The core search of any sorted-array ordered set.'),
      N(42, 'Starts the search window at the first position.', 'The answer can be anywhere from 0 to length.', 'lo is the left edge of the window.', 'Starting at -1 is another common convention.', 'Initialising a binary search.'),
      N(43, 'Ends the window just past the last position.', 'v may belong after every stored value.', 'hi = length makes the window half-open [lo, hi).', 'hi = length - 1 would miss the "after everything" slot.', 'Half-open binary search bounds.'),
      N(44, 'Declares mid, the middle of the window.', 'Declared before the loop so the panel shows it on every step.', 'Set at the top of each pass.', 'A const inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(45, 'Halves the window until it is empty.', 'When lo meets hi, lo is the answer.', 'Each pass discards half the window.', 'lo <= hi belongs to the closed-window version.', 'The loop of a lower-bound search.'),
      N(46, 'Picks the middle position.', 'Comparing in the middle discards half the window.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing the probe of a binary search.'),
      N(47, 'Checks whether the middle value is below v.', 'Then v belongs to the right of mid.', 'A strict < keeps equal values to the right, so the first copy of v is found.', 'Using <= would find the slot after the last copy instead.', 'The comparison that defines lower bound.'),
      N(48, 'Moves the left edge past mid.', 'Everything up to mid is below v.', 'lo becomes mid + 1.', 'lo = mid would loop forever on a two-element window.', 'Shrinking a binary-search window from the left.'),
      N(50, 'Moves the right edge to mid.', 'mid itself may be the answer.', 'hi becomes mid, keeping mid in the window.', 'hi = mid - 1 could skip the answer.', 'Shrinking a binary-search window from the right.'),
      N(53, 'Returns the found position.', 'lo is the first position whose value is at least v.', 'lo and hi have met.', 'Returning -1 for "absent" is unnecessary: callers only remove present values.', 'The end of a lower-bound search.'),
      N(55, 'Defines insertValue(v).', 'Every new total enters the ordered list.', 'Receives the value to insert.', 'An ordered tree would insert in O(log n) without shifting.', 'Ordered insert in a sorted array.'),
      N(56, 'Splices v in at its lower-bound position.', 'That keeps the list in ascending order.', 'splice(pos, 0, v) inserts without removing.', 'push followed by sort costs O(n log n).', 'Binary-search insert.'),
      N(58, 'Defines removeValue(v).', 'Old totals and reset totals leave the ordered list.', 'Receives a value that is in the list.', 'Removing by player would need positions stored per player.', 'Delete by value from a sorted array.'),
      N(59, 'Cuts out one copy of v at its lower-bound position.', 'Equal totals of other players must stay, so only one copy goes.', 'splice(pos, 1) removes a single element.', 'filter would remove every player with that total.', 'Removing one item from a multiset.'),
    ],
    complexity: { time: 'O(log n + K)', space: 'O(n)', reason: 'Each add or reset does an O(log n) binary search (a balanced tree also inserts in O(log n); this sorted array shifts up to n entries on splice), and top(K) reads K entries. The map and the ordered list take O(n) memory.' },
  },
  teaching: {
    statement: 'Build a Leaderboard with three calls. addScore(playerId, score) adds points to a player, putting a new player on the board with that score. top(K) returns the sum of the K highest totals on the board. reset(playerId) takes the player off the board (as if their total became 0). addScore and reset answer nothing (null).',
    inputFormat: 'ops: one call per line — "add player score", "top K" or "reset player". K never exceeds the players on the board; reset is only called for a player on the board.',
    outputFormat: 'A list with one entry per call: null for add and reset, and the sum for each top call.',
    intuition: 'The map answers "what is this player\'s total?" in O(1). What a map cannot answer is "which totals are largest?" — that needs the totals kept in order. Keep both, and change both on every update: remove the old total, insert the new one.',
    bruteForce: 'Only the map. On top(K), copy and sort every total, then add the first K: O(n log n) per query.',
    optimal: 'Map plus an ordered multiset of totals (a sorted array with binary-search insert/remove here, a TreeMap or multiset in Java/C++). Updates cost O(log n) in a tree; top(K) reads K values.',
    edgeCases: ['Two players with the same total: removing one must leave the other\'s copy in the ordered list.', 'A reset player who is added again starts from the new score, not the old total.', 'top(K) with K equal to the number of players sums every total.', 'Scores keep growing: one player can be added many times.'],
    mistakes: ['Inserting the new total without removing the old one, so a player counts twice.', 'Removing every copy of an equal total instead of one.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['Which question does a hash map answer quickly, and which one does it not?', 'When a player\'s total changes, what has to happen in a structure that keeps all totals in order?'],
    interview: 'Ask how often each call happens. If top is rare, sorting on demand is fine; if it is frequent, keep an ordered multiset beside the map (TreeMap from score to count in Java). Mention a heap of size K as an option for one top query.',
  },
  examples: [
    { name: 'A player scores twice, then is reset', raw: { ops: 'add 3 40\nadd 5 25\nadd 3 10\ntop 2\nreset 3\nadd 7 30\ntop 2' }, why: 'Player 3 reaches 50, so the first top(2) is 50 + 25 = 75. After the reset player 7 joins with 30, so top(2) is 30 + 25 = 55.' },
    { name: 'Equal totals', raw: { ops: 'add 1 20\nadd 2 20\nadd 4 35\ntop 3\ntop 1' }, why: 'Two players share 20; both copies stay in the ordered list. top(3) = 75 and top(1) = 35.' },
    { name: 'Back after a reset', raw: { ops: 'add 6 15\nreset 6\nadd 6 9\ntop 1' }, why: 'The reset removes the 15, so the returning player starts from 9 and top(1) is 9, not 24.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const on = new Set<number>();
    const lines: string[] = [];
    for (let i = 0; i < n; i++) {
      const r = rand();
      if (on.size === 0 || r < 0.5) {
        const p = randInt(rand, 1, 9);
        on.add(p);
        lines.push(`add ${S(p)} ${S(randInt(rand, 1, rand() < 0.5 ? 10 : 100))}`);
      } else if (r < 0.8) {
        lines.push(`top ${S(randInt(rand, 1, on.size))}`);
      } else {
        const p = [...on][randInt(rand, 0, on.size - 1)] ?? 1;
        on.delete(p);
        lines.push(`reset ${S(p)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
