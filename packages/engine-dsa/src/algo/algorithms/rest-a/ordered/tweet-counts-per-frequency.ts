import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Freq = 'minute' | 'hour' | 'day';
type Op = ['tweet', string, number] | ['count', Freq, string, number, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_TIME = 400;
const MAX_SPAN = 300;
const SIZE: Readonly<Record<Freq, number>> = { minute: 60, hour: 3600, day: 86400 };

const header = solveNote(
  'creates one TweetCounts object, replays every operation on it and returns the chunk counts of every query',
  'ops, a list such as ["tweet", "ann", 30] or ["count", "minute", "ann", 0, 119]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions that log timed events and later count them in fixed-size time buckets.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "tweet ann 30" or "count minute ann 0 119".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const isInt = (s: string | undefined, lo: number, hi: number): boolean => s !== undefined && /^\d+$/.test(s) && Number(s) >= lo && Number(s) <= hi;
  const isName = (s: string | undefined): boolean => s !== undefined && /^[a-z]{1,5}$/.test(s);
  const ops: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const timeBad = `${at}: times must be whole numbers from 0 to ${S(MAX_TIME)}.`;
    if (p[0] === 'tweet') {
      if (p.length !== 3) return err('ops', `${at}: write tweet <name> <time>.`);
      if (!isName(p[1])) return err('ops', `${at}: the name must be 1 to 5 lowercase letters.`);
      if (!isInt(p[2], 0, MAX_TIME)) return err('ops', timeBad);
      ops.push(['tweet', p[1] ?? 'a', Number(p[2])]);
    } else if (p[0] === 'count') {
      if (p.length !== 5) return err('ops', `${at}: write count <minute|hour|day> <name> <start> <end>.`);
      const f = p[1];
      if (f !== 'minute' && f !== 'hour' && f !== 'day') return err('ops', `${at}: the frequency must be minute, hour or day.`);
      if (!isName(p[2])) return err('ops', `${at}: the name must be 1 to 5 lowercase letters.`);
      if (!isInt(p[3], 0, MAX_TIME) || !isInt(p[4], 0, MAX_TIME)) return err('ops', timeBad);
      const start = Number(p[3]);
      const end = Number(p[4]);
      if (end < start) return err('ops', `${at}: the end time must not be before the start time.`);
      if (end - start > MAX_SPAN) return err('ops', `${at}: end - start must be at most ${S(MAX_SPAN)} seconds here.`);
      ops.push(['count', f, p[2] ?? 'a', start, end]);
    } else {
      return err('ops', `${at}: start with tweet or count.`);
    }
  }
  return { ok: true, input: { ops } };
}

export const tweetCountsPerFrequency = problem<In, number[][]>({
  id: 'tweet-counts-per-frequency',
  title: 'Tweet Counts Per Frequency',
  source: restCredit(1371, 'Tweet Counts Per Frequency', [
    page('TakeUForward practice page: "Tweet Counts Per Frequency"', 'https://takeuforward.org/practice/dsa/tweet-counts-per-frequency'),
    doocs(1348, 'Tweet Counts Per Frequency'),
    leetcode('tweet-counts-per-frequency', 1348, 'Tweet Counts Per Frequency'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1371'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "tweet <name> <time>" or "count <minute|hour|day> <name> <start> <end>". Names are 1–5 lowercase letters; times 0 to ${S(MAX_TIME)}; end - start at most ${S(MAX_SPAN)}. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; times 0–${S(MAX_TIME)}; end - start ≤ ${S(MAX_SPAN)}. (The original allows times up to 10⁹, end - start up to 10⁴ and 10⁴ calls.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const answers: number[][] = [];
    ops.forEach((op, k) => {
      if (op[0] !== 'count') return;
      const [, freq, name, start, end] = op;
      const atSecond = new Map<number, number>();
      for (const e of ops.slice(0, k)) if (e[0] === 'tweet' && e[1] === name) atSecond.set(e[2], (atSecond.get(e[2]) ?? 0) + 1);
      const counts: number[] = [];
      let used = SIZE[freq];
      for (let s = start; s <= end; s++) {
        if (used === SIZE[freq]) {
          counts.push(0);
          used = 0;
        }
        counts[counts.length - 1] = (counts[counts.length - 1] ?? 0) + (atSecond.get(s) ?? 0);
        used++;
      }
      answers.push(counts);
    });
    return answers;
  },
  format: (o) => (o.length === 0 ? '(no count calls)' : o.map((c) => `[${c.join(', ')}]`).join(', ')),
  pic(v) {
    const times = v['this.times'] ?? v['tc.times'];
    const log = v['this.log'] ?? v['tc.log'];
    const counts: number[] = Array.isArray(v['counts']) ? (v['counts'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const name = typeof v['name'] === 'string' ? v['name'] : null;
    let table: Array<readonly [string, string]> = [];
    if (times instanceof Map) table = [...(times as Map<string, number[]>)].map(([who, ts]) => [who, Array.isArray(ts) ? ts.join(', ') : '?'] as const);
    else if (Array.isArray(log)) {
      const by = new Map<string, number[]>();
      for (const e of log as Array<[string, number]>) by.set(e[0], [...(by.get(e[0]) ?? []), e[1]]);
      table = [...by].map(([who, ts]) => [who, ts.join(', ')] as const);
    }
    return hashViz(counts, table, null, name, name === null ? null : table.some(([who]) => who === name));
  },
  brute: {
    name: 'Log every tweet; scan the log once per chunk',
    idea: 'Keep one list of every (name, time) ever recorded. For a query, walk the chunks from start to end; for each chunk scan the whole log and count the tweets by that name whose time falls inside the chunk. Simple, but each chunk pays for the entire log.',
    watch: ['tc', 'out', 'op', 'name', 'time', 'size', 'counts', 'from', 'to', 'c', 'who', 't', 'this.log'],
    listing: `function solve({ ops }) {
  const tc = new TweetCounts();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'tweet') {
      tc.recordTweet(op[1], op[2]);
    } else {
      out.push(tc.getTweetCountsPerFrequency(op[1], op[2], op[3], op[4]));
    }
  }
  return out;
}
class TweetCounts {
  constructor() {
    this.log = [];
  }
  recordTweet(name, time) {
    this.log.push([name, time]);
  }
  getTweetCountsPerFrequency(freq, name, start, end) {
    const size = freq === 'minute' ? 60 : freq === 'hour' ? 3600 : 86400;
    const counts = [];
    for (let from = start; from <= end; from += size) {
      const to = Math.min(from + size - 1, end);
      let c = 0;
      for (const [who, t] of this.log) {
        if (who === name && t >= from && t <= to) {
          c++;
        }
      }
      counts.push(c);
    }
    return counts;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the TweetCounts object, tc.', 'Every operation must reach the same object, which remembers all tweets.', 'new runs the constructor once, before any operation.', 'Loose lists inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of query answers.', 'Only the count query returns something; recordTweet returns nothing.', 'Each query pushes one list of counts.', 'Recording null for every tweet would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a query sees only tweets recorded before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op records a tweet.', 'The first word decides which method to call.', 'op[0] is "tweet" or "count".', 'A table from name to method would avoid the if.', 'Dispatching on a command name.'),
      N(6, 'Records a tweet by that name at that time.', 'Later queries must count it.', 'Passes the name and the time; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(8, 'Runs the chunk-count query and saves its answer.', 'This list of counts is what the judge checks.', 'Passes the frequency, the name, the start and the end.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(11, 'Returns every query\'s list of counts, in order.', 'All operations have been replayed.', 'out holds one list per count query.', 'Returning only the last query would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(13, 'Declares the TweetCounts class.', 'The problem asks for an object that keeps tweets between calls.', 'The class body holds only methods; the log is set in the constructor.', 'A closure over a list would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new TweetCounts object is created.', 'The object must start with no tweets.', 'It takes no arguments.', 'Creating the log lazily adds a check to every call.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.log, the list of every tweet.', 'Every tweet, of every name, is kept here as one pair.', 'A plain array of [name, time] pairs in arrival order.', 'A map from name to times would skip other names (the optimal version).', 'Keeping raw events in one list.'),
      N(17, 'Defines recordTweet(name, time).', 'The judge calls it to log one tweet.', 'It receives the name and the second it was sent.', 'Returning anything would go beyond the interface.', 'A write method of a design class.'),
      N(18, 'Appends the pair [name, time] to the log.', 'Queries will scan the log to find it.', 'push is O(1); times may arrive in any order.', 'Keeping the log sorted would let queries skip ahead.', 'Logging an event.'),
      N(20, 'Defines getTweetCountsPerFrequency(freq, name, start, end).', 'The judge calls it to count one name\'s tweets per chunk of [start, end].', 'It returns one count per chunk, oldest chunk first.', 'Returning a map from chunk start to count would change the format.', 'A query method of a design class.'),
      N(21, 'Turns the frequency word into a chunk size in seconds.', 'Chunks are 60, 3600 or 86400 seconds long.', 'A chained conditional picks one of the three sizes.', 'A lookup object { minute: 60, … } does the same.', 'Mapping a keyword to a number.'),
      N(22, 'Starts counts, the answer list.', 'Each chunk will add one count, even when it is zero.', 'An empty array that grows by one per chunk.', 'Pre-sizing it with zeros is what the optimal version does.', 'Building an output list chunk by chunk.'),
      N(23, 'Moves from to the first second of each chunk.', 'Chunks start at start, start + size, start + 2·size, … while they begin no later than end.', 'from grows by size each pass.', 'Computing the chunk count first and looping over an index works the same.', 'Walking fixed-size windows across a range.'),
      N(24, 'Sets to, the last second of this chunk.', 'A chunk covers size seconds, but the last one is cut off at end.', 'Math.min of from + size - 1 and end.', 'Forgetting the min would count tweets after end.', 'Clipping the last window to the range.'),
      N(25, 'Starts c, this chunk\'s count, at 0.', 'Each chunk is counted on its own.', 'Reset for every chunk.', 'Writing into counts directly works too.', 'A per-window counter.'),
      N(26, 'Takes the next logged tweet, by who at time t.', 'Any tweet could fall in this chunk, so all must be checked.', 'Destructuring splits each pair into who and t.', 'Scanning only this name\'s tweets needs a map by name.', 'A full scan per window, the cost of the brute force.'),
      N(27, 'Checks that the tweet is by name and falls inside [from, to].', 'Only those tweets belong to this chunk.', 'Three tests joined with &&; both ends are inclusive.', 'Using t < to would drop tweets in the chunk\'s last second.', 'Filtering events by key and time window.'),
      N(28, 'Counts this tweet for the chunk.', 'It matched the name and the window.', 'c grows by one per match.', 'Collecting the tweets themselves would cost memory for nothing.', 'Counting matches.'),
      N(31, 'Adds this chunk\'s count to the answer.', 'Every chunk appears, in time order, zeros included.', 'push appends c at the end.', 'Skipping zero chunks would shift every later count.', 'Emitting one value per window.'),
      N(33, 'Returns the counts, one per chunk.', 'Every chunk from start to end has been counted.', 'counts has floor((end - start) / size) + 1 entries.', 'Returning a string would break callers.', 'The end of a windowed count.'),
    ],
    complexity: { time: 'O(C·T) per query', space: 'O(T)', reason: 'A query with C chunks scans all T logged tweets once per chunk; the log keeps one pair per tweet.' },
  },
  optimal: {
    name: 'Sorted times per name, binary search to the start',
    idea: 'Keep a map from name to that name\'s tweet times, always sorted (each new time is inserted at the place a binary search finds). A query binary-searches for the first time ≥ start, then walks forward while times are ≤ end, dropping each into chunk floor((t - start) / size). Other names and times outside the range are never touched.',
    watch: ['tc', 'out', 'op', 'name', 'time', 'list', 'size', 'counts', 'k', 'x', 'lo', 'hi', 'mid', 'this.times'],
    listing: `function solve({ ops }) {
  const tc = new TweetCounts();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'tweet') {
      tc.recordTweet(op[1], op[2]);
    } else {
      out.push(tc.getTweetCountsPerFrequency(op[1], op[2], op[3], op[4]));
    }
  }
  return out;
}
class TweetCounts {
  constructor() {
    this.times = new Map();
  }
  recordTweet(name, time) {
    if (!this.times.has(name)) {
      this.times.set(name, []);
    }
    const list = this.times.get(name);
    list.splice(this.firstAtLeast(list, time), 0, time);
  }
  getTweetCountsPerFrequency(freq, name, start, end) {
    const size = freq === 'minute' ? 60 : freq === 'hour' ? 3600 : 86400;
    const counts = new Array(Math.floor((end - start) / size) + 1).fill(0);
    const list = this.times.get(name) ?? [];
    let k = this.firstAtLeast(list, start);
    while (k < list.length && list[k] <= end) {
      counts[Math.floor((list[k] - start) / size)]++;
      k++;
    }
    return counts;
  }
  firstAtLeast(list, x) {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid] < x) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    return lo;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the TweetCounts object, tc.', 'Every operation must reach the same object, which keeps the sorted times.', 'new runs the constructor once, before any operation.', 'Loose maps inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of query answers.', 'Only the count query returns something; recordTweet returns nothing.', 'Each query pushes one list of counts.', 'Recording null for every tweet would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a query sees only tweets recorded before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op records a tweet.', 'The first word decides which method to call.', 'op[0] is "tweet" or "count".', 'A table from name to method would avoid the if.', 'Dispatching on a command name.'),
      N(6, 'Records a tweet by that name at that time.', 'Later queries must count it.', 'Passes the name and the time; nothing comes back.', 'Passing an object would change the required interface.', 'Running a void method of a design class.'),
      N(8, 'Runs the chunk-count query and saves its answer.', 'This list of counts is what the judge checks.', 'Passes the frequency, the name, the start and the end.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(11, 'Returns every query\'s list of counts, in order.', 'All operations have been replayed.', 'out holds one list per count query.', 'Returning only the last query would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(13, 'Declares the TweetCounts class.', 'The problem asks for an object that keeps tweets between calls.', 'The class body holds only methods; the map is set in the constructor.', 'A closure over a map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new TweetCounts object is created.', 'The object must start with no tweets.', 'It takes no arguments.', 'Creating the map lazily adds a check to every call.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.times, from each name to its sorted tweet times.', 'A query asks about one name, so its times should sit apart from the others.', 'A Map keyed by name; each value is an ascending array of seconds.', 'A balanced tree per name (TreeMap, SortedList) gives O(log n) inserts too.', 'Grouping events by key, each group kept in order.'),
      N(17, 'Defines recordTweet(name, time).', 'The judge calls it to log one tweet.', 'It receives the name and the second it was sent.', 'Returning anything would go beyond the interface.', 'A write method of a design class.'),
      N(18, 'Checks whether this name has no list yet.', 'The first tweet by a name needs a fresh list.', 'has is an O(1) map test.', 'get(name) ?? [] followed by set works too.', 'Create-if-missing on a map of collections.'),
      N(19, 'Creates an empty list of times for the name.', 'Without it the next lines would have nowhere to insert.', 'set stores a new empty array.', 'Creating lists for every possible name up front is impossible.', 'Lazily creating a group.'),
      N(21, 'Fetches list, the name\'s sorted times.', 'The new time must go into this list.', 'get returns the array itself, so changing it changes the map.', 'Writing this.times.get(name) twice repeats the lookup.', 'Taking a handle on one group.'),
      N(22, 'Inserts time at the place that keeps list sorted.', 'Queries rely on the order to stop early and to binary-search.', 'firstAtLeast finds the first time ≥ the new one; splice inserts before it.', 'Appending and sorting on each query would cost O(n log n) per query.', 'Sorted insertion into an ordered list.'),
      N(24, 'Defines getTweetCountsPerFrequency(freq, name, start, end).', 'The judge calls it to count one name\'s tweets per chunk of [start, end].', 'It returns one count per chunk, oldest chunk first.', 'Returning a map from chunk start to count would change the format.', 'A query method of a design class.'),
      N(25, 'Turns the frequency word into a chunk size in seconds.', 'Chunks are 60, 3600 or 86400 seconds long.', 'A chained conditional picks one of the three sizes.', 'A lookup object { minute: 60, … } does the same.', 'Mapping a keyword to a number.'),
      N(26, 'Creates counts with one zero per chunk.', 'Every chunk appears in the answer, even with no tweets.', 'There are floor((end - start) / size) + 1 chunks; the last may be short.', 'Growing the list while walking would skip trailing empty chunks.', 'Pre-sizing buckets for a range.'),
      N(27, 'Fetches list, the name\'s sorted times, or an empty list.', 'A name that never tweeted must still get a list of zeros.', '?? [] stands in for a missing entry.', 'An early return of counts would do the same.', 'Reading a group that may not exist.'),
      N(28, 'Sets k to the first time that is at least start.', 'Earlier times are outside the range and can be skipped at once.', 'Binary search in the sorted list, O(log n).', 'Scanning from index 0 would pay for every older tweet.', 'Jumping to the start of a range in sorted data.'),
      N(29, 'Keeps going while there is a time and it is not after end.', 'Times past end belong to no chunk; the sorted order means none later do either.', 'Both tests; && stops before reading past the list.', 'Binary-searching the end too gives the same stopping point.', 'Walking a sorted range.'),
      N(30, 'Adds one to the chunk that holds this time.', 'Chunk index is how many whole chunk sizes lie between start and the time.', 'Math.floor((list[k] - start) / size).', 'Comparing with each chunk\'s bounds in turn is the brute force.', 'Bucketing a value by division.'),
      N(31, 'Moves k to the next time.', 'Each time in range is counted exactly once.', 'k grows by one each pass.', 'Counting several equal times at once saves little.', 'Advancing through a sorted range.'),
      N(33, 'Returns the counts, one per chunk.', 'Every time in [start, end] has been placed in its chunk.', 'Zeros remain for chunks with no tweets.', 'Returning a string would break callers.', 'The end of a bucketed count.'),
      N(35, 'Defines firstAtLeast(list, x), a binary search helper.', 'Both inserting and querying need the first position whose time is at least x.', 'It returns an index from 0 to list.length.', 'Writing the search twice would duplicate eight lines.', 'A lower-bound search shared by two methods.'),
      N(36, 'Puts lo at the start of the list.', 'The answer lies in [lo, hi].', 'lo starts at index 0.', 'A linear scan would cost O(n).', 'Opening a half-open search window.'),
      N(37, 'Puts hi just past the end of the list.', 'If every time is smaller than x, the answer is list.length.', 'hi is list.length, one past the last index.', 'A closed window [0, length - 1] needs an extra check for that case.', 'Opening a half-open search window.'),
      N(38, 'Keeps halving while the window has more than one candidate.', 'When lo meets hi, it is the first position whose time is at least x.', 'Each pass shrinks the window by about half.', 'lo <= hi suits closed windows, not this half-open one.', 'The loop of a lower-bound binary search.'),
      N(39, 'Takes mid, the middle of the window.', 'Comparing the middle time rules out half of the candidates.', '>> 1 halves the sum and rounds down.', 'Math.floor((lo + hi) / 2) is the same here.', 'Choosing the probe of a binary search.'),
      N(40, 'Checks whether the middle time is still below x.', 'Then the first time ≥ x must lie to its right.', 'A single comparison.', 'Using <= would find the first time greater than x instead.', 'The test of a lower-bound search.'),
      N(41, 'Moves lo past mid.', 'mid and everything before it are below x.', 'lo becomes mid + 1, just past the probe.', 'lo = mid could loop forever.', 'Narrowing the window to the right.'),
      N(43, 'Moves hi down to mid.', 'mid is at least x, so it may be the answer and stays in the window.', 'hi becomes mid, keeping the probe as a candidate.', 'hi = mid - 1 could skip the answer.', 'Narrowing the window to the left.'),
      N(46, 'Returns lo, the first position whose time is at least x.', 'The window has closed on a single position.', 'It equals list.length when every time is below x.', 'Returning -1 for "none" would complicate splice.', 'The end of a lower-bound search.'),
    ],
    complexity: { time: 'O(log T + C + m) per query, O(T) per insert', space: 'O(T)', reason: 'A query binary-searches the name\'s T times, fills C chunks and walks the m times in range. splice may shift up to T times on insert (a balanced tree would make it O(log T)). Memory holds every time once.' },
  },
  teaching: {
    statement: 'Design TweetCounts. recordTweet(name, time) logs that a tweet by name was sent at second time. getTweetCountsPerFrequency(freq, name, start, end) splits the seconds start..end (both included) into consecutive chunks of 60 seconds (minute), 3600 (hour) or 86400 (day), the last chunk cut off at end, and returns how many of name\'s tweets fall in each chunk, in time order, zeros included. Here the input is a script of operations and the output lists every query\'s counts.',
    inputFormat: 'ops: lines such as "tweet ann 30" or "count minute ann 0 119".',
    outputFormat: 'One bracketed list of counts per query, in call order; "(no count calls)" if there are none.',
    intuition: 'A query asks about one name and one time range. Group times by name and keep each group sorted: then a binary search jumps to start, a short walk reaches end, and the chunk of each time is plain division.',
    bruteForce: 'Log all tweets in one list and, for each chunk, scan the whole log: O(C·T) per query.',
    optimal: 'Map name → sorted times; binary search to start and bucket each time by division: O(log T + C + m) per query.',
    edgeCases: ['A time of 0, or start = 0.', 'end = start: one chunk of a single second.', 'A name with no tweets gets a list of zeros, one per chunk.', 'Several tweets at the same second all count.', 'In the original, times reach 10⁹, so start + size or (t - start) stays far from overflow only because end - start ≤ 10⁴; computing a chunk end as start + k·size in 32-bit code needs care.'],
    mistakes: ['Treating end as exclusive and losing tweets at second end.', 'Making the last chunk a full size and counting tweets after end.', 'Dropping chunks with zero tweets, which shifts every later count.'],
    hints: ['Can you decide which chunk a time belongs to without comparing it to every chunk?', 'If each name\'s times were sorted, how would you skip straight to start?'],
    interview: 'Confirm that both ends are inclusive and that the last chunk is cut at end. Present the map of sorted lists with lower-bound search, and mention a balanced tree (TreeMap/SortedList) for O(log n) inserts.',
  },
  examples: [
    {
      name: 'Minute chunks with a cut-off end',
      raw: { ops: 'tweet ann 0\ntweet ann 59\ntweet ann 60\ntweet bo 30\ntweet ann 125\ncount minute ann 0 125\ncount hour ann 0 125\ncount minute bo 100 100' },
      why: 'Times 0 and 59 share the first minute, 60 opens the second; the third chunk is cut at 125. bo has nothing at second 100, a one-second range.',
    },
    { name: 'Tweets out of order', raw: { ops: 'tweet cy 200\ntweet cy 10\ntweet cy 150\ntweet cy 10\ncount minute cy 10 200' }, why: 'Times arrive unsorted and one second repeats; the sorted insert keeps the query a simple walk.' },
    { name: 'Name never seen', raw: { ops: 'count day zed 0 300' }, why: 'No tweets at all: one day-sized chunk with count 0.' },
    { name: 'Only tweets', raw: { ops: 'tweet ann 5' }, why: 'No query, so nothing is returned.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const names = ['ann', 'bo'];
    const freqs: Freq[] = ['minute', 'minute', 'hour', 'day'];
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      const name = names[randInt(rand, 0, 1)] ?? 'ann';
      if (rand() < 0.65) lines.push(`tweet ${name} ${S(randInt(rand, 0, rand() < 0.7 ? 200 : MAX_TIME))}`);
      else {
        const start = randInt(rand, 0, 200);
        const end = Math.min(MAX_TIME, start + randInt(rand, 0, rand() < 0.5 ? 130 : MAX_SPAN));
        lines.push(`count ${freqs[randInt(rand, 0, 3)] ?? 'minute'} ${name} ${S(start)} ${S(end)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
