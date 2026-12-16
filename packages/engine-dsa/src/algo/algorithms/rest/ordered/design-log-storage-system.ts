import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Gran = 'Year' | 'Month' | 'Day' | 'Hour' | 'Minute' | 'Second';
type Op = ['put', number, string, ''] | ['get', string, string, Gran];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const GRANS: ReadonlyArray<Gran> = ['Year', 'Month', 'Day', 'Hour', 'Minute', 'Second'];
const CUT: Readonly<Record<Gran, number>> = { Year: 4, Month: 7, Day: 10, Hour: 13, Minute: 16, Second: 19 };
const TS = /^(\d{4}):(\d{2}):(\d{2}):(\d{2}):(\d{2}):(\d{2})$/;

const header = solveNote(
  'creates one LogSystem, runs every put and retrieve in order and returns each answer (null for put, a list of ids for retrieve)',
  'ops (a list of operations with their arguments)',
  'solve stands in for the judge: it builds the object once and calls one method per operation line.',
  'Design questions, where a class is driven by a script of calls and every answer is checked.',
);

/** A readable error for a bad timestamp, or null when it is fine. */
function badStamp(ts: string): string | null {
  const m = TS.exec(ts);
  if (m === null) return `"${ts}" is not a timestamp like 2016:03:14:09:26:53 (Year:Month:Day:Hour:Minute:Second, two digits each after the year).`;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number) as [number, number, number, number, number, number];
  if (y < 2000 || y > 2017) return `${ts}: the year must be from 2000 to 2017.`;
  if (mo < 1 || mo > 12) return `${ts}: the month must be from 01 to 12.`;
  if (d < 1 || d > 31) return `${ts}: the day must be from 01 to 31.`;
  if (h > 23) return `${ts}: the hour must be from 00 to 23.`;
  if (mi > 59 || s > 59) return `${ts}: minutes and seconds must be from 00 to 59.`;
  return null;
}

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "put id timestamp" or "get start end granularity", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ids = new Set<number>();
  const out: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const kind = (t[0] ?? '').toLowerCase();
    const at = `Operation ${S(i + 1)} ("${line}")`;
    if (kind === 'put') {
      if (t.length !== 3) return err('ops', `${at}: put needs an id and a timestamp.`);
      const idText = t[1] ?? '';
      if (!/^\d+$/.test(idText) || Number(idText) < 1 || Number(idText) > 99) return err('ops', `${at}: the id must be a whole number from 1 to 99.`);
      const id = Number(idText);
      if (ids.has(id)) return err('ops', `${at}: id ${S(id)} was already used; every log has its own id.`);
      const bad = badStamp(t[2] ?? '');
      if (bad !== null) return err('ops', `${at}: ${bad}`);
      ids.add(id);
      out.push(['put', id, t[2] ?? '', '']);
    } else if (kind === 'get') {
      if (t.length !== 4) return err('ops', `${at}: get needs a start, an end and a granularity.`);
      for (const ts of [t[1] ?? '', t[2] ?? '']) {
        const bad = badStamp(ts);
        if (bad !== null) return err('ops', `${at}: ${bad}`);
      }
      const g = GRANS.find((x) => x.toLowerCase() === (t[3] ?? '').toLowerCase());
      if (g === undefined) return err('ops', `${at}: the granularity must be Year, Month, Day, Hour, Minute or Second.`);
      out.push(['get', t[1] ?? '', t[2] ?? '', g]);
    } else {
      return err('ops', `${at} must start with put or get.`);
    }
  }
  return { ok: true, input: out };
}

const pad = (x: unknown): string => String(x).padStart(2, '0');

/** One stored log as [id, timestamp], from either listing's storage. */
function asRow(e: unknown): [string, string] {
  if (!Array.isArray(e)) return ['', ''];
  if (typeof e[0] === 'string') return [S(e[1]), e[0]];
  const parts = Array.isArray(e[1]) ? (e[1] as unknown[]) : [];
  return [S(e[0]), parts.map((x, i) => (i === 0 ? String(x) : pad(x))).join(':')];
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  let rows: Array<[string, string]>;
  if (Array.isArray(v['this.logs'])) rows = (v['this.logs'] as unknown[]).map(asRow);
  else {
    const done = Array.isArray(v['out']) ? v['out'].length : 0;
    rows = input.ops.slice(0, done).flatMap((o) => (o[0] === 'put' ? [[S(o[1]), o[2]] as [string, string]] : []));
  }
  const ids = Array.isArray(v['ids']) ? (v['ids'] as unknown[]).map(S) : [];
  const at = typeof v['mid'] === 'number' ? v['mid'] : typeof v['k'] === 'number' ? v['k'] : -1;
  const cur = typeof v['id'] === 'number' ? rows.findIndex((r) => r[0] === S(v['id'])) : at;
  const cells = rows.map((r) => [r[0], r[1]]);
  const labels = rows.map((_, i) => S(i));
  for (const name of ['from', 'to']) {
    const bound = v[name];
    if (typeof bound === 'string') {
      cells.push(['bound', bound]);
      labels.push(name);
    }
  }
  const tones = cells.map((r, i) => r.map(() => (i === cur && i < rows.length ? ('on' as const) : i >= rows.length ? ('muted' as const) : ids.includes(r[0] ?? '') ? ('done' as const) : ('plain' as const))));
  if (cells.length === 0) return gridViz([['', '(no logs yet)']], { colLabels: ['id', 'timestamp'], rowLabels: ['-'], depsLabel: 'stored logs' });
  return gridViz(cells, { tones, rowLabels: labels, colLabels: ['id', 'timestamp'], current: cur >= 0 && cur < rows.length ? [cur, 1] : null, depsLabel: 'stored logs; matches so far are marked done' });
}

const driverNotes = [
  header,
  N(2, 'Creates the LogSystem object, sys.', 'Every operation is a method call on this one object.', 'new runs the constructor, which sets up empty storage.', 'Plain functions over a global list would hide the class the problem asks for.', 'The first call of any design problem: build the object.'),
  N(3, 'Starts an empty list, out, for the answer of each call.', 'The judge checks every call\'s answer in order.', 'Each pass of the loop pushes one answer.', 'Printing inside the loop would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next operation and its arguments a, b, c.', 'Operations must run in the given order.', 'For put, a is the id and b the timestamp; for get, a, b, c are start, end and granularity.', 'Named objects per operation read better but need more parsing code.', 'Replaying a script of method calls.'),
  N(5, 'Checks whether this operation is a put.', 'Each operation maps to its own method.', 'The name is compared with put.', 'A lookup table from name to method would also dispatch it.', 'Routing a command to its handler.'),
  N(6, 'Calls put(id, timestamp) and stores its answer (null).', 'put returns nothing, which the judge records as null.', 'The method stores the log; push saves the null.', 'Skipping the push would misalign answers with operations.', 'Running a void method in a call script.'),
  N(8, 'Calls retrieve(start, end, granularity) and stores the ids it returns.', 'Not a put, so it is a retrieve query.', 'The returned list goes into out as one answer.', 'Flattening the ids into out would lose which query found them.', 'Running a query method in a call script.'),
  N(11, 'Returns the answers, one per operation.', 'Every call has run.', 'out holds null or an id list per operation.', 'Returning only the query answers would lose their positions.', 'The end of a replayed call script.'),
  N(13, 'Declares the LogSystem class.', 'The problem asks for an object that remembers logs between calls.', 'The class body holds only methods; storage is set in the constructor.', 'A closure returning functions would also work in JavaScript.', 'Design questions that keep state behind methods.'),
  N(14, 'Runs when a new LogSystem is created.', 'The system starts with no logs.', 'Takes no arguments.', 'Lazy creation on the first put is possible but needs extra checks.', 'Setting up an object\'s state once.'),
  N(15, 'Creates the empty list of stored logs.', 'Every put adds one log and every retrieve reads them.', 'A plain array of pairs.', 'A map keyed by id would not help: queries are by time, not by id.', 'Choosing storage to fit the query.'),
];

const DRIVER = `function solve({ ops }) {
  const sys = new LogSystem();
  const out = [];
  for (const [op, a, b, c] of ops) {
    if (op === 'put') {
      out.push(sys.put(a, b));
    } else {
      out.push(sys.retrieve(a, b, c));
    }
  }
  return out;
}
class LogSystem {
  constructor() {
    this.logs = [];`;

export const designLogStorageSystem = problem<In, Array<number[] | null>>({
  id: 'design-log-storage-system',
  title: 'Design Log Storage System',
  source: restCredit(527, 'Design Log Storage System', [
    page('TakeUForward practice page: "Design Log Storage System"', 'https://takeuforward.org/practice/dsa/design-log-storage-system'),
    doocs(635, 'Design Log Storage System'),
    leetcode('design-log-storage-system', 635, 'Design Log Storage System'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0527'],
  fields: [
    { name: 'ops', label: 'Operations', hint: 'One per line: "put id timestamp" or "get start end granularity". Timestamps look like 2016:03:14:09:26:53; granularity is Year, Month, Day, Hour, Minute or Second. Ids 1–99, each used once. 1 to 8 operations.', multiline: true },
  ],
  limits: '1–8 operations; ids 1–99, all different; years 2000–2017, months 01–12, days 01–31, hours 00–23, minutes and seconds 00–59. (The original allows ids up to 500 and 500 calls; eight keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  oracle({ ops }) {
    const stored: Array<[number, string]> = [];
    return ops.map((o) => {
      if (o[0] === 'put') {
        stored.push([o[1], o[2]]);
        return null;
      }
      const L = CUT[o[3]];
      const lo = o[1].slice(0, L);
      const hi = o[2].slice(0, L);
      return stored.filter(([, ts]) => ts.slice(0, L) >= lo && ts.slice(0, L) <= hi).map(([id]) => id).sort((p, q) => p - q);
    });
  },
  format: (o) => `[${o.map((x) => (x === null ? 'null' : `[${x.map(S).join(', ')}]`)).join(', ')}]`,
  pic,
  brute: {
    name: 'Split into numbers, compare field by field',
    idea: 'Store each log as its id and its six numbers. For a query, turn start and end into numbers too and compare every stored log with both, field by field, looking only at the fields down to the granularity. Every query looks at every log.',
    watch: ['op', 'a', 'b', 'c', 'out', 'this.logs', 'g', 's', 'e', 'ids', 'id', 'parts', 'lowOk', 'highOk', 'f'],
    listing: `${DRIVER}
    this.fields = ['Year', 'Month', 'Day', 'Hour', 'Minute', 'Second'];
  }
  put(id, timestamp) {
    this.logs.push([id, timestamp.split(':').map(Number)]);
    return null;
  }
  retrieve(start, end, granularity) {
    const g = this.fields.indexOf(granularity) + 1;
    const s = start.split(':').map(Number);
    const e = end.split(':').map(Number);
    const ids = [];
    let lowOk = false;
    let highOk = false;
    for (const [id, parts] of this.logs) {
      lowOk = this.compare(parts, s, g) >= 0;
      highOk = this.compare(parts, e, g) <= 0;
      if (lowOk && highOk) {
        ids.push(id);
      }
    }
    return ids.sort((p, q) => p - q);
  }
  compare(x, y, g) {
    for (let f = 0; f < g; f++) {
      if (x[f] !== y[f]) {
        return x[f] - y[f];
      }
    }
    return 0;
  }
}`,
    notes: [
      ...driverNotes,
      N(16, 'Lists the granularity names from coarsest to finest.', 'A granularity\'s position says how many fields a comparison looks at.', 'Year is field 1, Second is field 6.', 'A switch from name to count would be longer.', 'Turning a name into a number with a table.'),
      N(18, 'Defines put(id, timestamp).', 'Each log must be stored for later queries.', 'Receives the id and the timestamp text.', 'Parsing at query time instead would repeat the work for every query.', 'An insert method.'),
      N(19, 'Stores the id with the timestamp split into six numbers.', 'Numbers can be compared field by field later.', 'split(\':\') cuts the text; map(Number) turns each piece into a number.', 'Keeping the text and comparing strings is the faster idea, used later.', 'Preparing data at insert time.'),
      N(20, 'Returns null, since put answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answers plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
      N(22, 'Defines retrieve(start, end, granularity).', 'It returns the ids of logs inside the time range.', 'Receives two timestamps and a granularity name.', 'Precomputing answers is impossible: queries are unknown in advance.', 'A range query method.'),
      N(23, 'Works out g, how many fields to compare.', 'Fields finer than the granularity are ignored.', 'indexOf gives 0 for Year, so + 1 gives the field count.', 'Comparing all six fields would ignore the granularity.', 'Turning a name into a count.'),
      N(24, 'Splits start into six numbers.', 'It is compared field by field with each log.', 'split then map(Number).', 'Comparing text of different lengths would need care.', 'Parsing a query bound.'),
      N(25, 'Splits end into six numbers.', 'It is the upper bound of the range.', 'split then map(Number).', 'Same as the line above, for the other bound.', 'Parsing a query bound.'),
      N(26, 'Starts the list of matching ids.', 'Every log in range adds its id.', 'A plain empty array.', 'Counting only would lose which logs matched.', 'Collecting matches.'),
      N(27, 'Declares lowOk: is the log at or after start?', 'Declared before the loop so the panel shows it on every step.', 'Set once per log.', 'Calling compare inside the if would run it twice for the record.', 'Saving a test result in a variable.'),
      N(28, 'Declares highOk: is the log at or before end?', 'Declared before the loop so the panel shows it on every step.', 'Set once per log.', 'Calling compare inside the if would run it twice for the record.', 'Saving a test result in a variable.'),
      N(29, 'Visits every stored log.', 'Any log may fall in the range; nothing is ordered.', 'Destructures each pair into id and parts.', 'Keeping logs sorted would allow skipping; that is the optimal idea.', 'A full scan over unordered data.'),
      N(30, 'Checks that the log is not before start.', 'Logs earlier than start are outside the range.', 'compare returns a negative number when the log is earlier.', 'Comparing only the year would ignore finer granularities.', 'Lower-bound test of a range.'),
      N(31, 'Checks that the log is not after end.', 'Logs later than end are outside the range.', 'compare returns a positive number when the log is later.', 'Using < 0 would make the end exclusive; the range is inclusive.', 'Upper-bound test of a range.'),
      N(32, 'Checks that both bounds hold.', 'The range is inclusive at both ends.', 'Both saved flags must be true.', 'Testing each bound in its own if works too.', 'Range membership.'),
      N(33, 'Records this log\'s id as a match.', 'It falls inside the range at this granularity.', 'push adds the id.', 'Adding the timestamp too would answer a different question.', 'Collecting matches.'),
      N(36, 'Returns the matching ids in increasing order.', 'A fixed order makes the answer easy to check; this version sorts ids ascending.', 'sort with p - q orders numbers.', 'Insertion order is what some versions return; the order is a stated choice here.', 'Making an answer deterministic.'),
      N(38, 'Defines compare(x, y, g): which of two timestamps is earlier in the first g fields?', 'Both bounds need the same comparison.', 'Returns negative, zero or positive, like a sort comparator.', 'Two separate before/after helpers would duplicate the loop.', 'A lexicographic comparison of number lists.'),
      N(39, 'Steps f over the first g fields.', 'Coarser fields decide first; finer ones only matter on a tie.', 'f runs from 0 to g - 1.', 'Comparing all six would ignore the granularity.', 'Comparing field by field.'),
      N(40, 'Checks whether this field differs.', 'The first differing field decides the order.', 'Compares x[f] and y[f].', 'Continuing after a difference would let finer fields override coarser ones.', 'Lexicographic comparison.'),
      N(41, 'Returns the difference of the deciding field.', 'Its sign says which timestamp is earlier.', 'x[f] - y[f] is negative when x is earlier.', 'Returning -1 or 1 works the same.', 'Comparator results.'),
      N(44, 'Returns 0: the two agree in every compared field.', 'Equal at this granularity counts as inside the range.', '0 passes both >= 0 and <= 0 tests.', 'Returning 1 would wrongly push equal logs out of the range.', 'The tie case of a comparator.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each retrieve compares every one of the n stored logs with both bounds, up to six fields each, so O(n) per query (plus sorting the matches). put is O(1). The logs take O(n) memory.' },
  },
  optimal: {
    name: 'Keep logs ordered by time, binary-search the range',
    idea: 'Fixed-width, zero-padded timestamps sort as text in time order. Keep the logs in a list ordered by timestamp (an ordered set; here a sorted array with binary-search insert). For a query, cut start and end at the granularity and pad them to the smallest and largest possible full timestamps, binary-search the first log at or after the low bound, and read logs until one passes the high bound.',
    watch: ['op', 'a', 'b', 'c', 'out', 'this.logs', 'len', 'from', 'to', 'ids', 'k', 'ts', 'lo', 'hi', 'mid'],
    listing: `${DRIVER}
    this.cut = { Year: 4, Month: 7, Day: 10, Hour: 13, Minute: 16, Second: 19 };
  }
  put(id, timestamp) {
    this.logs.splice(this.lowerBound(timestamp), 0, [timestamp, id]);
    return null;
  }
  retrieve(start, end, granularity) {
    const len = this.cut[granularity];
    const from = start.slice(0, len) + '0000:00:00:00:00:00'.slice(len);
    const to = end.slice(0, len) + '9999:99:99:99:99:99'.slice(len);
    const ids = [];
    let k = this.lowerBound(from);
    while (k < this.logs.length && this.logs[k][0] <= to) {
      ids.push(this.logs[k][1]);
      k++;
    }
    return ids.sort((p, q) => p - q);
  }
  lowerBound(ts) {
    let lo = 0;
    let hi = this.logs.length;
    let mid = 0;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      if (this.logs[mid][0] < ts) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    return lo;
  }
}`,
    notes: [
      ...driverNotes,
      N(16, 'Records how many characters each granularity keeps.', '"2016:03:14" is the Day prefix: 10 characters. Cutting text is all a query needs.', 'An object from name to prefix length; Year 4 up to Second 19.', 'Splitting into numbers, as the brute force does, costs more per log.', 'A lookup table instead of branching.'),
      N(18, 'Defines put(id, timestamp).', 'Each log must be stored in time order.', 'Receives the id and the timestamp text.', 'Appending and sorting later would cost a sort per query.', 'Ordered insert into a sorted list.'),
      N(19, 'Inserts [timestamp, id] at its place in time order.', 'Queries can then find a time range by binary search.', 'lowerBound finds the slot; splice inserts without removing.', 'A balanced tree (TreeMap) would insert in O(log n) without shifting the array.', 'Binary-search insert into a sorted array.'),
      N(20, 'Returns null, since put answers nothing.', 'The judge records void calls as null.', 'An explicit null keeps the answers plain data.', 'Returning undefined would print differently from null.', 'Void methods in a recorded call script.'),
      N(22, 'Defines retrieve(start, end, granularity).', 'It returns the ids of logs inside the range.', 'Receives two timestamps and a granularity name.', 'Scanning every log works but ignores the order kept by put.', 'A range query over an ordered set.'),
      N(23, 'Looks up how many characters the granularity keeps.', 'Everything after that prefix must be ignored.', 'this.cut maps the name to a length.', 'indexOf over a list of names then a formula also works.', 'Table lookup instead of branching.'),
      N(24, 'Builds from, the earliest full timestamp with start\'s prefix.', 'Any log with that prefix or later is at or after the low bound.', 'Keeps start\'s prefix and fills the rest with zeros from a template.', 'Comparing only prefixes would need cutting every log, as the doocs version does.', 'Padding a range bound to its smallest value.'),
      N(25, 'Builds to, the latest full timestamp with end\'s prefix.', 'Any log with end\'s prefix sorts at or before it.', 'Keeps end\'s prefix and fills the rest with 9s, which beat every real digit.', 'Padding with real maxima (12, 31, 23, 59) also works but needs care.', 'Padding a range bound to its largest value.'),
      N(26, 'Starts the list of matching ids.', 'Every log in range adds its id.', 'A plain empty array.', 'Counting only would lose which logs matched.', 'Collecting matches.'),
      N(27, 'Finds k, the first log at or after from.', 'Every earlier log is outside the range; there is no need to look at them.', 'Binary search with lowerBound.', 'A scan from 0 would look at every earlier log.', 'Jumping to the start of a range.'),
      N(28, 'Reads logs while they are not past to.', 'Logs are in time order, so the first one past to ends the range.', 'Checks k is in the list and the log\'s timestamp text is <= to.', 'Testing every remaining log would ignore the order.', 'Walking a range of an ordered set.'),
      N(29, 'Records this log\'s id.', 'It lies between from and to.', 'logs[k][1] is the id of the pair.', 'Recording the timestamp too would answer a different question.', 'Collecting matches.'),
      N(30, 'Moves to the next log in time order.', 'The range may hold more logs.', 'k grows by one, to the next log in order.', 'Binary-searching to again is possible but no faster once matches are listed.', 'Advancing through a range.'),
      N(32, 'Returns the matching ids in increasing order.', 'The answer order is fixed as ascending ids so it is easy to check.', 'sort with p - q orders numbers.', 'Returning in time order is the other common choice; this version states ascending ids.', 'Making an answer deterministic.'),
      N(34, 'Defines lowerBound(ts): the first position whose timestamp is not before ts.', 'Both put and retrieve need that position.', 'Binary search over the ordered logs.', 'A linear scan would find it in O(n) steps.', 'The core search of a sorted-array ordered set.'),
      N(35, 'Starts the window at the first position.', 'The answer may be anywhere from 0 to length.', 'lo is the left edge.', 'Starting at -1 is another convention.', 'Initialising a binary search.'),
      N(36, 'Ends the window just past the last position.', 'ts may belong after every stored log.', 'Half-open window [lo, hi).', 'length - 1 would miss the "after everything" slot.', 'Half-open binary search bounds.'),
      N(37, 'Declares mid, the middle of the window.', 'Declared before the loop so the panel shows it on every step.', 'Set at the top of each pass.', 'A const inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(38, 'Halves the window until it is empty.', 'When lo meets hi, lo is the answer.', 'Each pass drops half of the window.', 'lo <= hi belongs to the closed-window version.', 'The loop of a lower-bound search.'),
      N(39, 'Picks the middle position.', 'Comparing in the middle drops half the window.', '>> 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) is the same.', 'Choosing the probe of a binary search.'),
      N(40, 'Checks whether the middle log is earlier than ts.', 'Then the answer is to the right of mid.', 'Compares timestamp texts; fixed width makes text order equal time order.', 'Parsing to numbers first would be slower and is not needed.', 'Comparing zero-padded strings.'),
      N(41, 'Moves the left edge past mid.', 'Everything up to mid is earlier than ts.', 'lo becomes mid + 1.', 'lo = mid could loop forever on two elements.', 'Shrinking a binary-search window from the left.'),
      N(43, 'Moves the right edge to mid.', 'mid itself may be the answer.', 'hi becomes mid, keeping it in the window.', 'hi = mid - 1 could skip the answer.', 'Shrinking a binary-search window from the right.'),
      N(46, 'Returns the found position.', 'lo is the first log not earlier than ts.', 'lo and hi have met.', 'Returning -1 for "none" is unneeded: length means "after all".', 'The end of a lower-bound search.'),
    ],
    complexity: { time: 'O(log n + m log m)', space: 'O(n)', reason: 'A retrieve binary-searches the start in O(log n) and reads only the m matching logs, then sorts their ids. A put binary-searches in O(log n) (a tree also inserts in O(log n); this array shifts entries on splice). The logs take O(n) memory.' },
  },
  teaching: {
    statement: 'Build a LogSystem. put(id, timestamp) stores a log; the timestamp is text "Year:Month:Day:Hour:Minute:Second" with two-digit fields after the four-digit year. retrieve(start, end, granularity) returns the ids of all stored logs whose time lies between start and end, both included, when every field finer than the granularity is ignored. This version returns the ids in increasing order.',
    inputFormat: 'ops: one call per line — "put id timestamp" or "get start end granularity" (granularity: Year, Month, Day, Hour, Minute or Second). Ids are all different.',
    outputFormat: 'A list with one entry per call: null for each put, and the list of matching ids (ascending) for each get.',
    intuition: 'Because every field has a fixed width and leading zeros, timestamps sort as text exactly as they sort in time. Ignoring the finer fields is the same as cutting the text at a fixed length. So a range query is a range of text, and an ordered list finds a text range by binary search.',
    bruteForce: 'Store logs as numbers; for a query, compare every log with start and end field by field up to the granularity. O(n) per query.',
    optimal: 'Keep logs ordered by timestamp text. Pad start\'s prefix with 0s and end\'s prefix with 9s to get two full bounds; binary-search the first log at or after the low bound and read until the high bound. O(log n + m) per query, plus sorting the m ids.',
    edgeCases: ['Hour, minute and second can be 00: zero-padding keeps text order correct.', 'start later than end gives an empty list.', 'A log exactly equal to a bound at the granularity counts (both ends inclusive).', 'A query before any put returns an empty list.'],
    mistakes: ['Comparing all six fields and ignoring the granularity.', 'Making the end exclusive.', 'Padding the end with zeros, which drops logs later in the same hour/day/month.'],
    hints: ['How do "2016:03:14:09:26:53" and "2016:03:14:22:05:00" compare as plain text, and why does that match time order?', 'Ignoring every field after Day means keeping how many characters?'],
    interview: 'Ask about the answer order and whether ids repeat. Point out that zero-padded fixed-width strings compare like times, so either prefix comparison (O(n) per query, O(1) put) or an ordered map with a range lookup (O(log n) put, O(log n + m) query) works.',
  },
  examples: [
    { name: 'Three logs, three granularities', raw: { ops: 'put 1 2016:03:14:09:26:53\nput 2 2016:03:14:22:05:00\nput 3 2015:12:31:23:59:59\nget 2016:03:14:00:00:00 2016:03:14:23:59:59 Day\nget 2015:06:01:00:00:00 2016:01:01:00:00:00 Year\nget 2016:03:14:09:40:00 2016:03:14:21:00:00 Hour' }, why: 'Day keeps logs 1 and 2. Year 2015–2016 keeps all three, listed as ids 1, 2, 3 although log 3 is the earliest. Hour 09–21 keeps only log 1 (minute 26 is before minute 40, but minutes are ignored).' },
    { name: 'Zero hours and exact seconds', raw: { ops: 'put 4 2001:07:04:00:00:00\nput 9 2001:07:04:00:30:00\nget 2001:07:04:00:00:59 2001:07:04:00:29:00 Minute\nget 2001:07:04:00:30:00 2001:07:04:00:30:00 Second' }, why: 'Hour 00 and minute 00 are valid values. At Minute granularity only log 4 falls in 00:00–00:29; a Second query equal to log 9\'s time finds it.' },
    { name: 'Empty answers', raw: { ops: 'get 2005:01:01:00:00:00 2006:01:01:00:00:00 Month\nput 5 2010:10:10:10:10:10\nget 2011:01:01:00:00:00 2009:01:01:00:00:00 Year' }, why: 'A query before any put finds nothing, and a start later than the end is an empty range.' },
  ],
  generate(rand) {
    const stamp = (): string => [randInt(rand, 2000, 2002), randInt(rand, 1, 3), randInt(rand, 1, 3), randInt(rand, 0, 2), randInt(rand, 0, 2), randInt(rand, 0, 2)].map((x, i) => (i === 0 ? S(x) : pad(x))).join(':');
    const n = randInt(rand, 1, MAX_OPS);
    const used = new Set<number>();
    const lines: string[] = [];
    for (let i = 0; i < n; i++) {
      if (rand() < 0.55) {
        let id = randInt(rand, 1, 99);
        while (used.has(id)) id = randInt(rand, 1, 99);
        used.add(id);
        lines.push(`put ${S(id)} ${stamp()}`);
      } else {
        let s = stamp();
        let e = stamp();
        if (s > e && rand() < 0.8) [s, e] = [e, s];
        lines.push(`get ${s} ${e} ${GRANS[randInt(rand, 0, 5)] ?? 'Year'}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
