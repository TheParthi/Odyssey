import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly team: number[];
  readonly dist: number;
}

const header = solveNote(
  'returns the most people who are not "it" that the "it" players can catch, each catching at most one',
  'team and dist',
  'A plain function; the line of players is read left to right and never changed.',
  'Matching problems on a line: workers to jobs within reach, taxis to riders within a distance.',
);

/** Exhaustive search: every catcher either catches nobody or any free runner in reach. */
function bestMatching(team: ReadonlyArray<number>, dist: number): number {
  const catchers = team.flatMap((x, k) => (x === 1 ? [k] : []));
  const used = new Set<number>();
  const go = (c: number): number => {
    if (c === catchers.length) return 0;
    const at = catchers[c] ?? 0;
    let best = go(c + 1);
    for (let k = Math.max(0, at - dist); k <= Math.min(team.length - 1, at + dist); k++) {
      if (team[k] === 0 && !used.has(k)) {
        used.add(k);
        best = Math.max(best, 1 + go(c + 1));
        used.delete(k);
      }
    }
    return best;
  };
  return go(0);
}

export const maximumNumberOfPeopleThatCanBeCaughtInTag = problem<In, number>({
  id: 'maximum-number-of-people-that-can-be-caught-in-tag',
  title: 'Maximum Number of People That Can Be Caught in Tag',
  source: restCredit(976, 'Maximum Number of People That Can Be Caught in Tag', [
    tufPage('maximum-number-of-people-that-can-be-caught-in-tag', 'Maximum Number of People That Can Be Caught in Tag'),
    doocs(1989, 'Maximum Number of People That Can Be Caught in Tag'),
    leetcode('maximum-number-of-people-that-can-be-caught-in-tag', 1989, 'Maximum Number of People That Can Be Caught in Tag'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0976'],
  fields: [
    { name: 'team', label: 'Players', hint: '0 or 1 for each player in line, separated by commas. 1 means "it". 1 to 10 players.' },
    { name: 'dist', label: 'Reach dist', hint: 'A whole number from 1 to the number of players.' },
  ],
  limits: '1–10 players, each 0 or 1; dist from 1 to the number of players. (The original allows up to 100,000 players; ten keeps the matching readable.)',
  parse(raw): Parsed<In> {
    const team = intList(raw['team'], 'team', { min: 1, max: 10, lo: 0, hi: 1 });
    if (!team.ok) return team;
    const dist = intValue(raw['dist'], 'dist', 1, 10);
    if (!dist.ok) return dist;
    if (dist.input > team.input.length) return err('dist', `dist must be at most the number of players (${S(team.input.length)}).`);
    return { ok: true, input: { team: team.input, dist: dist.input } };
  },
  oracle: ({ team, dist }) => bestMatching(team, dist),
  format: (o) => S(o),
  pic(v, input) {
    const n = input.team.length;
    const marks: Record<string, number> = {};
    const i = v['i'];
    const j = v['j'];
    if (typeof i === 'number' && i < n) marks['i'] = i;
    if (typeof j === 'number' && j < n) marks['j'] = j;
    const taken = Array.isArray(v['taken']) ? (v['taken'] as boolean[]).flatMap((t, k) => (t ? [k] : [])) : typeof j === 'number' ? input.team.flatMap((x, k) => (x === 0 && k < j ? [k] : [])) : [];
    const range: readonly [number, number] | null = typeof i === 'number' && i < n ? [Math.max(0, i - input.dist), Math.min(n - 1, i + input.dist)] : null;
    return arrayViz(input.team, { marks, highlight: Object.values(marks), range, settled: taken });
  },
  brute: {
    name: 'Scan each catcher\'s whole reach',
    idea: 'Go through the catchers from left to right. For each, scan its reach from the far left end and catch the first free runner found. Taking the leftmost free runner never hurts later catchers, who sit further right. Each scan costs up to 2·dist + 1 steps.',
    watch: ['i', 'from', 'to', 'j', 'taken', 'count'],
    listing: `function solve({ team, dist }) {
  const taken = team.map(() => false);
  let count = 0;
  for (let i = 0; i < team.length; i++) {
    if (team[i] === 1) {
      const from = Math.max(0, i - dist);
      const to = Math.min(team.length - 1, i + dist);
      for (let j = from; j <= to; j++) {
        if (team[j] === 0 && !taken[j]) {
          taken[j] = true;
          count++;
          break;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Marks every player as not yet caught.', 'Each runner may be caught only once, so caught ones must be remembered.', 'team.map(() => false) makes a same-length array of false.', 'A Set of caught indices works too, with slower lookups in theory.', 'Tracking which items a greedy has used up.'),
      N(3, 'Starts the catch count at 0.', 'Nobody is caught before any catcher acts.', 'It grows by one per successful catch.', 'Counting the true entries of taken at the end gives the same number.', 'A running total.'),
      N(4, 'Walks along the line, player i.', 'Catchers are handled from left to right, which makes the leftmost choice safe.', 'i visits every index once.', 'Collecting the catcher indices first would skip the runners here.', 'Processing a line in order for a greedy.'),
      N(5, 'Checks whether player i is "it".', 'Only "it" players catch anyone.', 'team[i] is 1 for "it", 0 for a runner.', 'Filtering catchers into their own list first is equivalent.', 'Selecting the actors of a greedy.'),
      N(6, 'Computes the left end of i\'s reach, from.', 'Runners further left than i - dist are out of reach.', 'Math.max keeps it from going below index 0.', 'Letting j go negative and testing inside the loop is messier.', 'Clipping a window to the array.'),
      N(7, 'Computes the right end of i\'s reach, to.', 'Runners further right than i + dist are out of reach.', 'Math.min keeps it inside the line.', 'Using team.length - 1 always would let catchers reach too far.', 'Clipping a window to the array.'),
      N(8, 'Scans the reach from left to right, position j.', 'The first free runner found is the leftmost one in reach.', 'j runs from from to to inclusive.', 'Scanning right to left would grab runners later catchers need.', 'Searching a window for a first match.'),
      N(9, 'Checks that j is a runner who has not been caught.', 'Catchers cannot catch catchers, and nobody is caught twice.', 'Both conditions must hold.', 'Skipping the taken check would count the same runner twice.', 'Finding the first usable item.'),
      N(10, 'Marks runner j as caught.', 'No later catcher may take this runner again.', 'Sets taken[j] to true.', 'Changing team[j] to some other value would alter the input.', 'Using up an item in a greedy.'),
      N(11, 'Counts the catch.', 'One more person has been caught.', 'count grows by one.', 'Nothing simpler; count is the answer.', 'A running total.'),
      N(12, 'Stops scanning: catcher i is done.', 'Each catcher catches at most one person.', 'break leaves the inner j loop only.', 'Without it one catcher would catch everyone in reach.', 'Stopping a search at the first match.'),
      N(17, 'Returns the number of people caught.', 'Every catcher has had its turn.', 'count is the size of the greedy matching.', 'Returning taken would list who was caught.', 'The end of a greedy pass.'),
    ],
    complexity: { time: 'O(n·dist)', space: 'O(n)', reason: 'Each of up to n catchers scans a window of up to 2·dist + 1 players; the taken array uses n booleans.' },
  },
  optimal: {
    name: 'Two pointers: catcher i, next free runner j',
    idea: 'Walk the catchers with i and keep j on the leftmost runner nobody has caught yet. For each catcher, slide j past other catchers and past runners already too far left; if j is within reach, catch it and move j on. j never moves back.',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ team, dist }) {
  let count = 0;
  let j = 0;
  for (let i = 0; i < team.length; i++) {
    if (team[i] === 1) {
      while (j < team.length && (team[j] === 1 || j < i - dist)) {
        j++;
      }
      if (j < team.length && j <= i + dist) {
        count++;
        j++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the catch count at 0.', 'Nobody has been caught yet.', 'It grows by one per catch.', 'There is no other state to keep besides the two pointers.', 'A running total.'),
      N(3, 'Puts j, the next candidate runner, at the start.', 'Everything left of j is either caught or useless to every later catcher.', 'j only ever moves right, so the whole scan is linear.', 'A queue of runner indices does the same job with more memory.', 'A second pointer that never moves back.'),
      N(4, 'Walks along the line, player i.', 'Catchers act in left-to-right order.', 'i visits each index once.', 'Iterating over a list of catcher indices is equivalent.', 'The leading pointer of a two-pointer pass.'),
      N(5, 'Checks whether player i is "it".', 'Only catchers try to catch.', 'team[i] is 1 for "it".', 'Skipping runners here keeps the loop single.', 'Selecting the actors of a greedy.'),
      N(6, 'Slides j past catchers and runners out of reach on the left.', 'A runner left of i - dist is too far for i and for every later catcher.', 'Stops at the first runner at or after i - dist, or at the end of the line.', 'Testing j < i - dist alone would let j stop on a catcher.', 'Skipping items that can never be used again.'),
      N(7, 'Moves j one place to the right.', 'The player at j cannot be caught by i or anyone later.', 'j grows by one; it never moves back.', 'Jumping straight to the next runner needs a precomputed list.', 'Advancing the trailing pointer.'),
      N(9, 'Checks that j is a real runner within i\'s reach on the right.', 'If the leftmost free runner is beyond i + dist, catcher i catches nobody.', 'j must be inside the line and no more than dist to the right of i.', 'Moving j anyway would lose a runner a later catcher can reach.', 'Deciding whether the greedy match exists.'),
      N(10, 'Counts the catch.', 'Catcher i catches runner j.', 'count grows by one.', 'Nothing simpler; count is the answer.', 'A running total.'),
      N(11, 'Moves j past the runner just caught.', 'That runner cannot be caught twice.', 'j grows by one, past the caught runner.', 'Forgetting this line lets two catchers share one runner.', 'Using up an item in a two-pointer greedy.'),
      N(15, 'Returns the number of people caught.', 'Every catcher has been handled.', 'count is the greedy matching size, which is the maximum.', 'Returning the pairs would need them stored as they are made.', 'The end of a two-pointer greedy.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'i passes over the line once and j only moves right, so together they take at most 2n steps; two indices and a count are kept.' },
  },
  teaching: {
    statement: 'Players stand in a line. Some are "it" (marked 1) and the rest are runners (marked 0). An "it" player can catch one runner standing at most dist places away on either side. Each runner can be caught by at most one "it" player. What is the largest number of runners that can be caught?',
    inputFormat: 'team: a list of 0s and 1s, one per player in line order. dist: a positive whole number, the reach.',
    outputFormat: 'One number: the most runners that can be caught.',
    intuition: 'Handle catchers from left to right. The leftmost free runner in reach is the one the current catcher should take: any runner further right might still be reachable by a later catcher, while the leftmost one is the most likely to fall out of everyone else\'s reach. Swapping a different choice for the leftmost one never lowers the total.',
    bruteForce: 'For each catcher, scan its whole reach from the left end and catch the first free runner, remembering who is caught: O(n·dist) time and O(n) memory. (A true exhaustive search over all assignments, used here as the checker, is exponential.)',
    optimal: 'Two pointers: i over catchers, j on the leftmost runner still worth considering. j skips catchers and runners left of i - dist; if it lands within i + dist, catch and advance j. O(n) time, O(1) memory.',
    edgeCases: ['One player → no pairs exist, so the answer is 0.', 'Only catchers or only runners → 0.', 'A runner beyond reach of the current catcher must stay available for later catchers.', 'Runners too far left are skipped for good.'],
    mistakes: ['Advancing j when the runner is out of reach on the right, losing it for later catchers.', 'Letting one catcher catch several runners (forgetting the break, or forgetting to move j).', 'Picking the nearest runner rather than the leftmost one in reach, which can block a catcher further left.'],
    hints: ['Look at the catchers from left to right. Which runner in reach is the least useful to everyone after the current catcher?', 'Can the runner pointer ever need to move back to the left?'],
    interview: 'Say why the leftmost-in-reach choice is safe (an exchange argument), then show the two-pointer version runs in O(n) with O(1) memory. Mention that this is a maximum matching on an interval graph, which is why greedy works without general matching algorithms.',
  },
  examples: [
    { name: 'Alternating players', raw: { team: '0, 1, 0, 1, 0', dist: '1' }, why: 'Each catcher takes the runner on its left, leaving the last runner free: 2 catches.' },
    { name: 'Runner out of reach for the first catchers', raw: { team: '1, 1, 1, 0', dist: '1' }, why: 'The first catcher cannot reach the runner, so j must not move past it; only the third catcher reaches it.' },
    { name: 'Runners left behind', raw: { team: '0, 0, 0, 0, 1', dist: '1' }, why: 'Runners more than dist to the left are skipped for good before the catch.' },
    { name: 'A single catcher', raw: { team: '1', dist: '1' }, why: 'The smallest input: nobody to catch, the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const team = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    return { team: team.join(', '), dist: S(randInt(rand, 1, n)) };
  },
});
