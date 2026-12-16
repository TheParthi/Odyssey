import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly forward: number[];
  readonly backward: number[];
  readonly queries: number[];
}

const MAX_N = 8;
const MAX_Q = 8;

const header = solveNote(
  'returns the least total walking time to visit the houses of a ring in the order the queries give',
  'forward, backward and queries',
  'A plain function fits: the ring is read and one total comes back, nothing has to persist.',
  'Route costs on a circular track, a ring road or a circular buffer where each direction has its own cost.',
);

export const minimumTimeToVisitHouses = problem<In, number>({
  id: 'minimum-time-to-visit-houses',
  title: 'Minimum Time To Visit Houses',
  source: restCredit(1104, 'Minimum Time To Visit Houses', [tufPage('minimum-time-to-visit-houses', 'Minimum Time To Visit Houses')]),
  family: 'array',
  catalogueIds: ['t1104'],
  fields: [
    { name: 'forward', label: 'Forward road lengths', hint: '2 to 8 whole numbers from 1 to 100: forward[i] is the road from house i to house i + 1 (the last one wraps to house 0).' },
    { name: 'backward', label: 'Backward road lengths', hint: 'The same count of whole numbers from 1 to 100: backward[i] is the road from house i to house i - 1 (house 0 wraps to the last house).' },
    { name: 'queries', label: 'Houses to visit, in order', hint: '1 to 8 house numbers from 0 to n - 1. The first is not 0 and no two neighbours are equal.' },
  ],
  limits: '2–8 houses, road lengths 1–100; 1–8 visits, the first not house 0 and no house repeated back to back. (The original allows 100,000 houses and 100,000 visits; eight keep every walk drawable.)',
  parse(raw): Parsed<In> {
    const f = intList(raw['forward'], 'forward', { min: 2, max: MAX_N, lo: 1, hi: 100 });
    if (!f.ok) return f;
    const n = f.input.length;
    const b = intList(raw['backward'], 'backward', { min: n, max: n, lo: 1, hi: 100 });
    if (!b.ok) return b;
    const q = intList(raw['queries'], 'queries', { min: 1, max: MAX_Q, lo: 0, hi: n - 1 });
    if (!q.ok) return q;
    if (q.input[0] === 0) return err('queries', 'The first house to visit cannot be house 0: you already stand there.');
    for (let k = 1; k < q.input.length; k++) {
      if (q.input[k] === q.input[k - 1]) return err('queries', `Visits ${S(k)} and ${S(k + 1)} are both house ${S(q.input[k] ?? 0)}; neighbouring visits must differ.`);
    }
    return { ok: true, input: { forward: f.input, backward: b.input, queries: q.input } };
  },
  oracle({ forward, backward, queries }) {
    const n = forward.length;
    const d = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, c) => (a === c ? 0 : Number.POSITIVE_INFINITY)));
    for (let a = 0; a < n; a++) {
      const row = d[a] as number[];
      row[(a + 1) % n] = Math.min(row[(a + 1) % n] as number, forward[a] as number);
      row[(a - 1 + n) % n] = Math.min(row[(a - 1 + n) % n] as number, backward[a] as number);
    }
    for (let m = 0; m < n; m++) {
      for (let a = 0; a < n; a++) {
        for (let c = 0; c < n; c++) {
          const via = (d[a]?.[m] ?? 0) + (d[m]?.[c] ?? 0);
          if (via < (d[a]?.[c] ?? 0)) (d[a] as number[])[c] = via;
        }
      }
    }
    let from = 0;
    let sum = 0;
    for (const to of queries) {
      sum += d[from]?.[to] ?? 0;
      from = to;
    }
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    const prefix = Array.isArray(v['pf']) && typeof v['to'] !== 'number';
    const values = prefix ? (v['pf'] as number[]) : input.forward;
    const marks: Record<string, number> = {};
    if (prefix && typeof v['i'] === 'number') marks['i'] = v['i'] + 1;
    if (!prefix) {
      if (typeof v['at'] === 'number') marks['at'] = v['at'];
      if (typeof v['to'] === 'number') marks['to'] = v['to'];
      if (typeof v['pos'] === 'number') marks['pos'] = v['pos'];
    }
    return arrayViz(values, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Walk both ways, road by road',
    idea: 'For every visit, walk round the ring forwards from the current house to the target adding road lengths, then walk backwards the same way, and keep the cheaper of the two walks. Each visit can cost a full lap, so q visits on n houses take O(n·q) work.',
    watch: ['at', 'to', 'pos', 'ahead', 'behind', 'total'],
    listing: `function solve({ forward, backward, queries }) {
  const n = forward.length;
  let total = 0;
  let at = 0;
  for (const to of queries) {
    let ahead = 0;
    let pos = at;
    while (pos !== to) {
      ahead += forward[pos];
      pos = (pos + 1) % n;
    }
    let behind = 0;
    pos = at;
    while (pos !== to) {
      behind += backward[pos];
      pos = (pos - 1 + n) % n;
    }
    total += Math.min(ahead, behind);
    at = to;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the number of houses, n, from the road list.', 'Every wrap-around step needs n to come back to house 0.', 'forward has one road per house, so its length is n.', 'Reading backward.length would give the same number.', 'Any walk on a ring that uses modulo arithmetic.'),
      N(3, 'Starts the total walking time at zero.', 'No visit has been made yet, so no time has been spent.', 'Each visit adds its cheaper walk to this running total.', 'Collecting the walk costs in a list and summing later stores more.', 'Accumulating a cost over a sequence of moves.'),
      N(4, 'Puts the walker on house 0, the starting house.', 'The problem says every route begins at house 0.', 'at always holds the house the walker stands on now.', 'Prepending 0 to the queries would work but changes the input.', 'Tracking the current position between moves.'),
      N(5, 'Takes the next house to visit, to, in the given order.', 'The visits must happen in exactly the order listed.', 'for...of walks through queries from first to last.', 'An index loop would also work but the index is never needed.', 'Processing a list of requests one at a time.'),
      N(6, 'Starts the cost of the forward walk at zero.', 'The forward walk is measured fresh for every visit.', 'Road lengths are added to it on each forward step.', 'Sharing one variable for both walks would mix their costs.', 'Measuring one candidate route before comparing it.'),
      N(7, 'Places a walking marker, pos, on the current house.', 'The marker moves while at stays put for the second walk.', 'pos is a copy of at, so moving it leaves at alone.', 'Moving at itself would lose the start for the backward walk.', 'Simulating a walk with a temporary cursor.'),
      N(8, 'Keeps stepping forward until the marker reaches the target.', 'The forward walk ends exactly at the target house.', 'The target always differs from the start, so the loop runs at least once.', 'A loop counting (to - at + n) % n steps would do the same.', 'Walking a ring until a goal cell is reached.'),
      N(9, 'Adds the length of the forward road leaving pos.', 'Taking that road costs its length in seconds at one metre per second.', 'forward[pos] is the road from pos to the next house.', 'Adding the road of the arrival house instead would be off by one.', 'Summing edge costs along a path.'),
      N(10, 'Moves the marker to the next house, wrapping after the last.', 'House n - 1 leads forward to house 0 on a ring.', 'Adding 1 and taking the remainder by n wraps the index.', 'An if that resets pos to 0 at n does the same in two lines.', 'Advancing an index round a circular array.'),
      N(12, 'Starts the cost of the backward walk at zero.', 'The backward walk is the other candidate for this visit.', 'Road lengths are added to it on each backward step.', 'Reusing ahead would destroy the forward cost before comparing.', 'Measuring the second candidate route.'),
      N(13, 'Puts the marker back on the current house.', 'The backward walk also starts where the walker stands.', 'pos is reset to at, which never moved.', 'Declaring a second marker would work but adds a name.', 'Restarting a simulation from the same origin.'),
      N(14, 'Keeps stepping backward until the marker reaches the target.', 'The backward walk ends exactly at the target house.', 'The condition is the same as for the forward walk.', 'A loop counting (at - to + n) % n steps would do the same.', 'Walking a ring in the other direction to a goal.'),
      N(15, 'Adds the length of the backward road leaving pos.', 'Taking that road costs its length in seconds.', 'backward[pos] is the road from pos to the previous house.', 'Using backward[pos - 1] would charge the wrong road.', 'Summing edge costs along a path.'),
      N(16, 'Moves the marker to the previous house, wrapping before 0.', 'House 0 leads backward to house n - 1 on a ring.', 'Adding n before the remainder keeps the index from going negative.', 'JavaScript % of a negative number stays negative, so + n is needed.', 'Stepping an index backwards round a circular array.'),
      N(18, 'Adds the cheaper of the two walks to the total.', 'Any shortest route between two houses on a ring goes one way round.', 'Math.min picks the smaller of ahead and behind.', 'Mixing directions would revisit houses and only cost more.', 'Choosing the better of two candidate costs.'),
      N(19, 'Moves the walker onto the house just visited.', 'The next visit starts from here, not from house 0.', 'at takes the value of to.', 'Forgetting this would measure every walk from house 0.', 'Carrying the current position into the next move.'),
      N(21, 'Returns the total time of all the visits.', 'Every visit has been walked the cheaper way, in order.', 'total holds the sum of the chosen walks.', 'Returning the list of walks would answer a different question.', 'The end of a step-by-step simulation.'),
    ],
    complexity: { time: 'O(n·q)', space: 'O(1)', reason: 'Each of the q visits may walk almost a full lap in each direction, up to about 2n roads; only a few counters are kept.' },
  },
  optimal: {
    name: 'Prefix sums in both directions',
    idea: 'Add up the forward roads into a prefix sum and the backward roads into another. The forward walk from a to b is then a difference of two prefix values, plus one full lap when it wraps past house 0; the backward walk is found the same way. Each visit costs O(1) after an O(n) setup.',
    watch: ['i', 'pf', 'pb', 'at', 'to', 'ahead', 'behind', 'total'],
    listing: `function solve({ forward, backward, queries }) {
  const n = forward.length;
  const pf = new Array(n + 1).fill(0);
  const pb = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    pf[i + 1] = pf[i] + forward[i];
    pb[i + 1] = pb[i] + backward[i];
  }
  let total = 0;
  let at = 0;
  for (const to of queries) {
    let ahead = pf[to] - pf[at];
    if (at > to) {
      ahead += pf[n];
    }
    let behind = pb[at + 1] - pb[to + 1];
    if (at < to) {
      behind += pb[n];
    }
    total += Math.min(ahead, behind);
    at = to;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the number of houses, n, from the road list.', 'The prefix arrays need n + 1 slots and a full lap is pf[n].', 'forward has one road per house, so its length is n.', 'Reading backward.length would give the same number.', 'Sizing prefix arrays for a ring.'),
      N(3, 'Makes the forward prefix array pf of n + 1 zeros.', 'pf[k] will hold the forward roads from house 0 up to house k.', 'Slot 0 stays 0 so a walk from house 0 needs no special case.', 'An n-slot array would need an if for the empty prefix.', 'Range sums over a list asked many times.'),
      N(4, 'Makes the backward prefix array pb of n + 1 zeros.', 'pb[k] will hold backward[0] + ... + backward[k - 1].', 'Same shape as pf, one extra slot for the empty sum.', 'Building suffix sums instead would work with mirrored formulas.', 'A second prefix sum for the opposite direction.'),
      N(5, 'Visits every house index i to fill both prefix arrays.', 'Each prefix value builds on the one before it.', 'i runs from 0 to n - 1 and writes slot i + 1.', 'Two separate loops would work but walk the houses twice.', 'Building prefix sums in one left-to-right pass.'),
      N(6, 'Extends the forward prefix sum by road i.', 'pf[i + 1] is the cost of walking forward from house 0 to house i + 1.', 'The previous prefix plus forward[i].', 'Recomputing each prefix from scratch would cost O(n²).', 'The running-total step of a prefix sum.'),
      N(7, 'Extends the backward prefix sum by road i.', 'Differences of pb give the cost of any backward stretch.', 'The previous prefix plus backward[i].', 'Recomputing each stretch per visit is the brute force.', 'The running-total step of a prefix sum.'),
      N(9, 'Starts the total walking time at zero.', 'No visit has been made yet, so no time has been spent.', 'Each visit adds its cheaper walk to this running total.', 'Summing a list of walk costs at the end stores more.', 'Accumulating a cost over a sequence of moves.'),
      N(10, 'Puts the walker on house 0, the starting house.', 'Every route begins at house 0.', 'at always holds the house the walker stands on now.', 'Prepending 0 to the queries would change the input.', 'Tracking the current position between moves.'),
      N(11, 'Takes the next house to visit, to, in the given order.', 'The visits must happen in exactly the order listed.', 'for...of walks through queries from first to last.', 'An index loop works too but the index is never needed.', 'Processing a list of requests one at a time.'),
      N(12, 'Computes the forward walk as if it does not wrap.', 'From at to a later house, the cost is pf[to] - pf[at].', 'When to is before at this is negative, fixed on the next line.', 'Branching first and writing two formulas is equally right.', 'A range sum from two prefix values.'),
      N(13, 'Checks whether the forward walk must pass house 0.', 'Walking forward to an earlier house goes round the end of the ring.', 'at > to means the target lies behind in index order.', 'Using >= would add a lap when at equals to, which never happens here.', 'Detecting a wrap-around on a circular range.'),
      N(14, 'Adds one full forward lap to the forward cost.', 'The wrapped walk is a whole lap minus the stretch from to to at.', 'pf[n] is the sum of every forward road.', 'Summing two pieces (end of ring plus start) gives the same value.', 'Fixing a circular range sum with the total.'),
      N(16, 'Computes the backward walk as if it does not wrap.', 'From at down to to, the roads used are backward[to + 1..at].', 'pb[at + 1] - pb[to + 1] sums exactly those roads.', 'Indexing with at and to instead would charge the wrong roads.', 'A range sum over the backward roads.'),
      N(17, 'Checks whether the backward walk must pass house 0.', 'Walking backward to a later house goes round the start of the ring.', 'at < to means the target lies ahead in index order.', 'Testing at > to and swapping formulas would be the same idea mirrored.', 'Detecting a wrap-around on a circular range.'),
      N(18, 'Adds one full backward lap to the backward cost.', 'The wrapped walk is a whole lap minus the stretch it skips.', 'pb[n] is the sum of every backward road.', 'Adding the two partial stretches separately gives the same number.', 'Fixing a circular range sum with the total.'),
      N(20, 'Adds the cheaper of the two walks to the total.', 'A shortest route between two houses on a ring goes one way round.', 'Math.min picks the smaller of ahead and behind.', 'Mixing directions would revisit houses and only cost more.', 'Choosing the better of two candidate costs.'),
      N(21, 'Moves the walker onto the house just visited.', 'The next visit starts from here, not from house 0.', 'at takes the value of to.', 'Forgetting this would measure every walk from house 0.', 'Carrying the current position into the next move.'),
      N(23, 'Returns the total time of all the visits.', 'Every visit has been priced in O(1) and added.', 'total holds the sum of the chosen walks.', 'In a fixed-width language total needs a 64-bit type.', 'The end of a prefix-sum query loop.'),
    ],
    complexity: { time: 'O(n + q)', space: 'O(n)', reason: 'One pass builds both prefix arrays in O(n); each of the q visits is then two subtractions and a comparison. The two prefix arrays hold n + 1 numbers each.' },
  },
  teaching: {
    statement: 'Houses 0 to n - 1 stand in a ring. From house i a forward road of length forward[i] leads to house i + 1 (house n - 1 leads to house 0), and a backward road of length backward[i] leads to house i - 1 (house 0 leads to house n - 1). You walk one metre per second and start at house 0. Visit the houses listed in queries in that exact order, passing through any houses you like on the way, and return the least total time.',
    inputFormat: 'forward: n road lengths. backward: n road lengths. queries: the houses to visit in order; the first is not 0 and no two neighbouring entries are equal.',
    outputFormat: 'One number: the least total walking time (it can exceed 32 bits in the original limits).',
    intuition: 'Between two houses on a ring there are only two sensible routes: all forward or all backward. Turning round only repeats roads. So each visit is a choice between two stretch sums, and stretch sums are differences of prefix sums.',
    bruteForce: 'Walk each visit both ways road by road and keep the cheaper: O(n·q) time, O(1) memory.',
    optimal: 'Prefix sums of the forward and of the backward roads, plus a lap total for wrapped walks: O(n + q) time, O(n) memory.',
    edgeCases: ['A single visit: the answer is just the cheaper way from house 0 to it.', 'Two houses: both ways are one road, so each visit takes the shorter of two single roads.', 'A wrapped walk (forward to a smaller index, backward to a larger one) needs the full lap added.', 'With 100,000 houses and visits, walking road by road is too slow.'],
    mistakes: ['Charging backward[to] instead of backward[at] for the first backward road: the road used is the one leaving the house you stand on.', 'Forgetting to wrap: a forward walk to a smaller index must go round the end of the ring.', 'Measuring every visit from house 0 instead of from the previous target.', 'Keeping the total in a 32-bit integer when it can reach about 10^10.'],
    hints: ['Can a shortest route between two houses ever turn round halfway?', 'How do you get the sum of a stretch of roads in O(1) after some setup?', 'What does a wrapped stretch equal in terms of the whole lap?'],
    interview: 'State that only two routes matter per visit, then derive both stretch costs from prefix sums. Be careful with which road array index each direction charges, and mention the 64-bit total.',
  },
  examples: [
    { name: 'Mixed directions', raw: { forward: '1, 4, 4', backward: '4, 1, 2', queries: '1, 2, 0, 2' }, why: 'Costs 1 (forward), 4 (forward), 3 (backward) and 4 (backward, wrapping) for a total of 12; both wrap cases appear.' },
    { name: 'Forward all the way', raw: { forward: '1, 1, 1, 1', backward: '2, 2, 2, 2', queries: '1, 2, 3, 0' }, why: 'Every forward road is cheap, so the best route is one forward lap: total 4.' },
    { name: 'Two houses', raw: { forward: '1, 1', backward: '1, 1', queries: '1, 0' }, why: 'The smallest ring: out and back, one second each, total 2.' },
    { name: 'One visit, short way back', raw: { forward: '5, 1, 1, 1', backward: '1, 1, 1, 1', queries: '3' }, why: 'Only one visit; going forward costs 7, but one backward road from house 0 reaches house 3: answer 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const hi = rand() < 0.5 ? 9 : 100;
    const forward = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const backward = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const q = randInt(rand, 1, MAX_Q);
    const queries: number[] = [];
    let prev = 0;
    for (let k = 0; k < q; k++) {
      let next = randInt(rand, 0, n - 2);
      if (next >= prev) next++;
      queries.push(next);
      prev = next;
    }
    return { forward: forward.join(', '), backward: backward.join(', '), queries: queries.join(', ') };
  },
});
