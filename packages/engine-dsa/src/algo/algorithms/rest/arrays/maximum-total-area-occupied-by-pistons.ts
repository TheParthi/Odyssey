import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly height: number;
  readonly positions: number[];
  readonly directions: string;
}

const MAX_H = 8;
const MAX_N = 6;

const header = solveNote(
  'returns the largest total of all piston positions at any whole second, pistons bouncing between 0 and height',
  'height, positions and directions',
  'A plain function is enough: the input is only read and one total comes back.',
  'Finding the peak of a sum of back-and-forth motions, such as several lifts, pumps or oscillating loads.',
);

export const maximumTotalAreaOccupiedByPistons = problem<In, number>({
  id: 'maximum-total-area-occupied-by-pistons',
  title: 'Maximum Total Area Occupied by Pistons',
  source: restCredit(796, 'Maximum Total Area Occupied by Pistons', [
    tufPage('maximum-total-area-occupied-by-pistons', 'Maximum Total Area Occupied by Pistons'),
    doocs(3279, 'Maximum Total Area Occupied by Pistons'),
    leetcode('maximum-total-area-occupied-by-pistons', 3279, 'Maximum Total Area Occupied by Pistons'),
  ]),
  family: 'array',
  catalogueIds: ['t0796'],
  fields: [
    { name: 'height', label: 'Height', hint: 'A whole number from 1 to 8: the highest position a piston can reach.' },
    { name: 'positions', label: 'Positions', hint: '1 to 6 whole numbers from 0 to height, separated by commas.' },
    { name: 'directions', label: 'Directions', hint: 'One letter per piston, U (up) or D (down), with no spaces, e.g. UDU.' },
  ],
  limits: 'Height 1–8; 1–6 pistons. (The original allows a height up to 1,000,000 and 100,000 pistons; small values keep every second of the simulation readable.)',
  parse(raw): Parsed<In> {
    const height = intValue(raw['height'], 'height', 1, MAX_H);
    if (!height.ok) return height;
    const positions = intList(raw['positions'], 'positions', { min: 1, max: MAX_N, lo: 0, hi: height.input });
    if (!positions.ok) return positions;
    const directions = word((raw['directions'] ?? '').toUpperCase(), 'directions', { min: 1, max: MAX_N, alphabet: /^[UD]+$/, describe: 'the letters U and D' });
    if (!directions.ok) return directions;
    if (directions.input.length !== positions.input.length) return err('directions', `Give one direction per piston: ${S(positions.input.length)} pistons but ${S(directions.input.length)} letters.`);
    return { ok: true, input: { height: height.input, positions: positions.input, directions: directions.input } };
  },
  oracle({ height, positions, directions }) {
    const period = 2 * height;
    let top = 0;
    for (let t = 0; t <= period; t++) {
      let total = 0;
      positions.forEach((p, i) => {
        const unfolded = directions[i] === 'U' ? (p + t) % period : (period - p + t) % period;
        total += unfolded <= height ? unfolded : period - unfolded;
      });
      top = Math.max(top, total);
    }
    return top;
  },
  format: (o) => S(o),
  pic(v, input) {
    const pos = Array.isArray(v['pos']) ? (v['pos'] as number[]) : input.positions;
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < pos.length) marks['i'] = v['i'];
    const top = pos.flatMap((p, k) => (p === input.height ? [k] : []));
    return arrayViz(pos, { marks, highlight: Object.values(marks), settled: top });
  },
  brute: {
    name: 'Simulate every second of one full cycle',
    idea: 'Move every piston one unit per second, turning it round when it stands at 0 or at height, and keep the running total of positions. Every piston repeats its motion every 2 × height seconds, so after that many seconds the whole system repeats and the best total has been seen. The work is height times the number of pistons.',
    watch: ['pos', 'dir', 'p', 'area', 't', 'i', 'best'],
    listing: `function solve({ height, positions, directions }) {
  const pos = positions.slice();
  const dir = [...directions].map((ch) => (ch === 'U' ? 1 : -1));
  let area = 0;
  for (const p of pos) {
    area += p;
  }
  let best = area;
  for (let t = 1; t <= 2 * height; t++) {
    for (let i = 0; i < pos.length; i++) {
      if (pos[i] === height && dir[i] === 1) {
        dir[i] = -1;
      } else if (pos[i] === 0 && dir[i] === -1) {
        dir[i] = 1;
      }
      pos[i] += dir[i];
      area += dir[i];
    }
    if (area > best) {
      best = area;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Copies the positions into pos.', 'The simulation moves the pistons; the input should stay as it was.', 'slice makes a new array with the same numbers.', 'Moving the input array itself would change the caller\'s data.', 'Working on a copy of the starting state.'),
      N(3, 'Turns each direction letter into +1 (up) or -1 (down).', 'A move is then just adding the direction to the position.', 'The spread splits the text into letters and map converts each one.', 'Comparing letters at every move works but repeats the test.', 'Encoding a direction as a signed step.'),
      N(4, 'Starts the total area at 0.', 'The area at time 0 is the sum of the starting positions.', 'It grows in the loop below.', 'A reduce call gives the same sum in one line.', 'Accumulating a sum.'),
      N(5, 'Visits every starting position p.', 'Every piston adds its position to the area.', 'A for...of loop reads the values.', 'An index loop works equally well here.', 'A pass that totals a list.'),
      N(6, 'Adds p to the total area.', 'After the loop, area is the area at time 0.', 'area grows by p.', 'Nothing simpler keeps a running sum.', 'Accumulating a sum.'),
      N(8, 'Takes the starting area as the best so far.', 'Time 0 counts: the best moment may be the very start.', 'best only grows from here.', 'Starting best at 0 and checking time 0 later says the same.', 'A running maximum seeded with the first value.'),
      N(9, 'Steps through the seconds of one full cycle.', 'After 2 × height seconds every piston is back where it began, moving the same way.', 't runs from 1 to 2 × height.', 'Simulating longer would only repeat the same totals.', 'Simulating up to the period of a repeating system.'),
      N(10, 'Visits every piston for this second.', 'Each piston moves once per second.', 'i runs over every piston.', 'The pistons do not affect one another, so any order works.', 'Updating every object in a simulation tick.'),
      N(11, 'Checks for a piston at the top that is still heading up.', 'It cannot go higher, so it must turn round first.', 'Position height with direction +1 means it is at the top.', 'Turning round after the move instead needs the same check one step later.', 'Bouncing at a boundary.'),
      N(12, 'Turns the piston round to head down.', 'From the top the only way is down.', 'dir[i] becomes -1.', 'Multiplying by -1 does the same.', 'Reversing a direction.'),
      N(13, 'Checks for a piston at the bottom that is still heading down.', 'It cannot go lower, so it must turn round first.', 'Position 0 with direction -1 means it is at the bottom.', 'A separate if works too; the two cases can never both hold.', 'Bouncing at a boundary.'),
      N(14, 'Turns the piston round to head up.', 'From the bottom the only way is up.', 'dir[i] becomes +1.', 'Multiplying by -1 does the same.', 'Reversing a direction.'),
      N(16, 'Moves the piston one unit in its direction.', 'Every piston moves exactly one unit each second.', 'pos[i] changes by +1 or -1.', 'Recomputing the position from t with a formula is what the oracle does.', 'Advancing an object by its velocity.'),
      N(17, 'Updates the total area by the same unit.', 'The area is the sum of positions, so it changes by exactly this move.', 'area changes by dir[i].', 'Re-adding every position each second would cost an extra loop.', 'Keeping a sum up to date as its parts change.'),
      N(19, 'Checks whether this second beats the best total.', 'Only the largest total matters.', 'A plain comparison of two totals.', 'Math.max(best, area) would do the same in one line.', 'Keeping a running maximum.'),
      N(20, 'Records the new best total.', 'No earlier second had a larger area.', 'best is simply overwritten.', 'Storing t too would tell you when the peak happens.', 'Updating a running maximum.'),
      N(23, 'Returns the largest total area.', 'A full cycle has been simulated, so every possible state was seen.', 'Reached after the time loop ends.', 'Returning area would only give the final total.', 'The end of a search for a maximum.'),
    ],
    complexity: { time: 'O(height · n)', space: 'O(n)', reason: 'One full cycle is 2 × height seconds and each second moves all n pistons; positions and directions are copied.' },
  },
  optimal: {
    name: 'The total moves in straight lines: sweep the turning points',
    idea: 'The total area changes at a steady rate: +1 for every piston going up, -1 for every piston going down. That rate only changes when a piston turns round, and each piston turns exactly twice per cycle, at times that follow from its start. Record those rate changes by time, sort the times, and walk through them; since the area moves in straight lines between turns, the peak is at time 0 or at a turning time.',
    watch: ['i', 'p', 'area', 'slope', 'change', 'times', 't', 'best', 'prev'],
    pic(v, input) {
      if (Array.isArray(v['times'])) {
        const times = v['times'] as number[];
        const at = typeof v['t'] === 'number' ? times.indexOf(v['t']) : -1;
        return arrayViz(times, { marks: at >= 0 ? { t: at } : {}, highlight: at >= 0 ? [at] : [], settled: at >= 0 ? times.map((_, k) => k).filter((k) => k < at) : [] });
      }
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.positions.length) marks['i'] = v['i'];
      return arrayViz(input.positions, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ height, positions, directions }) {
  const change = new Map();
  let area = 0;
  let slope = 0;
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    area += p;
    if (directions[i] === 'U') {
      slope += 1;
      change.set(height - p, (change.get(height - p) || 0) - 2);
      change.set(2 * height - p, (change.get(2 * height - p) || 0) + 2);
    } else {
      slope -= 1;
      change.set(p, (change.get(p) || 0) + 2);
      change.set(height + p, (change.get(height + p) || 0) - 2);
    }
  }
  const times = [...change.keys()].sort((a, b) => a - b);
  let best = area;
  let prev = 0;
  for (const t of times) {
    area += slope * (t - prev);
    if (area > best) {
      best = area;
    }
    slope += change.get(t);
    prev = t;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes the map of rate changes by time.', 'The area\'s rate of change only shifts when some piston turns round.', 'Keys are seconds, values are how much the rate changes then.', 'A list of [time, change] pairs sorted later works too.', 'Recording events for a sweep over time.'),
      N(3, 'Starts the total area at 0.', 'It becomes the area at time 0 once every position is added.', 'Later it is moved forward in time segment by segment.', 'A separate reduce over positions gives the same start.', 'Accumulating a sum.'),
      N(4, 'Starts the rate of change at 0.', 'Each piston will add +1 if it goes up and -1 if it goes down.', 'slope is how much the area changes per second right now.', 'Counting ups and downs separately and subtracting is the same.', 'The slope of a piecewise straight line.'),
      N(5, 'Visits every piston.', 'Each one adds to the starting area, the starting rate and two turning times.', 'i indexes both positions and directions.', 'Two separate loops would split the same work in two.', 'Collecting events from every object.'),
      N(6, 'Reads p, the starting position of piston i.', 'The turning times depend on how far it is from each end.', 'A plain read of positions[i].', 'Reading positions[i] in every line below would repeat the lookup.', 'Naming a value used several times.'),
      N(7, 'Adds p to the starting area.', 'The area at time 0 is the sum of all starting positions.', 'area grows by p.', 'A reduce call before the loop does the same.', 'Accumulating a sum.'),
      N(8, 'Checks whether piston i starts going up.', 'Its turning times depend on its starting direction.', 'Compares the letter with U.', 'Encoding directions as +1 and -1 first would add a step.', 'Branching on the kind of object.'),
      N(9, 'Adds +1 to the rate for a rising piston.', 'While it rises, the area grows by one each second because of it.', 'slope grows by 1.', 'Adding it later, as an event at time 0, works too but reads worse.', 'Building the starting slope.'),
      N(10, 'Records that at time height - p the rate falls by 2.', 'That is when the piston reaches the top and starts down: +1 becomes -1.', 'A missing key reads as 0 before the change is added.', 'Recording -1 and -1 as two events would also work.', 'Recording an event in a difference map.'),
      N(11, 'Records that at time 2 × height - p the rate rises by 2.', 'That is when the piston, after reaching the top, gets back down to 0 and turns up again.', 'It needs height - p seconds up and height seconds down.', 'Leaving out this event would let the rate stay wrong after the bottom.', 'Recording an event in a difference map.'),
      N(13, 'Adds -1 to the rate for a falling piston.', 'While it falls, the area shrinks by one each second because of it.', 'slope falls by 1.', 'Adding it later, as an event at time 0, works too but reads worse.', 'Building the starting slope.'),
      N(14, 'Records that at time p the rate rises by 2.', 'That is when the piston reaches the bottom and starts up: -1 becomes +1.', 'A missing key reads as 0 before the change is added.', 'Recording two +1 events would also work.', 'Recording an event in a difference map.'),
      N(15, 'Records that at time height + p the rate falls by 2.', 'That is when the piston, after reaching the bottom, gets back to the top and turns down.', 'It needs p seconds down and height seconds up.', 'Leaving out this event would let the rate stay wrong after the top.', 'Recording an event in a difference map.'),
      N(18, 'Sorts the turning times from earliest to latest.', 'The area must be moved forward through time in order.', 'The comparator sorts numbers by value, not as text.', 'A heap of times would give them in order one by one.', 'Ordering events for a sweep line.'),
      N(19, 'Takes the starting area as the best so far.', 'Time 0 counts, and the start may already be the peak.', 'best only grows from here.', 'Starting at 0 would miss nothing but reads less clearly.', 'A running maximum seeded with the first value.'),
      N(20, 'Remembers that the area is known at time 0.', 'Each event needs to know how long since the last one.', 'prev is the time the current area belongs to.', 'Storing the area per time in a map would use more memory.', 'Tracking the last processed time in a sweep.'),
      N(21, 'Visits each turning time t in order.', 'Between turning times the area changes at a steady rate.', 'Times from 0 to 2 × height appear here.', 'Visiting every second is the brute force again.', 'A sweep over sorted events.'),
      N(22, 'Moves the area forward to time t.', 'At a steady rate, the area changes by rate × elapsed seconds.', 'slope × (t - prev) is added in one step.', 'Adding slope once per second gives the same result more slowly.', 'Advancing a straight-line quantity between events.'),
      N(23, 'Checks whether the area at time t beats the best.', 'A straight line peaks at one of its ends, so only event times need checking.', 'A plain comparison of two totals.', 'Math.max(best, area) would do the same in one line.', 'Keeping a running maximum.'),
      N(24, 'Records the new best total.', 'No earlier moment had a larger area.', 'best is simply overwritten.', 'Storing t too would tell you when the peak happens.', 'Updating a running maximum.'),
      N(26, 'Applies the rate changes that happen at time t.', 'Pistons turning round now change how fast the area moves next.', 'slope changes by the recorded amount, a multiple of 2.', 'Applying it before moving the area would use the wrong rate for the last stretch.', 'Processing an event in a sweep.'),
      N(27, 'Remembers t as the time of the current area.', 'The next stretch is measured from here.', 'prev is set to t, the time of the event just handled.', 'Recomputing the area from time 0 each event would be slower.', 'Tracking the last processed time in a sweep.'),
      N(29, 'Returns the largest total area.', 'Every turning time in one cycle has been checked, and the cycle repeats.', 'Reached after the sweep ends.', 'Returning area would only give the total at the last event.', 'The end of a sweep line.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n pistons adds two turning times, sorting them takes O(n log n), and the map holds at most 2n times.' },
  },
  teaching: {
    statement: 'Some pistons move inside tubes of the same height. Each piston has a whole-number position from 0 to height and a direction, up or down. Every second, every piston moves one unit in its direction; a piston standing at 0 or at height turns round before it moves. The area a piston occupies is its position. Return the largest total area of all pistons at any whole second, the starting moment included.',
    inputFormat: 'height: the top of the tubes. positions: the starting position of each piston. directions: one letter per piston, U or D.',
    outputFormat: 'One whole number: the largest total of positions at any moment.',
    intuition: 'The total area changes by (pistons going up) - (pistons going down) every second. That rate only changes when a piston turns round, and each piston turns at predictable times. Between turns the total moves in a straight line, so its peak is always at the start or at a turning time.',
    bruteForce: 'Simulate one full cycle of 2 × height seconds, moving every piston each second: O(height · n) time.',
    optimal: 'Record each piston\'s two turning times as rate changes, sort them, and sweep through time moving the area in straight lines: O(n log n) time, O(n) memory.',
    edgeCases: [
      'One piston → the answer is height if it ever reaches the top, which it always does within one cycle.',
      'A piston at the top heading up turns round at once (a turning time of 0).',
      'The best moment can be the very start, before anything moves.',
      'With height 1,000,000 and 100,000 pistons, simulating second by second is too slow.',
      'Totals can exceed 32-bit limits in the real problem (10^5 pistons × 10^6), so typed languages need 64-bit sums.',
    ],
    mistakes: [
      'Forgetting the starting moment, which can be the peak.',
      'Treating a piston at the top heading up as moving above height.',
      'Recording only the first turn of each piston, so the rate goes wrong after its second turn.',
      'Applying a rate change before moving the area up to that time.',
    ],
    hints: [
      'If you know how many pistons go up and how many go down, how does the total change in one second?',
      'When does a piston that starts at p going up first reach the top? When does it get back to 0?',
      'If a quantity changes at a steady rate between two moments, where can its maximum be?',
    ],
    interview: 'Say first that the motion repeats every 2 × height seconds, which bounds the brute force. Then point out the total is piecewise straight with breaks only at turns, list the two turning times per piston, and sweep. Test a piston starting at an end and a case where time 0 is best.',
  },
  examples: [
    { name: 'Peak after a few seconds', raw: { height: '5', positions: '1, 4, 2', directions: 'UDU' }, why: 'At second 3 the positions are 4, 1 and 5, a total of 10.' },
    { name: 'The start is best', raw: { height: '4', positions: '4, 3', directions: 'DD' }, why: 'Both pistons fall at first and the total 7 at time 0 is never beaten.' },
    { name: 'One piston at the bottom', raw: { height: '3', positions: '0', directions: 'D' }, why: 'It turns round at once and reaches the top, so the answer is 3.' },
    { name: 'A piston at the top heading up', raw: { height: '6', positions: '6, 0, 3, 2', directions: 'UUDU' }, why: 'The first piston must turn round straight away; the best total is 13.' },
  ],
  generate(rand) {
    const height = randInt(rand, 1, MAX_H);
    const n = randInt(rand, 1, MAX_N);
    const positions = Array.from({ length: n }, () => (rand() < 0.25 ? (rand() < 0.5 ? 0 : height) : randInt(rand, 0, height)));
    const directions = Array.from({ length: n }, () => (rand() < 0.5 ? 'U' : 'D')).join('');
    return { height: S(height), positions: positions.join(', '), directions };
  },
});
