import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Op = ['set', number, number] | ['snap'] | ['get', number, number];

interface In {
  readonly length: number;
  readonly ops: Op[];
}

const MAX_LEN = 6;
const MAX_OPS = 10;
const MAX_VAL = 99;

const header = solveNote(
  'creates one SnapshotArray of the given length, replays every operation on it and returns what each snap and get call gave back',
  'length and ops, a list such as ["set", 0, 5], ["snap"] or ["get", 0, 1]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where old versions of changing data must stay readable.',
);

function parseOps(rawLen: string | undefined, raw: string | undefined): Parsed<In> {
  const len = intValue(rawLen, 'length', 1, MAX_LEN);
  if (!len.ok) return len;
  const length = len.input;
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "set 0 5", "snap" or "get 0 0".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const isInt = (s: string | undefined, lo: number, hi: number): boolean => s !== undefined && /^\d+$/.test(s) && Number(s) >= lo && Number(s) <= hi;
  const ops: Op[] = [];
  let snaps = 0;
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    if (p[0] === 'set') {
      if (p.length !== 3) return err('ops', `${at}: write set <index> <value>.`);
      if (!isInt(p[1], 0, length - 1)) return err('ops', `${at}: the index must be a whole number from 0 to ${S(length - 1)}.`);
      if (!isInt(p[2], 0, MAX_VAL)) return err('ops', `${at}: the value must be a whole number from 0 to ${S(MAX_VAL)}.`);
      ops.push(['set', Number(p[1]), Number(p[2])]);
    } else if (p[0] === 'snap') {
      if (p.length !== 1) return err('ops', `${at}: snap takes nothing after it.`);
      ops.push(['snap']);
      snaps++;
    } else if (p[0] === 'get') {
      if (p.length !== 3) return err('ops', `${at}: write get <index> <snapId>.`);
      if (!isInt(p[1], 0, length - 1)) return err('ops', `${at}: the index must be a whole number from 0 to ${S(length - 1)}.`);
      if (snaps === 0) return err('ops', `${at}: no snap has been taken yet, so there is no snapshot to read.`);
      if (!isInt(p[2], 0, snaps - 1)) return err('ops', `${at}: the snap id must be from 0 to ${S(snaps - 1)} (only ${S(snaps)} snap${snaps === 1 ? '' : 's'} so far).`);
      ops.push(['get', Number(p[1]), Number(p[2])]);
    } else {
      return err('ops', `${at}: start with set, snap or get.`);
    }
  }
  return { ok: true, input: { length, ops } };
}

const entryText = (h: unknown): string =>
  Array.isArray(h) && h.length > 0 ? h.map((e) => (Array.isArray(e) ? `snap ${S(e[0])}: ${S(e[1])}` : '?')).join(', ') : '(never set: 0)';

export const snapshotArray = problem<In, number[]>({
  id: 'snapshot-array',
  title: 'Snapshot Array',
  source: restCredit(1372, 'Snapshot Array', [
    page('TakeUForward practice page: "Snapshot array"', 'https://takeuforward.org/practice/dsa/snapshot-array'),
    doocs(1146, 'Snapshot Array'),
    leetcode('snapshot-array', 1146, 'Snapshot Array'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1372'],
  fields: [
    { name: 'length', label: 'Length', hint: `A whole number from 1 to ${S(MAX_LEN)}: how many slots the array has. Every slot starts at 0.` },
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "set <index> <value>", "snap", "get <index> <snapId>". Values 0 to ${S(MAX_VAL)}; a get may only name a snap already taken. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `Length 1–${S(MAX_LEN)}; 1–${S(MAX_OPS)} operations; values 0–${S(MAX_VAL)}. (The original allows length and call counts up to 5·10⁴ and values up to 10⁹.)`,
  parse: (raw) => parseOps(raw['length'], raw['ops']),
  oracle({ ops }) {
    const answers: number[] = [];
    let taken = 0;
    ops.forEach((op, k) => {
      if (op[0] === 'snap') {
        answers.push(taken);
        taken++;
      } else if (op[0] === 'get') {
        let snapsSeen = 0;
        let value = 0;
        for (const earlier of ops.slice(0, k)) {
          if (earlier[0] === 'snap') snapsSeen++;
          else if (earlier[0] === 'set' && earlier[1] === op[1] && snapsSeen <= op[2]) value = earlier[2];
        }
        answers.push(value);
      }
    });
    return answers;
  },
  format: (o) => (o.length === 0 ? '(no snap or get calls)' : o.map(S).join(', ')),
  pic(v, input) {
    const hist = v['this.hist'] ?? v['arr.hist'];
    const snaps = v['this.snaps'] ?? v['arr.snaps'];
    const cur = v['this.cur'] ?? v['arr.cur'];
    const index = typeof v['index'] === 'number' ? v['index'] : null;
    if (Array.isArray(hist)) {
      const table = hist.map((h, k) => [`index ${S(k)}`, entryText(h)] as const);
      return hashViz([], table, null, index === null ? null : `index ${S(index)}`);
    }
    const table: Array<readonly [string, string]> = Array.isArray(snaps) ? snaps.map((s, k) => [`snap ${S(k)}`, Array.isArray(s) ? s.join(', ') : '?'] as const) : [];
    const now: number[] = Array.isArray(cur) ? cur.filter((x): x is number => typeof x === 'number') : new Array<number>(input.length).fill(0);
    const snapId = typeof v['snapId'] === 'number' ? v['snapId'] : null;
    return hashViz(now, table, index, snapId === null ? null : `snap ${S(snapId)}`);
  },
  brute: {
    name: 'Copy the whole array on every snap',
    idea: 'Keep the live array and, on every snap, store a full copy of it. A get just reads the stored copy. Reads are instant, but each snap costs time and memory proportional to the length, even when nothing changed.',
    watch: ['arr', 'out', 'op', 'index', 'val', 'snapId', 'this.cur', 'this.snaps'],
    listing: `function solve({ length, ops }) {
  const arr = new SnapshotArray(length);
  const out = [];
  for (const op of ops) {
    if (op[0] === 'set') {
      arr.set(op[1], op[2]);
    } else if (op[0] === 'snap') {
      out.push(arr.snap());
    } else {
      out.push(arr.get(op[1], op[2]));
    }
  }
  return out;
}
class SnapshotArray {
  constructor(length) {
    this.cur = new Array(length).fill(0);
    this.snaps = [];
  }
  set(index, val) {
    this.cur[index] = val;
  }
  snap() {
    this.snaps.push(this.cur.slice());
    return this.snaps.length - 1;
  }
  get(index, snapId) {
    return this.snaps[snapId][index];
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SnapshotArray object, arr.', 'Every operation must reach the same object, which remembers all snapshots.', 'new runs the constructor once with the given length.', 'Loose arrays inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of returned values.', 'snap and get return numbers the judge checks; set returns nothing.', 'Each snap or get pushes one number.', 'Recording null for every set would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a get only sees snaps taken before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is a set.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Writes the value into the live array.', 'A set changes the current state only; older snapshots stay as they were.', 'Passes the index and the value; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op is a snap.', 'A snap freezes the current state and returns its id.', 'Reached only when the op is not a set.', 'Separate ifs for each name would repeat tests.', 'The middle arm of an if-chain dispatch.'),
      N(8, 'Takes a snapshot and saves the id it returns.', 'The judge checks the ids: 0 for the first snap, then 1, 2 and so on.', 'The returned id is pushed onto out.', 'Counting snaps in solve would duplicate the class\'s job.', 'Running a method whose result is checked.'),
      N(10, 'Reads a value from an old snapshot and saves it.', 'This answer is what the whole design is for.', 'Passes the index and the snap id; the value is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(13, 'Returns every snap id and get value, in call order.', 'All operations have been replayed.', 'out holds one number per snap or get.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(15, 'Declares the SnapshotArray class.', 'The problem asks for an object that keeps versions between calls.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure over two arrays would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(16, 'Runs when a new SnapshotArray is created.', 'The array must start with length slots and no snapshots.', 'It receives the length.', 'Creating slots lazily on first set adds a check to every call.', 'Setting up an object\'s state once.'),
      N(17, 'Creates this.cur, the live array, all zeros.', 'Every slot starts at 0 until a set changes it.', 'new Array(length).fill(0) makes length zeros.', 'A Map of changed slots would save memory for long arrays.', 'Holding the current version of the data.'),
      N(18, 'Starts this.snaps, the list of frozen copies.', 'Snapshot k will be stored at position k, so its id is its index.', 'A plain array that only grows.', 'A Map keyed by id works the same with more code.', 'Keeping every saved version.'),
      N(20, 'Defines set(index, val).', 'The judge calls it to change one slot of the live array.', 'It receives the slot and the new value.', 'Returning the old value would go beyond the interface.', 'A write method of a design class.'),
      N(21, 'Writes val into slot index of the live array.', 'Only the current state changes; saved copies are separate arrays.', 'A plain array assignment.', 'Writing into the newest snapshot instead would corrupt it.', 'Updating the live version.'),
      N(23, 'Defines the snap() method.', 'The judge calls it to freeze the current state.', 'It takes nothing and returns the new snapshot\'s id.', 'Returning the copy itself would leak internal state.', 'A versioning method of a design class.'),
      N(24, 'Stores a full copy of the live array.', 'Later sets must not reach back into this version.', 'slice() copies every slot, which costs O(length).', 'Storing only the changed slots is the idea of the optimal version.', 'Taking a full copy as a version.'),
      N(25, 'Returns the new snapshot\'s id.', 'Ids count from 0, so the newest copy sits at index length - 1.', 'this.snaps.length - 1 after the push.', 'A separate counter would hold the same number.', 'Handing back a version id.'),
      N(27, 'Defines get(index, snapId).', 'The judge calls it to read an old version of one slot.', 'It receives the slot and the snapshot id.', 'Checking the id here is not needed: the input rules guarantee it exists.', 'A query method of a design class.'),
      N(28, 'Returns the slot\'s value in that snapshot.', 'The stored copy holds exactly the values at snap time.', 'Two array lookups, O(1).', 'Reading this.cur would give today\'s value, not the old one.', 'Reading a saved version directly.'),
    ],
    complexity: { time: 'O(L) per snap, O(1) per set and get', space: 'O(L·S)', reason: 'Each snap copies all L slots; S snaps keep S full copies, even of slots that never changed.' },
  },
  optimal: {
    name: 'Per-slot change history plus binary search',
    idea: 'Instead of copying the whole array, give every slot a history of [snapId, value] pairs, one per snapshot in which it changed. A set writes into the pair of the current snap id (or appends one). A get binary-searches the slot\'s history for the last pair whose snap id is at most the asked one; with no such pair the slot was still 0.',
    watch: ['arr', 'out', 'op', 'index', 'val', 'snapId', 'h', 'lo', 'hi', 'mid', 'ans', 'this.hist', 'this.snapId'],
    listing: `function solve({ length, ops }) {
  const arr = new SnapshotArray(length);
  const out = [];
  for (const op of ops) {
    if (op[0] === 'set') {
      arr.set(op[1], op[2]);
    } else if (op[0] === 'snap') {
      out.push(arr.snap());
    } else {
      out.push(arr.get(op[1], op[2]));
    }
  }
  return out;
}
class SnapshotArray {
  constructor(length) {
    this.hist = Array.from({ length }, () => []);
    this.snapId = 0;
  }
  set(index, val) {
    const h = this.hist[index];
    if (h.length > 0 && h[h.length - 1][0] === this.snapId) {
      h[h.length - 1][1] = val;
    } else {
      h.push([this.snapId, val]);
    }
  }
  snap() {
    this.snapId++;
    return this.snapId - 1;
  }
  get(index, snapId) {
    const h = this.hist[index];
    let lo = 0;
    let hi = h.length - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (h[mid][0] <= snapId) {
        ans = h[mid][1];
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SnapshotArray object, arr.', 'Every operation must reach the same object, which keeps every slot\'s history.', 'new runs the constructor once with the given length.', 'Loose arrays inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of returned values.', 'snap and get return numbers the judge checks; set returns nothing.', 'Each snap or get pushes one number.', 'Recording null for every set would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a get only sees snaps taken before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is a set.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Records the new value for the slot.', 'A set changes the current state only; older snapshots stay as they were.', 'Passes the index and the value; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op is a snap.', 'A snap freezes the current state and returns its id.', 'Reached only when the op is not a set.', 'Separate ifs for each name would repeat tests.', 'The middle arm of an if-chain dispatch.'),
      N(8, 'Takes a snapshot and saves the id it returns.', 'The judge checks the ids: 0 for the first snap, then 1, 2 and so on.', 'The returned id is pushed onto out.', 'Counting snaps in solve would duplicate the class\'s job.', 'Running a method whose result is checked.'),
      N(10, 'Reads a value from an old snapshot and saves it.', 'This answer is what the whole design is for.', 'Passes the index and the snap id; the value is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(13, 'Returns every snap id and get value, in call order.', 'All operations have been replayed.', 'out holds one number per snap or get.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(15, 'Declares the SnapshotArray class.', 'The problem asks for an object that keeps versions between calls.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure over the histories would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(16, 'Runs when a new SnapshotArray is created.', 'The array must start with length empty histories and snap id 0.', 'It receives the length.', 'A Map from index to history would skip slots never set.', 'Setting up an object\'s state once.'),
      N(17, 'Creates this.hist, one empty history per slot.', 'An empty history means the slot has always been 0.', 'Array.from builds length separate empty arrays.', 'new Array(length).fill([]) would share ONE array among all slots, a classic bug.', 'Giving each key its own list of versions.'),
      N(18, 'Starts this.snapId, the id the next snap will get, at 0.', 'Changes made now belong to the snapshot that this id will name.', 'It grows by one on every snap.', 'Counting snaps in a list would waste memory.', 'A version counter for copy-on-write data.'),
      N(20, 'Defines set(index, val).', 'The judge calls it to change one slot.', 'It receives the slot and the new value.', 'Returning the old value would go beyond the interface.', 'A write method of a design class.'),
      N(21, 'Fetches h, the history of this slot.', 'Only this slot\'s versions are touched by the set.', 'h is the array object itself, so pushing into h changes this.hist.', 'Writing this.hist[index] everywhere would repeat the lookup.', 'Taking a handle on one list before editing it.'),
      N(22, 'Checks whether this slot already changed since the last snap.', 'Then its newest pair belongs to the current snap id and can be overwritten.', 'The newest pair is h[h.length - 1]; its first item is its snap id.', 'Always appending would keep useless pairs that no get can reach.', 'Merging repeated writes inside one version.'),
      N(23, 'Overwrites the value of the newest pair.', 'Only the last value before the snap matters for that snapshot.', 'Changes index 1 of the pair in place.', 'Popping and pushing a new pair would do the same with more work.', 'Updating the open version of a key.'),
      N(25, 'Appends a new pair [current snap id, val].', 'This is the slot\'s first change since the last snap, so it starts a new version.', 'push keeps the history sorted by snap id, since ids only grow.', 'Inserting in the middle is never needed for the same reason.', 'Opening a new version of a key.'),
      N(28, 'Defines the snap() method.', 'The judge calls it to freeze the current state.', 'It takes nothing and returns the frozen snapshot\'s id.', 'Copying any data here is unnecessary: histories already keep the old values.', 'A versioning method of a design class.'),
      N(29, 'Moves the snap counter on by one.', 'Changes from now on belong to the next snapshot, leaving this one frozen.', 'A plain increment; no slot is touched.', 'Copying the array here (the brute force) costs O(length).', 'Closing a version in O(1).'),
      N(30, 'Returns the id of the snapshot just taken.', 'The counter was already moved on, so the taken id is one less.', 'this.snapId - 1.', 'Saving the id in a variable before the increment reads the same.', 'Handing back a version id.'),
      N(32, 'Defines get(index, snapId).', 'The judge calls it to read an old version of one slot.', 'It receives the slot and the snapshot id.', 'Checking the id here is not needed: the input rules guarantee it exists.', 'A query method of a design class.'),
      N(33, 'Fetches h, the history of this slot.', 'Only this slot\'s pairs can hold the answer.', 'An O(1) array lookup.', 'A Map from index to history would also work.', 'Taking a handle on one list before searching it.'),
      N(34, 'Puts lo on the first pair of the history.', 'lo and hi bound the pairs still in question.', 'lo starts at index 0.', 'A linear scan from the end would be O(k) for k pairs.', 'Opening a binary search window.'),
      N(35, 'Puts hi on the last pair of the history.', 'The whole history starts in the window.', 'Index h.length - 1, which is -1 for an empty history.', 'A half-open window [lo, hi) is the other common style.', 'Opening a binary search window.'),
      N(36, 'Starts ans at 0, the value of a slot never set before that snap.', 'If no pair has a snap id at most snapId, the slot was still at its starting 0.', 'Overwritten whenever a pair qualifies.', 'Storing an initial pair [0, 0] in every history would remove this default.', 'A default for "no earlier version".'),
      N(37, 'Keeps searching while the window holds pairs.', 'The answer is the last pair whose snap id is at most snapId.', 'Each pass halves the window, so it runs O(log k) times.', 'Scanning all pairs works but costs O(k).', 'The loop of a "last position that fits" search.'),
      N(38, 'Takes mid, the middle pair of the window.', 'Comparing the middle pair rules out half of the window.', '>> 1 halves the sum and rounds down.', 'Math.floor((lo + hi) / 2) is the same here.', 'Choosing the probe of a binary search.'),
      N(39, 'Checks whether the middle pair was set at or before the asked snap.', 'Such a pair is a candidate, and a later one might be too.', 'h[mid][0] is the pair\'s snap id.', 'Using < would miss changes made in the asked snapshot itself.', 'The test of an upper-bound binary search.'),
      N(40, 'Records the middle pair\'s value as the best answer so far.', 'It is valid for the asked snap; only a later valid pair can replace it.', 'h[mid][1] is the value.', 'Remembering mid and reading the value at the end is the same.', 'Keeping the latest candidate in a binary search.'),
      N(41, 'Moves lo past mid.', 'A later valid pair, if any, lies to the right.', 'lo becomes mid + 1, just past the probe.', 'lo = mid could loop forever.', 'Narrowing the window to the right.'),
      N(43, 'Moves hi before mid.', 'The middle pair is newer than the asked snap, and so is every pair after it.', 'hi becomes mid - 1, just before the probe.', 'hi = mid could loop forever with this window style.', 'Narrowing the window to the left.'),
      N(46, 'Returns the value the slot held at that snapshot.', 'The search ended with the latest pair that was set no later than snapId.', 'ans is still 0 if the slot had not been set yet.', 'Returning undefined for "never set" would break the rule that slots start at 0.', 'The end of an upper-bound binary search.'),
    ],
    complexity: { time: 'O(1) per set and snap, O(log S) per get', space: 'O(L + calls)', reason: 'set and snap touch at most one pair or one counter; get binary-searches a history of at most S pairs. Memory holds one pair per set call plus one empty history per slot.' },
  },
  teaching: {
    statement: 'Design a SnapshotArray of a fixed length whose slots all start at 0. set(index, val) changes one slot. snap() freezes the whole array as it is now and returns an id: 0 for the first snap, then 1, 2 and so on. get(index, snapId) returns what that slot held when snapshot snapId was taken, whatever changed since. Here the input is a length and a script of operations; the output lists, in order, what every snap and get returned.',
    inputFormat: 'length: the number of slots. ops: lines such as "set 0 5", "snap", "get 0 0".',
    outputFormat: 'The numbers returned by snap and get, in call order, separated by commas; "(no snap or get calls)" if there are none.',
    intuition: 'Copying the whole array on each snap wastes work on slots that did not change. Record only changes: each slot keeps a short list of (snap id, value) pairs. Because snap ids only grow, the list is already sorted, so "what was the value at snap s?" is a binary search for the last pair with id ≤ s.',
    bruteForce: 'Store a full copy of the array at every snap: O(L) per snap and O(L·S) memory, but O(1) per get.',
    optimal: 'Per-slot histories of (snap id, value): O(1) set and snap, O(log S) get, memory proportional to the number of set calls.',
    edgeCases: ['A slot never set before the asked snapshot reads 0.', 'Several sets to one slot between two snaps: only the last counts for that snapshot.', 'A set after the last snap belongs to no snapshot yet, so no get can see it.', 'Length 1, the smallest array.', 'Value 0 is a real value, not "unset"; in the original, values near 10⁹ still fit in a 32-bit int.'],
    mistakes: ['Returning the new snap counter instead of the id of the snapshot just taken (off by one).', 'Filling the histories with one shared array (fill([]) instead of Array.from).', 'Searching for the first pair with id ≥ snapId instead of the last with id ≤ snapId.'],
    hints: ['Which slots actually differ between two snapshots? Do the others need copying?', 'Snap ids only grow. What does that say about the order of a slot\'s pairs?'],
    interview: 'Start from the copy-everything version and its cost, then move to per-slot histories. Explain why the history is sorted for free and write the "last id ≤ target" binary search carefully, including the never-set case.',
  },
  examples: [
    {
      name: 'Changes between snaps',
      raw: { length: '3', ops: 'set 1 7\nsnap\nset 1 4\nset 1 9\nset 2 3\nsnap\nget 1 0\nget 1 1\nget 2 0\nget 0 1' },
      why: 'Slot 1 changes twice before the second snap (only 9 counts); slot 2 was unset at snap 0; slot 0 was never set.',
    },
    { name: 'Set after the last snap', raw: { length: '1', ops: 'snap\nset 0 6\nget 0 0' }, why: 'Length 1; the set comes after the only snap, so get still reads 0.' },
    { name: 'Only snaps', raw: { length: '2', ops: 'snap\nsnap\nsnap' }, why: 'The ids are 0, 1, 2; nothing else is returned.' },
    { name: 'Value 0 written on purpose', raw: { length: '2', ops: 'set 0 5\nsnap\nset 0 0\nsnap\nget 0 0\nget 0 1' }, why: 'Writing 0 is a real change and must be found by the search.' },
  ],
  generate(rand) {
    const length = randInt(rand, 1, rand() < 0.3 ? 2 : MAX_LEN);
    const n = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    let snaps = 0;
    for (let k = 0; k < n; k++) {
      const r = rand();
      if (r < 0.4) lines.push(`set ${S(randInt(rand, 0, length - 1))} ${S(randInt(rand, 0, rand() < 0.8 ? 9 : MAX_VAL))}`);
      else if (r < 0.65 || snaps === 0) {
        lines.push('snap');
        snaps++;
      } else lines.push(`get ${S(randInt(rand, 0, length - 1))} ${S(randInt(rand, 0, snaps - 1))}`);
    }
    return { length: S(length), ops: lines.join('\n') };
  },
});
