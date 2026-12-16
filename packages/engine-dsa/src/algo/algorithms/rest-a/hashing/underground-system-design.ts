import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Op = [string, number | string, string, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_ID = 99;
const MAX_T = 100;

const header = solveNote(
  'replays the calls on an UndergroundSystem and returns the answer of every getAverageTime call',
  'ops (each call as [name, a, b, t]: "in"/"out" with card id, station and time, or "avg" with two stations)',
  'The class is the thing being designed; solve is only a small driver that replays the calls.',
  'Testing a data-structure design: replay a script of calls and compare the answers in order.',
);

/** Driver lines 2–13, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty travel tracker.', 'Every call works on this one object, so check-ins and trips carry over.', 'new runs the constructor, which takes no arguments.', 'A new tracker per call would forget every trip.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Only getAverageTime answers something; those answers are collected in order.', 'An empty array; one entry is pushed per average query.', 'Printing each answer would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the calls one by one, in order.', 'An average only covers trips finished before it is asked.', 'for...of with destructuring into name, a, b and t.', 'Indexing ops with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this call is a check-in.', 'Three kinds of call need three different methods.', 'Compares the call name with the text "in".', 'A map from names to methods scales to many methods; three do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Checks card a in at station b at time t.', 'The trip\'s start must be remembered until the card checks out.', 'Calls checkIn; it returns nothing.', 'Recording an answer here would mix void calls into the output.', 'Applying a state-changing call.'),
  N(7, 'Otherwise checks whether this call is a check-out.', 'A check-out finishes a trip and must be recorded.', 'Compares the call name with the text "out".', 'Testing "avg" first would read the same; the order does not matter.', 'The second branch of a dispatch.'),
  N(8, 'Checks card a out at station b at time t.', 'This completes a trip that later averages include.', 'Calls checkOut; it returns nothing.', 'Recording an answer here would mix void calls into the output.', 'Applying a state-changing call.'),
  N(10, 'Asks for the average time from station a to station b and records it.', 'This is the answer the caller checks.', 'getAverageTime returns a number, possibly with a fraction.', 'Treating every other call as avg is safe because parse allows only three names.', 'Recording a query answer.'),
  N(13, 'Returns the answers of all average queries, in order.', 'The caller compares them with the expected answers.', 'out holds one number per avg call.', 'Returning only the last answer would hide mistakes in the middle.', 'The end of a scripted run.'),
];

const common: LineNote[] = [
  N(15, 'Declares the UndergroundSystem class.', 'The problem asks for an object with checkIn, checkOut and getAverageTime.', 'A JavaScript class; its fields are set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
  N(16, 'Runs when the tracker is created.', 'Nobody is travelling and no trip has finished yet.', 'Takes no arguments, as the interface says.', 'Passing past trips would be a different design.', 'Initialising a data structure.'),
  N(17, 'Starts the map of cards currently travelling, empty.', 'A check-out must find where and when its card checked in.', 'Map: card id → [station, time].', 'A list of check-ins would need a search per check-out.', 'Remembering open sessions by key.'),
  N(20, 'Runs when a card checks in.', 'The start of the trip is stored until the card checks out.', 'Receives the card id, the station and the time.', 'Storing it inside the trips list would mix finished and open trips.', 'Opening a session.'),
  N(21, 'Stores [station, t] under the card id.', 'Each card is in at most one place, so one entry per card is enough.', 'Map.set adds or replaces the entry for this id.', 'An object keyed by id works too; a Map keeps number keys as numbers.', 'Writing to a hash map.'),
  N(23, 'Runs when a card checks out.', 'This finishes a trip from the check-in station to this one.', 'Receives the card id, the station and the time.', 'Ignoring unmatched check-outs is not needed: parse guarantees a check-in.', 'Closing a session.'),
  N(24, 'Reads from and start, where and when this card checked in.', 'The trip runs from that station, and its time is measured from start.', 'Map.get by id, then destructuring the pair.', 'Searching a list of check-ins would cost O(n).', 'Looking up an open session.'),
  N(25, 'Removes the card from the travelling map.', 'Its trip is over; the card may check in again later.', 'Map.delete by id.', 'Leaving it would make a later check-in overwrite it anyway, but the map would keep growing.', 'Closing a session in a hash map.'),
];

function sysPic(v: Readonly<Record<string, unknown>>): Viz {
  const rows: Array<readonly [string, string]> = [];
  const inside = v['this.inside'] instanceof Map ? v['this.inside'] : v['sys.inside'] instanceof Map ? v['sys.inside'] : null;
  const routes = v['this.routes'] instanceof Map ? v['this.routes'] : v['sys.routes'] instanceof Map ? v['sys.routes'] : null;
  const trips = Array.isArray(v['this.trips']) ? v['this.trips'] : Array.isArray(v['sys.trips']) ? v['sys.trips'] : null;
  if (inside !== null) for (const [id, at] of inside as Map<unknown, unknown>) rows.push([`card ${S(id)}`, Array.isArray(at) ? `in at ${S(at[0])}, t = ${S(at[1])}` : S(at)]);
  if (routes !== null) for (const [key, val] of routes as Map<unknown, unknown>) rows.push([S(key), Array.isArray(val) ? `total ${S(val[0])}, trips ${S(val[1])}` : S(val)]);
  if (trips !== null) for (const tr of trips as unknown[]) if (Array.isArray(tr)) rows.push([`${S(tr[0])}->${S(tr[1])}`, `took ${S(tr[2])}`]);
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
  const hot = typeof v['key'] === 'string' ? v['key'] : null;
  return hashViz(out, rows, null, hot, null);
}

export const undergroundSystemDesign = problem<In, number[]>({
  id: 'underground-system-design',
  title: 'Underground System Design',
  source: restCredit(1370, 'Underground System Design', [tufPage('underground-system-design', 'Underground System Design')]),
  family: 'hashing',
  catalogueIds: ['t1370'],
  fields: [
    { name: 'ops', label: 'Calls', hint: `One call per line: "in id station t", "out id station t" or "avg from to". 1 to ${S(MAX_OPS)} calls; ids 1–${S(MAX_ID)}, times 1–${S(MAX_T)}, station names of 1–10 letters or digits.`, multiline: true },
  ],
  limits: `1–${S(MAX_OPS)} calls, card ids 1–${S(MAX_ID)}, times 1–${S(MAX_T)}, station names 1–10 letters or digits. A card checks out only after checking in, at a later time, and an average is asked only for a route with at least one finished trip. (The original allows 2·10^4 calls and ids and times up to 10^6.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "in id station t", "out id station t" or "avg from to", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const inside = new Map<number, number>();
    const done = new Set<string>();
    const startAt = new Map<number, string>();
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      const where = `Line ${S(i + 1)}`;
      const avg = /^avg\s+([A-Za-z0-9]{1,10})\s+([A-Za-z0-9]{1,10})$/.exec(line);
      if (avg !== null) {
        const from = avg[1] ?? '';
        const to = avg[2] ?? '';
        if (!done.has(`${from} ${to}`)) return err('ops', `${where}: no trip from ${from} to ${to} has finished yet, so there is no average to ask for.`);
        ops.push(['avg', from, to, 0]);
        continue;
      }
      const m = /^(in|out)\s+(\d+)\s+([A-Za-z0-9]{1,10})\s+(\d+)$/.exec(line);
      if (m === null) return err('ops', `${where} ("${line}") should be "in id station t", "out id station t" or "avg from to"; station names are 1–10 letters or digits.`);
      const id = Number(m[2]);
      const station = m[3] ?? '';
      const t = Number(m[4]);
      if (id < 1 || id > MAX_ID) return err('ops', `${where}: card id ${S(id)} is outside 1 to ${S(MAX_ID)}.`);
      if (t < 1 || t > MAX_T) return err('ops', `${where}: time ${S(t)} is outside 1 to ${S(MAX_T)}.`);
      if (m[1] === 'in') {
        if (inside.has(id)) return err('ops', `${where}: card ${S(id)} is already checked in; a card is in one place at a time.`);
        inside.set(id, t);
        startAt.set(id, station);
        ops.push(['in', id, station, t]);
      } else {
        const began = inside.get(id);
        if (began === undefined) return err('ops', `${where}: card ${S(id)} has not checked in, so it cannot check out.`);
        if (t <= began) return err('ops', `${where}: card ${S(id)} checked in at time ${S(began)}; it must check out at a later time.`);
        inside.delete(id);
        done.add(`${startAt.get(id) ?? ''} ${station}`);
        ops.push(['out', id, station, t]);
      }
    }
    return { ok: true, input: { ops } };
  },
  oracle({ ops }) {
    const answers: number[] = [];
    ops.forEach(([name, a, b], q) => {
      if (name !== 'avg') return;
      const open: Record<string, [string, number]> = {};
      const times: number[] = [];
      for (const [kind, id, station, t] of ops.slice(0, q)) {
        if (kind === 'in') open[S(id)] = [station, t];
        else if (kind === 'out') {
          const began = open[S(id)];
          if (began !== undefined && began[0] === a && station === b) times.push(t - began[1]);
        }
      }
      answers.push(times.reduce((x, y) => x + y, 0) / times.length);
    });
    return answers;
  },
  format: (o) => `[${o.map((x) => x.toFixed(5)).join(', ')}]`,
  pic: sysPic,
  brute: {
    name: 'Keep every trip, scan on each query',
    idea: 'Store every finished trip as [from, to, time] in one list. getAverageTime walks the whole list, adding up the times of trips on the asked route and counting them. Check-in and check-out are O(1), but each query is O(number of trips).',
    watch: ['out', 'name', 'a', 'b', 't', 'sys.inside', 'sys.trips', 'this.inside', 'this.trips', 'id', 'station', 'from', 'start', 'total', 'count', 'to', 'time'],
    listing: `function solve({ ops }) {
  const sys = new UndergroundSystem();
  const out = [];
  for (const [name, a, b, t] of ops) {
    if (name === 'in') {
      sys.checkIn(a, b, t);
    } else if (name === 'out') {
      sys.checkOut(a, b, t);
    } else {
      out.push(sys.getAverageTime(a, b));
    }
  }
  return out;
}
class UndergroundSystem {
  constructor() {
    this.inside = new Map();
    this.trips = [];
  }
  checkIn(id, station, t) {
    this.inside.set(id, [station, t]);
  }
  checkOut(id, station, t) {
    const [from, start] = this.inside.get(id);
    this.inside.delete(id);
    this.trips.push([from, station, t - start]);
  }
  getAverageTime(startStation, endStation) {
    let total = 0;
    let count = 0;
    for (const [from, to, time] of this.trips) {
      if (from === startStation && to === endStation) {
        total += time;
        count++;
      }
    }
    return total / count;
  }
}`,
    notes: [
      header,
      ...driver,
      ...common,
      N(18, 'Starts the list of finished trips, empty.', 'Every average is computed from these trips.', 'Each entry will be [from, to, time].', 'Grouping trips by route right away is the faster design.', 'Storing raw records and aggregating on demand.'),
      N(26, 'Records the finished trip with its travel time.', 'Later averages for this route must include it.', 'time = check-out time minus check-in time.', 'Storing both times instead of the difference would repeat the subtraction per query.', 'Appending a raw record.'),
      N(28, 'Runs when someone asks for the average time on a route.', 'The answer covers every finished trip from startStation to endStation.', 'Receives the two station names; the order of them matters.', 'Caching averages would need updating on every check-out.', 'Answering an aggregate query.'),
      N(29, 'Starts the total travel time at 0.', 'The average is the total divided by the number of trips.', 'A running sum over matching trips.', 'Collecting the times in a list first uses more memory.', 'Starting a running sum.'),
      N(30, 'Starts the trip count at 0.', 'The average divides by how many trips matched.', 'Grows by one per matching trip.', 'Counting with filter().length would need a second pass.', 'Starting a running count.'),
      N(31, 'Walks over every finished trip.', 'Trips on other routes are mixed into the same list.', 'for...of with destructuring into from, to and time.', 'A map keyed by route avoids scanning other routes.', 'A linear scan with a filter.'),
      N(32, 'Checks whether this trip is on the asked route.', 'Only trips from startStation to endStation count; the reverse direction does not.', 'Both station names must match, in order.', 'Comparing a joined "from->to" key works too.', 'Filtering records by a compound key.'),
      N(33, 'Adds this trip\'s time to the total.', 'It is part of the route\'s average.', 'A plain += onto the total.', 'Keeping the sum per route as trips finish is the faster design.', 'Accumulating a sum.'),
      N(34, 'Counts this trip.', 'The divisor is the number of matching trips.', 'A plain ++ on the counter.', 'Nothing simpler counts matches.', 'Accumulating a count.'),
      N(37, 'Returns the average travel time on the route.', 'Total divided by count is the mean.', 'count is at least 1 because parse only allows routes with a finished trip.', 'Integer division would drop the fraction; JavaScript divides exactly.', 'Computing a mean.'),
    ],
    complexity: { time: 'O(1) per check-in/out, O(m) per query', space: 'O(m + p)', reason: 'Each query scans all m finished trips; the list keeps every trip and the map holds the p cards travelling.' },
  },
  optimal: {
    name: 'Running totals per route',
    idea: 'Instead of keeping each trip, keep for each route "from->to" just two numbers: the total travel time and the number of trips. A check-out adds its time and 1 to its route; a query divides the two. Every call is O(1) (plus the length of the station names for hashing).',
    watch: ['out', 'name', 'a', 'b', 't', 'sys.inside', 'sys.routes', 'this.inside', 'this.routes', 'id', 'station', 'from', 'start', 'key', 'sum', 'count'],
    listing: `function solve({ ops }) {
  const sys = new UndergroundSystem();
  const out = [];
  for (const [name, a, b, t] of ops) {
    if (name === 'in') {
      sys.checkIn(a, b, t);
    } else if (name === 'out') {
      sys.checkOut(a, b, t);
    } else {
      out.push(sys.getAverageTime(a, b));
    }
  }
  return out;
}
class UndergroundSystem {
  constructor() {
    this.inside = new Map();
    this.routes = new Map();
  }
  checkIn(id, station, t) {
    this.inside.set(id, [station, t]);
  }
  checkOut(id, station, t) {
    const [from, start] = this.inside.get(id);
    this.inside.delete(id);
    const key = from + '->' + station;
    const [sum, count] = this.routes.get(key) ?? [0, 0];
    this.routes.set(key, [sum + t - start, count + 1]);
  }
  getAverageTime(startStation, endStation) {
    const [sum, count] = this.routes.get(startStation + '->' + endStation);
    return sum / count;
  }
}`,
    notes: [
      header,
      ...driver,
      ...common,
      N(18, 'Starts the map of route totals, empty.', 'An average needs only the total time and the trip count of its route.', 'Map: "from->to" → [total time, trip count].', 'Keeping every trip is the brute force; it makes queries scan.', 'Pre-aggregating by key.'),
      N(26, 'Builds the route key from the two station names.', 'Trips are grouped by start and end station, in that order.', 'Joins them with "->", which cannot occur inside a name of letters and digits.', 'A nested Map from → to → totals avoids the joined string.', 'Making a compound hash key.'),
      N(27, 'Reads the route\'s current total and count, or [0, 0].', 'This trip is added to whatever the route has so far.', '?? [0, 0] covers the route\'s first trip.', 'Checking has() first needs a second lookup.', 'Reading an aggregate with a default.'),
      N(28, 'Stores the total plus this trip\'s time, and the count plus one.', 'The route\'s average now includes this trip.', 'Travel time is t - start; a new pair replaces the old one.', 'Storing the average directly loses the count needed for the next update.', 'Updating a running sum and count.'),
      N(30, 'Runs when someone asks for the average time on a route.', 'The totals for that route are already kept.', 'Receives the two station names; the order of them matters.', 'Scanning trips is what the brute force does.', 'Answering an aggregate query.'),
      N(31, 'Reads the total and count of the asked route.', 'Both are needed for the mean.', 'One Map.get with the same "from->to" key as checkOut.', 'Building the key differently from checkOut would never find the route.', 'Looking up an aggregate by key.'),
      N(32, 'Returns the total divided by the count.', 'That is the mean travel time on the route.', 'count is at least 1 because parse only allows routes with a finished trip.', 'Integer division would drop the fraction; JavaScript divides exactly.', 'Computing a mean from a sum and a count.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(r + p)', reason: 'Each call does a constant number of map operations (hashing names of at most 10 characters); the maps hold r routes and the p cards travelling.' },
  },
  teaching: {
    statement: 'A metro system tracks how long trips take. Design a class UndergroundSystem: checkIn(id, station, t) says the card id entered at station at time t; checkOut(id, station, t) says it left at station at time t, finishing a trip whose time is the difference of the two times; getAverageTime(from, to) returns the average time of all finished trips that started at from and ended at to. Direction matters: trips from to back to from do not count. A card is checked in at one place at a time. Here the calls come as a script, and the output is the list of averages (shown with five decimals).',
    inputFormat: 'ops: one call per line: "in id station t", "out id station t" or "avg from to".',
    outputFormat: 'The answers of the avg calls, in order, each with five decimals.',
    intuition: 'An average is a total divided by a count, and both can be kept up to date as trips finish. So the only things to remember are where each travelling card got on, and per route a running total and count.',
    bruteForce: 'Keep every finished trip and scan them all on each query: O(1) updates, O(m) per query for m trips.',
    optimal: 'A map from card to [station, time] for open trips and a map from "from->to" to [total, count] for routes: every call O(1).',
    edgeCases: ['One-character station names such as "A" and "B".', 'The same card making several trips, checking in again after checking out.', 'A trip from B to A does not count toward the average from A to B.', 'Averages that are not whole numbers, such as 10 / 3.'],
    mistakes: ['Keying routes without a separator, so "AB"+"C" and "A"+"BC" collide.', 'Using integer division and losing the fractional part of the average.', 'Forgetting to remove the card from the travelling map, or keying routes in both directions as one.'],
    hints: ['What does a check-out need to know about the matching check-in?', 'Does the average need every trip, or just two numbers per route?', 'How do you build one map key from two station names safely?'],
    interview: 'Ask about direction and whether queries always have data. Show the two-map design and point out the separator in the route key. Follow-ups: average over the last k trips (keep a queue per route), or very many stations (a nested map from start station to end station).',
  },
  examples: [
    { name: 'Two riders, direction matters', raw: { ops: 'in 7 Park 2\nin 8 Park 4\nout 7 Mall 9\nout 8 Mall 15\navg Park Mall\nin 7 Mall 20\nout 7 Park 26\navg Park Mall\navg Mall Park' }, why: 'Park to Mall averages 7 and 11; card 7\'s return trip only counts for Mall to Park.' },
    { name: 'One-letter stations', raw: { ops: 'in 1 A 1\nout 1 B 2\navg A B' }, why: 'The shortest station names and a single one-minute trip.' },
    { name: 'A fractional average', raw: { ops: 'in 1 S1 1\nout 1 S2 4\nin 2 S1 2\nout 2 S3 4\nin 3 S1 5\nout 3 S2 11\nin 4 S1 6\nout 4 S2 10\navg S1 S2' }, why: 'Three trips of 3, 6 and 4 give 13 / 3; the trip to S3 is on another route and is skipped.' },
    { name: 'No questions asked', raw: { ops: 'in 5 X 3\nout 5 Y 8' }, why: 'Calls that answer nothing leave the output empty.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, MAX_OPS);
    const pool = rand() < 0.5 ? ['A', 'B'] : ['A', 'B', 'C', 'Park', 'Mall'];
    const inside = new Map<number, [string, number]>();
    const done: string[][] = [];
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const travelling = [...inside.keys()];
      const roll = rand();
      if (travelling.length > 0 && roll < 0.45) {
        const id = travelling[randInt(rand, 0, travelling.length - 1)] ?? 1;
        const [from, began] = inside.get(id) ?? ['A', 1];
        const station = pool[randInt(rand, 0, pool.length - 1)] ?? 'A';
        const t = randInt(rand, began + 1, MAX_T);
        inside.delete(id);
        done.push([from, station]);
        lines.push(`out ${S(id)} ${station} ${S(t)}`);
      } else if (done.length > 0 && roll < 0.7) {
        const [from, to] = done[randInt(rand, 0, done.length - 1)] ?? ['A', 'B'];
        lines.push(`avg ${from ?? 'A'} ${to ?? 'B'}`);
      } else {
        let id = randInt(rand, 1, 20);
        while (inside.has(id)) id = randInt(rand, 1, 20);
        const station = pool[randInt(rand, 0, pool.length - 1)] ?? 'A';
        const t = randInt(rand, 1, 80);
        inside.set(id, [station, t]);
        lines.push(`in ${S(id)} ${station} ${S(t)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
