import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Op = ['update', number, number] | ['current'] | ['maximum'] | ['minimum'];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_TS = 20;
const MAX_PRICE = 99;

const header = solveNote(
  'creates one StockPrice tracker, replays every operation on it and returns the answer of every current, maximum and minimum call',
  'ops, a list such as ["update", 3, 40], ["current"], ["maximum"] or ["minimum"]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions over a stream of records where a later record may correct an earlier one.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "update 3 40", "current", "maximum" or "minimum".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const isInt = (s: string | undefined, lo: number, hi: number): boolean => s !== undefined && /^\d+$/.test(s) && Number(s) >= lo && Number(s) <= hi;
  const ops: Op[] = [];
  let updates = 0;
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const word = p[0] === 'max' ? 'maximum' : p[0] === 'min' ? 'minimum' : p[0];
    if (word === 'update') {
      if (p.length !== 3) return err('ops', `${at}: write update <timestamp> <price>.`);
      if (!isInt(p[1], 1, MAX_TS)) return err('ops', `${at}: the timestamp must be a whole number from 1 to ${S(MAX_TS)}.`);
      if (!isInt(p[2], 1, MAX_PRICE)) return err('ops', `${at}: the price must be a whole number from 1 to ${S(MAX_PRICE)}.`);
      ops.push(['update', Number(p[1]), Number(p[2])]);
      updates++;
    } else if (word === 'current' || word === 'maximum' || word === 'minimum') {
      if (p.length !== 1) return err('ops', `${at}: ${word} takes nothing after it.`);
      if (updates === 0) return err('ops', `${at}: ${word} may only be called after at least one update.`);
      ops.push([word]);
    } else {
      return err('ops', `${at}: start with update, current, maximum or minimum.`);
    }
  }
  return { ok: true, input: { ops } };
}

function priceTable(m: unknown): Array<readonly [string, string]> {
  return m instanceof Map ? [...(m as Map<number, number>)].sort((x, y) => x[0] - y[0]).map(([ts, pr]) => [`t=${S(ts)}`, S(pr)] as const) : [];
}

function tableViz(v: Readonly<Record<string, unknown>>): Viz {
  const ts = typeof v['timestamp'] === 'number' ? v['timestamp'] : null;
  const table = priceTable(v['this.price'] ?? v['sp.price']);
  return hashViz([], table, null, ts === null ? null : `t=${S(ts)}`, ts === null ? null : true);
}

export const stockPriceFluctuation = problem<In, number[]>({
  id: 'stock-price-fluctuation',
  title: 'Stock Price Fluctuation',
  source: restCredit(1374, 'Stock Price Fluctuation', [
    page('TakeUForward practice page: "Stock Price Fluctuation"', 'https://takeuforward.org/practice/dsa/stock-price-fluctuation'),
    doocs(2034, 'Stock Price Fluctuation'),
    leetcode('stock-price-fluctuation', 2034, 'Stock Price Fluctuation'),
  ]),
  family: 'heap',
  catalogueIds: ['t1374'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "update <timestamp> <price>", "current", "maximum" (or max), "minimum" (or min). Timestamps 1 to ${S(MAX_TS)}, prices 1 to ${S(MAX_PRICE)}; queries only after the first update. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; timestamps 1–${S(MAX_TS)}; prices 1–${S(MAX_PRICE)}. (The original allows timestamps and prices up to 10⁹ and 10⁵ calls.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const answers: number[] = [];
    ops.forEach((op, k) => {
      if (op[0] === 'update') return;
      const before = ops.slice(0, k);
      const stamps = [...new Set(before.flatMap((e) => (e[0] === 'update' ? [e[1]] : [])))];
      const priceAt = (ts: number): number => {
        for (let j = before.length - 1; j >= 0; j--) {
          const e = before[j];
          if (e !== undefined && e[0] === 'update' && e[1] === ts) return e[2];
        }
        return 0;
      };
      const prices = stamps.map(priceAt).sort((x, y) => x - y);
      if (op[0] === 'current') answers.push(priceAt(Math.max(...stamps)));
      else if (op[0] === 'maximum') answers.push(prices[prices.length - 1] ?? 0);
      else answers.push(prices[0] ?? 0);
    });
    return answers;
  },
  format: (o) => (o.length === 0 ? '(no queries)' : o.map(S).join(', ')),
  pic: (v) => tableViz(v),
  brute: {
    name: 'A map of timestamps; scan it for max and min',
    idea: 'Keep a map from timestamp to its latest price and remember the largest timestamp seen. current is one lookup; maximum and minimum walk every stored price. Corrections are free (the map simply overwrites), but each max or min query costs time proportional to the number of timestamps.',
    watch: ['sp', 'out', 'op', 'timestamp', 'price', 'best', 'p', 'this.price', 'this.latest'],
    listing: `function solve({ ops }) {
  const sp = new StockPrice();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'update') {
      sp.update(op[1], op[2]);
    } else if (op[0] === 'current') {
      out.push(sp.current());
    } else if (op[0] === 'maximum') {
      out.push(sp.maximum());
    } else {
      out.push(sp.minimum());
    }
  }
  return out;
}
class StockPrice {
  constructor() {
    this.price = new Map();
    this.latest = 0;
  }
  update(timestamp, price) {
    this.price.set(timestamp, price);
    this.latest = Math.max(this.latest, timestamp);
  }
  current() {
    return this.price.get(this.latest);
  }
  maximum() {
    let best = 0;
    for (const p of this.price.values()) {
      best = Math.max(best, p);
    }
    return best;
  }
  minimum() {
    let best = Infinity;
    for (const p of this.price.values()) {
      best = Math.min(best, p);
    }
    return best;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the StockPrice object, sp.', 'Every operation must reach the same object, which remembers every price.', 'new runs the constructor once, before any operation.', 'Loose maps inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of query answers.', 'current, maximum and minimum return numbers; update returns nothing.', 'Each query pushes one number.', 'Recording null for every update would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a query sees only the updates before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is an update.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Records the price at that timestamp.', 'It may be a new point or a correction of an old one.', 'Passes the timestamp and the price; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op asks for the current price.', 'current reads the price at the latest timestamp.', 'Reached only when the op is not an update.', 'Separate ifs for each name would repeat tests.', 'The middle arms of an if-chain dispatch.'),
      N(8, 'Asks for the current price and saves it.', 'The judge checks this number.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(9, 'Takes this branch when op asks for the maximum.', 'maximum reads the highest price still on record.', 'Reached only when the earlier tests failed.', 'Separate ifs for each name would repeat tests.', 'The middle arms of an if-chain dispatch.'),
      N(10, 'Asks for the highest price and saves it.', 'The judge checks this number.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(12, 'Asks for the lowest price and saves it.', 'Only minimum is left once the other names are ruled out.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(15, 'Returns every query answer, in order.', 'All operations have been replayed.', 'out holds one number per query.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(17, 'Declares the StockPrice class.', 'The problem asks for an object that keeps prices between calls.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure over a map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(18, 'Runs when a new StockPrice object is created.', 'The tracker must start with no prices.', 'It takes no arguments.', 'Creating the map lazily adds a check to every call.', 'Setting up an object\'s state once.'),
      N(19, 'Starts this.price, from timestamp to its latest price.', 'A correction for a timestamp must replace the old price, not sit beside it.', 'A Map keyed by timestamp; set overwrites.', 'An array indexed by timestamp is impossible when timestamps reach 10⁹.', 'Keeping the latest value per key.'),
      N(20, 'Starts this.latest, the largest timestamp seen, at 0.', 'current asks for the price at the newest timestamp, not the newest update.', 'Every real timestamp is at least 1, so 0 means "none yet".', 'Scanning the map for its largest key each time would cost O(n).', 'Tracking a running maximum of keys.'),
      N(22, 'Defines update(timestamp, price).', 'The judge calls it for each price record, new or corrected.', 'It receives the timestamp and the price.', 'Returning the old price would go beyond the interface.', 'A write method of a design class.'),
      N(23, 'Stores the price under its timestamp.', 'A repeated timestamp means the earlier price was wrong and must be replaced.', 'set overwrites any old value.', 'Keeping both values would make max and min count a wrong price.', 'Last write wins per key.'),
      N(24, 'Keeps this.latest as the largest timestamp so far.', 'Records can arrive out of order; an older timestamp must not become "current".', 'Math.max of the old latest and the new timestamp.', 'Setting latest = timestamp would break on out-of-order records.', 'Updating a running maximum.'),
      N(26, 'Defines current().', 'The judge calls it to read the latest known price.', 'It takes nothing and returns a price.', 'Caching the current price would go stale when the latest timestamp is corrected.', 'A query method of a design class.'),
      N(27, 'Returns the price stored at the largest timestamp.', 'That timestamp\'s price is the current one, including any correction.', 'One map lookup, O(1).', 'Returning the last updated price is wrong when records arrive out of order.', 'Reading the value of the newest key.'),
      N(29, 'Defines maximum().', 'The judge calls it to read the highest price on record.', 'It takes nothing and returns a price.', 'Keeping a single running maximum fails when the maximum is corrected down.', 'A query method of a design class.'),
      N(30, 'Starts best at 0, below every price.', 'Every real price is at least 1, so the first one replaces it.', 'A sentinel for a running maximum.', 'Starting at -Infinity also works.', 'Seeding a running maximum.'),
      N(31, 'Takes the next stored price p.', 'Any stored price could be the highest, so all are checked.', 'values() walks the map\'s prices, one per timestamp.', 'A max-heap answers without this scan (the optimal version).', 'A full scan for an extreme value.'),
      N(32, 'Keeps the larger of best and p.', 'best must end as the highest price.', 'Math.max returns the bigger number.', 'An if with a comparison does the same.', 'Updating a running maximum.'),
      N(34, 'Returns the highest price.', 'Every stored price has been seen.', 'best holds the largest one.', 'Returning its timestamp would answer a different question.', 'The end of a maximum scan.'),
      N(36, 'Defines minimum().', 'The judge calls it to read the lowest price on record.', 'It takes nothing and returns a price.', 'Keeping a single running minimum fails when the minimum is corrected up.', 'A query method of a design class.'),
      N(37, 'Starts best at Infinity, above every price.', 'The first stored price replaces it.', 'A sentinel for a running minimum.', 'Starting at a large constant would break if prices were bigger.', 'Seeding a running minimum.'),
      N(38, 'Takes the next stored price p.', 'Any stored price could be the lowest, so all are checked.', 'values() walks the map\'s prices, one per timestamp.', 'A min-heap answers without this scan (the optimal version).', 'A full scan for an extreme value.'),
      N(39, 'Keeps the smaller of best and p.', 'best must end as the lowest price.', 'Math.min returns the smaller number.', 'An if with a comparison does the same.', 'Updating a running minimum.'),
      N(41, 'Returns the lowest price.', 'Every stored price has been seen.', 'best holds the smallest one.', 'Returning its timestamp would answer a different question.', 'The end of a minimum scan.'),
    ],
    complexity: { time: 'O(1) per update and current, O(n) per maximum and minimum', space: 'O(n)', reason: 'The map holds one price per distinct timestamp (n of them); maximum and minimum scan all of them.' },
  },
  optimal: {
    name: 'Map plus two heaps with lazy deletion',
    idea: 'Keep the timestamp → price map and the latest timestamp as before. Also push every update as [price, timestamp] onto a min-heap and as [-price, timestamp] onto a second min-heap (a max-heap in disguise). Old, corrected entries are not removed at once; when a query finds a top entry whose price no longer matches the map, it pops it and looks again. Each entry is popped at most once.',
    watch: ['sp', 'out', 'op', 'timestamp', 'price', 'heap', 'sign', 'x', 'a', 'i', 'p', 'last', 'c', 'this.price', 'this.latest', 'this.low', 'this.high', 'this.a'],
    pic(v) {
      const a = Array.isArray(v['a']) ? v['a'] : Array.isArray(v['this.a']) ? v['this.a'] : (v['heap'] as { a?: unknown } | undefined)?.a;
      if (!Array.isArray(a)) return tableViz(v);
      const values: number[] = (a as unknown[]).map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? Math.abs(e[0]) : 0));
      const highlight: number[] = ['i', 'p', 'c'].flatMap((k): number[] => (typeof v[k] === 'number' && (v[k] as number) < values.length ? [v[k] as number] : []));
      const out: number[] = Array.isArray(v['out']) ? (v['out'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
      return { kind: 'heap', values, highlight, pending: priceTable(v['this.price'] ?? v['sp.price']).map(([k, x]) => `${k}: ${x}`), output: out };
    },
    listing: `function solve({ ops }) {
  const sp = new StockPrice();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'update') {
      sp.update(op[1], op[2]);
    } else if (op[0] === 'current') {
      out.push(sp.current());
    } else if (op[0] === 'maximum') {
      out.push(sp.maximum());
    } else {
      out.push(sp.minimum());
    }
  }
  return out;
}
class StockPrice {
  constructor() {
    this.price = new Map();
    this.latest = 0;
    this.low = new MinHeap();
    this.high = new MinHeap();
  }
  update(timestamp, price) {
    this.price.set(timestamp, price);
    this.latest = Math.max(this.latest, timestamp);
    this.low.push([price, timestamp]);
    this.high.push([-price, timestamp]);
  }
  current() {
    return this.price.get(this.latest);
  }
  maximum() {
    return -this.clean(this.high, -1)[0];
  }
  minimum() {
    return this.clean(this.low, 1)[0];
  }
  clean(heap, sign) {
    while (heap.a[0][0] * sign !== this.price.get(heap.a[0][1])) {
      heap.pop();
    }
    return heap.a[0];
  }
}
class MinHeap {
  constructor() {
    this.a = [];
  }
  push(x) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0 && a[(i - 1) >> 1][0] > a[i][0]) {
      const p = (i - 1) >> 1;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
    }
    let i = 0;
    while (2 * i + 1 < a.length) {
      let c = 2 * i + 1;
      if (c + 1 < a.length && a[c + 1][0] < a[c][0]) {
        c++;
      }
      if (a[i][0] <= a[c][0]) {
        break;
      }
      [a[i], a[c]] = [a[c], a[i]];
      i = c;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Creates the StockPrice object, sp.', 'Every operation must reach the same object, which holds the map and both heaps.', 'new runs the constructor once, before any operation.', 'Loose structures inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of query answers.', 'current, maximum and minimum return numbers; update returns nothing.', 'Each query pushes one number.', 'Recording null for every update would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a query sees only the updates before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is an update.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Records the price at that timestamp.', 'It may be a new point or a correction of an old one.', 'Passes the timestamp and the price; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op asks for the current price.', 'current reads the price at the latest timestamp.', 'Reached only when the op is not an update.', 'Separate ifs for each name would repeat tests.', 'The middle arms of an if-chain dispatch.'),
      N(8, 'Asks for the current price and saves it.', 'The judge checks this number.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(9, 'Takes this branch when op asks for the maximum.', 'maximum reads the highest price still on record.', 'Reached only when the earlier tests failed.', 'Separate ifs for each name would repeat tests.', 'The middle arms of an if-chain dispatch.'),
      N(10, 'Asks for the highest price and saves it.', 'The judge checks this number.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(12, 'Asks for the lowest price and saves it.', 'Only minimum is left once the other names are ruled out.', 'The returned price is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(15, 'Returns every query answer, in order.', 'All operations have been replayed.', 'out holds one number per query.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(17, 'Declares the StockPrice class.', 'The problem asks for an object that keeps prices between calls.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure over the structures would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(18, 'Runs when a new StockPrice object is created.', 'The tracker must start with no prices and empty heaps.', 'It takes no arguments.', 'Creating the heaps lazily adds a check to every call.', 'Setting up an object\'s state once.'),
      N(19, 'Starts this.price, from timestamp to its latest price.', 'It is the truth that heap entries are checked against.', 'A Map keyed by timestamp; set overwrites.', 'An array indexed by timestamp is impossible when timestamps reach 10⁹.', 'Keeping the latest value per key.'),
      N(20, 'Starts this.latest, the largest timestamp seen, at 0.', 'current asks for the price at the newest timestamp.', 'Every real timestamp is at least 1, so 0 means "none yet".', 'A heap of timestamps would also work but is not needed.', 'Tracking a running maximum of keys.'),
      N(21, 'Creates this.low, a min-heap of [price, timestamp].', 'Its top is the lowest price ever pushed, valid or not.', 'A MinHeap ordered by the first item of each pair.', 'A balanced tree of prices with counts (an ordered multiset) allows true deletion instead.', 'A heap for a minimum under updates.'),
      N(22, 'Creates this.high, a min-heap of [-price, timestamp].', 'Negating the price turns the smallest key into the highest price.', 'The same MinHeap class, used with negative keys.', 'A second class with the comparison reversed would duplicate code.', 'A max-heap made from a min-heap.'),
      N(24, 'Defines update(timestamp, price).', 'The judge calls it for each price record, new or corrected.', 'It receives the timestamp and the price.', 'Returning the old price would go beyond the interface.', 'A write method of a design class.'),
      N(25, 'Stores the price under its timestamp.', 'A correction replaces the old price, which makes the old heap entries stale.', 'set overwrites any old value.', 'Searching the heaps to delete the old entry would cost O(n).', 'Last write wins per key.'),
      N(26, 'Keeps this.latest as the largest timestamp so far.', 'Records can arrive out of order; an older timestamp must not become "current".', 'Math.max of the old latest and the new timestamp.', 'Setting latest = timestamp would break on out-of-order records.', 'Updating a running maximum.'),
      N(27, 'Pushes [price, timestamp] onto the min-heap.', 'This price is now a candidate for the minimum.', 'The heap restores its order in O(log n).', 'Pushing only the price would make stale entries impossible to recognise.', 'Feeding a heap with key and identity.'),
      N(28, 'Pushes [-price, timestamp] onto the max-heap.', 'This price is now a candidate for the maximum.', 'The negated key puts the highest price on top.', 'Storing the plain price would need a reversed comparison.', 'Feeding a max-heap through negation.'),
      N(30, 'Defines current().', 'The judge calls it to read the latest known price.', 'It takes nothing and returns a price.', 'Caching the current price would go stale when the latest timestamp is corrected.', 'A query method of a design class.'),
      N(31, 'Returns the price stored at the largest timestamp.', 'That timestamp\'s price is the current one, including any correction.', 'One map lookup, O(1).', 'Returning the last updated price is wrong when records arrive out of order.', 'Reading the value of the newest key.'),
      N(33, 'Defines maximum().', 'The judge calls it to read the highest price on record.', 'It takes nothing and returns a price.', 'Scanning the map (the brute force) costs O(n).', 'A query method of a design class.'),
      N(34, 'Cleans the max-heap and returns the price on top.', 'After cleaning, the top entry is valid, and it holds the highest price.', 'clean returns [-price, timestamp]; negating its key gives the price back.', 'Popping the valid top would lose it for the next query.', 'Reading the top of a lazily cleaned heap.'),
      N(36, 'Defines minimum().', 'The judge calls it to read the lowest price on record.', 'It takes nothing and returns a price.', 'Scanning the map (the brute force) costs O(n).', 'A query method of a design class.'),
      N(37, 'Cleans the min-heap and returns the price on top.', 'After cleaning, the top entry is valid, and it holds the lowest price.', 'clean returns [price, timestamp]; its first item is the price.', 'Popping the valid top would lose it for the next query.', 'Reading the top of a lazily cleaned heap.'),
      N(39, 'Defines clean(heap, sign), shared by maximum and minimum.', 'Both heaps need the same "throw away stale tops" loop.', 'sign is 1 for the min-heap and -1 for the negated max-heap.', 'Two copies of the loop would differ only in the sign.', 'Lazy deletion from a heap.'),
      N(40, 'Keeps going while the top entry\'s price differs from the map.', 'Such an entry was corrected later; its price no longer exists.', 'key * sign turns the stored key back into a price; the map holds the true price.', 'Deleting stale entries at update time needs an indexed heap.', 'Checking a heap top against the source of truth.'),
      N(41, 'Pops the stale top.', 'It must never be reported, and it will never become valid again.', 'MinHeap.pop moves the last entry up and sifts it down.', 'Marking it stale and leaving it would loop forever.', 'Discarding an outdated heap entry.'),
      N(43, 'Returns the valid top entry.', 'Its price matches the map, and the heap order makes it the extreme one.', 'A heap never empties here: the current price of each timestamp was pushed and is valid.', 'Returning only the key would hide the timestamp.', 'The end of lazy cleaning.'),
      N(46, 'Declares MinHeap, a binary heap of [key, timestamp] pairs.', 'JavaScript has no built-in priority queue.', 'An array where each parent key is at most its children\'s keys.', 'A sorted array would make push O(n).', 'Hand-rolled priority queues in JS interviews.'),
      N(47, 'Runs when a new heap is created.', 'The heap starts empty.', 'It takes no arguments.', 'Building from a list with heapify is not needed here.', 'Setting up an object\'s state once.'),
      N(48, 'Starts this.a, the array holding the heap.', 'Index k has children 2k + 1 and 2k + 2 and parent (k - 1) >> 1.', 'this.a starts as an empty array.', 'Node objects with pointers would waste memory.', 'The array form of a binary heap.'),
      N(50, 'Defines push(x).', 'update adds one entry to each heap.', 'x is a [key, timestamp] pair.', 'Re-sorting the array after a push costs O(n log n).', 'Insertion into a binary heap.'),
      N(51, 'Takes a short name a for the heap\'s array.', 'The sift lines read it many times.', 'a is the same array as this.a, not a copy.', 'Writing this.a each time is longer to read.', 'A local alias for a field.'),
      N(52, 'Appends x at the end of the array.', 'The new entry starts at the bottom and moves up if needed.', 'push puts it at index a.length - 1.', 'Inserting at the right place directly would shift elements.', 'The first step of a sift-up.'),
      N(53, 'Sets i to the new entry\'s index.', 'i follows the entry as it rises.', 'The last index of the array.', 'Tracking the entry by value would fail with equal keys.', 'Starting a sift-up.'),
      N(54, 'Keeps rising while i has a parent with a larger key.', 'A parent must never be larger than its child.', 'The parent of i is (i - 1) >> 1.', 'Swapping on equal keys would only waste moves.', 'The loop of a sift-up.'),
      N(55, 'Sets p to the parent\'s index.', 'The swap and the next step both need it.', '(i - 1) >> 1 halves i - 1, rounding down.', 'Math.floor((i - 1) / 2) is the same.', 'Navigating to a parent in an array heap.'),
      N(56, 'Swaps the entry with its parent.', 'The smaller key belongs higher up.', 'Destructuring swaps the two array cells.', 'A temporary variable does the same in three lines.', 'The swap of a sift-up.'),
      N(57, 'Moves i up to the parent\'s position.', 'The entry now sits there and may need to rise again.', 'i becomes p, the parent index.', 'Recomputing from scratch would lose the entry\'s place.', 'Following an entry up a heap.'),
      N(60, 'Defines pop(), which removes the top entry.', 'clean throws away stale tops this way.', 'The last entry replaces the top and sinks to its place.', 'shift() would destroy the heap layout.', 'Removal from a binary heap.'),
      N(61, 'Takes a short name a for the heap\'s array.', 'The sift lines read it many times.', 'a is the same array as this.a, not a copy.', 'Writing this.a each time is longer to read.', 'A local alias for a field.'),
      N(62, 'Removes the last entry and keeps it as last.', 'It will fill the hole left by the top.', 'pop shortens the array by one.', 'Removing the top first would leave a hole at index 0.', 'The first step of a heap pop.'),
      N(63, 'Checks that entries remain after the removal.', 'If the removed entry was the only one, the heap is simply empty now.', 'a.length after the pop.', 'Skipping the check would put the removed entry back.', 'Guarding the one-element case of a pop.'),
      N(64, 'Moves the last entry into the top slot.', 'The old top is overwritten, which removes it.', 'A plain assignment at index 0.', 'Swapping first and last before popping is the same idea.', 'Filling the root of a heap after a pop.'),
      N(66, 'Sets i to 0, the position of the entry to sink.', 'The moved entry may be larger than its children.', 'Sinking starts at the root.', 'Starting elsewhere would leave the root unchecked.', 'Starting a sift-down.'),
      N(67, 'Keeps sinking while i has at least one child.', 'A leaf has nothing below it to compare with.', 'The left child of i is 2i + 1.', 'Checking the right child alone would miss lone left children.', 'The loop of a sift-down.'),
      N(68, 'Sets c to the left child.', 'The smaller child is the one that may move up.', 'c is 2 * i + 1, the left child.', 'Starting with the right child works with the test flipped.', 'Navigating to a child in an array heap.'),
      N(69, 'Checks for a right child with a smaller key.', 'The entry must swap with the smaller child to keep both subtrees in order.', 'Both tests; && stops before reading past the array.', 'Swapping with the larger child would break the heap.', 'Picking the smaller child.'),
      N(70, 'Moves c to the right child.', 'Its key is smaller than the left child\'s.', 'c grows by one, from 2i + 1 to 2i + 2.', 'Assigning 2 * i + 2 is the same.', 'Choosing the child to swap with.'),
      N(72, 'Checks whether the entry is already no larger than its smaller child.', 'Then the heap order holds and sinking stops.', 'Compares the keys only.', 'Using < would swap equal keys for nothing.', 'The stopping test of a sift-down.'),
      N(73, 'Stops sinking the entry here.', 'Nothing below is smaller.', 'break leaves the while loop.', 'A flag variable would do the same with more lines.', 'Ending a sift-down early.'),
      N(75, 'Swaps the entry with its smaller child.', 'The smaller key belongs higher up.', 'Destructuring swaps the two array cells.', 'A temporary variable does the same in three lines.', 'The swap of a sift-down.'),
      N(76, 'Moves i down to the child\'s position.', 'The entry now sits there and may need to sink again.', 'i becomes c, the child index.', 'Recomputing from scratch would lose the entry\'s place.', 'Following an entry down a heap.'),
    ],
    complexity: { time: 'O(log n) per call, amortised', space: 'O(n)', reason: 'update pushes onto two heaps in O(log n); each stale entry is popped at most once in its life, so the cleaning in queries is paid for by earlier pushes. Map and heaps hold one entry per update.' },
  },
  teaching: {
    statement: 'Prices of one stock arrive as (timestamp, price) records, not necessarily in time order, and a record for a timestamp already seen corrects (replaces) the earlier price. Design StockPrice with update(timestamp, price); current(), the price at the largest timestamp seen; maximum() and minimum(), the highest and lowest prices among all timestamps after corrections. Queries come only after at least one update. Here the input is a script of operations and the output lists every query\'s answer.',
    inputFormat: 'ops: lines such as "update 3 40", "current", "maximum", "minimum".',
    outputFormat: 'The numbers returned by current, maximum and minimum, in call order; "(no queries)" if there are none.',
    intuition: 'A map handles corrections and current at once. The hard part is a maximum and minimum that survive corrections. Heaps give the extreme fast but cannot delete an arbitrary entry, so do not delete: let wrong entries sit, and when one reaches the top, compare it with the map and throw it away.',
    bruteForce: 'Map plus latest timestamp; scan the map for every maximum and minimum: O(n) per such query.',
    optimal: 'Map plus a min-heap and a max-heap with lazy deletion: O(log n) amortised per call.',
    edgeCases: ['A correction that lowers the current maximum: the old high price must disappear.', 'A record for an older timestamp arriving last: current must not change.', 'Correcting a timestamp to the same price it had: duplicates in the heap are both valid and harmless.', 'Only one update: current, maximum and minimum all equal that price.'],
    mistakes: ['Returning the most recently updated price as current instead of the price at the largest timestamp.', 'Keeping a single running max and min, which cannot go back after a correction.', 'Checking a heap entry by price alone instead of comparing it with the map\'s price for its timestamp.'],
    hints: ['Which question does a hash map answer instantly, and which does it not?', 'If removing an old entry from a heap is hard, what if you just recognise it later?'],
    interview: 'Point out the two traps (out-of-order timestamps and corrections) before coding. Present lazy deletion and its amortised argument; mention an ordered multiset (TreeMap of price → count) as the alternative with true deletion.',
  },
  examples: [
    {
      name: 'Corrections push both extremes',
      raw: { ops: 'update 1 50\nupdate 2 30\nupdate 3 80\nupdate 4 60\nupdate 2 55\nupdate 3 45\nminimum\nmaximum\ncurrent\nupdate 1 20' },
      why: 'The old lowest (30) and highest (80) prices are corrected away, so both heaps must throw out a stale top before answering.',
    },
    {
      name: 'Out-of-order record',
      raw: { ops: 'update 5 40\nupdate 2 70\nupdate 3 35\nupdate 4 45\ncurrent\nupdate 5 75\nupdate 2 15\nupdate 5 25\nmaximum\nminimum' },
      why: 'Timestamp 2 arrives after 5, so current stays 40; later corrections make the two highest entries (75 and 70) stale, so maximum pops twice before answering 45.',
    },
    { name: 'A single update', raw: { ops: 'update 7 12\ncurrent\nmaximum\nminimum' }, why: 'Every query returns the only price.' },
    { name: 'Same price twice', raw: { ops: 'update 1 5\nupdate 1 5\nmaximum\nminimum' }, why: 'A correction to the same price leaves two equal, valid heap entries.' },
    {
      name: 'Low price corrected last',
      raw: { ops: 'update 1 1\nupdate 2 5\nupdate 3 2\nupdate 4 6\nupdate 5 7\nupdate 6 30\nupdate 7 40\nupdate 1 8\nminimum' },
      why: 'The lowest price (1) is corrected to 8; popping it moves 8 to the top, where it sinks one level and stops above 30.',
    },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const maxTs = rand() < 0.5 ? 4 : MAX_TS;
    const lines: string[] = [`update ${S(randInt(rand, 1, maxTs))} ${S(randInt(rand, 1, MAX_PRICE))}`];
    const queries = ['current', 'maximum', 'minimum'];
    for (let k = 1; k < n; k++) {
      if (rand() < 0.55) lines.push(`update ${S(randInt(rand, 1, maxTs))} ${S(randInt(rand, 1, MAX_PRICE))}`);
      else lines.push(queries[randInt(rand, 0, 2)] ?? 'current');
    }
    return { ops: lines.join('\n') };
  },
});
