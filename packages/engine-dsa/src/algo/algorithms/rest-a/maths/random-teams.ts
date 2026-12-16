import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly m: number;
}

const MAX_N = 12;

const header = solveNote(
  'returns [fewest, most] friend pairs when n people are split into m non-empty teams',
  'n (people) and m (teams)',
  'A plain function; the brute force adds a nested helper for the search over team sizes.',
  'Estimating the least and most pairwise links a grouping can create, e.g. channels between team members.',
);

export const randomTeams = problem<In, [number, number]>({
  id: 'random-teams',
  title: 'Random Teams',
  source: restCredit(1179, 'Random Teams', [
    tufPage('random-teams', 'Random Teams'),
    page('Codeforces 478B "Random Teams" (similar)', 'https://codeforces.com/problemset/problem/478/B', 'related'),
  ]),
  family: 'math',
  catalogueIds: ['t1179'],
  fields: [
    { name: 'n', label: 'People n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'm', label: 'Teams m', hint: 'A whole number from 1 to n. Every team gets at least one person.' },
  ],
  limits: `1 ≤ m ≤ n ≤ ${S(MAX_N)}. (The original allows n up to 10^9; the formula handles that, but the brute force lists every split, so the playground keeps n small.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, MAX_N);
    if (!m.ok) return m;
    if (m.input > n.input) return err('m', `m is ${S(m.input)}, but there are only ${S(n.input)} people; every team needs someone.`);
    return { ok: true, input: { n: n.input, m: m.input } };
  },
  oracle({ n, m }) {
    const even: number[] = Array.from({ length: m }, (): number => 0);
    for (let p = 0; p < n; p++) {
      let at = 0;
      for (let t = 1; t < m; t++) if ((even[t] ?? 0) < (even[at] ?? 0)) at = t;
      even[at] = (even[at] ?? 0) + 1;
    }
    const lopsided: number[] = Array.from({ length: m }, (_, t): number => (t === 0 ? n - m + 1 : 1));
    const pairsOf = (sizes: number[]): number => {
      let total = 0;
      for (const s of sizes) for (let u = 0; u < s; u++) total += u;
      return total;
    };
    return [pairsOf(even), pairsOf(lopsided)];
  },
  format: (o) => `[${S(o[0])}, ${S(o[1])}]`,
  pic(v, input) {
    if (Array.isArray(v['team'])) {
      const team = v['team'] as number[];
      return arrayViz(team, { highlight: team.length === 0 ? [] : [team.length - 1] });
    }
    if (typeof v['q'] === 'number' && typeof v['r'] === 'number') {
      const q = v['q'];
      const r = v['r'];
      const sizes: number[] = Array.from({ length: input.m }, (_, t): number => (t < r ? q + 1 : q));
      return arrayViz(sizes, { highlight: Array.from({ length: r }, (_, t): number => t) });
    }
    if (typeof v['big'] === 'number') {
      const big = v['big'];
      const sizes: number[] = Array.from({ length: input.m }, (_, t): number => (t === 0 ? big : 1));
      return arrayViz(sizes, { highlight: [0] });
    }
    return arrayViz([input.n, input.m]);
  },
  brute: {
    name: 'Try every split into team sizes',
    idea: 'Build the team sizes in non-decreasing order with a recursive search, so each split is met once. When m teams are formed and nobody is left, add up s(s - 1)/2 pairs per team and update the smallest and largest totals.',
    watch: ['team', 'low', 'high', 'left', 's', 'pairs'],
    listing: `function solve({ n, m }) {
  const team = [];
  let low = n * n;
  let high = -1;
  function split(left, smallest, pairs) {
    if (team.length === m) {
      if (left === 0) {
        low = Math.min(low, pairs);
        high = Math.max(high, pairs);
      }
      return;
    }
    for (let s = smallest; s * (m - team.length) <= left; s++) {
      team.push(s);
      split(left - s, s, pairs + s * (s - 1) / 2);
      team.pop();
    }
  }
  split(n, 1, 0);
  return [low, high];
}`,
    notes: [
      header,
      N(2, 'Creates team, the sizes of the teams formed so far.', 'The search adds one team at a time and takes it back afterwards.', 'An empty array used as a stack: push to add, pop to undo.', 'Passing a fresh array copy into each call also works, with more copying.', 'Backtracking over a partial answer.'),
      N(3, 'Starts low, the fewest pairs found, above any possible total.', 'Any real split has fewer than n * n pairs, so the first one replaces it.', 'n * n is a safe ceiling without using Infinity.', 'Infinity also works but prints badly in some tools.', 'Seeding a running minimum.'),
      N(4, 'Starts high, the most pairs found, below any possible total.', 'Every split has at least 0 pairs, so -1 is beaten by the first one.', 'A plain number below every real answer.', 'Starting at 0 works too, since totals are never negative.', 'Seeding a running maximum.'),
      N(5, 'Defines split: left people still unplaced, next team at least smallest, pairs counted so far.', 'Sizes are chosen in non-decreasing order, so each split is generated exactly once.', 'Each call picks the size of the next team and recurses for the rest.', 'Trying sizes in any order would list the same split many times.', 'Generating integer partitions into a fixed number of parts.'),
      N(6, 'Checks whether all m teams have been formed.', 'Once m teams exist, no more can be added; the split is either complete or invalid.', 'Compares the stack size with m.', 'Counting teams in a separate argument would work the same.', 'The base case of a partition search.'),
      N(7, 'Checks that every person has been placed.', 'A split only counts if the m teams use up all n people.', 'left is the number of people not yet in a team.', 'Forcing the last team to take everyone left would skip this test.', 'Rejecting incomplete leaves of the search.'),
      N(8, 'Lowers low if this split has fewer pairs.', 'The fewest pairs over all splits is one half of the answer.', 'Math.min keeps the smaller of the two.', 'An if (pairs < low) assignment does the same.', 'Updating a running minimum.'),
      N(9, 'Raises high if this split has more pairs.', 'The most pairs over all splits is the other half of the answer.', 'Math.max keeps the larger of the two.', 'An if (pairs > high) assignment does the same.', 'Updating a running maximum.'),
      N(11, 'Ends this branch of the search.', 'No further team can be added once m teams exist.', 'A bare return goes back to the caller.', 'Falling through would try to add a team too many.', 'Leaving a base case.'),
      N(13, 'Tries each size s for the next team, from smallest up.', 'The remaining teams are at least s each, so s times their number must fit in left.', 's * (m - team.length) <= left stops sizes that leave too few people.', 'Letting s run to left also works but explores many dead ends.', 'Pruning a search with a simple bound.'),
      N(14, 'Puts a team of size s on the stack.', 'The recursive call below builds the rest of the split on top of it.', 'push adds s at the end of team.', 'Passing the sizes as a string would also record the path.', 'The "choose" step of backtracking.'),
      N(15, 'Recurses for the remaining teams with s fewer people.', 'This team contributes s(s - 1)/2 pairs, one for every two of its members.', 'smallest becomes s so later teams are never smaller.', 'Adding the pairs only at the leaf would need the whole team list there.', 'The "explore" step of backtracking.'),
      N(16, 'Removes the team of size s again.', 'The next loop pass tries a different size for the same team.', 'pop undoes the push from two lines above.', 'Without it the stack would keep growing across choices.', 'The "unchoose" step of backtracking.'),
      N(19, 'Starts the search with all n people unplaced.', 'The first team can be as small as 1, and no pairs exist yet.', 'One call explores every valid split.', 'Starting with smallest = 0 would allow empty teams, which are not allowed.', 'Launching a recursive search.'),
      N(20, 'Returns [fewest, most] pairs.', 'Every split has been considered.', 'An array with low first and high second.', 'Returning an object would need the caller to know its keys.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(p(n))', space: 'O(m)', reason: 'Every partition of n into m parts is visited, which grows faster than any polynomial in n; the stack and recursion hold at most m teams.' },
  },
  optimal: {
    name: 'Even split for the fewest, one big team for the most',
    idea: 'Pairs grow with the square of a team size, so spreading people evenly minimises them and piling them into one team maximises them. Most: one team of n - m + 1 and m - 1 teams of one. Fewest: r = n mod m teams of q + 1 and the rest of q, q = n div m.',
    watch: ['big', 'high', 'q', 'r', 'low'],
    listing: `function solve({ n, m }) {
  const big = n - m + 1;
  const high = big * (big - 1) / 2;
  const q = Math.floor(n / m);
  const r = n % m;
  const low = r * (q + 1) * q / 2 + (m - r) * q * (q - 1) / 2;
  return [low, high];
}`,
    notes: [
      header,
      N(2, 'Computes big, the size of the one large team in the lopsided split.', 'm - 1 teams get one person each (no pairs), and everyone else forms one team.', 'n minus the m - 1 singles leaves n - m + 1 people.', 'Searching all splits gives the same maximum far more slowly.', 'Maximising a convex sum by concentrating everything.'),
      N(3, 'Counts the pairs in the big team: big choose 2.', 'Singles add no pairs, so this is the most possible.', 'big * (big - 1) / 2 is always a whole number.', 'Summing 0 + 1 + … + (big - 1) in a loop gives the same.', 'The handshake formula.'),
      N(4, 'Computes q, the size every team gets in the even split.', 'Dealing people round the teams gives each team n div m, with some left over.', 'Math.floor turns the division into whole people.', 'Simulating the dealing one person at a time works but costs O(n).', 'Balancing a load as evenly as possible.'),
      N(5, 'Computes r, how many teams get one extra person.', 'The n mod m people left over go one per team, so sizes differ by at most 1.', 'The % operator gives the remainder.', 'r = n - q * m is the same value.', 'Spreading a remainder in an even split.'),
      N(6, 'Adds up the pairs of the even split.', 'r teams of q + 1 and m - r teams of q give the fewest pairs.', 'Each team size s contributes s(s - 1)/2, times how many such teams there are.', 'Moving one person from a bigger to a smaller team never raises the count, so no search is needed.', 'Minimising a convex sum by balancing.'),
      N(7, 'Returns [fewest, most] pairs.', 'Both extremes are now known without any search.', 'An array with low first and high second.', 'Returning an object would need the caller to know its keys.', 'Ending a closed-form solution.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A handful of arithmetic operations whatever n and m are; with n up to 10^9 the results need 64-bit integers.' },
  },
  teaching: {
    statement: 'n people are split into m teams, and every team must have at least one person. After a contest, every two people on the same team become friends. Over all possible ways to split them, what are the fewest and the most friend pairs that can appear?',
    inputFormat: 'n: the number of people. m: the number of teams, 1 ≤ m ≤ n.',
    outputFormat: 'Two numbers, [fewest, most].',
    intuition: 'A team of s people has s(s - 1)/2 pairs, which grows like s². Squares reward imbalance: one huge team beats several medium ones, and an even split is the cheapest.',
    bruteForce: 'List every way to write n as a sum of m positive team sizes and score each: exponential in n.',
    optimal: 'Most = C(n - m + 1, 2) from one big team plus singles. Fewest = r·C(q + 1, 2) + (m - r)·C(q, 2) with q = n div m, r = n mod m. O(1) time.',
    edgeCases: ['m = 1 → one team of everyone; fewest and most are both n(n - 1)/2.', 'm = n → every team has one person; both answers are 0.', 'n = 1, m = 1 → no pairs at all.', 'With n = 10^9 the pair counts reach about 5·10^17, so 32-bit integers overflow.'],
    mistakes: ['Giving every team q people and forgetting the r extra people.', 'Making the big team n - m instead of n - m + 1 (there are m - 1 singles, not m).', 'Using 32-bit integers for n up to 10^9.'],
    hints: ['If one team has 2 more people than another, does moving one person across raise or lower the pairs?', 'For the most pairs, how small can the other m - 1 teams be?'],
    interview: 'State the pair formula s(s - 1)/2, argue with the exchange step (moving one person from a larger to a smaller team lowers pairs), then write both closed forms. Mention 64-bit arithmetic.',
  },
  examples: [
    { name: 'Uneven remainder', raw: { n: '8', m: '3' }, why: 'q = 2 and r = 2, so the even split is 3, 3, 2 (7 pairs); the lopsided split is 6, 1, 1 (15 pairs).' },
    { name: 'One team', raw: { n: '6', m: '1' }, why: 'Only one split exists, so fewest and most are the same: 15.' },
    { name: 'Everyone alone', raw: { n: '4', m: '4' }, why: 'Every team has one person, so there are no pairs at all.' },
    { name: 'Smallest input', raw: { n: '1', m: '1' }, why: 'One person, one team, zero pairs.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 4) : randInt(rand, 1, MAX_N);
    const m = randInt(rand, 1, n);
    return { n: S(n), m: S(m) };
  },
});
