import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Cap = [number, number];

interface In {
  readonly n: number;
  readonly restrictions: Cap[];
  readonly diff: number[];
}

const MAX_N = 8;
const INT = /^\d+$/;

const header = solveNote(
  'returns the largest value any position can reach when a[0] is 0, neighbours differ by at most diff, and some positions have caps',
  'n, restrictions (a list of [index, cap] pairs) and diff',
  'A plain function fits: the limits are read and one number comes back.',
  'Heights, speeds or levels that may change only a little per step while some steps have hard ceilings.',
);

function parseCaps(raw: string | undefined, n: number): Parsed<Cap[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('restrictions', 'Enter at least one restriction as "index cap", one per line.');
  if (parts.length > n - 1) return err('restrictions', `${S(parts.length)} restrictions is over the limit of n - 1 = ${S(n - 1)}.`);
  const caps: Cap[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('restrictions', `"${part}" should be two whole numbers: index and cap.`);
    const [is, cs] = t as [string, string];
    if (!INT.test(is) || !INT.test(cs)) return err('restrictions', `"${part}" should be two whole numbers: index and cap.`);
    const idx = Number(is);
    const cap = Number(cs);
    if (idx < 1 || idx > n - 1) return err('restrictions', `Index ${is} is outside 1 to ${S(n - 1)}.`);
    if (cap > 100) return err('restrictions', `Cap ${cs} is outside 0 to 100.`);
    if (caps.some(([j]) => j === idx)) return err('restrictions', `Index ${is} is restricted twice; each index may appear once.`);
    caps.push([idx, cap]);
  }
  return { ok: true, input: caps };
}

export const maximumValueInAConstrainedSequence = problem<In, number>({
  id: 'maximum-value-in-a-constrained-sequence',
  title: 'Maximum Value in a Constrained Sequence',
  source: restCredit(1340, 'Maximum Value in a Constrained Sequence', [
    tufPage('maximum-value-in-a-constrained-sequence', 'Maximum Value in a Constrained Sequence'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1340'],
  fields: [
    { name: 'n', label: 'Length n', hint: 'A whole number from 2 to 8: positions 0 to n - 1.' },
    { name: 'restrictions', label: 'Caps', hint: 'One per line (or separated by ;) as "index cap", e.g. "3 2" means a[3] ≤ 2. Indices 1 to n - 1, each at most once; caps 0 to 100; 1 to n - 1 of them.', multiline: true },
    { name: 'diff', label: 'Step limits diff', hint: 'Exactly n - 1 whole numbers from 1 to 10: |a[i] - a[i + 1]| ≤ diff[i].' },
  ],
  limits: 'n from 2 to 8; 1 to n - 1 caps on distinct indices 1 to n - 1, caps 0–100; n - 1 step limits, each 1–10. (The original allows n up to 100,000 and caps up to 10^6; eight positions keep every pass drawable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const caps = parseCaps(raw['restrictions'], n.input);
    if (!caps.ok) return caps;
    const d = intList(raw['diff'], 'diff', { min: n.input - 1, max: n.input - 1, lo: 1, hi: 10 });
    if (!d.ok) return d;
    return { ok: true, input: { n: n.input, restrictions: caps.input, diff: d.input } };
  },
  oracle({ n, restrictions, diff }) {
    const top = 10 * n + 100;
    const dist = Array.from({ length: n }, (_, i) => (i === 0 ? 0 : top));
    for (const [idx, cap] of restrictions) dist[idx] = Math.min(dist[idx] ?? top, cap);
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i + 1 < n; i++) {
        const step = diff[i] ?? 0;
        const a = dist[i] ?? 0;
        const b = dist[i + 1] ?? 0;
        if (a + step < b) {
          dist[i + 1] = a + step;
          changed = true;
        }
        if (b + step < a) {
          dist[i] = b + step;
          changed = true;
        }
      }
    }
    return Math.max(...dist);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['lim'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.n) marks['i'] = v['i'];
      if (typeof v['idx'] === 'number') marks['cap'] = v['idx'];
      return arrayViz(v['lim'] as number[], { marks, highlight: Object.values(marks) });
    }
    const total = input.diff.reduce((s, d) => s + d, 0);
    const capRow = Array.from({ length: input.n }, (_, k) => (k === 0 ? 0 : total));
    for (const [idx, cap] of input.restrictions) capRow[idx] = Math.min(total, cap);
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.n) marks['i'] = v['i'];
    if (typeof v['idx'] === 'number' && v['idx'] < input.n) marks['from'] = v['idx'];
    return arrayViz(capRow, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Ask every cap about every position',
    idea: 'A cap of c at position j limits position i to c plus the step limits between them, and a[0] = 0 acts like one more cap. So for each position take the smallest such reach over all caps, and the answer is the largest of those ceilings. With m caps this costs O(n · m · n).',
    watch: ['i', 'idx', 'maxVal', 'reach', 'high', 'best'],
    listing: `function solve({ n, restrictions, diff }) {
  const caps = [[0, 0], ...restrictions];
  let best = 0;
  for (let i = 0; i < n; i++) {
    let high = Infinity;
    for (const [idx, maxVal] of caps) {
      let reach = maxVal;
      for (let s = Math.min(idx, i); s < Math.max(idx, i); s++) {
        reach += diff[s];
      }
      high = Math.min(high, reach);
    }
    best = Math.max(best, high);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Lists every cap, adding a[0] = 0 as one more.', 'The fixed start value limits the other positions exactly like a cap does.', 'A new array: [0, 0] first, then the given restrictions.', 'Handling index 0 in a separate branch would repeat the reach loop.', 'Folding a special case into the general rule.'),
      N(3, 'Starts the best ceiling found at zero.', 'a[0] is 0, so the answer is never below zero.', 'Each position\'s ceiling is compared against it.', 'Starting at -Infinity also works but 0 is already a true lower bound.', 'A running maximum with a safe start.'),
      N(4, 'Picks each position i to find its ceiling.', 'The answer is the highest ceiling over all positions.', 'i runs from 0 to n - 1.', 'Only positions between caps can peak, but checking all is simpler.', 'Evaluating every candidate position.'),
      N(5, 'Starts position i\'s ceiling as unlimited.', 'No cap has been applied to it yet.', 'Infinity loses every Math.min, so the first reach replaces it.', 'Starting at the first cap\'s reach needs that reach computed early.', 'A running minimum with a neutral start.'),
      N(6, 'Takes each cap: index idx with largest value maxVal.', 'Any cap may be the one that holds position i down.', 'Destructuring splits each [index, cap] pair.', 'Indexing cap[0] and cap[1] works but reads worse.', 'Reading a list of pairs one pair at a time.'),
      N(7, 'Starts this cap\'s reach at its own value.', 'Position i can be at most maxVal plus the steps in between.', 'The steps are added next.', 'Computing the distance with prefix sums would avoid the inner loop.', 'Measuring how far a limit spreads.'),
      N(8, 'Walks over the steps between idx and i.', 'Each step lets the value change by at most diff[s].', 's runs from the smaller index up to the larger one, minus one.', 'Walking in the direction from idx to i gives the same sum.', 'Summing the edges between two points on a line.'),
      N(9, 'Adds step s\'s limit to the reach.', 'Going up by diff[s] across that step is the most it can rise.', 'reach grows by diff[s].', 'A prefix-sum lookup would add all steps at once.', 'Accumulating a path length.'),
      N(11, 'Keeps the tighter of the ceiling and this cap\'s reach.', 'Every cap must hold at once, so the smallest reach wins.', 'Math.min keeps the lower of high and reach.', 'An if (reach < high) high = reach; is the same.', 'Intersecting several upper bounds.'),
      N(13, 'Keeps the larger of best and this position\'s ceiling.', 'Position i can actually reach its ceiling, so it is a candidate answer.', 'Math.max keeps the higher of best and high.', 'Storing every ceiling and taking the max at the end uses more memory.', 'A running maximum over candidates.'),
      N(15, 'Returns the highest ceiling of all positions.', 'Setting every position to its ceiling is itself a valid sequence.', 'best holds the largest ceiling found.', 'Returning the whole ceiling list would answer a different question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(m)', reason: 'For each of the n positions, each of the m caps walks up to n steps; the caps list copies the m restrictions plus one.' },
  },
  optimal: {
    name: 'Two sweeps: left to right, then right to left',
    idea: 'Write each position\'s cap (a[0] = 0, others the cap or a safe ceiling). A left-to-right sweep lowers every ceiling to at most the one before it plus the step limit; a right-to-left sweep does the same from the other side. Afterwards every ceiling is reachable at once, so the largest is the answer.',
    watch: ['top', 'idx', 'i', 'lim'],
    listing: `function solve({ n, restrictions, diff }) {
  const top = diff.reduce((s, d) => s + d, 0);
  const lim = new Array(n).fill(top);
  lim[0] = 0;
  for (const [idx, maxVal] of restrictions) {
    lim[idx] = Math.min(lim[idx], maxVal);
  }
  for (let i = 1; i < n; i++) {
    lim[i] = Math.min(lim[i], lim[i - 1] + diff[i - 1]);
  }
  for (let i = n - 2; i >= 0; i--) {
    lim[i] = Math.min(lim[i], lim[i + 1] + diff[i]);
  }
  return Math.max(...lim);
}`,
    notes: [
      header,
      N(2, 'Adds up all the step limits into top.', 'Starting from 0, no position can ever rise above the sum of all steps.', 'reduce adds every diff value to a total that starts at 0.', 'Infinity would also work but prints badly in the picture.', 'Finding a safe finite stand-in for "no limit".'),
      N(3, 'Makes the ceiling array lim, every slot set to top.', 'Positions without a cap start with only the safe global ceiling.', 'fill(top) sets all n slots at once.', 'Filling with Infinity is equivalent but not drawable.', 'Initialising upper bounds before tightening them.'),
      N(4, 'Fixes the first position\'s ceiling at 0.', 'The sequence must start with a[0] = 0.', 'Overwrites slot 0 of lim.', 'Treating 0 as a restriction [0, 0] would do the same.', 'Pinning a boundary value.'),
      N(5, 'Takes each restriction: index idx with cap maxVal.', 'Every cap lowers its own position\'s ceiling.', 'Destructuring splits each [index, cap] pair.', 'Indexing r[0] and r[1] works but reads worse.', 'Reading a list of pairs one pair at a time.'),
      N(6, 'Lowers lim[idx] to the cap if the cap is smaller.', 'A cap above top adds nothing, so the smaller value is the real ceiling.', 'Math.min keeps the tighter of the two.', 'Assigning maxVal directly is wrong when the cap exceeds top.', 'Applying an upper bound.'),
      N(8, 'Sweeps left to right from position 1.', 'Each ceiling must respect the ceiling just before it.', 'i runs from 1 to n - 1, so lim[i - 1] is already final for this sweep.', 'Running both sweeps in one loop would mix unfinished values.', 'Propagating limits forward along a line.'),
      N(9, 'Lowers lim[i] to at most lim[i - 1] + diff[i - 1].', 'Position i can rise only diff[i - 1] above the position before it.', 'Math.min keeps the tighter of its own ceiling and the spread-in one.', 'Raising values here would break caps already applied.', 'Relaxing a difference constraint, like a shortest-path edge.'),
      N(11, 'Sweeps right to left from the second-last position.', 'A low cap further right also limits the positions before it.', 'i runs from n - 2 down to 0, reading the already-swept lim[i + 1].', 'Repeating sweeps until nothing changes works too, but two suffice.', 'Propagating limits backward along a line.'),
      N(12, 'Lowers lim[i] to at most lim[i + 1] + diff[i].', 'Position i can be only diff[i] above the position after it.', 'Math.min keeps the tighter of the two ceilings.', 'Skipping this sweep would overestimate peaks just before low caps.', 'Relaxing a difference constraint in the other direction.'),
      N(14, 'Returns the largest ceiling.', 'After both sweeps neighbours differ by at most diff, so lim itself is a valid sequence.', 'Math.max over the spread array.', 'A running maximum during the second sweep would save the spread.', 'Reading the answer off tightened bounds.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'Applying the m caps is O(m) and each sweep is O(n); the ceiling array holds n values.' },
  },
  teaching: {
    statement: 'Build a sequence a of n non-negative whole numbers with a[0] = 0. Neighbours may differ by at most a given step: |a[i] - a[i + 1]| ≤ diff[i]. Some positions have a cap: a restriction [idx, maxVal] means a[idx] must not exceed maxVal. Return the largest value that any position of such a sequence can hold.',
    inputFormat: 'n: the length. restrictions: [index, cap] pairs on distinct indices from 1 to n - 1. diff: n - 1 step limits.',
    outputFormat: 'One number: the largest reachable value.',
    intuition: 'Each cap casts a "shadow": a position at distance d from a cap of c can be at most c + d, where distance is the sum of step limits in between. A position\'s true ceiling is its lowest shadow, and two sweeps compute every lowest shadow: one carries limits rightwards, the other leftwards.',
    bruteForce: 'For each position, take the smallest cap-plus-distance over every cap: O(n² · m) as written, O(n · m) with prefix sums.',
    optimal: 'Start with caps, sweep left to right with lim[i] = min(lim[i], lim[i - 1] + diff[i - 1]), then right to left with lim[i] = min(lim[i], lim[i + 1] + diff[i]); return the maximum: O(n + m) time, O(n) memory.',
    edgeCases: ['n = 2: a[1] is at most min(cap, diff[0]).', 'A cap larger than anything reachable changes nothing.', 'A cap of 0 forces that position to 0 and pulls its neighbours down.', 'With n up to 100,000, the per-position check against every cap is too slow.'],
    mistakes: ['Doing only the left-to-right sweep, which ignores low caps to the right.', 'Overwriting a ceiling with a cap that is larger than it.', 'Forgetting a[0] = 0 is itself a constraint on everything after it.'],
    hints: ['If a[j] ≤ c, what is the most a[i] can be, in terms of the steps between i and j?', 'Can you push every such limit across the whole line with one pass in each direction?'],
    interview: 'Model each cap as an upper bound that spreads by the step limits, like shortest paths on a line. Show that a forward and a backward relaxation pass give consistent ceilings, and that those ceilings form a valid sequence, so their maximum is the answer.',
  },
  examples: [
    { name: 'Peak after a low cap', raw: { n: '5', restrictions: '3 2', diff: '2, 2, 2, 2' }, why: 'Ceilings become 0, 2, 4, 2, 4: the cap at 3 dips the middle and the last position climbs again: answer 4.' },
    { name: 'Cap of 0 pulls back', raw: { n: '4', restrictions: '3 0', diff: '5, 5, 5' }, why: 'Position 3 must be 0, so position 2 is at most 5 even though the left side allows 10: answer 5.' },
    { name: 'Two positions', raw: { n: '2', restrictions: '1 1', diff: '3' }, why: 'The smallest case: a[1] may rise by 3 but its cap is 1: answer 1.' },
    { name: 'Cap above the reachable top', raw: { n: '4', restrictions: '1 9; 2 1', diff: '3, 1, 4' }, why: 'The cap of 9 is above the total step sum 8 and changes nothing; the cap of 1 at position 2 holds position 1 to 2: answer 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const diff = Array.from({ length: n - 1 }, () => randInt(rand, 1, 10));
    const m = randInt(rand, 1, n - 1);
    const idxs = Array.from({ length: n - 1 }, (_, k) => k + 1);
    const caps: string[] = [];
    for (let k = 0; k < m; k++) {
      const at = randInt(rand, 0, idxs.length - 1);
      const idx = idxs[at] ?? 1;
      idxs.splice(at, 1);
      caps.push(`${S(idx)} ${S(randInt(rand, 0, rand() < 0.7 ? 20 : 100))}`);
    }
    return { n: S(n), restrictions: caps.join('; '), diff: diff.join(', ') };
  },
});
