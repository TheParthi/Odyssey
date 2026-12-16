import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Op = [string, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_KEY = 40;
const BUCKETS = 5;

const header = solveNote(
  'replays the calls on one MyHashSet and returns the answer of every contains call',
  'ops (each call as [name, key])',
  'The class is what is being designed; solve is only a small driver that replays the calls in order.',
  'Testing a data-structure design: replay a script of calls and compare the answers.',
);

/** Driver lines 2–13, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty set that every call will use.', 'Keys added by early calls must still be there for later contains calls.', 'new runs the constructor, which takes no arguments.', 'Making a new set per call would forget every earlier add.', 'Setting up the object under test before replaying a script.'),
  N(3, 'Starts an empty list for the answers of contains calls.', 'Only contains answers something; add and remove return nothing.', 'An empty array; one true/false is pushed per contains call.', 'Printing each answer instead would make the run hard to compare.', 'Collecting the outputs of a scripted run.'),
  N(4, 'Takes the calls one at a time, in the given order.', 'Each contains must see exactly the adds and removes made before it.', 'for...of with destructuring into name and key.', 'An index loop over ops reads the same calls in the same order.', 'Replaying a list of operations.'),
  N(5, 'Checks whether this call is an add.', 'Three kinds of call go to three different methods.', 'Compares the call name with the text "add".', 'A lookup table of methods scales better, but three names do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Puts key into the set (no effect if it is already there).', 'Later contains(key) calls must answer true.', 'Calls add; it returns nothing, so nothing is recorded.', 'Recording a placeholder here would mix silent calls into the answers.', 'Applying a state-changing call.'),
  N(7, 'Otherwise checks whether this call is a remove.', 'remove changes the set but answers nothing.', 'Compares the call name with the text "remove".', 'Testing contains first would read the same; the order of tests is free.', 'The second branch of a three-way dispatch.'),
  N(8, 'Takes key out of the set, if it is there.', 'After this, contains(key) must answer false until key is added again.', 'Calls remove; it returns nothing.', 'Keeping a "deleted" mark instead would also work but never frees space.', 'Applying a deleting call.'),
  N(10, 'Asks whether key is in the set and records true or false.', 'The output is the list of these answers in order.', 'parse allows only three names, so this branch is contains.', 'Recording 1/0 instead of true/false is the same information.', 'Recording the answer of a query call.'),
  N(13, 'Returns the answers of all contains calls, in order.', 'The caller compares this list with the expected answers.', 'out holds one true/false per contains call; it may be empty.', 'Returning only the last answer would hide mistakes in earlier calls.', 'The end of a scripted run.'),
];

const answers = (v: Readonly<Record<string, unknown>>): number[] => (Array.isArray(v['out']) ? (v['out'] as unknown[]).map((x): number => (x === true ? 1 : 0)) : []);

function listPic(v: Readonly<Record<string, unknown>>): Viz {
  const keys = v['this.keys'] !== undefined ? v['this.keys'] : v['set.keys'];
  const rows: Array<readonly [string, string]> = Array.isArray(keys) ? keys.map((k, i) => [`slot ${S(i)}`, S(k)] as const) : [];
  const key = typeof v['key'] === 'number' ? S(v['key']) : null;
  const at = key === null ? -1 : rows.findIndex(([, x]) => x === key);
  return hashViz(answers(v), rows, null, at === -1 ? null : `slot ${S(at)}`, key === null ? null : at !== -1);
}

function bucketPic(v: Readonly<Record<string, unknown>>): Viz {
  const buckets = v['this.buckets'] !== undefined ? v['this.buckets'] : v['set.buckets'];
  const rows: Array<readonly [string, string]> = Array.isArray(buckets)
    ? buckets.map((b, i) => [`bucket ${S(i)}`, Array.isArray(b) && b.length > 0 ? b.map((x) => S(x)).join(', ') : 'empty'] as const)
    : [];
  const hot = typeof v['key'] === 'number' && rows.length > 0 ? `bucket ${S(v['key'] % rows.length)}` : null;
  return hashViz(answers(v), rows, null, hot, null);
}

export const designHashset = problem<In, boolean[]>({
  id: 'design-hashset',
  title: 'Design HashSet',
  source: xCredit('x021', 'Design HashSet', [
    page('TakeUForward article: "Design HashSet"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-hashset'),
    doocs(705, 'Design HashSet'),
    leetcode('design-hashset', 705, 'Design HashSet'),
  ]),
  family: 'hashing',
  catalogueIds: ['x021'],
  fields: [
    { name: 'ops', label: 'Calls', hint: `One call per line: "add key", "remove key" or "contains key". 1 to ${S(MAX_OPS)} calls; keys 0–${S(MAX_KEY)}.`, multiline: true },
  ],
  limits: `1–${S(MAX_OPS)} calls; keys from 0 to ${S(MAX_KEY)}. The bucket version uses ${S(BUCKETS)} buckets so collisions are easy to see. (The original allows keys up to 10^6 and up to 10^4 calls.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "add key", "remove key" or "contains key", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      const m = /^(add|remove|contains)\s+(\d+)$/.exec(line);
      if (m === null) return err('ops', `Line ${S(i + 1)} ("${line}") should be "add key", "remove key" or "contains key", with a whole number key.`);
      const key = Number(m[2]);
      if (key > MAX_KEY) return err('ops', `Line ${S(i + 1)}: key ${S(key)} is over the limit of ${S(MAX_KEY)}.`);
      ops.push([m[1] ?? 'contains', key]);
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const present: boolean[] = new Array<boolean>(MAX_KEY + 1).fill(false);
    const said: boolean[] = [];
    for (const [name, key] of ops) {
      if (name === 'add') present[key] = true;
      else if (name === 'remove') present[key] = false;
      else said.push(present[key] === true);
    }
    return said;
  },
  format: (o) => `[${o.map((x) => (x ? 'true' : 'false')).join(', ')}]`,
  pic: bucketPic,
  brute: {
    name: 'One list of keys',
    idea: 'Keep every key in one plain list. contains walks the whole list; add first asks contains so the same key is never stored twice; remove finds the key\'s position with indexOf and cuts it out. Correct, but every call can walk all n stored keys, so each is O(n).',
    watch: ['out', 'name', 'key', 'set.keys', 'this.keys', 'has', 'i', 'k'],
    pic: listPic,
    listing: `function solve({ ops }) {
  const set = new MyHashSet();
  const out = [];
  for (const [name, key] of ops) {
    if (name === 'add') {
      set.add(key);
    } else if (name === 'remove') {
      set.remove(key);
    } else {
      out.push(set.contains(key));
    }
  }
  return out;
}
class MyHashSet {
  constructor() {
    this.keys = [];
  }
  add(key) {
    const has = this.contains(key);
    if (!has) {
      this.keys.push(key);
    }
  }
  remove(key) {
    const i = this.keys.indexOf(key);
    if (i !== -1) {
      this.keys.splice(i, 1);
    }
  }
  contains(key) {
    for (const k of this.keys) {
      if (k === key) return true;
    }
    return false;
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the MyHashSet class, here as one list of keys.', 'The problem asks for an object with add, remove and contains.', 'A JavaScript class whose only field is set in the constructor.', 'Using the built-in Set would skip the very thing being designed.', 'Designing a set by hand.'),
      N(16, 'Runs once, when the set is created.', 'A new set holds no keys, so it starts with nothing stored.', 'Takes no arguments, matching the interface in the statement.', 'Pre-filling a flag per possible key is the direct-address idea.', 'Initialising a data structure.'),
      N(17, 'Starts the list of stored keys, empty.', 'Every key in the set lives in this one list.', 'An empty array; each key is stored once.', 'Keeping the list sorted would allow binary search but slower inserts.', 'The simplest possible set store.'),
      N(19, 'Runs for add(key).', 'The key must be in the set afterwards, but only once.', 'Receives only the key.', 'Pushing without a check would store duplicates, and remove would leave one behind.', 'An insert operation on a set.'),
      N(20, 'Asks the set itself whether key is already stored.', 'A set never holds the same key twice.', 'Reuses contains, which scans the list; the answer is kept in has.', 'Calling contains inside the if would run it twice in this trace.', 'Checking for a duplicate before inserting.'),
      N(21, 'Adds only when the key was not already there.', 'A repeated add must leave the set unchanged.', '!has is true exactly when the scan found nothing.', 'Removing first and then adding always is correct but does extra work.', 'Guarding an insert against duplicates.'),
      N(22, 'Appends the new key to the end of the list.', 'The key was missing, so it now joins the set.', 'Array push adds one item.', 'Inserting at the front costs a shift of every key.', 'Adding to a list.'),
      N(25, 'Runs for remove(key).', 'After it, contains(key) must answer false.', 'Receives only the key.', 'Overwriting the slot with -1 keeps garbage in the list.', 'A delete operation on a set.'),
      N(26, 'Finds the position of key in the list, or -1.', 'Cutting it out needs its index.', 'indexOf scans from the front and stops at the first match.', 'A hand-written loop would do the same scan.', 'Searching for an item to delete.'),
      N(27, 'Removes only if the key was found.', 'Removing a key that is not stored must do nothing.', 'i is -1 when indexOf found no match.', 'splice(-1, 1) would delete the last key by mistake, so the check matters.', 'Guarding a delete against a missing item.'),
      N(28, 'Cuts the key out of the list at position i.', 'The key leaves the set.', 'splice(i, 1) removes one item and closes the gap.', 'Swapping with the last key and popping avoids the shift.', 'Deleting from the middle of an array.'),
      N(31, 'Runs for contains(key).', 'The caller wants to know whether key is in the set.', 'Receives only the key and returns true or false.', 'Returning the index instead would leak how keys are stored.', 'A membership query.'),
      N(32, 'Walks every stored key.', 'The key could be anywhere in the list.', 'for...of over this.keys, one key k per pass.', 'A bucket array would let this look at only a few keys.', 'A linear membership scan.'),
      N(33, 'Returns true as soon as a stored key equals key.', 'One match is enough to answer.', 'k === key compares two whole numbers.', 'Counting matches would waste work after the first one.', 'Returning on the first match of a search.'),
      N(35, 'Returns false because no stored key matched.', 'The loop looked at every key without a match.', 'Reached only when the for loop finishes normally.', 'Returning undefined would read as false but is not a real boolean.', 'The not-found result of a search.'),
    ],
    complexity: { time: 'O(n) per call', space: 'O(n)', reason: 'add, remove and contains each scan the single list of n stored keys; memory holds each stored key once.' },
  },
  optimal: {
    name: 'Buckets with chaining',
    idea: 'Send every key to one of a fixed number of buckets with key % size, so a key always goes to the same bucket. Each bucket is a short list. add, remove and contains jump to the key\'s bucket in O(1) and search only that short list, so each call is O(1) on average when the buckets are many enough.',
    watch: ['out', 'name', 'key', 'set.buckets', 'this.size', 'this.buckets', 'bucket', 'i'],
    listing: `function solve({ ops }) {
  const set = new MyHashSet();
  const out = [];
  for (const [name, key] of ops) {
    if (name === 'add') {
      set.add(key);
    } else if (name === 'remove') {
      set.remove(key);
    } else {
      out.push(set.contains(key));
    }
  }
  return out;
}
class MyHashSet {
  constructor() {
    this.size = 5;
    this.buckets = Array.from({ length: this.size }, () => []);
  }
  add(key) {
    const bucket = this.buckets[key % this.size];
    if (!bucket.includes(key)) {
      bucket.push(key);
    }
  }
  remove(key) {
    const bucket = this.buckets[key % this.size];
    const i = bucket.indexOf(key);
    if (i !== -1) {
      bucket.splice(i, 1);
    }
  }
  contains(key) {
    const bucket = this.buckets[key % this.size];
    return bucket.includes(key);
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the MyHashSet class, here as an array of buckets.', 'The problem asks for an object with add, remove and contains.', 'A JavaScript class; its two fields are set in the constructor.', 'Using the built-in Set would skip the very thing being designed.', 'Designing a hash set by hand.'),
      N(16, 'Runs once, when the set is created.', 'The buckets must exist before the first add.', 'Takes no arguments, matching the interface in the statement.', 'Creating buckets lazily on first use saves memory but adds checks.', 'Initialising a hash table.'),
      N(17, 'Sets the number of buckets to 5.', 'The hash key % size needs a fixed bucket count.', 'Five buckets make keys like 0, 5 and 10 share a bucket, so collisions show.', 'A real table would use about 10^4 buckets, or grow as keys arrive.', 'Choosing a table size for a hash function.'),
      N(18, 'Creates 5 separate empty buckets.', 'Each bucket holds the keys that land on it.', 'Array.from builds a new [] for each slot, so no two buckets are shared.', 'new Array(5).fill([]) would share one list between all buckets.', 'Allocating the slots of a chained hash table.'),
      N(20, 'Runs for add(key).', 'The key must be in the set afterwards, but only once.', 'Receives only the key.', 'Pushing without a check would store duplicates in the bucket.', 'An insert operation on a hash set.'),
      N(21, 'Picks the bucket for this key with key % size.', 'The same key always gives the same bucket, so contains will look in the right place.', 'The remainder is between 0 and size - 1, a valid bucket index.', 'Multiplying by a large odd number first spreads patterned keys better.', 'Hashing a key to a slot.'),
      N(22, 'Adds only if this bucket does not already hold the key.', 'A repeated add must leave the set unchanged.', 'includes scans just this short bucket.', 'Using a Set per bucket would hide the chaining being taught.', 'Guarding an insert against duplicates.'),
      N(23, 'Appends the key to its bucket.', 'The key was missing, so it now joins the set.', 'push adds to this bucket only.', 'Inserting at the front of the chain is the same cost.', 'Adding to a collision chain.'),
      N(26, 'Runs for remove(key).', 'After it, contains(key) must answer false.', 'Receives only the key.', 'Marking keys deleted instead keeps them in the chain forever.', 'Deleting from a hash set.'),
      N(27, 'Picks the bucket for this key with key % size.', 'Only this bucket can hold the key.', 'The same formula as add, so both agree on the bucket.', 'Scanning every bucket would throw away the point of hashing.', 'Hashing a key to a slot.'),
      N(28, 'Finds the key\'s position inside its bucket, or -1.', 'Cutting it out needs its index.', 'indexOf scans only this short bucket.', 'filter would build a new bucket list, costing more memory.', 'Searching a chain for an item to delete.'),
      N(29, 'Removes only if the key was found.', 'Removing a key that is not stored must do nothing.', 'i is -1 when indexOf found no match.', 'splice(-1, 1) would delete a neighbour by mistake, so the check matters.', 'Guarding a delete against a missing item.'),
      N(30, 'Cuts the key out of its bucket.', 'The key leaves the set; colliding keys stay put.', 'splice(i, 1) removes one item from this short list only.', 'Swapping with the last key and popping avoids the shift.', 'Deleting from a collision chain.'),
      N(33, 'Runs for contains(key).', 'The caller wants to know whether key is in the set.', 'Receives only the key and returns true or false.', 'Returning the bucket number would leak how keys are stored.', 'A membership query on a hash set.'),
      N(34, 'Picks the bucket for this key with key % size.', 'If the key is stored anywhere, it is in this bucket.', 'The same formula as add and remove.', 'A different formula here than in add would never find anything.', 'Hashing a key to a slot.'),
      N(35, 'Returns whether the bucket holds the key.', 'Not being in its own bucket means not being in the set at all.', 'includes returns true or false after scanning this short list.', 'A hand-written loop over the bucket is the same work.', 'Answering membership from one chain.'),
    ],
    complexity: { time: 'O(1) per call on average', space: 'O(n + b)', reason: 'key % size jumps straight to one of b buckets, and with keys spread evenly each bucket holds about n / b keys; memory is the b bucket lists plus each stored key once. If every key collides, a call is O(n).' },
  },
  teaching: {
    statement: 'Build your own set of whole numbers without using any built-in hash table or set. Write a class MyHashSet with three methods: add(key) puts key into the set (adding a key that is already there changes nothing); remove(key) takes key out if it is there; contains(key) returns true if key is in the set and false otherwise. Keys are whole numbers from 0 upward. Here the calls come as a script, and the output is the list of answers of the contains calls, in order.',
    inputFormat: 'ops: one call per line: "add key", "remove key" or "contains key".',
    outputFormat: 'The answers of the contains calls, in order, as a list such as [true, false].',
    intuition: 'Looking through every stored key is slow because the key could be anywhere. A formula such as key % size tells you which small bucket a key must be in, so only that bucket is searched. When keys have a small known range, an array of true/false flags indexed by the key is even simpler: O(1) always, at the cost of one slot per possible key.',
    bruteForce: 'One list of keys: every add, remove and contains scans the list, O(n) per call.',
    optimal: 'A fixed array of buckets chosen by key % size, each a short list (chaining): O(1) per call on average. A flag array with one slot per possible key is O(1) always but uses memory for every possible key.',
    edgeCases: ['Key 0 is a real key.', 'Adding a key twice keeps a single copy, so one remove takes it out.', 'Removing a key that is not in the set does nothing.', 'Keys that collide, such as 0, 5 and 10 with five buckets, must stay separate.'],
    mistakes: ['Storing duplicates on repeated add, so one remove leaves the key behind.', 'Calling splice with the -1 that indexOf returns for a missing key, which deletes the last item.', 'Filling the bucket array with one shared list, so every key lands in the same bucket.'],
    hints: ['Which keys does contains really need to look at?', 'Can a simple formula on the key tell you where it must be stored?', 'Two keys can land in the same bucket. What does the bucket need to hold so they stay apart?'],
    interview: 'Start from the list version, then show bucketing with key % size and how chaining handles collisions. Mention the direct-address alternative (a flag per possible key): perfect O(1) but 10^6 + 1 slots. Expect follow-ups on load factor and resizing, open addressing, and a bit array that packs 32 flags into one number.',
  },
  examples: [
    { name: 'Duplicates, collisions and a missing remove', raw: { ops: 'add 5\nadd 10\nadd 5\ncontains 10\nremove 5\ncontains 5\nremove 7\ncontains 10\ncontains 0' }, why: '5 and 10 share bucket 0; adding 5 twice keeps one copy, so one remove clears it; removing 7 does nothing; 0 shares the bucket but was never added.' },
    { name: 'Key 0', raw: { ops: 'add 0\ncontains 0\nremove 0\ncontains 0' }, why: 'Key 0 is a real key: true, then false after it is removed.' },
    { name: 'Only writes', raw: { ops: 'add 3\nremove 3' }, why: 'No contains call, so the answer list is empty.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, MAX_OPS);
    const wide = rand() < 0.3;
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const key = wide ? randInt(rand, 0, MAX_KEY) : randInt(rand, 0, 12);
      const roll = rand();
      if (roll < 0.4) lines.push(`add ${S(key)}`);
      else if (roll < 0.65) lines.push(`remove ${S(key)}`);
      else lines.push(`contains ${S(key)}`);
    }
    return { ops: lines.join('\n') };
  },
});
