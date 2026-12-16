import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Op = [string, number];
type Answer = boolean | number;

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const LIM = 50;

const header = solveNote(
  'replays the calls on one RandomizedSet and returns the answer of every call',
  'ops (each call as [name, x]; x is the value, or the random draw for a "random" call)',
  'The class is what is being designed; solve is only a small driver that replays the calls in order.',
  'Testing a data-structure design: replay a script of calls and compare the answers.',
);

/** Driver lines 2–13, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty RandomizedSet that every call will use.', 'Values inserted by early calls must still be there for later calls.', 'new runs the constructor, which takes no arguments.', 'Making a new object per call would forget every earlier insert.', 'Setting up the object under test before replaying a script.'),
  N(3, 'Starts an empty list for the answers.', 'Every call answers something: true/false for insert and remove, a value for random.', 'An empty array; one answer is pushed per call.', 'Printing each answer instead would make the run hard to compare.', 'Collecting the outputs of a scripted run.'),
  N(4, 'Takes the calls one at a time, in the given order.', 'Each call must see exactly the inserts and removes made before it.', 'for...of with destructuring into name and x.', 'An index loop over ops reads the same calls in the same order.', 'Replaying a list of operations.'),
  N(5, 'Checks whether this call is an insert.', 'Three kinds of call go to three different methods.', 'Compares the call name with the text "insert".', 'A lookup table of methods scales better, but three names do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Inserts x and records whether it was new.', 'insert answers true when x was added and false when it was already there.', 'The returned boolean goes straight into out.', 'Ignoring the answer would hide a wrong duplicate check.', 'Recording the answer of an update call.'),
  N(7, 'Otherwise checks whether this call is a remove.', 'remove also answers true or false.', 'Compares the call name with the text "remove".', 'Testing random first would read the same; the order of tests is free.', 'The second branch of a three-way dispatch.'),
  N(8, 'Removes x and records whether it was there.', 'remove answers true when x was in the set and false otherwise.', 'The returned boolean goes straight into out.', 'Throwing on a missing value would break the expected false.', 'Recording the answer of a delete call.'),
  N(10, 'Picks a value with the given draw and records it.', 'The output shows which value the random pick returned.', 'x is the draw from 0 to 99, standing in for Math.random() × 100.', 'Calling Math.random() here would give a different answer on every run.', 'Making a random choice repeatable for testing.'),
  N(13, 'Returns the answers of all calls, in order.', 'The caller compares this list with the expected answers.', 'out holds one answer per call.', 'Returning only the last answer would hide mistakes in earlier calls.', 'The end of a scripted run.'),
];

function fromList(v: Readonly<Record<string, unknown>>): number[] {
  const list = v['this.list'] !== undefined ? v['this.list'] : v['rs.list'];
  return Array.isArray(list) ? list.filter((x): x is number => typeof x === 'number') : [];
}

function marksOf(v: Readonly<Record<string, unknown>>, n: number): Record<string, number> {
  const marks: Record<string, number> = {};
  if (typeof v['at'] === 'number' && v['at'] >= 0 && v['at'] < n) marks['at'] = v['at'];
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n) marks['i'] = v['i'];
  return marks;
}

function listPic(v: Readonly<Record<string, unknown>>): Viz {
  const list = fromList(v);
  const marks = marksOf(v, list.length);
  return arrayViz(list, { marks, highlight: Object.values(marks) });
}

function mapPic(v: Readonly<Record<string, unknown>>): Viz {
  const list = fromList(v);
  const where = v['this.where'] instanceof Map ? v['this.where'] : v['rs.where'] instanceof Map ? v['rs.where'] : new Map<number, number>();
  const rows: Array<readonly [string, string]> = [...(where as Map<unknown, unknown>)].map(([k, at]) => [`value ${S(k)}`, `index ${S(at)}`] as const);
  const marks = marksOf(v, list.length);
  const first = Object.values(marks)[0];
  const hot = typeof v['val'] === 'number' ? `value ${S(v['val'])}` : null;
  return hashViz(list, rows, first === undefined ? null : first, hot, hot === null ? null : rows.some(([k]) => k === hot));
}

export const insertDeleteGetrandomO1 = problem<In, Answer[]>({
  id: 'insert-delete-getrandom-o1',
  title: 'Insert Delete GetRandom O(1)',
  source: xCredit('x022', 'Insert Delete GetRandom O(1)', [
    page('TakeUForward article: "Insert Delete GetRandom O(1)"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/insert-delete-getrandom-o1'),
    doocs(380, 'Insert Delete GetRandom O(1)'),
    leetcode('insert-delete-getrandom-o1', 380, 'Insert Delete GetRandom O(1)'),
  ]),
  family: 'hashing',
  catalogueIds: ['x022'],
  fields: [
    { name: 'ops', label: 'Calls', hint: `One call per line: "insert v", "remove v" or "random d", where d (0–99) is the random draw in percent. 1 to ${S(MAX_OPS)} calls; values from -${S(LIM)} to ${S(LIM)}.`, multiline: true },
  ],
  limits: `1–${S(MAX_OPS)} calls; values from -${S(LIM)} to ${S(LIM)}; a random call only when the set is not empty, with a draw d from 0 to 99. (The original allows any 32-bit value and up to 2·10^5 calls, and getRandom takes no argument.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "insert v", "remove v" or "random d", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const members = new Set<number>();
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      const where = `Line ${S(i + 1)}`;
      const m = /^(insert|remove|random)\s+(-?\d+)$/.exec(line);
      if (m === null) return err('ops', `${where} ("${line}") should be "insert v", "remove v" or "random d", with a whole number.`);
      const name = m[1] ?? 'random';
      const x = Number(m[2]);
      if (name === 'random') {
        if (x < 0 || x > 99) return err('ops', `${where}: the draw ${S(x)} must be from 0 to 99.`);
        if (members.size === 0) return err('ops', `${where}: the set is empty here, and random may only be called when it holds at least one value.`);
      } else {
        if (x < -LIM || x > LIM) return err('ops', `${where}: value ${S(x)} is outside -${S(LIM)} to ${S(LIM)}.`);
        if (name === 'insert') members.add(x);
        else members.delete(x);
      }
      ops.push([name, x]);
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const inside = new Set<number>();
    let order: number[] = [];
    const replies: Answer[] = [];
    for (const [name, x] of ops) {
      if (name === 'insert') {
        replies.push(!inside.has(x));
        if (!inside.has(x)) order = [...order, x];
        inside.add(x);
      } else if (name === 'remove') {
        replies.push(inside.has(x));
        if (inside.has(x)) {
          const tail = order[order.length - 1] ?? x;
          order = order.slice(0, -1).map((v): number => (v === x ? tail : v));
        }
        inside.delete(x);
      } else {
        replies.push(order[Math.floor((x * order.length) / 100)] ?? 0);
      }
    }
    return replies;
  },
  format: (o) => `[${o.map((x) => S(x)).join(', ')}]`,
  pic: mapPic,
  brute: {
    name: 'Array only, searched with indexOf',
    idea: 'Keep the values in one array so a random index can be picked in O(1). Without any index of positions, insert and remove must find a value by scanning the array with indexOf, which is O(n). remove still avoids shifting: it moves the last value into the hole and pops the end.',
    watch: ['out', 'name', 'x', 'rs.list', 'this.list', 'at', 'last', 'i'],
    pic: listPic,
    listing: `function solve({ ops }) {
  const rs = new RandomizedSet();
  const out = [];
  for (const [name, x] of ops) {
    if (name === 'insert') {
      out.push(rs.insert(x));
    } else if (name === 'remove') {
      out.push(rs.remove(x));
    } else {
      out.push(rs.getRandom(x));
    }
  }
  return out;
}
class RandomizedSet {
  constructor() {
    this.list = [];
  }
  insert(val) {
    const at = this.list.indexOf(val);
    if (at !== -1) return false;
    this.list.push(val);
    return true;
  }
  remove(val) {
    const at = this.list.indexOf(val);
    if (at === -1) return false;
    const last = this.list.pop();
    if (at < this.list.length) {
      this.list[at] = last;
    }
    return true;
  }
  getRandom(draw) {
    const i = Math.floor(draw * this.list.length / 100);
    return this.list[i];
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the RandomizedSet class, here backed by one array.', 'The problem asks for an object with insert, remove and getRandom.', 'A JavaScript class whose only field is set in the constructor.', 'A built-in Set alone cannot pick a random member in O(1).', 'Designing a set that supports random picks.'),
      N(16, 'Runs once, when the set is created.', 'A new set holds no values.', 'Takes no arguments, matching the interface in the statement.', 'Passing starting values would be a different interface.', 'Initialising a data structure.'),
      N(17, 'Starts the array of stored values, empty.', 'Values in an array can be picked by a random index in O(1).', 'An empty array; positions 0 to length - 1 are the members.', 'A linked list would make the random pick O(n).', 'Keeping members in an indexable array.'),
      N(19, 'Runs for insert(val).', 'It must add val only if it is not already a member, and say which happened.', 'Receives the value; returns true or false.', 'Always adding would allow duplicates and skew the random pick.', 'An insert-if-absent operation.'),
      N(20, 'Finds where val sits in the array, or -1.', 'A value already present must not be added again.', 'indexOf scans from the front: O(n) for n members.', 'A map from value to index answers in O(1); that is the optimal idea.', 'A linear membership search.'),
      N(21, 'Returns false at once if val is already stored.', 'Duplicates are refused and insert reports it.', 'at is a real index exactly when the scan found val.', 'Checking includes() first and indexOf() later would scan twice.', 'Rejecting a duplicate insert.'),
      N(22, 'Appends val at the end of the array.', 'The end is the one place to add without shifting anything.', 'Array push is O(1): nothing moves.', 'Inserting at the front would shift every member.', 'Adding to the end of an array.'),
      N(23, 'Returns true: val was added.', 'insert reports a successful add with true.', 'Reached only when the duplicate check did not return.', 'Returning the new size would not match the required answer.', 'Reporting success of an update.'),
      N(25, 'Runs for remove(val).', 'It must remove val if present and say whether it was.', 'Receives the value; returns true or false.', 'Ignoring missing values silently would lose the required false.', 'A remove-if-present operation.'),
      N(26, 'Finds where val sits in the array, or -1.', 'The hole left by val must be filled, so its index is needed.', 'indexOf scans from the front: O(n).', 'A map from value to index answers in O(1).', 'Searching for an item to delete.'),
      N(27, 'Returns false at once if val is not stored.', 'There is nothing to remove, and remove reports it.', 'at is -1 exactly when the scan found nothing.', 'Letting the code below run would pop a wrong value.', 'Rejecting a delete of a missing item.'),
      N(28, 'Takes the last value off the end of the array.', 'Removing from the end costs O(1); the value moves into val\'s hole next.', 'pop shortens the array by one and returns the old last value.', 'splice(at, 1) would shift every later value left: O(n).', 'The swap-with-last delete trick.'),
      N(29, 'Checks whether val was somewhere before the end.', 'If val was the last value, pop already removed it and there is no hole.', 'After pop, at < length means a hole is still inside the array.', 'Writing anyway would put the popped value back past the end.', 'Handling the "removed the last item" case.'),
      N(30, 'Moves the popped last value into val\'s old slot.', 'This overwrites val and keeps the array gap-free.', 'One assignment instead of shifting values.', 'Swapping two slots and then popping is the same move written differently.', 'Filling a hole with the last item.'),
      N(32, 'Returns true: val was removed.', 'remove reports a successful delete with true.', 'Reached after the hole is filled or when val was last.', 'Returning the removed value would not match the required answer.', 'Reporting success of a delete.'),
      N(34, 'Runs for getRandom, given the draw.', 'Each member must be equally likely to come back.', 'draw (0–99) stands in for Math.random() × 100 so runs repeat.', 'The real method takes no argument and calls Math.random() itself.', 'Picking uniformly from an array.'),
      N(35, 'Turns the draw into an index from 0 to length - 1.', 'Every index gets the same share of the possible draws.', 'floor(draw × length / 100), the same as floor(random × length).', 'draw % length also gives an index but favours small ones for some sizes.', 'Scaling a random number to an index range.'),
      N(36, 'Returns the member stored at that index.', 'A random index into a gap-free array is a uniform random member.', 'Array indexing is O(1).', 'Copying the set to an array first would cost O(n) per pick.', 'Reading the randomly chosen member.'),
    ],
    complexity: { time: 'O(n) per insert/remove, O(1) per getRandom', space: 'O(n)', reason: 'insert and remove scan the n stored values with indexOf; getRandom only computes an index; the array holds each member once.' },
  },
  optimal: {
    name: 'Array plus a value-to-index map',
    idea: 'Keep the values in an array for O(1) random picks, and a map from each value to its index for O(1) lookups. insert appends and records the index. remove looks the index up, moves the last value into that slot, fixes the moved value\'s index in the map, then pops the end. Every call is O(1) on average.',
    watch: ['out', 'name', 'x', 'rs.list', 'rs.where', 'this.list', 'this.where', 'at', 'last', 'i'],
    listing: `function solve({ ops }) {
  const rs = new RandomizedSet();
  const out = [];
  for (const [name, x] of ops) {
    if (name === 'insert') {
      out.push(rs.insert(x));
    } else if (name === 'remove') {
      out.push(rs.remove(x));
    } else {
      out.push(rs.getRandom(x));
    }
  }
  return out;
}
class RandomizedSet {
  constructor() {
    this.list = [];
    this.where = new Map();
  }
  insert(val) {
    if (this.where.has(val)) return false;
    this.where.set(val, this.list.length);
    this.list.push(val);
    return true;
  }
  remove(val) {
    if (!this.where.has(val)) return false;
    const at = this.where.get(val);
    const last = this.list[this.list.length - 1];
    this.list[at] = last;
    this.where.set(last, at);
    this.list.pop();
    this.where.delete(val);
    return true;
  }
  getRandom(draw) {
    const i = Math.floor(draw * this.list.length / 100);
    return this.list[i];
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the RandomizedSet class: an array plus a map.', 'The problem asks for insert, remove and getRandom, all in O(1).', 'A JavaScript class; its two fields are set in the constructor.', 'A Set alone cannot pick a random member in O(1); an array alone cannot find one in O(1).', 'Combining two structures so each covers the other\'s weakness.'),
      N(16, 'Runs once, when the set is created.', 'Both structures must exist before the first call.', 'Takes no arguments, matching the interface in the statement.', 'Passing starting values would be a different interface.', 'Initialising a data structure.'),
      N(17, 'Starts the array of members, empty.', 'A random index into this array gives a uniform random member.', 'Positions 0 to length - 1 always hold the members, with no gaps.', 'A linked list would make the random pick O(n).', 'Keeping members in an indexable array.'),
      N(18, 'Starts the map from each member to its index in the array, empty.', 'remove must find a value\'s slot without scanning.', 'Map: value → index; it is updated whenever a value moves.', 'A plain object would turn number keys into strings.', 'Indexing positions by value.'),
      N(20, 'Runs for insert(val).', 'It must add val only if absent, and say which happened.', 'Receives the value; returns true or false.', 'Always adding would allow duplicates and skew the random pick.', 'An insert-if-absent operation.'),
      N(21, 'Returns false at once if val is already a member.', 'Duplicates are refused and insert reports it.', 'Map.has answers in O(1) on average.', 'Scanning the array with indexOf would be O(n).', 'Rejecting a duplicate insert.'),
      N(22, 'Records that val will live at the current end of the array.', 'The map must always know where each member is.', 'list.length before the push is the index the push will use.', 'Setting it after the push would need length - 1 instead.', 'Recording a position before writing.'),
      N(23, 'Appends val at the end of the array.', 'The end is the one place to add without shifting anything.', 'Array push is O(1): nothing moves.', 'Inserting anywhere else would shift members and break the map.', 'Adding to the end of an array.'),
      N(24, 'Returns true: val was added.', 'insert reports a successful add with true.', 'Reached only when val was not already a member.', 'Returning the new size would not match the required answer.', 'Reporting success of an update.'),
      N(26, 'Runs for remove(val).', 'It must remove val if present and say whether it was.', 'Receives the value; returns true or false.', 'Ignoring missing values silently would lose the required false.', 'A remove-if-present operation.'),
      N(27, 'Returns false at once if val is not a member.', 'There is nothing to remove, and remove reports it.', 'Map.has answers in O(1) on average.', 'Letting the code below run would corrupt the array.', 'Rejecting a delete of a missing item.'),
      N(28, 'Looks up the index at where val sits.', 'That slot is the hole to fill.', 'Map.get in O(1); no scan of the array.', 'indexOf would find it too, but in O(n).', 'Finding a position by value in O(1).'),
      N(29, 'Reads the value at the end of the array.', 'It will move into val\'s slot so the array stays gap-free.', 'The index length - 1 is the last slot.', 'Shifting every later value left instead costs O(n).', 'The swap-with-last delete trick.'),
      N(30, 'Writes the last value into val\'s slot.', 'This overwrites val; the last slot becomes a duplicate to pop.', 'One assignment, O(1).', 'Swapping the two slots is the same move with one more write.', 'Filling a hole with the last item.'),
      N(31, 'Updates the moved value\'s index in the map to at.', 'Its position changed, and later removes must find it there.', 'Map.set overwrites the old index.', 'Forgetting this leaves the map pointing at a slot that will be popped.', 'Keeping an index map in sync after a move.'),
      N(32, 'Pops the now-duplicate last slot off the array.', 'The array shrinks by one and has no gaps.', 'Array pop is O(1): nothing moves.', 'splice at the hole would shift values and break the map.', 'Shrinking an array from the end.'),
      N(33, 'Deletes val from the map.', 'val is no longer a member.', 'Done last, so it also works when val itself was the last value (line 31 just re-set it).', 'Deleting before line 31 would let line 31 put val back when val was last.', 'Ordering updates so an edge case needs no extra branch.'),
      N(34, 'Returns true: val was removed.', 'remove reports a successful delete with true.', 'Reached after the array and map are both updated.', 'Returning the removed value would not match the required answer.', 'Reporting success of a delete.'),
      N(36, 'Runs for getRandom, given the draw.', 'Each member must be equally likely to come back.', 'draw (0–99) stands in for Math.random() × 100 so runs repeat.', 'The real method takes no argument and calls Math.random() itself.', 'Picking uniformly from an array.'),
      N(37, 'Turns the draw into an index from 0 to length - 1.', 'Every index gets the same share of the possible draws.', 'floor(draw × length / 100), the same as floor(random × length).', 'draw % length also gives an index but favours small ones for some sizes.', 'Scaling a random number to an index range.'),
      N(38, 'Returns the member stored at that index.', 'A random index into a gap-free array is a uniform random member.', 'Array indexing is O(1).', 'Copying the map\'s keys to an array first would cost O(n) per pick.', 'Reading the randomly chosen member.'),
    ],
    complexity: { time: 'O(1) per call on average', space: 'O(n)', reason: 'Every call does a constant number of map and array-end operations; nothing is scanned or shifted. The array and the map each hold one entry per member.' },
  },
  teaching: {
    statement: 'Design a class RandomizedSet that stores distinct whole numbers and supports three calls, each in O(1) average time: insert(val) adds val if it is not already stored and returns true, or returns false if it was there; remove(val) deletes val and returns true if it was stored, or returns false; getRandom() returns one of the stored values, every stored value being equally likely. getRandom is only called when at least one value is stored. To make runs repeatable here, each random call carries a draw d from 0 to 99 that plays the part of the random number: the value returned is the one at index floor(d × size / 100) of the array the set keeps, using the usual swap-the-last-value-into-the-hole removal.',
    inputFormat: 'ops: one call per line: "insert v", "remove v" or "random d" (d from 0 to 99).',
    outputFormat: 'One answer per call, in order: true/false for insert and remove, the picked value for random.',
    intuition: 'A random pick in O(1) needs an array: pick a random index. Fast insert and delete by value need a hash map. Use both. The only hard part is deleting from the middle of the array without shifting: move the last value into the hole, fix its index in the map, and pop the end.',
    bruteForce: 'An array alone, searched with indexOf: getRandom is O(1) but insert and remove scan, O(n) each.',
    optimal: 'An array of values plus a map value → index; remove swaps the last value into the hole: every call O(1) on average.',
    edgeCases: ['Removing the value that is already last in the array (the swap is with itself).', 'Inserting a value that is already stored returns false and changes nothing.', 'Removing a value that is not stored returns false.', 'Negative values, and values near the 32-bit limits in the original (JavaScript numbers hold them exactly).'],
    mistakes: ['Deleting with splice, which shifts later values and leaves the map with stale indices.', 'Forgetting to update the moved value\'s index in the map.', 'Deleting val from the map before updating the moved value, which puts val back when val was the last value.'],
    hints: ['Which structure gives a uniformly random element in O(1)?', 'How can you find a value\'s position in that structure without scanning?', 'Deleting from the middle of an array is slow. Is there a cheap way if order does not matter?'],
    interview: 'State the two needs (random index, O(1) lookup) and why one structure cannot meet both. Walk through remove with the swap-with-last trick and the map fix-up, including the case where the removed value is last. A common follow-up is allowing duplicates (Insert Delete GetRandom with duplicates): the map then stores a set of indices per value.',
  },
  examples: [
    { name: 'Duplicates, a middle remove and picks', raw: { ops: 'insert 4\ninsert -3\ninsert 4\ninsert 9\nrandom 50\nremove 4\nrandom 99\nremove 4\nrandom 0' }, why: 'The second insert of 4 is refused; removing 4 moves 9 into slot 0, so the array is [9, -3] and the picks land on -3 and 9.' },
    { name: 'Remove the last value', raw: { ops: 'insert 7\nremove 7\nremove 7\ninsert -50\nrandom 0' }, why: '7 is the only (and last) value, so the swap is with itself; removing it again is refused.' },
    { name: 'Last of several', raw: { ops: 'insert 1\ninsert 2\nremove 2\nrandom 99' }, why: '2 sits at the end, so nothing moves; only 1 is left to pick.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, MAX_OPS);
    const pool = rand() < 0.6 ? 6 : LIM;
    const inside = new Set<number>();
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const roll = rand();
      if (inside.size > 0 && roll < 0.3) {
        lines.push(`random ${S(randInt(rand, 0, 99))}`);
      } else if (roll < 0.65) {
        const v = randInt(rand, -pool, pool);
        inside.add(v);
        lines.push(`insert ${S(v)}`);
      } else {
        const known = [...inside];
        const v = known.length > 0 && rand() < 0.7 ? (known[randInt(rand, 0, known.length - 1)] ?? 0) : randInt(rand, -pool, pool);
        inside.delete(v);
        lines.push(`remove ${S(v)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
