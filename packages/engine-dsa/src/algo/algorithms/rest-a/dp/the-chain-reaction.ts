import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly beacons: number[][];
}

const header = solveNote(
  'returns the fewest existing beacons that can end up destroyed once one extra beacon is placed to the right of all of them',
  'beacons (a list of [position, power] pairs)',
  'A plain function is enough; sorting a copy keeps the input untouched.',
  'Chain-of-effects questions where each surviving item knocks out a range to its left.',
);

const MAX_N = 8;
const MAX_V = 50;

function parseBeacons(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (parts.length === 0) return err('beacons', 'Enter at least one beacon as "position power", one per line or separated by semicolons.');
  if (parts.length > MAX_N) return err('beacons', `${S(parts.length)} beacons is over the limit of ${S(MAX_N)}.`);
  const out: number[][] = [];
  const seen = new Set<number>();
  for (const [k, p] of parts.entries()) {
    const nums = p.split(/[\s,]+/).filter((x) => x.length > 0);
    if (nums.length !== 2 || !nums.every((x) => /^\d+$/.test(x))) return err('beacons', `Beacon ${S(k + 1)} ("${p}") should be two whole numbers: position power.`);
    const pos = Number(nums[0]);
    const pow = Number(nums[1]);
    if (pos > MAX_V) return err('beacons', `Beacon ${S(k + 1)}: position ${S(pos)} is outside 0 to ${S(MAX_V)}.`);
    if (pow < 1 || pow > MAX_V) return err('beacons', `Beacon ${S(k + 1)}: power ${S(pow)} is outside 1 to ${S(MAX_V)}.`);
    if (seen.has(pos)) return err('beacons', `Two beacons share position ${S(pos)}; every position must be different.`);
    seen.add(pos);
    out.push([pos, pow]);
  }
  return { ok: true, input: out };
}

export const theChainReaction = problem<In, number>({
  id: 'the-chain-reaction',
  title: 'The Chain Reaction',
  source: restCredit(1240, 'The Chain Reaction', [tufPage('the-chain-reaction', 'The Chain Reaction')]),
  family: 'dp',
  catalogueIds: ['t1240'],
  fields: [{ name: 'beacons', label: 'Beacons', hint: 'One beacon per line (or separated by ;) as "position power": position 0–50, power 1–50, all positions different. 1 to 8 beacons.' }],
  limits: '1–8 beacons; positions 0–50 and all different; powers 1–50. (The original allows 100 000 beacons with positions and powers up to 1 000 000; eight keeps every activation visible.)',
  parse(raw): Parsed<In> {
    const b = parseBeacons(raw['beacons']);
    if (!b.ok) return b;
    return { ok: true, input: { beacons: b.input } };
  },
  oracle({ beacons }) {
    const pts = [...beacons].map((p): [number, number] => [p[0] ?? 0, p[1] ?? 0]).sort((p, q) => p[0] - q[0]);
    const n = pts.length;
    let fewest = n;
    for (let removed = 0; removed <= n; removed++) {
      let destroyed = removed;
      let limit = Number.POSITIVE_INFINITY;
      for (let idx = n - 1 - removed; idx >= 0; idx--) {
        const [pos, pow] = pts[idx] ?? [0, 0];
        if (pos < limit) limit = pos - pow;
        else destroyed++;
      }
      fewest = Math.min(fewest, destroyed);
    }
    return fewest;
  },
  format: (o) => S(o),
  pic(v, input) {
    const sorted = Array.isArray(v['b']) ? (v['b'] as number[][]) : input.beacons;
    const positions = sorted.map((p): number => p[0] ?? 0);
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'mid']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < positions.length) marks[name] = x;
    }
    const gone = Array.isArray(v['gone']) ? (v['gone'] as boolean[]).flatMap((g, idx) => (g ? [idx] : [])) : [];
    const lo = v['lo'];
    const hi = v['hi'];
    const range: [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi ? [lo, hi] : null;
    return arrayViz(positions, { marks, highlight: Object.values(marks), settled: gone, range });
  },
  brute: {
    name: 'Simulate every choice for the new beacon',
    idea: 'The new beacon sits right of everything, so all it can do is wipe out the k rightmost beacons, for some k from 0 to n. For each k, run the activations from right to left, marking what each survivor destroys, and keep the smallest total.',
    watch: ['b', 'n', 'best', 'k', 'gone', 'lost', 'i', 'j'],
    listing: `function solve({ beacons }) {
  const b = beacons.slice().sort((p, q) => p[0] - q[0]);
  const n = b.length;
  let best = n;
  for (let k = 0; k < n; k++) {
    const gone = new Array(n).fill(false);
    let lost = k;
    for (let i = n - 1 - k; i >= 0; i--) {
      if (gone[i]) continue;
      for (let j = i - 1; j >= 0; j--) {
        if (!gone[j] && b[i][0] - b[j][0] <= b[i][1]) {
          gone[j] = true;
          lost++;
        }
      }
    }
    best = Math.min(best, lost);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes b, a copy of the beacons sorted by position.', 'Activation runs from right to left, which is easiest on a sorted list.', 'slice copies; sort compares the positions p[0] and q[0].', 'Sorting beacons itself would change the caller\'s data.', 'Ordering items along a line before a sweep.'),
      N(3, 'Stores the number of beacons in n.', 'Loop bounds and the worst answer both use it.', 'b.length is copied into a constant.', 'Reading b.length every time works the same way.', 'Naming a bound used in several loops.'),
      N(4, 'Starts best at n, every beacon destroyed.', 'A new beacon strong enough to destroy all n is always possible, so n is an upper bound.', 'best only ever goes down from here.', 'Starting at Infinity would also work but n is a real choice.', 'A running minimum seeded with a valid answer.'),
      N(5, 'Tries k, how many rightmost beacons the new beacon destroys.', 'Its power decides only how far left its blast reaches, which is some k rightmost beacons.', 'k runs from 0 to n - 1; k = n is the starting best.', 'Trying positions and powers directly would test many equal cases.', 'Reducing a free choice to a count.'),
      N(6, 'Creates gone, marking which beacons are destroyed in this run.', 'Each choice of k is simulated from a clean start.', 'An array of n false values.', 'A Set of destroyed indexes works too.', 'Fresh state for each simulated scenario.'),
      N(7, 'Starts lost at k, the beacons the new one already destroyed.', 'Those k are gone before any old beacon activates.', 'The count then grows during the simulation.', 'Marking them in gone as well is not needed since the loop starts left of them.', 'Counting losses from a known starting amount.'),
      N(8, 'Activates beacons from right to left, starting left of the k destroyed ones.', 'Activation order is right to left, and the k rightmost are already gone.', 'i starts at n - 1 - k and moves down to 0.', 'Starting at n - 1 and skipping would need them marked in gone.', 'A right-to-left sweep.'),
      N(9, 'Skips beacon i if it was destroyed earlier.', 'A destroyed beacon never activates, so it destroys nothing.', 'continue jumps to the next i.', 'Wrapping the inner loop in an if does the same.', 'Ignoring items removed earlier in a simulation.'),
      N(10, 'Looks at every beacon j to the left of i.', 'Beacon i can only destroy beacons on its left.', 'j runs from i - 1 down to 0.', 'Stopping once the distance is too large would be faster on sorted input.', 'Scanning the range an action affects.'),
      N(11, 'Checks that j is still standing and within i\'s power.', 'Only a standing beacon at distance at most power is newly destroyed.', 'The distance is b[i][0] - b[j][0], compared with b[i][1].', 'Counting already-destroyed beacons again would inflate the total.', 'Testing whether an item falls in a blast range.'),
      N(12, 'Marks beacon j as destroyed.', 'It must not activate later in this run.', 'gone[j] becomes true.', 'Removing it from the list would shift indexes.', 'Recording a removal in a simulation.'),
      N(13, 'Counts the destroyed beacon.', 'The run\'s total is what gets compared with best.', 'lost grows by one.', 'Counting the true values of gone at the end gives the same.', 'Tallying losses during a simulation.'),
      N(17, 'Keeps the smaller of best and this run\'s total.', 'The question asks for the fewest destroyed over all choices.', 'Math.min of the two.', 'An if comparison does the same.', 'A running minimum over scenarios.'),
      N(19, 'Returns the fewest beacons destroyed.', 'Every choice of k has been simulated.', 'best holds the minimum.', 'Returning k would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n^3)', space: 'O(n)', reason: 'n choices of k, each simulating up to n activations that each scan up to n beacons; gone takes n flags.' },
  },
  optimal: {
    name: 'DP on the surviving beacon with binary search',
    idea: 'Let dp[i] be how many beacons left of i end up destroyed when beacon i survives and activates. Beacon i wipes out everything from its reach up to itself; the first beacon left of that reach, j, survives and carries on, so dp[i] = dp[j] + (i - j - 1). If the new beacon destroys everything right of i, the total is dp[i] + (n - 1 - i).',
    watch: ['b', 'n', 'dp', 'best', 'i', 'reach', 'lo', 'hi', 'j', 'mid'],
    listing: `function solve({ beacons }) {
  const b = beacons.slice().sort((p, q) => p[0] - q[0]);
  const n = b.length;
  const dp = new Array(n).fill(0);
  let best = n;
  for (let i = 0; i < n; i++) {
    const reach = b[i][0] - b[i][1];
    let lo = 0;
    let hi = i - 1;
    let j = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (b[mid][0] < reach) {
        j = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    dp[i] = j >= 0 ? dp[j] + (i - j - 1) : i;
    best = Math.min(best, dp[i] + (n - 1 - i));
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes b, a copy of the beacons sorted by position.', 'Binary search and the left-to-right DP both need positions in order.', 'slice copies; sort compares the positions p[0] and q[0].', 'Sorting the input in place would change the caller\'s data.', 'Sorting before a DP over a line.'),
      N(3, 'Stores the number of beacons in n.', 'The loop bound and the worst answer both use it.', 'b.length is copied into a constant.', 'Reading b.length each time is equally correct.', 'Naming a bound used more than once.'),
      N(4, 'Creates dp, one entry per beacon, all zero.', 'dp[i] will hold the losses left of i when i survives and activates.', 'An array of n zeros filled in from left to right.', 'A recursive function with a memo does the same work top-down.', 'A one-dimensional DP table over sorted items.'),
      N(5, 'Starts best at n, every beacon destroyed.', 'The new beacon can always destroy all n, so n is always reachable.', 'best only goes down from here.', 'Starting at Infinity hides that n is a real option.', 'A running minimum seeded with a valid answer.'),
      N(6, 'Visits each beacon i from left to right.', 'dp[i] needs dp values of beacons to its left, which are already known.', 'i runs over the sorted indexes.', 'Going right to left would need dp values not yet computed.', 'Filling a DP table in dependency order.'),
      N(7, 'Computes reach, the leftmost position beacon i destroys.', 'Everything at a position of at least reach and left of i is destroyed.', 'Position minus power.', 'Comparing distances one by one is what the simulation did.', 'Turning a power into a boundary.'),
      N(8, 'Sets the binary search\'s low end to index 0.', 'The surviving beacon j, if any, is somewhere among 0 .. i - 1.', 'lo marks the leftmost index still possible.', 'A linear scan from i - 1 leftward also finds j, in O(n).', 'Opening a binary search window.'),
      N(9, 'Sets the binary search\'s high end to i - 1.', 'Only beacons left of i can survive i\'s blast.', 'hi marks the rightmost index still possible.', 'Searching up to i would compare beacon i with itself.', 'Opening a binary search window.'),
      N(10, 'Starts j at -1, meaning no beacon survives yet.', 'If every beacon left of i is in range, none is left to carry on.', 'The search raises j whenever it finds a candidate.', 'Using null would need its own check later; -1 makes the test j >= 0.', 'A not-found sentinel for a search.'),
      N(11, 'Keeps searching while the window is not empty.', 'The answer j is the rightmost position below reach, found by halving.', 'The window lo..hi shrinks every pass.', 'Array.findLastIndex would scan linearly.', 'The loop of a "last index that passes" binary search.'),
      N(12, 'Picks mid, the middle index of the window.', 'Testing the middle discards half of the window each pass.', 'The shift by 1 halves and rounds down.', 'Math.floor((lo + hi) / 2) gives the same value.', 'Halving the search range.'),
      N(13, 'Checks whether beacon mid stands left of the reach.', 'Such a beacon survives i\'s blast; the rightmost one is wanted.', 'A strict comparison, because a beacon exactly at reach is destroyed.', 'Using <= would let a destroyed beacon count as a survivor.', 'The test of a binary search on sorted values.'),
      N(14, 'Records mid as the best survivor found so far.', 'It survives, and nothing to its left can be a better (more right) survivor.', 'j takes the value mid.', 'Returning straight away would miss survivors further right.', 'Remembering the last index that passed.'),
      N(15, 'Moves the window right of mid.', 'A survivor further right may still exist.', 'lo becomes mid + 1.', 'Moving hi instead would throw away the better candidates.', 'Narrowing towards the rightmost passing index.'),
      N(17, 'Moves the window left of mid.', 'Beacon mid and everything right of it is in range of the blast.', 'hi becomes mid - 1.', 'Keeping mid in the window would loop forever on some inputs.', 'Narrowing away from failing indexes.'),
      N(20, 'Fills dp[i] from the survivor j.', 'Beacons j + 1 .. i - 1 are destroyed by i; then j activates and loses dp[j] more.', 'With no survivor, all i beacons on the left are destroyed.', 'Simulating the chain for every i would bring back quadratic time.', 'A DP step that jumps to the next surviving item.'),
      N(21, 'Updates best with "i is the rightmost beacon left standing".', 'The new beacon then destroys the n - 1 - i beacons right of i.', 'Total is dp[i] plus n - 1 - i, compared with best.', 'Trying every power of the new beacon would repeat these same totals.', 'Turning a free choice into a minimum over a DP table.'),
      N(23, 'Returns the fewest beacons destroyed.', 'Every possible rightmost survivor, and the "all destroyed" case, has been considered.', 'best holds the minimum.', 'Returning dp would give per-beacon losses instead.', 'The end of a DP over choices.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n), and each of the n DP steps does one binary search of O(log n); dp and the sorted copy take O(n).' },
  },
  teaching: {
    statement: 'Beacons stand at different positions on a number line; each has a power. They are switched on one at a time from right to left. When a beacon is switched on, every beacon to its left within distance at most its power is destroyed, and a destroyed beacon is never switched on. Before starting, you add one extra beacon to the right of all the others, with any power you like; it is switched on first. Return the fewest original beacons that can end up destroyed.',
    inputFormat: 'beacons: pairs "position power", one per beacon. Positions are all different.',
    outputFormat: 'One number: the minimum count of original beacons destroyed.',
    intuition: 'The extra beacon can only knock out some number k of the rightmost beacons. After that, the rightmost survivor i destroys a block on its left and the next survivor is the first beacon past its reach, so the losses left of i depend only on i. That makes a one-dimensional DP over the sorted beacons.',
    bruteForce: 'For every k from 0 to n, simulate the activations and count the destroyed beacons: O(n³) time as written (O(n²) with an early stop).',
    optimal: 'Sort by position. dp[i] = dp[j] + (i - j - 1), where j is the last beacon strictly left of position - power, found by binary search. The answer is the minimum of n and dp[i] + (n - 1 - i): O(n log n) time.',
    edgeCases: ['A single beacon → the extra beacon need not touch it, so the answer is 0.', 'Beacons far apart with small powers → nothing is ever destroyed: 0.', 'A beacon exactly at distance equal to the power is destroyed (the distance limit is inclusive).', 'A huge rightmost power can make it better to sacrifice that beacon with the extra one.'],
    mistakes: ['Using a strict distance test, which keeps beacons exactly at the edge of the blast alive.', 'Forgetting that destroyed beacons never activate.', 'Forgetting the option where the extra beacon destroys some beacons, which can lower the total.'],
    hints: ['What can the extra beacon actually change, given it sits to the right of everything?', 'If beacon i survives and activates, which beacon is the next one to activate?', 'Can the losses left of a surviving beacon be written in terms of a smaller survivor?'],
    interview: 'Restate the extra beacon as "remove the k rightmost beacons". Then define dp over the rightmost surviving beacon, and use binary search to find the next survivor. Mention the inclusive distance rule and that positions are assumed distinct.',
  },
  examples: [
    { name: 'Spread out, nothing destroyed', raw: { beacons: '1 1\n3 1\n5 1\n7 1' }, why: 'Every gap is larger than every power, so the answer is 0 and no blast hits anything.' },
    { name: 'Sacrifice the strong beacon', raw: { beacons: '2 1\n4 1\n6 1\n10 9' }, why: 'Left alone, the beacon at 10 destroys all three others; letting the extra beacon destroy it first costs only 1.' },
    { name: 'A single beacon', raw: { beacons: '5 3' }, why: 'The smallest input: the extra beacon leaves it alone, 0 destroyed.' },
    { name: 'A chain of neighbours', raw: { beacons: '0 1; 1 1; 2 1; 3 1; 4 1' }, why: 'Each beacon reaches exactly its left neighbour (distance equal to power counts), so every choice loses some.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const span = rand() < 0.6 ? 15 : MAX_V;
    const used = new Set<number>();
    const lines: string[] = [];
    while (lines.length < n && used.size <= span) {
      const pos = randInt(rand, 0, span);
      if (used.has(pos)) continue;
      used.add(pos);
      lines.push(`${S(pos)} ${S(randInt(rand, 1, rand() < 0.7 ? 4 : MAX_V))}`);
    }
    return { beacons: lines.join('\n') };
  },
});
