import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Op = [string, string, string, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const MAX_TIME = 50;
const TOKEN = /^[a-z0-9]{1,8}$/;
const INT = /^\d+$/;

const header = solveNote(
  'creates one TimeMap, replays every set and get in order and returns what each get answered',
  'ops (a list of [kind, key, value, timestamp] entries; value is empty for a get)',
  'solve stands in for the judge: it builds the object once and calls one method per operation.',
  'Design questions where a class is driven by a script of method calls and only some calls return values.',
);

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "set key value time" or "get key time", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const out: Op[] = [];
  let last = 0;
  let gets = 0;
  for (const [i, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const kind = (t[0] ?? '').toLowerCase();
    const at = `Operation ${S(i + 1)} ("${line}")`;
    if (kind !== 'set' && kind !== 'get') return err('ops', `${at} must start with set or get.`);
    const want = kind === 'set' ? 4 : 3;
    if (t.length !== want) return err('ops', kind === 'set' ? `${at} needs a key, a value and a time.` : `${at} needs a key and a time.`);
    const key = t[1] ?? '';
    if (!TOKEN.test(key)) return err('ops', `${at}: the key must be 1 to 8 lowercase letters or digits.`);
    const value = kind === 'set' ? (t[2] ?? '') : '';
    if (kind === 'set' && !TOKEN.test(value)) return err('ops', `${at}: the value must be 1 to 8 lowercase letters or digits.`);
    const ts = t[want - 1] ?? '';
    if (!INT.test(ts) || Number(ts) < 1 || Number(ts) > MAX_TIME) return err('ops', `${at}: the time must be a whole number from 1 to ${S(MAX_TIME)}.`);
    const time = Number(ts);
    if (kind === 'set') {
      if (time <= last) return err('ops', `${at}: set times must strictly increase; the previous set used time ${S(last)}.`);
      last = time;
    } else {
      gets++;
    }
    out.push([kind, key, value, time]);
  }
  if (gets === 0) return err('ops', 'Add at least one get, so there is something to answer.');
  return { ok: true, input: out };
}

type Rows = Array<{ key: string; value: string }>;

/** The stored history, one row per key, from either the per-key map or the flat log. */
function tableOf(v: Readonly<Record<string, unknown>>): Rows {
  const store = v['store'];
  const own = store !== null && typeof store === 'object' ? (store as Record<string, unknown>) : {};
  const map = v['this.map'] ?? own['map'];
  const log = v['this.log'] ?? own['log'];
  const rows: Rows = [];
  if (map instanceof Map) {
    for (const [key, list] of map as Map<string, Array<[number, string]>>) rows.push({ key, value: list.map(([t, x]) => `${S(t)}: ${x}`).join(', ') });
  } else if (Array.isArray(log)) {
    for (const [key, t, x] of log as Array<[string, number, string]>) {
      const row = rows.find((r) => r.key === key);
      if (row === undefined) rows.push({ key, value: `${S(t)}: ${x}` });
      else row.value += `, ${S(t)}: ${x}`;
    }
  }
  return rows;
}

/** The key's timestamps (with the binary-search window) beside the whole store. */
function pic(v: Readonly<Record<string, unknown>>): Viz {
  const list = Array.isArray(v['list']) ? (v['list'] as Array<[number, string]>) : [];
  const values = list.map(([t]) => t);
  const marks: Record<string, number> = {};
  for (const name of ['lo', 'hi', 'mid']) {
    const at = v[name];
    if (typeof at === 'number' && at >= 0 && at < values.length) marks[name] = at;
  }
  const key = v['key'];
  const ans = v['ans'];
  return {
    kind: 'hash',
    values,
    marks,
    highlight: typeof v['mid'] === 'number' && v['mid'] < values.length ? [v['mid']] : [],
    table: tableOf(v),
    hot: typeof key === 'string' ? key : null,
    found: typeof ans === 'string' && ans !== '' ? true : null,
  };
}

const driverListing = `function solve({ ops }) {
  const store = new TimeMap();
  const out = [];
  for (const [kind, key, value, time] of ops) {
    if (kind === 'set') {
      store.set(key, value, time);
    } else {
      out.push(store.get(key, time));
    }
  }
  return out;
}`;

const driverNotes = [
  header,
  N(2, 'Creates the TimeMap object, store.', 'Every later operation is a method call on this one object.', 'new runs the constructor, which sets up empty storage.', 'Plain functions over a global map would hide the class the problem asks for.', 'The first call of any design problem: build the object.'),
  N(3, 'Starts an empty list, out, for the answers of the get calls.', 'Only get returns something; set answers nothing.', 'Each get pushes its string onto out.', 'Recording a null for every set, as some judges print, adds nothing to learn here.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next operation: its kind, key, value and time.', 'Operations must run in the order given, because a get only sees earlier sets.', 'Array destructuring splits each four-part entry; a get has an empty value.', 'Indexing op[0] to op[3] works but reads worse.', 'Replaying a script of method calls one call at a time.'),
  N(5, 'Checks whether this operation is a set.', 'Each kind of operation maps to a different method.', 'The kind is compared with the word set.', 'A lookup table from kind to method would also dispatch the call.', 'Routing a command to the method that handles it.'),
  N(6, 'Calls set to record the value for the key at this time.', 'The operation stores a new version of the key.', 'The method changes the object; it returns nothing.', 'Storing straight into a map here would skip the class design.', 'Running one write method for one command.'),
  N(8, 'Calls get and saves its answer in out.', 'This operation asks for the key\'s value as of the given time.', 'The returned string, possibly empty, is pushed onto out.', 'Printing it immediately would leave nothing to compare at the end.', 'Running one read method and keeping its result.'),
  N(11, 'Returns the answers of all get calls, in order.', 'Every operation has run.', 'out holds one string per get.', 'Returning only the last answer would drop the earlier ones.', 'The end of a replayed sequence of calls.'),
];

export const timeBasedKeyValueStore = problem<In, string[]>({
  id: 'time-based-key-value-store',
  title: 'Time Based Key-Value Store',
  source: restCredit(1376, 'Time Based Key-Value Store', [
    tufPage('time-based-key-value-store', 'Time Based Key-Value Store'),
    doocs(981, 'Time Based Key-Value Store'),
    leetcode('time-based-key-value-store', 981, 'Time Based Key-Value Store'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1376'],
  fields: [
    { name: 'ops', label: 'Operations', hint: 'One per line: "set key value time" or "get key time". Keys and values are 1 to 8 lowercase letters or digits, times 1 to 50, set times strictly increasing. 1 to 8 operations, at least one get.', multiline: true },
  ],
  limits: '1–8 operations with at least one get; keys and values 1–8 lowercase letters or digits; times 1–50, set times strictly increasing. (The original allows keys and values up to 100 characters, times up to 10⁷ and 200,000 calls.)',
  parse(raw): Parsed<In> {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  oracle({ ops }) {
    const seen = new Map<string, string>();
    const out: string[] = [];
    for (const [kind, key, value, time] of ops) {
      if (kind === 'set') {
        seen.set(`${key}@${S(time)}`, value);
        continue;
      }
      let found = '';
      for (let t = time; t >= 1; t--) {
        const hit = seen.get(`${key}@${S(t)}`);
        if (hit !== undefined) {
          found = hit;
          break;
        }
      }
      out.push(found);
    }
    return out;
  },
  format: (o) => o.map((x) => (x === '' ? '""' : x)).join('\n'),
  pic,
  brute: {
    name: 'One flat log, scanned on every get',
    idea: 'set appends (key, time, value) to a single log. get scans the whole log, keeping the entry for the same key with the largest time that is not after the asked time. Simple, but every get reads every set ever made.',
    watch: ['store', 'out', 'kind', 'key', 'value', 'time', 'this.log', 'best', 'ans', 'k', 't', 'v'],
    listing: `${driverListing}
class TimeMap {
  constructor() {
    this.log = [];
  }
  set(key, value, time) {
    this.log.push([key, time, value]);
  }
  get(key, time) {
    let best = 0;
    let ans = '';
    for (const [k, t, v] of this.log) {
      if (k === key && t <= time && t > best) {
        best = t;
        ans = v;
      }
    }
    return ans;
  }
}`,
    notes: [
      ...driverNotes,
      N(13, 'Declares the TimeMap class.', 'The problem asks for an object with set and get methods sharing stored data.', 'The class body holds only methods; the data is set in the constructor.', 'A closure returning two functions would also work in JavaScript.', 'Design questions that wrap data behind methods.'),
      N(14, 'Runs when a new TimeMap is created.', 'The store must start empty.', 'It takes no arguments, like the problem\'s constructor.', 'An init method called separately is clumsier and easy to forget.', 'Setting up an object\'s state once.'),
      N(15, 'Starts an empty log of every set.', 'This version keeps all versions of all keys in one list.', 'Each entry will be a [key, time, value] triple.', 'Grouping entries by key (the optimal version) avoids reading other keys.', 'The simplest possible history: append-only.'),
      N(17, 'Defines set(key, value, time).', 'Recording a version is one of the two required operations.', 'It receives the key, the value and the timestamp.', 'Overwriting an older value would lose the history that get needs.', 'A write method on a versioned store.'),
      N(18, 'Appends the triple to the log.', 'Nothing is ever overwritten, so every past version stays available.', 'push adds it at the end in O(1).', 'Inserting in sorted position is unnecessary: set times already increase.', 'Recording an event in an append-only log.'),
      N(20, 'Defines get(key, time).', 'Reading the value as of a time is the other required operation.', 'It receives the key and the moment to look at.', 'Answering with the newest value regardless of time ignores the question.', 'A read method on a versioned store.'),
      N(21, 'Starts best, the latest qualifying time, at 0.', 'Every real timestamp is at least 1, so any match beats 0.', 'A let that grows as better matches appear.', 'Using -1 works as well; 0 is already below every valid time.', 'A running maximum with a sentinel.'),
      N(22, 'Starts the answer as the empty string.', 'If nothing qualifies, the problem wants an empty string back.', 'A let that a matching entry overwrites.', 'Returning null would not match the required output.', 'Defaulting to the "not found" answer before searching.'),
      N(23, 'Walks through every entry of the log as k, t, v.', 'Any entry might be the latest version of this key not after the time.', 'Destructuring splits each triple into key, time and value.', 'Walking from the end and stopping early is faster but still O(n) in the worst case.', 'A full scan of an unindexed list.'),
      N(24, 'Checks for the same key, not after the time, and later than the best so far.', 'All three must hold for this entry to be the better answer.', 'The && chain stops at the first false part.', 'Because set times increase, t > best always holds for a match, but the test keeps the rule visible.', 'Filtering candidates and keeping the best in one test.'),
      N(25, 'Records this entry\'s time as the best.', 'Later matches must beat it to replace the answer.', 'A plain assignment of t to best.', 'Not tracking best would let an earlier version win if entries were out of order.', 'Updating a running maximum.'),
      N(26, 'Records this entry\'s value as the answer so far.', 'It belongs to the latest qualifying version found so far.', 'A plain assignment of v to ans.', 'Storing the index and reading the value at the end works too.', 'Remembering the payload of the best candidate.'),
      N(29, 'Returns the value found, or the empty string.', 'Every entry has been checked.', 'ans is still empty when no version qualified.', 'Throwing an error for a missing key is not what the problem wants.', 'The end of a linear search for the best match.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'set is O(1) but every get scans all n entries of the log, whatever the key; the log keeps every set.' },
  },
  optimal: {
    name: 'Per-key lists with binary search',
    idea: 'Group versions by key in a map. Because set times strictly increase, each key\'s list is already sorted by time, so get can binary search it for the last time that is not after the asked one.',
    watch: ['store', 'out', 'kind', 'key', 'value', 'time', 'this.map', 'list', 'lo', 'hi', 'ans', 'mid'],
    listing: `${driverListing}
class TimeMap {
  constructor() {
    this.map = new Map();
  }
  set(key, value, time) {
    if (!this.map.has(key)) this.map.set(key, []);
    this.map.get(key).push([time, value]);
  }
  get(key, time) {
    const list = this.map.get(key) ?? [];
    let lo = 0;
    let hi = list.length - 1;
    let ans = '';
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid][0] <= time) {
        ans = list[mid][1];
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  }
}`,
    notes: [
      ...driverNotes,
      N(13, 'Declares the TimeMap class.', 'The problem asks for an object with set and get methods sharing stored data.', 'The class body holds only methods; the map is set in the constructor.', 'A closure returning two functions would also work in JavaScript.', 'Design questions that wrap data behind methods.'),
      N(14, 'Runs when a new TimeMap is created.', 'The store must start empty.', 'It takes no arguments, like the problem\'s constructor.', 'An init method called separately is clumsier and easy to forget.', 'Setting up an object\'s state once.'),
      N(15, 'Starts an empty map from key to its list of versions.', 'Grouping by key means a get never reads another key\'s versions.', 'A Map keeps string keys and gives O(1) lookups.', 'A plain object works too, but a Map has no inherited keys to trip over.', 'Indexing a history by its owner.'),
      N(17, 'Defines set(key, value, time).', 'Recording a version is one of the two required operations.', 'It receives the key, the value and the timestamp.', 'Overwriting the old value would lose the history that get needs.', 'A write method on a versioned store.'),
      N(18, 'Creates an empty list the first time a key is seen.', 'The push below needs a list to add to.', 'has checks for the key; set stores a fresh empty array.', 'Reading with ?? [] and storing it back does the same in one line, less clearly.', 'Lazily creating a bucket in a map of lists.'),
      N(19, 'Appends [time, value] to this key\'s list.', 'Set times strictly increase, so appending keeps the list sorted by time.', 'push adds the pair at the end in O(1).', 'A sorted insert is needed only if times could arrive out of order.', 'Keeping a sorted history for free when events arrive in order.'),
      N(21, 'Defines get(key, time).', 'Reading the value as of a time is the other required operation.', 'It receives the key and the moment to look at.', 'Answering with the newest value regardless of time ignores the question.', 'A read method on a versioned store.'),
      N(22, 'Fetches this key\'s list of versions, or an empty one.', 'Only this key\'s versions can answer the question.', 'Map get returns undefined for an unknown key, so ?? [] substitutes an empty list.', 'Returning early for a missing key works too but adds a branch.', 'Safely reading a bucket that may not exist.'),
      N(23, 'Opens the search window at the first version.', 'The answer may be any version in the list.', 'lo is the left end of the window.', 'A linear scan from the end would be O(n) per get.', 'Starting a binary search.'),
      N(24, 'Closes the search window at the last version.', 'The window covers the whole list at first.', 'hi is the right end of the window, inclusive.', 'An exclusive end (list.length) needs lo < hi in the loop instead.', 'Starting a binary search.'),
      N(25, 'Starts the answer as the empty string.', 'If no version is old enough, the problem wants an empty string.', 'A let that each qualifying middle overwrites.', 'Keeping an index and reading the value at the end works as well.', 'Defaulting to the "not found" answer before searching.'),
      N(26, 'Keeps searching while the window is not empty.', 'There may still be a later version that qualifies.', 'The window shrinks every pass, so the loop ends after about log n passes.', 'lo < hi with a different update rule also works but is easier to get wrong.', 'The loop of a "last value that satisfies" binary search.'),
      N(27, 'Picks the middle version of the window.', 'Testing the middle rules out half of the window at once.', 'Halving lo + hi with a right shift.', 'Math.floor((lo + hi) / 2) gives the same index.', 'Choosing the probe of a binary search.'),
      N(28, 'Checks whether the middle version is not after the asked time.', 'Such a version qualifies, and a later one might too.', 'list[mid][0] is the stored time of that version.', 'Testing < instead of <= would miss a version set exactly at the asked time.', 'The test of a "last value that satisfies" binary search.'),
      N(29, 'Records the middle version\'s value as the best so far.', 'It qualifies, and it is later than every earlier candidate.', 'list[mid][1] is the stored value.', 'Skipping this and reading list[hi] after the loop also works.', 'Remembering the latest qualifying candidate.'),
      N(30, 'Moves the window to the right of the middle.', 'A later qualifying version, if any, lies to the right.', 'lo becomes mid + 1.', 'Setting lo = mid would loop forever on a two-element window.', 'Searching right for a later match.'),
      N(32, 'Moves the window to the left of the middle.', 'The middle version is after the asked time, and so is everything right of it.', 'hi becomes mid - 1.', 'Setting hi = mid would keep a version known to be too late.', 'Searching left when the probe is too late.'),
      N(35, 'Returns the value found, or the empty string.', 'The window is empty, so the latest qualifying version has been seen.', 'ans is still empty when no version qualified.', 'Throwing an error for a missing key is not what the problem wants.', 'The end of a "last value that satisfies" binary search.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(n)', reason: 'set is an O(1) append; get binary searches one key\'s list of at most n versions in O(log n). The map stores every set once.' },
  },
  teaching: {
    statement: 'Build a TimeMap class. set(key, value, time) records that key had value at that moment; every set uses a later time than the one before it. get(key, time) returns the value of key as of that moment: the value from the latest set for that key whose time is not after the given time. If there is no such set, get returns an empty string. A get only sees the sets made before it.',
    inputFormat: 'ops: one operation per line, either "set key value time" or "get key time", run in order. Keys and values are lowercase letters and digits.',
    outputFormat: 'One line per get, in order: the value it returned, or "" for an empty string.',
    intuition: 'Each key has a history of versions, and because set times only grow, appending each version keeps that history sorted by time. "Latest version not after t" is then the classic "last element ≤ t" binary search.',
    bruteForce: 'Keep one flat log of every set and scan all of it on each get: O(1) per set, O(n) per get.',
    optimal: 'Keep a map from key to its list of [time, value]; append on set, binary search on get: O(1) per set, O(log n) per get.',
    edgeCases: ['A get before any set of that key → "".', 'A get with a time earlier than the key\'s first set → "".', 'A get at exactly a set\'s time returns that set\'s value.', 'Keys and values may be a single character.'],
    mistakes: ['Binary searching for an exact time match instead of the last time not after the asked one.', 'Using < instead of <=, which skips a version set at exactly the asked time.', 'Overwriting a key\'s value on set, which loses the history.'],
    hints: ['Why are the times in each key\'s list already sorted?', 'Which binary search finds the last entry whose time is at most t?'],
    interview: 'Point out that strictly increasing set times are what make plain appending enough; without that promise you would need a sorted insert or an ordered map (TreeMap.floorEntry in Java). Mention that the binary search is the "last element ≤ target" variant.',
  },
  examples: [
    { name: 'Between, at and before versions', raw: { ops: 'set ab x1 3\nset ab y2 7\nget ab 5\nget ab 7\nget ab 2\nget ab 40' }, why: 'One key with two versions: a time between them, exactly at one, before both, and long after.' },
    { name: 'Get before any set', raw: { ops: 'get q 4' }, why: 'The store is empty, so the only possible answer is the empty string.' },
    { name: 'Gets see only earlier sets', raw: { ops: 'set a v 2\nget a 10\nset a w 6\nget a 10\nset b z 8\nget a 9\nget b 7' }, why: 'The same question gets a different answer after a newer set; another key does not interfere.' },
    { name: 'Single-character key and value', raw: { ops: 'set k 1 1\nget k 1\nget m 1' }, why: 'The smallest key and value; a key that was never set gives "".' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const keys = ['a', 'b', 'k9'];
    const letters = 'xyz0123';
    const lines: string[] = [];
    let last = 0;
    let gets = 0;
    for (let i = 0; i < n; i++) {
      const key = keys[randInt(rand, 0, rand() < 0.6 ? 0 : keys.length - 1)] ?? 'a';
      const next = last + randInt(rand, 1, 8);
      if (rand() < 0.5 && next <= MAX_TIME) {
        const value = Array.from({ length: randInt(rand, 1, 3) }, (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'x').join('');
        lines.push(`set ${key} ${value} ${S(next)}`);
        last = next;
      } else {
        lines.push(`get ${key} ${S(randInt(rand, 1, Math.min(MAX_TIME, last + 10)))}`);
        gets++;
      }
    }
    if (gets === 0) {
      if (lines.length === MAX_OPS) lines.pop();
      lines.push(`get a ${S(randInt(rand, 1, MAX_TIME))}`);
    }
    return { ops: lines.join('\n') };
  },
});
