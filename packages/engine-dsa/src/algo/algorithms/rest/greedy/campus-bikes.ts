import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly workers: number[][];
  readonly bikes: number[][];
}

const MAX_WORKERS = 5;
const MAX_BIKES = 6;

const header = solveNote(
  'returns, for every worker, the index of the bike the greedy closest-pair-first rule gives them',
  'workers and bikes, each a list of [x, y] grid points',
  'A plain function is enough: the points are only read and one list of bike indices comes back.',
  'Handing out nearby resources one at a time, closest match first (scooters to riders, desks to staff).',
);

function readPoints(raw: string | undefined, field: string, label: string, max: number): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, `Enter at least one ${label} as "x, y", with points separated by semicolons or new lines.`);
  const parts = text.split(/[;\n]+/).map((r) => r.trim()).filter((r) => r.length > 0);
  if (parts.length > max) return err(field, `${S(parts.length)} ${label}s is over the limit of ${S(max)}.`);
  const out: number[][] = [];
  for (const [k, r] of parts.entries()) {
    const p = intList(r, field, { min: 2, max: 2, lo: 0, hi: 9 });
    if (!p.ok) return err(field, `${label} ${S(k)} ("${r}") must be two whole numbers "x, y", each from 0 to 9.`);
    out.push(p.input);
  }
  return { ok: true, input: out };
}

const gap = (a: ReadonlyArray<number>, b: ReadonlyArray<number>): number => Math.abs((a[0] ?? 0) - (b[0] ?? 0)) + Math.abs((a[1] ?? 0) - (b[1] ?? 0));
const n0 = (v: unknown): number => (typeof v === 'number' ? v : -1);

function draw(v: Vars, input: In): Viz {
  const cells = input.workers.map((w) => input.bikes.map((b) => S(gap(w, b))));
  const answer = Array.isArray(v['answer']) ? (v['answer'] as number[]) : [];
  const taken = Array.isArray(v['taken']) ? (v['taken'] as boolean[]) : [];
  let ci = n0(v['wi']);
  let cj = n0(v['bj']);
  if (ci < 0 || cj < 0) {
    ci = n0(v['i']);
    cj = n0(v['j']);
  }
  const ok = ci >= 0 && ci < input.workers.length && cj >= 0 && cj < input.bikes.length;
  const tones = cells.map((row, r) =>
    row.map((_, c) => (ok && r === ci && c === cj ? ('on' as const) : answer[r] === c ? ('done' as const) : answer[r] !== undefined && answer[r] !== -1 ? ('muted' as const) : taken[c] === true ? ('muted' as const) : ('plain' as const))),
  );
  return gridViz(cells, {
    tones,
    rowLabels: input.workers.map((w, k) => `worker ${S(k)} (${S(w[0])},${S(w[1])})`),
    colLabels: input.bikes.map((b, k) => `bike ${S(k)} (${S(b[0])},${S(b[1])})`),
    current: ok ? [ci, cj] : null,
    depsLabel: 'Manhattan distance of each worker–bike pair (assigned pairs marked done, used rows and columns muted)',
  });
}

export const campusBikes = problem<In, number[]>({
  id: 'campus-bikes',
  title: 'Campus Bikes',
  source: restCredit(422, 'Campus Bikes', [
    page('TakeUForward practice page: "Campus Bikes"', 'https://takeuforward.org/practice/dsa/campus-bikes'),
    doocs(1057, 'Campus Bikes'),
    leetcode('campus-bikes', 1057, 'Campus Bikes'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0422'],
  fields: [
    { name: 'workers', label: 'Workers', hint: '"x, y" points from 0 to 9, separated by semicolons. 1 to 5 workers.' },
    { name: 'bikes', label: 'Bikes', hint: '"x, y" points from 0 to 9, separated by semicolons. At least as many bikes as workers, at most 6.' },
  ],
  limits: `1–${S(MAX_WORKERS)} workers, workers ≤ bikes ≤ ${S(MAX_BIKES)}, coordinates 0–9, every point different. (The original allows 1,000 of each with coordinates below 1,000; a few keep the distance table readable.)`,
  parse(raw): Parsed<In> {
    const w = readPoints(raw['workers'], 'workers', 'worker', MAX_WORKERS);
    if (!w.ok) return w;
    const b = readPoints(raw['bikes'], 'bikes', 'bike', MAX_BIKES);
    if (!b.ok) return b;
    if (b.input.length < w.input.length) return err('bikes', `There are ${S(w.input.length)} workers but only ${S(b.input.length)} bikes; every worker needs a bike.`);
    const seen = new Set<string>();
    for (const [k, p] of w.input.entries()) {
      const key = `${S(p[0])},${S(p[1])}`;
      if (seen.has(key)) return err('workers', `Worker ${S(k)} is at (${key}), a point already used. Every location must be different.`);
      seen.add(key);
    }
    for (const [k, p] of b.input.entries()) {
      const key = `${S(p[0])},${S(p[1])}`;
      if (seen.has(key)) return err('bikes', `Bike ${S(k)} is at (${key}), a point already used. Every location must be different.`);
      seen.add(key);
    }
    return { ok: true, input: { workers: w.input, bikes: b.input } };
  },
  oracle({ workers, bikes }) {
    const keys: number[] = [];
    workers.forEach((w, i) => {
      bikes.forEach((b, j) => keys.push(gap(w, b) * 10000 + i * 100 + j));
    });
    keys.sort((x, y) => x - y);
    const out: number[] = workers.map(() => -1);
    const used = new Set<number>();
    for (const key of keys) {
      const i = Math.floor(key / 100) % 100;
      const j = key % 100;
      if (out[i] === -1 && !used.has(j)) {
        out[i] = j;
        used.add(j);
      }
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic: (v, input) => draw(v, input),
  brute: {
    name: 'Rescan every free pair each round',
    idea: 'In each round, look at every worker still without a bike and every bike still free, and keep the closest pair. Scanning workers in index order and bikes in index order, and replacing only on a strictly smaller distance, applies the tie-break for free. Hand that bike over and repeat until every worker has one.',
    watch: ['round', 'i', 'j', 'd', 'bestD', 'bestI', 'bestJ', 'answer', 'taken'],
    listing: `function solve({ workers, bikes }) {
  const n = workers.length;
  const m = bikes.length;
  const answer = new Array(n).fill(-1);
  const taken = new Array(m).fill(false);
  let round = 0;
  let i = 0;
  let j = 0;
  let d = 0;
  let bestD = 0;
  let bestI = -1;
  let bestJ = -1;
  for (round = 0; round < n; round++) {
    bestD = Infinity;
    for (i = 0; i < n; i++) {
      if (answer[i] !== -1) {
        continue;
      }
      for (j = 0; j < m; j++) {
        if (taken[j]) {
          continue;
        }
        d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
        if (d < bestD) {
          bestD = d;
          bestI = i;
          bestJ = j;
        }
      }
    }
    answer[bestI] = bestJ;
    taken[bestJ] = true;
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of workers, n.', 'There will be exactly n rounds, one bike handed out per round.', 'Reads workers.length once.', 'Using workers.length everywhere is the same but longer.', 'Sizing the outer loop of a repeated selection.'),
      N(3, 'Stores the number of bikes, m.', 'Every round looks at up to m bikes for each worker.', 'Reads bikes.length once.', 'Using bikes.length directly is equivalent.', 'Sizing the inner loop of a pair scan.'),
      N(4, 'Creates the answer list, one slot per worker, all -1.', '-1 means "no bike yet", which is also how the scan skips served workers.', 'new Array(n).fill(-1).', 'A separate "served" flag list would duplicate this information.', 'Recording assignments that double as a done flag.'),
      N(5, 'Creates the taken list, one flag per bike, all false.', 'A bike may go to one worker only, so used bikes must be skipped.', 'new Array(m).fill(false).', 'A Set of used indices works the same with different syntax.', 'Marking resources as used.'),
      N(6, 'Declares the round counter before the loop.', 'Declared up front, it shows in the panel from the start and costs nothing per step.', 'Starts at 0 before anything runs.', 'A let in the for header would be invisible before the loop.', 'Watched loop counters.'),
      N(7, 'Declares the worker index i before the loops.', 'i is reused every round to walk the workers.', 'Starts at 0; the for header resets it.', 'Declaring it inside each loop is equivalent but slower to trace.', 'Watched loop counters.'),
      N(8, 'Declares the bike index j before the loops.', 'j is reused for every worker to walk the bikes.', 'Starts at 0; the for header resets it.', 'Same reasoning as for i.', 'Watched loop counters.'),
      N(9, 'Declares d, the distance of the pair being looked at.', 'It is compared with the best distance of the round.', 'Starts at 0 and is overwritten for each pair.', 'Computing it inside the if twice would repeat work.', 'Scoring a candidate pair.'),
      N(10, 'Declares bestD, the smallest distance found this round.', 'The round hands out the pair with the smallest distance.', 'Set to Infinity at the start of each round.', 'Starting at a large number like 99 works only for small grids.', 'A running minimum.'),
      N(11, 'Declares bestI, the worker of the best pair this round.', 'When the round ends this worker receives bestJ.', 'Starts at -1, meaning none yet.', 'Storing the pair as one object is equivalent.', 'Remembering where the minimum came from.'),
      N(12, 'Declares bestJ, the bike of the best pair this round.', 'When the round ends this bike is handed to bestI.', 'Starts at -1, meaning none yet.', 'One pair object would hold both indices together.', 'Remembering where the minimum came from.'),
      N(13, 'Runs one round per worker.', 'Each round hands out exactly one bike, so n rounds serve everyone.', 'round counts from 0 to n - 1.', 'A while loop until no worker is left works the same.', 'Repeated greedy selection.'),
      N(14, 'Resets the best distance for the new round.', 'Last round\'s best pair is gone, so the search starts over.', 'Infinity is bigger than any real distance.', 'Keeping last round\'s value would block every new pair.', 'Starting a fresh minimum search.'),
      N(15, 'Walks the workers in index order.', 'Index order matters: on equal distances the lower worker index must win.', 'i runs from 0 to n - 1.', 'Walking bikes first would break the worker-first tie rule.', 'Scanning in tie-break order.'),
      N(16, 'Checks whether worker i already has a bike.', 'Served workers are out of the game.', 'answer[i] is -1 only for workers still waiting.', 'Removing served workers from a list costs more bookkeeping.', 'Skipping finished items.'),
      N(17, 'Skips this worker.', 'Nothing about a served worker can change.', 'continue jumps to the next i.', 'Wrapping the inner loop in an else block does the same.', 'Skipping finished items.'),
      N(19, 'Walks the bikes in index order.', 'On equal distance and equal worker, the lower bike index must win.', 'j runs from 0 to m - 1.', 'Any other order would break the bike-index tie rule.', 'Scanning in tie-break order.'),
      N(20, 'Checks whether bike j is already taken.', 'A taken bike cannot be given out again.', 'taken[j] is true for used bikes.', 'Checking answer.includes(j) would scan the whole answer list.', 'Skipping used resources.'),
      N(21, 'Skips this bike.', 'It belongs to another worker already.', 'continue jumps to the next j.', 'An if around the rest of the body is equivalent.', 'Skipping used resources.'),
      N(23, 'Computes the walking distance between worker i and bike j.', 'The problem measures distance along the grid: horizontal gap plus vertical gap.', 'Math.abs of the x difference plus Math.abs of the y difference.', 'Straight-line distance would give a different (wrong) order.', 'Manhattan distance on a grid.'),
      N(24, 'Checks whether this pair is strictly closer than the best of the round.', 'Strictly smaller keeps the earlier pair on ties, which is exactly the lower worker, then lower bike.', 'One comparison with bestD.', 'Using <= would let later pairs win ties and break the rule.', 'A running minimum that respects scan order on ties.'),
      N(25, 'Records the new best distance.', 'This pair is the closest found so far in the round.', 'Plain assignment.', 'Storing only the indices and recomputing the distance works too.', 'Updating a running minimum.'),
      N(26, 'Records the worker of the new best pair.', 'This worker would get the bike if nothing better shows up.', 'Plain assignment.', 'One pair object {d, i, j} would hold all three together.', 'Remembering where the minimum came from.'),
      N(27, 'Records the bike of the new best pair.', 'This is the bike that would be handed over.', 'Plain assignment.', 'One pair object {d, i, j} would hold all three together.', 'Remembering where the minimum came from.'),
      N(31, 'Gives bike bestJ to worker bestI.', 'The round\'s closest free pair is decided and never revisited.', 'Writes the bike index into the worker\'s slot.', 'Building the answer at the end would need the pairs stored separately.', 'Committing a greedy choice.'),
      N(32, 'Marks bike bestJ as taken.', 'Later rounds must not hand it out again.', 'Sets its flag to true.', 'Removing it from the bikes list would shift the indices.', 'Retiring a used resource.'),
      N(34, 'Returns the bike index for every worker.', 'All n rounds ran, so every worker has a bike.', 'answer[i] is worker i\'s bike.', 'Returning pairs instead of a list would not match the problem.', 'The end of a repeated greedy selection.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(n + m)', reason: 'n rounds, each scanning up to n × m pairs; only the answer and taken lists are stored.' },
  },
  better: {
    name: 'Sort every pair once',
    idea: 'List all n × m pairs as [distance, worker, bike] and sort them by distance, then worker, then bike: exactly the order the rule picks them in. Walk the sorted list and hand out a pair whenever both its worker and its bike are still free.',
    watch: ['i', 'j', 'd', 'pairs', 'p', 'answer', 'taken', 'left'],
    listing: `function solve({ workers, bikes }) {
  const n = workers.length;
  const m = bikes.length;
  const pairs = [];
  const answer = new Array(n).fill(-1);
  const taken = new Array(m).fill(false);
  let left = n;
  let i = 0;
  let j = 0;
  let d = 0;
  let p = 0;
  for (i = 0; i < n; i++) {
    for (j = 0; j < m; j++) {
      d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
      pairs.push([d, i, j]);
    }
  }
  pairs.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  for (p = 0; p < pairs.length && left > 0; p++) {
    if (answer[pairs[p][1]] === -1 && !taken[pairs[p][2]]) {
      answer[pairs[p][1]] = pairs[p][2];
      taken[pairs[p][2]] = true;
      left--;
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of workers, n.', 'It sizes the answer and the pair list.', 'Reads workers.length once.', 'Using workers.length directly is the same.', 'Sizing loops and arrays.'),
      N(3, 'Stores the number of bikes, m.', 'Every worker is paired with all m bikes.', 'Reads bikes.length once.', 'Using bikes.length directly is the same.', 'Sizing loops and arrays.'),
      N(4, 'Creates an empty list of candidate pairs.', 'All n × m pairs go in here, then get sorted.', 'Each entry will be [distance, worker, bike].', 'An object per pair reads better but sorts with a longer comparator.', 'Collecting candidates before ordering them.'),
      N(5, 'Creates the answer list, all -1.', '-1 marks a worker who still needs a bike.', 'new Array(n).fill(-1).', 'A separate served flag would duplicate it.', 'Recording assignments that double as a done flag.'),
      N(6, 'Creates the taken flags for the bikes.', 'A bike may only be handed out once.', 'new Array(m).fill(false).', 'A Set of used bikes is equivalent.', 'Marking resources as used.'),
      N(7, 'Counts the workers still waiting, left.', 'Once it reaches 0 the rest of the sorted list cannot matter.', 'Starts at n and drops by one per assignment.', 'Without it the loop would still be correct, only longer.', 'Stopping a scan early.'),
      N(8, 'Declares the worker index i before the loops.', 'Declared once, it is visible in the panel from the start.', 'Starts at 0; the for header resets it.', 'A let in the header is equivalent but hidden before the loop.', 'Watched loop counters.'),
      N(9, 'Declares the bike index j before the loops.', 'Reused for every worker.', 'Starts at 0; the for header resets it.', 'Declaring it in the header hides it before the loop.', 'Watched loop counters.'),
      N(10, 'Declares d, the distance of the current pair.', 'It is stored as the first field of each pair.', 'Overwritten for each pair.', 'Computing it inside push is shorter but hides the value.', 'Scoring a candidate.'),
      N(11, 'Declares the position p in the sorted list.', 'The second loop walks the sorted pairs with it.', 'Starts at 0 before anything runs.', 'A for…of loop would hide the position.', 'Watched loop counters.'),
      N(12, 'Walks every worker.', 'Every worker is paired with every bike.', 'i runs from 0 to n - 1.', 'There is no way to skip pairs before sorting them.', 'Building all pairs.'),
      N(13, 'Walks every bike for worker i.', 'Each (worker, bike) combination is a candidate.', 'j runs from 0 to m - 1.', 'Same as the worker loop.', 'Building all pairs.'),
      N(14, 'Computes the grid walking distance of the pair.', 'Distance is the first sort key.', 'Absolute x gap plus absolute y gap.', 'Squared straight-line distance would order pairs differently.', 'Manhattan distance on a grid.'),
      N(15, 'Adds the pair [d, i, j] to the list.', 'The three fields are the three sort keys, in priority order.', 'push appends a small array.', 'Packing them into one number key works too but is harder to read.', 'Collecting candidates.'),
      N(18, 'Sorts the pairs by distance, then worker, then bike.', 'This is exactly the order in which the rule hands out bikes.', 'The comparator falls through to the next key when one difference is 0.', 'A heap would give the same order lazily.', 'Sorting by several keys.'),
      N(19, 'Walks the sorted pairs while some worker still waits.', 'Each pair is the best remaining candidate at its turn.', 'p runs forward; left > 0 stops it once everyone is served.', 'Dropping the left check is correct but walks the whole list.', 'Consuming candidates in priority order.'),
      N(20, 'Checks that both the worker and the bike of this pair are free.', 'A pair is only usable if neither side was served earlier.', 'answer[worker] is -1 and taken[bike] is false.', 'Deleting pairs when one side is used would cost much more.', 'Lazy skipping of stale candidates.'),
      N(21, 'Gives the bike to the worker.', 'No free pair comes earlier in the rule\'s order, so this is the rule\'s choice.', 'Writes the bike index into the worker\'s slot.', 'Collecting pairs and filling the answer later works too.', 'Committing a greedy choice.'),
      N(22, 'Marks the bike as taken.', 'Later pairs with this bike must be skipped.', 'Sets its flag to true.', 'Same as the brute force.', 'Retiring a used resource.'),
      N(23, 'Counts one fewer waiting worker.', 'When it reaches 0 the loop can stop.', 'left drops by one.', 'Counting assignments upward to n is the same.', 'Stopping a scan early.'),
      N(26, 'Returns the bike index for every worker.', 'Every worker was served before the loop ended.', 'answer[i] is worker i\'s bike.', 'Returning the pairs would not match the problem.', 'The end of a sorted greedy pass.'),
    ],
    complexity: { time: 'O(n·m·log(n·m))', space: 'O(n·m)', reason: 'All n × m pairs are stored and sorted; the final walk is linear in their number.' },
  },
  optimal: {
    name: 'Bucket the pairs by distance',
    idea: 'Distances are small whole numbers (at most 18 here, 1998 in the original), so pairs can be dropped into one bucket per distance instead of being sorted. Filling buckets worker by worker and bike by bike keeps each bucket in tie-break order already. Walking the buckets from distance 0 upward gives the rule\'s order in linear time.',
    watch: ['d', 'i', 'j', 'buckets', 'p', 'wi', 'bj', 'answer', 'taken', 'left'],
    listing: `function solve({ workers, bikes }) {
  const n = workers.length;
  const m = bikes.length;
  const maxD = 18;
  const buckets = [];
  const answer = new Array(n).fill(-1);
  const taken = new Array(m).fill(false);
  let left = n;
  let i = 0;
  let j = 0;
  let d = 0;
  let p = 0;
  let wi = -1;
  let bj = -1;
  for (d = 0; d <= maxD; d++) {
    buckets.push([]);
  }
  for (i = 0; i < n; i++) {
    for (j = 0; j < m; j++) {
      d = Math.abs(workers[i][0] - bikes[j][0]) + Math.abs(workers[i][1] - bikes[j][1]);
      buckets[d].push([i, j]);
    }
  }
  for (d = 0; d <= maxD && left > 0; d++) {
    for (p = 0; p < buckets[d].length; p++) {
      wi = buckets[d][p][0];
      bj = buckets[d][p][1];
      if (answer[wi] === -1 && !taken[bj]) {
        answer[wi] = bj;
        taken[bj] = true;
        left--;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of workers, n.', 'It sizes the answer and the outer pair loop.', 'Reads workers.length once.', 'Using workers.length directly is the same.', 'Sizing loops and arrays.'),
      N(3, 'Stores the number of bikes, m.', 'Every worker is paired with all m bikes.', 'Reads bikes.length once.', 'Using bikes.length directly is the same.', 'Sizing loops and arrays.'),
      N(4, 'Sets maxD, the largest distance any pair can have.', 'With coordinates 0 to 9 the farthest pair is 9 + 9 = 18 apart (1998 in the original).', 'A constant from the input limits.', 'Computing the real largest distance first would save empty buckets.', 'Counting sort, where the key range is known.'),
      N(5, 'Creates the list of buckets, one per distance.', 'Bucket d will hold every pair exactly d apart.', 'Starts empty; the next loop adds maxD + 1 buckets.', 'A Map from distance to list works but needs sorted keys later.', 'Bucket (counting) sort.'),
      N(6, 'Creates the answer list, all -1.', '-1 marks a worker who still needs a bike.', 'new Array(n).fill(-1).', 'A separate served flag would duplicate it.', 'Recording assignments that double as a done flag.'),
      N(7, 'Creates the taken flags for the bikes.', 'A bike may only be handed out once.', 'new Array(m).fill(false).', 'A Set of used bikes is equivalent.', 'Marking resources as used.'),
      N(8, 'Counts the workers still waiting, left.', 'Once it reaches 0 the remaining buckets can be skipped.', 'Starts at n, drops by one per assignment.', 'Without it the walk is still correct, only longer.', 'Stopping a scan early.'),
      N(9, 'Declares the worker index i before the loops.', 'Declared once, it is visible from the start.', 'Starts at 0; the for header resets it.', 'A let in the header would be hidden before the loop.', 'Watched loop counters.'),
      N(10, 'Declares the bike index j before the loops.', 'Reused for every worker.', 'Starts at 0; the for header resets it.', 'Declaring it in the header hides it before the loop.', 'Watched loop counters.'),
      N(11, 'Declares d, used both as a distance and as a bucket number.', 'A pair\'s distance is the number of its bucket.', 'Reused by all three loops.', 'Separate names for the two uses would be clearer but add variables.', 'Watched loop counters.'),
      N(12, 'Declares p, the position inside a bucket.', 'The last loop walks each bucket with it.', 'Starts at 0 before anything runs.', 'A for…of loop would hide the position.', 'Watched loop counters.'),
      N(13, 'Declares wi, the worker of the pair being read.', 'Naming the two halves of a pair keeps the check readable.', 'Starts at -1 (none).', 'Destructuring inside the loop would redeclare it every pass.', 'Unpacking a stored pair.'),
      N(14, 'Declares bj, the bike of the pair being read.', 'Same reason as wi.', 'Starts at -1 (none).', 'Destructuring the pair would redeclare it each pass.', 'Unpacking a stored pair.'),
      N(15, 'Loops over every possible distance once.', 'Each distance needs its own empty bucket.', 'd runs from 0 to maxD.', 'Array.from with a callback does it in one line, but a callback line cannot be traced.', 'Preparing buckets.'),
      N(16, 'Adds an empty bucket for distance d.', 'Pairs with this distance will be pushed into it.', 'push of an empty array.', 'fill([]) would share one array between all buckets, a classic bug.', 'Preparing buckets.'),
      N(18, 'Walks the workers in index order.', 'Filling in index order leaves each bucket sorted by worker, then bike, with no sort.', 'i runs from 0 to n - 1.', 'Walking bikes first would leave buckets in the wrong tie order.', 'Stable bucket filling.'),
      N(19, 'Walks the bikes in index order for worker i.', 'Within one worker, lower bike indices land earlier in each bucket.', 'j runs from 0 to m - 1.', 'Same reason as the worker loop.', 'Stable bucket filling.'),
      N(20, 'Computes the grid walking distance of the pair.', 'It is the bucket number for this pair.', 'Absolute x gap plus absolute y gap.', 'Straight-line distance is not a whole number and would not index a bucket.', 'Manhattan distance on a grid.'),
      N(21, 'Drops the pair [i, j] into bucket d.', 'The distance is stored by the bucket\'s position, so only the two indices are kept.', 'push onto the bucket for this distance.', 'Storing the distance too is redundant.', 'Bucket (counting) sort.'),
      N(24, 'Walks the buckets from the smallest distance while someone still waits.', 'Smaller distances are always handed out first.', 'd climbs from 0; left > 0 stops early.', 'Walking every bucket regardless is correct but slower.', 'Reading a bucket sort in order.'),
      N(25, 'Walks the pairs inside bucket d in the order they were added.', 'That order is worker index, then bike index: the tie-break.', 'p runs over the bucket.', 'Sorting the bucket would add work for nothing.', 'Reading a bucket in stable order.'),
      N(26, 'Reads the worker of this pair into wi.', 'The check and the assignment both need it.', 'First field of the stored pair.', 'Repeating buckets[d][p][0] in every line is harder to read.', 'Unpacking a stored pair.'),
      N(27, 'Reads the bike of this pair into bj.', 'Same reason as wi.', 'Second field of the stored pair.', 'Destructuring the pair would redeclare it each pass.', 'Unpacking a stored pair.'),
      N(28, 'Checks that worker wi and bike bj are both still free.', 'A pair whose worker or bike was used earlier is stale and skipped.', 'answer[wi] is -1 and taken[bj] is false.', 'Removing stale pairs eagerly would cost far more.', 'Lazy skipping of stale candidates.'),
      N(29, 'Gives bike bj to worker wi.', 'No free pair comes earlier in the rule\'s order, so this is the rule\'s choice.', 'Writes the bike index into the worker\'s slot.', 'Same as the sorted version.', 'Committing a greedy choice.'),
      N(30, 'Marks bike bj as taken.', 'Later pairs with this bike must be skipped.', 'Sets its flag to true.', 'Same as the sorted version.', 'Retiring a used resource.'),
      N(31, 'Counts one fewer waiting worker.', 'When it reaches 0 the outer loop stops.', 'left drops by one.', 'Counting upward to n is the same.', 'Stopping a scan early.'),
      N(35, 'Returns the bike index for every worker.', 'Every worker was served before the walk ended.', 'answer[i] is worker i\'s bike.', 'Returning pairs would not match the problem.', 'The end of a bucketed greedy pass.'),
    ],
    complexity: { time: 'O(n·m + D)', space: 'O(n·m + D)', reason: 'Every pair is placed in a bucket once and read once; D is the largest possible distance (18 here, 1998 in the original), the number of buckets.' },
  },
  teaching: {
    statement: 'Workers and bikes stand on grid points. Bikes are handed out one at a time: among all workers without a bike and all free bikes, the pair with the smallest walking distance (horizontal gap plus vertical gap) is matched first. Ties go to the smaller worker index, then to the smaller bike index. Return, for each worker, the index of the bike they end up with.',
    inputFormat: 'workers: "x, y" points separated by semicolons. bikes: "x, y" points the same way, at least as many as workers. All points are different.',
    outputFormat: 'A list with one bike index per worker, in worker order (worker 0 first).',
    intuition: 'The rule is already a greedy order: every candidate pair has a key (distance, worker, bike), and pairs are taken from the smallest key up, skipping any whose worker or bike was used. So the task is just producing the pairs in that order cheaply.',
    bruteForce: 'Each round, scan every free worker against every free bike and take the closest pair (ties settled by scan order): O(n² · m).',
    optimal: 'Generate all pairs once and order them by key. Sorting costs O(nm log nm); since distances are small integers, bucketing by distance gives the same order in O(nm + D).',
    edgeCases: ['One worker and one bike: that bike is the answer.', 'Two workers equally close to the same bike: the lower worker index gets it.', 'One worker equally close to two bikes: the lower bike index is chosen.', 'Points at coordinate 0 are ordinary points; distance 0 never happens because all points differ.'],
    mistakes: ['Giving each worker their own nearest bike independently, which can hand the same bike out twice.', 'Breaking ties by bike index before worker index.', 'Using <= in the running minimum, which lets later pairs win ties.', 'Filling buckets with Array(D).fill([]), so every bucket is the same array.'],
    hints: ['Write down every (distance, worker, bike) triple. In what order does the rule pick them?', 'When a pair is reached but its bike is already gone, what should happen to it?', 'Distances are small whole numbers. Do you really need a comparison sort?'],
    interview: 'Clarify the tie-break order first: distance, then worker index, then bike index. Present the sorted-pairs greedy, then point out the bounded integer distance and switch to bucket sort. A heap of each worker\'s sorted bike list is another accepted answer.',
  },
  examples: [
    { name: 'Two workers tie for one bike', raw: { workers: '0, 0; 4, 0', bikes: '2, 0; 6, 3' }, why: 'Both workers are 2 away from bike 0; worker 0 wins the tie, and worker 1 walks 5 to bike 1.' },
    { name: 'One worker, two equally close bikes', raw: { workers: '3, 3', bikes: '1, 3; 5, 3; 3, 7' }, why: 'Bikes 0 and 1 are both 2 away; the lower bike index wins.' },
    { name: 'A close pair blocks a worker', raw: { workers: '1, 1; 2, 2; 8, 8', bikes: '2, 1; 9, 9; 0, 0; 5, 5' }, why: 'Workers 0 and 1 are both 1 away from bike 0; worker 0 wins the tie, worker 2 takes bike 1 next, and worker 1 has to walk to bike 2.' },
    { name: 'Single worker and bike', raw: { workers: '0, 9', bikes: '9, 0' }, why: 'The smallest input, with coordinates at 0: the only bike is the answer.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORKERS);
    const m = randInt(rand, n, MAX_BIKES);
    const side = rand() < 0.4 ? 4 : 10;
    const cells = Array.from({ length: side * side }, (_, k) => k);
    for (let k = cells.length - 1; k > 0; k--) {
      const r = randInt(rand, 0, k);
      const t = cells[k] ?? 0;
      cells[k] = cells[r] ?? 0;
      cells[r] = t;
    }
    const pts = cells.slice(0, n + m).map((c) => `${S(c % side)}, ${S(Math.floor(c / side))}`);
    return { workers: pts.slice(0, n).join('; '), bikes: pts.slice(n).join('; ') };
  },
});
