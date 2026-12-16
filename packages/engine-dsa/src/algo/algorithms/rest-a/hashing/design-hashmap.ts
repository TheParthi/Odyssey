import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Op = [string, number, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_KEY = 50;
const MAX_VALUE = 99;
const BUCKETS = 7;

const header = solveNote(
  'replays the calls on one MyHashMap and returns the answer of every get call',
  'ops (each call as [name, key, value]; value is 0 for get and remove)',
  'The class is what is being designed; solve is only a small driver that replays the calls in order.',
  'Testing a data-structure design: replay a script of calls and compare the answers.',
);

/** Driver lines 2–13, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty map that every call will use.', 'Values put by early calls must still be there for later get calls.', 'new runs the constructor, which takes no arguments.', 'Making a new map per call would forget every earlier put.', 'Setting up the object under test before replaying a script.'),
  N(3, 'Starts an empty list for the answers of get calls.', 'Only get returns something; put and remove return nothing.', 'An empty array; one number is pushed per get call.', 'Printing each answer instead would make the run hard to compare.', 'Collecting the outputs of a scripted run.'),
  N(4, 'Takes the calls one at a time, in the given order.', 'Each get must see exactly the puts and removes made before it.', 'for...of with destructuring into name, key and value.', 'An index loop over ops reads the same calls in the same order.', 'Replaying a list of operations.'),
  N(5, 'Checks whether this call is a put.', 'Three kinds of call go to three different methods.', 'Compares the call name with the text "put".', 'A lookup table of methods scales better, but three names do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Stores value under key in the map.', 'This is the write that later get calls should see.', 'Calls put; it returns nothing, so nothing is recorded.', 'Recording a placeholder here would mix silent calls into the answers.', 'Applying a state-changing call.'),
  N(7, 'Otherwise checks whether this call is a get.', 'get is the only call whose answer is part of the output.', 'Compares the call name with the text "get".', 'Testing remove first would read the same; the order of tests is free.', 'The second branch of a three-way dispatch.'),
  N(8, 'Looks key up and records the answer, or -1 when it is missing.', 'The output is the list of these answers in order.', 'get returns a number, so push adds it straight to out.', 'Returning null for a missing key is another convention; -1 is this problem\'s.', 'Recording the answer of a query call.'),
  N(10, 'Deletes key and its value from the map, if it is there.', 'After this, get(key) must answer -1 until key is put again.', 'Calls remove; parse allows only three names, so this branch is remove.', 'Storing -1 as the value would also hide the key, but it would never free the slot.', 'Applying a deleting call.'),
  N(13, 'Returns the answers of all get calls, in order.', 'The caller compares this list with the expected answers.', 'out holds one number per get call; it may be empty.', 'Returning only the last answer would hide mistakes in earlier calls.', 'The end of a scripted run.'),
];

function rowsOfPairs(pairs: unknown): Array<readonly [string, string]> {
  if (!Array.isArray(pairs)) return [];
  return pairs.filter((p): p is unknown[] => Array.isArray(p)).map((p) => [`key ${S(p[0])}`, S(p[1])] as const);
}

function rowsOfBuckets(buckets: unknown): Array<readonly [string, string]> {
  if (!Array.isArray(buckets)) return [];
  return buckets.map((b, i) => {
    const items = Array.isArray(b) ? b.filter((p): p is unknown[] => Array.isArray(p)).map((p) => `${S(p[0])}→${S(p[1])}`) : [];
    return [`bucket ${S(i)}`, items.length === 0 ? 'empty' : items.join(', ')] as const;
  });
}

const answers = (v: Readonly<Record<string, unknown>>): number[] => (Array.isArray(v['out']) ? (v['out'] as unknown[]).filter((x): x is number => typeof x === 'number') : []);

function bruteMapPic(v: Readonly<Record<string, unknown>>): Viz {
  const pairs = v['this.pairs'] !== undefined ? v['this.pairs'] : v['map.pairs'];
  const rows = rowsOfPairs(pairs);
  const key = typeof v['key'] === 'number' ? `key ${S(v['key'])}` : null;
  const found = key === null ? null : rows.some(([k]) => k === key);
  return hashViz(answers(v), rows, null, key, found);
}

function bucketMapPic(v: Readonly<Record<string, unknown>>): Viz {
  const buckets = v['this.buckets'] !== undefined ? v['this.buckets'] : v['map.buckets'];
  const rows = rowsOfBuckets(buckets);
  const hot = typeof v['key'] === 'number' && rows.length > 0 ? `bucket ${S(v['key'] % rows.length)}` : null;
  return hashViz(answers(v), rows, null, hot, null);
}

export const designHashmap = problem<In, number[]>({
  id: 'design-hashmap',
  title: 'Design HashMap',
  source: xCredit('x020', 'Design HashMap', [
    page('TakeUForward article: "Design HashMap"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/design-hashmap'),
    doocs(706, 'Design HashMap'),
    leetcode('design-hashmap', 706, 'Design HashMap'),
  ]),
  family: 'hashing',
  catalogueIds: ['x020'],
  fields: [
    { name: 'ops', label: 'Calls', hint: `One call per line: "put key value", "get key" or "remove key". 1 to ${S(MAX_OPS)} calls; keys 0–${S(MAX_KEY)}, values 0–${S(MAX_VALUE)}.`, multiline: true },
  ],
  limits: `1–${S(MAX_OPS)} calls; keys from 0 to ${S(MAX_KEY)} and values from 0 to ${S(MAX_VALUE)}. The bucket version uses ${S(BUCKETS)} buckets so collisions are easy to see. (The original allows keys and values up to 10^6 and up to 10^4 calls.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "put key value", "get key" or "remove key", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      const where = `Line ${S(i + 1)}`;
      const put = /^put\s+(\d+)\s+(\d+)$/.exec(line);
      const one = /^(get|remove)\s+(\d+)$/.exec(line);
      if (put === null && one === null) return err('ops', `${where} ("${line}") should be "put key value", "get key" or "remove key", with whole numbers.`);
      const key = Number(put !== null ? put[1] : one?.[2]);
      if (key > MAX_KEY) return err('ops', `${where}: key ${S(key)} is over the limit of ${S(MAX_KEY)}.`);
      if (put !== null) {
        const value = Number(put[2]);
        if (value > MAX_VALUE) return err('ops', `${where}: value ${S(value)} is over the limit of ${S(MAX_VALUE)}.`);
        ops.push(['put', key, value]);
      } else {
        ops.push([one?.[1] ?? 'get', key, 0]);
      }
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const store: Record<string, number> = {};
    const got: number[] = [];
    for (const [name, key, value] of ops) {
      if (name === 'put') store[S(key)] = value;
      else if (name === 'remove') delete store[S(key)];
      else got.push(Object.prototype.hasOwnProperty.call(store, S(key)) ? (store[S(key)] ?? -1) : -1);
    }
    return got;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: bucketMapPic,
  brute: {
    name: 'One list of key-value pairs',
    idea: 'Keep every stored key with its value as a pair in one plain list. put scans the list for the key and overwrites its value, or appends a new pair; get scans for the key; remove scans and cuts the pair out. Simple and correct, but every call walks the whole list, so it costs O(n) for n stored keys.',
    watch: ['out', 'name', 'key', 'value', 'map.pairs', 'this.pairs', 'pair', 'i'],
    pic: bruteMapPic,
    listing: `function solve({ ops }) {
  const map = new MyHashMap();
  const out = [];
  for (const [name, key, value] of ops) {
    if (name === 'put') {
      map.put(key, value);
    } else if (name === 'get') {
      out.push(map.get(key));
    } else {
      map.remove(key);
    }
  }
  return out;
}
class MyHashMap {
  constructor() {
    this.pairs = [];
  }
  put(key, value) {
    for (const pair of this.pairs) {
      if (pair[0] === key) {
        pair[1] = value;
        return;
      }
    }
    this.pairs.push([key, value]);
  }
  get(key) {
    for (const pair of this.pairs) {
      if (pair[0] === key) return pair[1];
    }
    return -1;
  }
  remove(key) {
    for (let i = 0; i < this.pairs.length; i++) {
      if (this.pairs[i][0] === key) {
        this.pairs.splice(i, 1);
        return;
      }
    }
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the MyHashMap class, here as one list of pairs.', 'The problem asks for an object with put, get and remove methods.', 'A JavaScript class whose only field is set in the constructor.', 'Using the built-in Map would skip the very thing being designed.', 'Designing a key-value store by hand.'),
      N(16, 'Runs once, when the map is created.', 'A new map holds no keys, so it starts with nothing stored.', 'Takes no arguments, matching the interface in the statement.', 'Pre-filling slots is the direct-address idea, which needs huge memory.', 'Initialising a data structure.'),
      N(17, 'Starts the list of stored [key, value] pairs, empty.', 'Every key the map knows lives in this one list.', 'An empty array; each entry will be a two-item array.', 'Two parallel arrays (keys, values) work too but must be kept in step.', 'The simplest possible associative store.'),
      N(19, 'Runs for put(key, value).', 'The key must end up mapped to value, whether it is new or not.', 'Receives the key and the value from the driver.', 'Always appending would leave stale old values in the list.', 'An insert-or-update operation.'),
      N(20, 'Walks every stored pair, looking for this key.', 'If the key is already stored, its value must be replaced, not duplicated.', 'for...of over this.pairs; each pair is a [key, value] array.', 'A sorted list could use binary search, but inserts would still shift items.', 'A linear search through a list.'),
      N(21, 'Checks whether this pair holds the key being put.', 'Only the matching pair should be overwritten.', 'Compares the first item of the pair with key using ===.', 'Comparing values instead of keys would update the wrong pair.', 'Matching a record by its key.'),
      N(22, 'Overwrites the stored value with the new one.', 'A key maps to exactly one value: the latest put wins.', 'pair is the same array that sits in the list, so this changes the list.', 'Removing and re-appending the pair works but costs a second scan.', 'Updating a record in place.'),
      N(23, 'Stops put early because the key was found and updated.', 'Falling through would append a second pair for the same key.', 'A bare return ends the method; put returns nothing anyway.', 'A found flag checked after the loop does the same with more lines.', 'Early exit once the work is done.'),
      N(26, 'Appends a new [key, value] pair at the end of the list.', 'The scan found no pair for this key, so it is a new key.', 'Array push adds the pair after the existing ones.', 'Inserting at the front works equally well; order does not matter here.', 'Adding a new record to a list.'),
      N(28, 'Runs for get(key).', 'The caller wants the value stored under key, or -1.', 'Receives only the key.', 'Throwing for a missing key would break the expected -1 answer.', 'A lookup operation.'),
      N(29, 'Walks every stored pair, looking for this key.', 'The value is wherever the key\'s pair happens to be in the list.', 'for...of over this.pairs, one pair per pass.', 'Keeping the list sorted by key would allow binary search instead.', 'A linear search through a list.'),
      N(30, 'Returns the value at once if this pair holds the key.', 'Keys are unique in the list, so the first match is the only one.', 'pair[0] is the key and pair[1] its value.', 'Collecting matches first would waste work after the hit.', 'Returning on the first match of a search.'),
      N(32, 'Returns -1 because no pair held the key.', 'The loop has looked at every pair without a match.', 'Reached only when the for loop finishes normally.', 'Returning undefined would not match the required -1.', 'The not-found result of a search.'),
      N(34, 'Runs for remove(key).', 'After it, the key must no longer be found by get.', 'Receives only the key.', 'Marking the pair as deleted instead would keep garbage in the list.', 'A delete operation.'),
      N(35, 'Walks the list by position, looking for the key.', 'Cutting a pair out needs its index, so a counted loop is used.', 'i runs from 0 to the last index of this.pairs.', 'findIndex followed by splice does the same in two lines.', 'Searching for a position to delete at.'),
      N(36, 'Checks whether the pair at position i holds the key.', 'Only that pair should be removed.', 'this.pairs[i][0] is the key stored at position i.', 'Comparing the value instead of the key would delete the wrong pair.', 'Matching a record by its key.'),
      N(37, 'Cuts the pair at position i out of the list.', 'The key and its value are forgotten, so get will answer -1.', 'splice(i, 1) removes one item and closes the gap.', 'Swapping it with the last pair and popping avoids the shift.', 'Deleting an item from the middle of an array.'),
      N(38, 'Stops remove once the pair is gone.', 'There is at most one pair per key, so nothing else to do.', 'A bare return; remove returns nothing.', 'Letting the loop continue would only waste the remaining checks.', 'Early exit after a deletion.'),
    ],
    complexity: { time: 'O(n) per call', space: 'O(n)', reason: 'put, get and remove each scan the single list of n stored pairs; memory holds one pair per stored key.' },
  },
  optimal: {
    name: 'Buckets with chaining',
    idea: 'Split the keys into a fixed number of buckets using key % size, so a key always goes to the same bucket. Each bucket is a short list of [key, value] pairs. Every call first jumps to one bucket in O(1) and then scans only that bucket. With enough buckets for the number of keys, each bucket stays tiny, so each call is O(1) on average.',
    watch: ['out', 'name', 'key', 'value', 'map.buckets', 'this.size', 'this.buckets', 'bucket', 'pair', 'i'],
    listing: `function solve({ ops }) {
  const map = new MyHashMap();
  const out = [];
  for (const [name, key, value] of ops) {
    if (name === 'put') {
      map.put(key, value);
    } else if (name === 'get') {
      out.push(map.get(key));
    } else {
      map.remove(key);
    }
  }
  return out;
}
class MyHashMap {
  constructor() {
    this.size = 7;
    this.buckets = Array.from({ length: this.size }, () => []);
  }
  put(key, value) {
    const bucket = this.buckets[key % this.size];
    for (const pair of bucket) {
      if (pair[0] === key) {
        pair[1] = value;
        return;
      }
    }
    bucket.push([key, value]);
  }
  get(key) {
    const bucket = this.buckets[key % this.size];
    for (const pair of bucket) {
      if (pair[0] === key) return pair[1];
    }
    return -1;
  }
  remove(key) {
    const bucket = this.buckets[key % this.size];
    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i][0] === key) {
        bucket.splice(i, 1);
        return;
      }
    }
  }
}`,
    notes: [
      header,
      ...driver,
      N(15, 'Declares the MyHashMap class, here as an array of buckets.', 'The problem asks for an object with put, get and remove methods.', 'A JavaScript class; its two fields are set in the constructor.', 'Using the built-in Map would skip the very thing being designed.', 'Designing a hash table by hand.'),
      N(16, 'Runs once, when the map is created.', 'The buckets must exist before the first put.', 'Takes no arguments, matching the interface in the statement.', 'Creating buckets lazily on first use saves memory but adds checks.', 'Initialising a hash table.'),
      N(17, 'Sets the number of buckets to 7.', 'The hash key % size needs a fixed bucket count.', 'A small prime spreads keys like 0, 7, 14 into one bucket so collisions are visible.', 'A real table would use about 10^4 buckets, or grow as keys arrive.', 'Choosing a table size for a hash function.'),
      N(18, 'Creates 7 separate empty buckets.', 'Each bucket holds the pairs whose key lands on it.', 'Array.from builds a new [] for each slot, so no two buckets are shared.', 'new Array(7).fill([]) would share one list between all buckets, a classic bug.', 'Allocating the slots of a chained hash table.'),
      N(20, 'Runs for put(key, value).', 'The key must end up mapped to value, whether it is new or not.', 'Receives the key and the value from the driver.', 'Always appending would leave stale old values in the bucket.', 'An insert-or-update operation.'),
      N(21, 'Picks the bucket for this key with key % size.', 'The same key always gives the same bucket, so get will look in the right place.', 'The remainder is between 0 and size - 1, a valid bucket index.', 'Multiplying by a large odd number first spreads patterned keys better.', 'Hashing a key to a slot.'),
      N(22, 'Walks only the pairs in this one bucket.', 'Other buckets cannot hold this key, so they are skipped.', 'for...of over the bucket; each pair is [key, value].', 'Open addressing would probe neighbouring slots instead of a list.', 'Searching a collision chain.'),
      N(23, 'Checks whether this pair holds the key being put.', 'Keys that only share a bucket are different keys and must stay apart.', 'Compares the stored key with key using ===.', 'Comparing bucket numbers would confuse colliding keys such as 3 and 10.', 'Telling colliding keys apart.'),
      N(24, 'Overwrites the stored value with the new one.', 'A key maps to exactly one value: the latest put wins.', 'pair is the array inside the bucket, so this changes the table.', 'Removing and re-adding the pair works but costs another scan.', 'Updating a record in place.'),
      N(25, 'Stops put early because the key was found and updated.', 'Falling through would add a second pair for the same key.', 'A bare return ends the method; put returns nothing anyway.', 'A found flag checked after the loop does the same with more lines.', 'Early exit once the work is done.'),
      N(28, 'Adds a new [key, value] pair to the end of this bucket.', 'The bucket had no pair for this key, so the key is new.', 'push appends to the bucket list only.', 'Inserting at the front of the chain is the same cost.', 'Adding to a collision chain.'),
      N(30, 'Runs for get(key).', 'The caller wants the value stored under key, or -1.', 'Receives only the key.', 'Throwing for a missing key would break the expected -1 answer.', 'A hash table lookup.'),
      N(31, 'Picks the bucket for this key with key % size.', 'put stored the key in exactly this bucket, if anywhere.', 'The same formula as in put, so both agree on the bucket.', 'A different formula here than in put would never find anything.', 'Hashing a key to a slot.'),
      N(32, 'Walks only the pairs in this one bucket.', 'The key can only be in its own bucket.', 'for...of over the bucket, one pair per pass.', 'Sorting each bucket would only pay off for very long chains.', 'Searching a collision chain.'),
      N(33, 'Returns the value at once if this pair holds the key.', 'Keys are unique in the table, so the first match is the answer.', 'pair[0] is the key and pair[1] its value.', 'Scanning the rest of the bucket after a hit is wasted work.', 'Returning on the first match of a search.'),
      N(35, 'Returns -1 because the bucket had no pair for the key.', 'If it is not in its own bucket, it is not in the map at all.', 'Reached only when the for loop finishes normally.', 'Returning undefined would not match the required -1.', 'The not-found result of a lookup.'),
      N(37, 'Runs for remove(key).', 'After it, the key must no longer be found by get.', 'Receives only the key.', 'Storing -1 as a tombstone keeps the slot busy forever.', 'Deleting from a hash table.'),
      N(38, 'Picks the bucket for this key with key % size.', 'Only this bucket can hold the pair to delete.', 'The same formula as put and get, so all three agree.', 'Scanning every bucket would throw away the point of hashing.', 'Hashing a key to a slot.'),
      N(39, 'Walks this bucket by position, looking for the key.', 'Cutting a pair out needs its index in the bucket.', 'i runs from 0 to the last index of the bucket.', 'findIndex followed by splice does the same in two lines.', 'Searching a chain for a position to delete at.'),
      N(40, 'Checks whether the pair at position i holds the key.', 'Other keys in the same bucket must be left alone.', 'bucket[i][0] is the key stored at position i.', 'Comparing bucket numbers would delete a colliding neighbour.', 'Matching a record by its key.'),
      N(41, 'Cuts the pair at position i out of the bucket.', 'The key is forgotten, so get will answer -1 for it.', 'splice(i, 1) removes one item from this short list only.', 'Swapping with the last pair and popping avoids the shift.', 'Deleting from a collision chain.'),
      N(42, 'Stops remove once the pair is gone.', 'There is at most one pair per key, so nothing else to do.', 'A bare return; remove returns nothing.', 'Letting the loop continue would only waste the remaining checks.', 'Early exit after a deletion.'),
    ],
    complexity: { time: 'O(1) per call on average', space: 'O(n + b)', reason: 'key % size jumps straight to one of b buckets, and with keys spread evenly each bucket holds about n / b pairs; memory is the b bucket lists plus one pair per stored key. The worst case, every key in one bucket, is O(n).' },
  },
  teaching: {
    statement: 'Build your own key-value map without using any built-in hash table. Write a class MyHashMap with three methods: put(key, value) stores value under key, replacing any value the key already had; get(key) returns the value stored under key, or -1 if the key is not stored; remove(key) deletes the key and its value if it is there. Keys and values are whole numbers from 0 upward. Here the calls come as a script, and the output is the list of answers of the get calls, in order.',
    inputFormat: 'ops: one call per line: "put key value", "get key" or "remove key".',
    outputFormat: 'The answers of the get calls, in order, as a list such as [7, -1].',
    intuition: 'Searching one long list for a key is slow because the key could be anywhere. If a simple formula (key % size) tells you which small list a key must be in, you only ever search that small list. Two keys may share a list (a collision), so each list keeps both the key and the value.',
    bruteForce: 'One list of [key, value] pairs: put, get and remove each scan the whole list, O(n) per call.',
    optimal: 'A fixed array of buckets chosen by key % size, each a short list of pairs (chaining): O(1) per call on average.',
    edgeCases: ['Key 0 and value 0 are real entries, not "missing".', 'put on a key that already exists must replace its value, not add a second pair.', 'Keys that collide, such as 3 and 10 with 7 buckets, must stay separate.', 'get or remove of a key that was never stored, or was already removed.'],
    mistakes: ['Treating value 0 as "not found", so a stored 0 comes back as -1.', 'Filling the bucket array with one shared list (fill([])), so every key lands in the same list.', 'Appending on every put, leaving an old value that get may return first.'],
    hints: ['What is the slowest part of the one-list version, and which keys does each call really need to look at?', 'Can a simple formula on the key tell you where to look?', 'Two keys can land in the same place. What must each slot store so they stay apart?'],
    interview: 'Start with the list version and its O(n) cost, then introduce buckets and key % size. Explain collisions and how chaining handles them, and why the bucket count matters (load factor). Expect follow-ups: resizing when buckets get long, open addressing instead of chaining, or why a direct array of 10^6 + 1 slots is O(1) but wastes memory.',
  },
  examples: [
    { name: 'Overwrite, collide and remove', raw: { ops: 'put 3 7\nput 10 4\nput 3 9\nget 3\nget 10\nremove 3\nget 3\nremove 12\nget 10' }, why: '3 and 10 share bucket 3 with seven buckets; the second put of 3 overwrites; removing 3 leaves 10; removing 12 finds nothing.' },
    { name: 'Key 0 with value 0', raw: { ops: 'put 0 0\nget 0\nget 7' }, why: 'A stored 0 must come back as 0, not -1; key 7 shares bucket 0 but was never stored.' },
    { name: 'Only writes', raw: { ops: 'put 5 1\nremove 5' }, why: 'No get call, so the answer list is empty.' },
    { name: 'Remove then put again', raw: { ops: 'put 14 2\nput 21 5\nremove 21\nget 21\nput 21 6\nget 21\nget 14' }, why: '14 and 21 share bucket 0; 21 disappears, then comes back with a new value.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, MAX_OPS);
    const wide = rand() < 0.3;
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const key = wide ? randInt(rand, 0, MAX_KEY) : randInt(rand, 0, 14);
      const roll = rand();
      if (roll < 0.45) lines.push(`put ${S(key)} ${S(randInt(rand, 0, MAX_VALUE))}`);
      else if (roll < 0.8) lines.push(`get ${S(key)}`);
      else lines.push(`remove ${S(key)}`);
    }
    return { ops: lines.join('\n') };
  },
});
