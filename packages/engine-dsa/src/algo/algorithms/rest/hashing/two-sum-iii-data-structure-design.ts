import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = ['add' | 'find', number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const LIM_ADD = 20;
const LIM_FIND = 40;

const header = solveNote(
  'creates one TwoSum store, replays every add and find call in order and returns the answers of the find calls',
  'ops, a list of ["add" or "find", number] pairs',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where numbers arrive one at a time and questions about them arrive in between.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one call, such as "add 3" or "find 7", one per line (or separated by ;).');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Call ${S(i + 1)} ("${line}")`;
    if (parts.length !== 2) return err('ops', `${at} needs exactly a name (add or find) and a number.`);
    const [name, value] = parts as [string, string];
    const op = name.toLowerCase();
    if (op !== 'add' && op !== 'find') return err('ops', `${at}: the call must be "add" or "find".`);
    if (!/^-?\d+$/.test(value)) return err('ops', `${at}: "${value}" is not a whole number.`);
    const x = Number(value);
    const lim = op === 'add' ? LIM_ADD : LIM_FIND;
    if (Math.abs(x) > lim) return err('ops', `${at}: ${op} takes a number from -${S(lim)} to ${S(lim)}.`);
    ops.push([op, x]);
  }
  return { ok: true, input: { ops } };
}

/** The numbers added so far (the store's memory) beside the count table. */
function countPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const count = v['this.count'] instanceof Map ? (v['this.count'] as Map<number, number>) : new Map<number, number>();
  const added = input.ops.filter(([op]) => op === 'add').map(([, x]) => x);
  const y = v['y'];
  const hot = typeof y === 'number' ? S(y) : typeof v['number'] === 'number' ? S(v['number']) : null;
  return hashViz(added, count, null, hot, typeof y === 'number' ? count.has(y) : null);
}

/** Notes for the shared driver (lines 1–11), which replays the calls. */
function driverNotes(store: string): LineNote[] {
  return [
    header,
    N(2, 'Creates the TwoSum object, sums.', `Every call must reach the same object, which keeps ${store}.`, 'new runs the constructor once, before any call.', 'A loose array in solve would hide the class the problem asks for.', 'The first step of every design problem: build the object.'),
    N(3, 'Starts the empty list out for the find answers.', 'The judge compares one true/false per find call; add returns nothing.', 'Only the else branch below pushes into it.', 'Recording a placeholder for add calls would only add noise.', 'Collecting the answers of a replayed call sequence.'),
    N(4, 'Takes the next call: its name op and its number x.', 'Calls must run in the order given; a find only sees numbers added before it.', 'Array destructuring splits each ["add" | "find", number] pair.', 'Reading op[0] and op[1] works too but reads worse.', 'Replaying a script of method calls.'),
    N(5, 'Checks whether this call is an add.', 'The two kinds of call go to two different methods.', 'A plain string comparison on the call name.', 'A lookup table of method names would be overkill for two calls.', 'Dispatching a call by its name.'),
    N(6, 'Stores the number x in the object.', 'Later find calls must be able to use it.', 'add returns nothing, so there is no answer to keep.', 'Nothing is checked here; the work is left to find (or done here, in other designs).', 'Feeding a value into a data stream.'),
    N(8, 'Asks whether two stored numbers add up to x and keeps the answer.', 'This is the question the judge grades.', 'find returns true or false, which push appends to out.', 'Printing it at once would leave nothing to compare at the end.', 'Running one query against the current state.'),
    N(11, 'Returns the answers of all find calls, in order.', 'Every call has been replayed.', 'out holds one boolean per find call; it is empty if there was none.', 'Returning the object itself would not show the answers.', 'The end of a replayed sequence of calls.'),
  ];
}

const DRIVER = `function solve({ ops }) {
  const sums = new TwoSum();
  const out = [];
  for (const [op, x] of ops) {
    if (op === 'add') {
      sums.add(x);
    } else {
      out.push(sums.find(x));
    }
  }
  return out;
}`;

export const twoSumIiiDataStructureDesign = problem<In, boolean[]>({
  id: 'two-sum-iii-data-structure-design',
  title: 'Two Sum III – Data Structure Design',
  source: restCredit(450, 'Two Sum III – Data Structure Design', [
    tufPage('two-sum-iii-data-structure-design', 'Two Sum III – Data Structure Design'),
    doocs(170, 'Two Sum III - Data structure design'),
    leetcode('two-sum-iii-data-structure-design', 170, 'Two Sum III - Data structure design'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0450'],
  fields: [
    {
      name: 'ops',
      label: 'Calls',
      hint: `One call per line (or separated by ;): "add n" or "find v". add takes -${S(LIM_ADD)} to ${S(LIM_ADD)}, find takes -${S(LIM_FIND)} to ${S(LIM_FIND)}. 1 to ${S(MAX_OPS)} calls.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} calls; add takes −${S(LIM_ADD)}…${S(LIM_ADD)}, find takes −${S(LIM_FIND)}…${S(LIM_FIND)}. (The original allows 10⁴ calls, added numbers in −10⁵…10⁵ and any 32-bit target.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const seen: number[] = [];
    const pairSums = new Set<number>();
    const answers: boolean[] = [];
    for (const [op, x] of ops) {
      if (op === 'add') {
        for (const s of seen) pairSums.add(s + x);
        seen.push(x);
      } else {
        answers.push(pairSums.has(x));
      }
    }
    return answers;
  },
  format: (o) => (o.length === 0 ? '(no find calls)' : o.map((b) => (b ? 'true' : 'false')).join(', ')),
  pic: countPic,
  brute: {
    name: 'Keep a plain list and try every pair on find',
    idea: 'add appends the number to a list in O(1). find tries every pair of stored numbers and reports whether any pair adds up to the target. Simple and correct, but each find costs O(n²) for n stored numbers.',
    watch: ['op', 'x', 'out', 'number', 'this.nums', 'value', 'i', 'j'],
    pic(v, input) {
      const nums = Array.isArray(v['this.nums']) ? (v['this.nums'] as number[]) : input.ops.filter(([op]) => op === 'add').map(([, x]) => x);
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < nums.length) marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < nums.length) marks['j'] = v['j'];
      return arrayViz(nums, { marks, highlight: Object.values(marks) });
    },
    listing: `${DRIVER}
class TwoSum {
  constructor() {
    this.nums = [];
  }
  add(number) {
    this.nums.push(number);
  }
  find(value) {
    for (let i = 0; i < this.nums.length; i++) {
      for (let j = i + 1; j < this.nums.length; j++) {
        if (this.nums[i] + this.nums[j] === value) {
          return true;
        }
      }
    }
    return false;
  }
}`,
    notes: [
      ...driverNotes('every number added so far in a list'),
      N(13, 'Declares the TwoSum class.', 'The problem asks for an object that remembers numbers between calls.', 'The class body holds only methods; the list is set in the constructor.', 'A closure over an array would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new TwoSum is created.', 'The store must start with no numbers in it.', 'It takes no arguments and sets up the empty list.', 'Creating the list lazily on the first add only adds a check.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.nums as an empty list.', 'Every added number is kept here, duplicates included.', 'A plain array; order of arrival is kept but does not matter.', 'A count map instead would make find faster (the optimal version).', 'Keeping a full record of a data stream.'),
      N(17, 'Defines add(number).', 'This is how numbers enter the store.', 'It receives one number and returns nothing.', 'Doing work here (such as recording pair sums) would move cost from find to add.', 'The write side of a read/write design.'),
      N(18, 'Appends the number to the list.', 'find must be able to pair it with every other number later.', 'push adds it at the end in O(1).', 'Keeping the list sorted would allow a two-pointer find, at O(n) per add.', 'Recording an arriving value as cheaply as possible.'),
      N(20, 'Defines find(value).', 'This is the question: can two stored numbers make value?', 'It receives the target and returns a boolean.', 'Caching answers per value would go stale after the next add.', 'The read side of a read/write design.'),
      N(21, 'Picks the first number of a pair, at index i.', 'Any stored number may be part of the pair.', 'i runs over every index of the list.', 'Sorting first would let a two-pointer scan skip pairs.', 'The outer loop of an all-pairs search.'),
      N(22, 'Picks the second number, at an index j after i.', 'The two numbers must be two different entries; starting after i also avoids testing a pair twice.', 'j runs from i + 1 to the end.', 'Starting j at 0 would pair an entry with itself and give wrong "true" answers.', 'Enumerating unordered pairs.'),
      N(23, 'Checks whether this pair adds up to value.', 'One matching pair is enough to answer true.', 'Adds the two entries and compares with the target.', 'Comparing value - nums[i] with nums[j] is the same test written differently.', 'Testing a candidate pair.'),
      N(24, 'Answers true: a pair was found.', 'A pair adding up to value exists.', 'Returns at once; no other pair needs checking.', 'Counting all pairs would answer a different question.', 'Early exit from a search once a witness is found.'),
      N(28, 'Answers false: no pair was found.', 'Every pair was tried and none matched.', 'Also the answer when fewer than two numbers are stored.', 'Throwing an error for an empty store would be unhelpful.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(1) add, O(n²) find', space: 'O(n)', reason: 'add is one push; find may try all n(n - 1)/2 pairs of the n stored numbers. The list keeps every number.' },
  },
  optimal: {
    name: 'Count each number; find looks up each partner',
    idea: 'Keep a hash map from number to how many times it was added. find walks the distinct numbers x and asks whether value - x is stored; when the partner is x itself, x must have been added at least twice.',
    watch: ['op', 'x', 'out', 'number', 'this.count', 'value', 'c', 'y'],
    listing: `${DRIVER}
class TwoSum {
  constructor() {
    this.count = new Map();
  }
  add(number) {
    this.count.set(number, (this.count.get(number) ?? 0) + 1);
  }
  find(value) {
    for (const [x, c] of this.count) {
      const y = value - x;
      if (y !== x && this.count.has(y)) {
        return true;
      }
      if (y === x && c >= 2) {
        return true;
      }
    }
    return false;
  }
}`,
    notes: [
      ...driverNotes('how many times each number was added'),
      N(13, 'Declares the TwoSum class.', 'The problem asks for an object that remembers numbers between calls.', 'The class body holds only methods; the map is set in the constructor.', 'A closure over a Map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new TwoSum is created.', 'The store must start with no numbers in it.', 'It takes no arguments and sets up the empty map.', 'Creating the map lazily on the first add only adds a check.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.count as an empty map from number to how often it was added.', 'find needs to know which numbers exist and whether a number exists twice.', 'A Map keyed by the number, holding a count.', 'A Set would lose duplicates, so x + x could never be answered.', 'Frequency counting in a hash map.'),
      N(17, 'Defines add(number).', 'This is how numbers enter the store.', 'It receives one number and returns nothing.', 'Pre-computing every pair sum here would make find O(1) but add O(n).', 'The write side of a read/write design.'),
      N(18, 'Adds one to the count of this number.', 'Duplicates matter: two 3s make 6, one 3 does not.', 'get returns the old count (?? 0 for a new number); set stores it plus one.', 'Storing a list of positions would work but uses more memory for nothing.', 'Incrementing a counter in a frequency map.'),
      N(20, 'Defines find(value).', 'This is the question: can two stored numbers make value?', 'It receives the target and returns a boolean.', 'Caching answers per value would go stale after the next add.', 'The read side of a read/write design.'),
      N(21, 'Takes the next distinct stored number x and its count c.', 'Each distinct number is tried once as the first half of the pair.', 'Iterating a Map gives [key, value] pairs in insertion order.', 'Walking every added number (duplicates too) would repeat work.', 'Iterating the keys of a frequency map.'),
      N(22, 'Computes y, the partner x would need.', 'x + y = value, so y is fixed once x is chosen.', 'A single subtraction.', 'Searching for y by scanning would cost O(n) per x.', 'The complement trick of every two-sum variant.'),
      N(23, 'Checks for a partner that is a different number and is stored.', 'Two different stored numbers adding up to value answer the question.', 'Map.has is an O(1) average lookup.', 'Testing y > x as well would visit each pair only once, but is not needed for a yes/no.', 'Looking up a complement in a hash map.'),
      N(24, 'Answers true: a pair was found.', 'x and its different partner y are both stored.', 'Returns at once; no other number needs trying.', 'Continuing to look would only waste time.', 'Early exit from a search once a witness is found.'),
      N(26, 'Checks the case where x would pair with itself.', 'x + x = value only counts if x was added at least twice.', 'c is the count of x from the map.', 'Forgetting this test answers true for find(6) after a single add(3).', 'Handling duplicates in a complement search.'),
      N(27, 'Answers true: x pairs with its copy.', 'x was added twice or more, so two copies make value.', 'Returns at once.', 'Requiring c >= 1 here would pair an entry with itself.', 'Early exit once a witness is found.'),
      N(30, 'Answers false: no pair was found.', 'No distinct number found a partner.', 'Also the answer when the store is empty.', 'Throwing an error for an empty store would be unhelpful.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(1) add, O(n) find', space: 'O(n)', reason: 'add is one map update; find does one O(1) lookup for each of the at most n distinct numbers. The map holds one entry per distinct number.' },
  },
  teaching: {
    statement: 'Build a TwoSum store. add(number) puts a number into the store (the same number may be added many times). find(value) answers true if two different entries in the store add up to value, and false otherwise. Here the input is a list of calls and the output lists the answers of the find calls in order.',
    inputFormat: 'ops: one call per line, "add n" or "find v", replayed in order on one store.',
    outputFormat: 'The answers of the find calls, true or false each, separated by commas.',
    intuition: 'For a stored x, the only partner that works is value - x. A count map answers "is value - x stored?" in O(1), and the count tells whether x can pair with a second copy of itself.',
    bruteForce: 'Keep every number in a list and try all pairs on each find: O(1) add, O(n²) find.',
    optimal: 'Keep a number → count map and look up each complement on find: O(1) add, O(n) find, O(n) memory. (The other trade-off stores every pair sum on add: O(n) add, O(1) find, O(n²) memory.)',
    edgeCases: ['find on an empty store, or with only one number stored, is false.', 'find(6) after one add(3) is false; after two add(3) calls it is true.', 'Negative numbers and zero work the same way: add(-2), add(0) makes find(-2) true.', 'A run with no find call returns no answers.'],
    mistakes: ['Using a Set, which forgets that a number was added twice.', 'Letting x pair with itself when it was added only once.', 'Storing every pair sum on add when adds are frequent, which makes memory grow as n².'],
    hints: ['If x is one half of the pair, what must the other half be?', 'When the other half is x itself, what extra fact do you need about x?'],
    interview: 'Ask which operation is called more often: the count map suits many adds, the pair-sum set suits many finds. Mention the x + x duplicate case before being asked.',
  },
  examples: [
    { name: 'One find yes, one find no', raw: { ops: 'add 1\nadd 3\nadd 5\nfind 4\nfind 7' }, why: '1 + 3 = 4, but no two of 1, 3, 5 make 7 (the sums are 4, 6 and 8).' },
    { name: 'A number paired with its own copy', raw: { ops: 'add 3\nfind 6\nadd 3\nfind 6' }, why: 'One 3 cannot make 6; after a second add(3) it can.' },
    { name: 'Negative numbers and zero', raw: { ops: 'add -2\nadd 0\nfind -2\nfind 0' }, why: '-2 + 0 = -2 works; 0 would need two zeros or a 2 and a -2.' },
    { name: 'Find on an empty store', raw: { ops: 'find 5' }, why: 'The smallest run: nothing stored, so no pair exists.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    const added: number[] = [];
    const small = rand() < 0.5;
    for (let k = 0; k < n; k++) {
      if (rand() < 0.55) {
        const x = small ? randInt(rand, -3, 3) : randInt(rand, -LIM_ADD, LIM_ADD);
        added.push(x);
        lines.push(`add ${S(x)}`);
      } else {
        const a = added[randInt(rand, 0, Math.max(0, added.length - 1))] ?? 0;
        const b = added[randInt(rand, 0, Math.max(0, added.length - 1))] ?? 0;
        const v = rand() < 0.6 ? a + b : randInt(rand, -LIM_FIND, LIM_FIND);
        lines.push(`find ${S(v)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
