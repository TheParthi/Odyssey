import { bitGrid } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { cellViz, gridText } from '../../graph/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const MAX_R = 4;
const MAX_C = 4;

const header = solveNote(
  'returns the largest number of invitations that can be accepted at once, each boy and each girl used at most once',
  'grid (grid[i][j] is 1 when boy i may invite girl j)',
  'A plain function with one nested helper keeps the search readable.',
  'Pairing people to tasks, students to projects or jobs to machines where each side is used once.',
);

const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);
const flags = (v: unknown): boolean[] => (Array.isArray(v) ? v.map((x) => x === true) : []);
const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = at(v['i']);
  const j = at(v['j']);
  const taken = flags(v['taken']);
  const visited = flags(v['visited']);
  const match = Array.isArray(v['match']) ? list(v['match']) : null;
  const rows = input.grid.length;
  const cols = input.grid[0]?.length ?? 0;
  return cellViz(input.grid, {
    text: (x, r, c) => (match !== null && match[c] === r ? 'pair' : S(x)),
    tone: (x, r, c) => {
      if (match !== null && match[c] === r) return 'done';
      if (x === 0) return 'muted';
      if (taken[c] === true || visited[c] === true) return 'on';
      return 'plain';
    },
    current: i !== null && j !== null && i < rows && j < cols ? [i, j] : null,
  });
}

export const maximumNumberOfAcceptedInvitations = problem<In, number>({
  id: 'maximum-number-of-accepted-invitations',
  title: 'Maximum Number of Accepted Invitations',
  source: restCredit(565, 'Maximum Number of Accepted Invitations', [
    tufPage('maximum-number-of-accepted-invitation', 'Maximum Number of Accepted Invitations'),
    doocs(1820, 'Maximum Number of Accepted Invitations'),
    leetcode('maximum-number-of-accepted-invitations', 1820, 'Maximum Number of Accepted Invitations'),
  ]),
  family: 'graph',
  catalogueIds: ['t0565'],
  fields: [
    { name: 'grid', label: 'Who may invite whom', hint: `One row per boy, one column per girl: 1 if that boy may invite that girl, else 0. Up to ${S(MAX_R)} rows and ${S(MAX_C)} columns.`, multiline: true },
  ],
  limits: `1–${S(MAX_R)} boys (rows), 1–${S(MAX_C)} girls (columns), each cell 0 or 1. (The original allows 200 × 200; this size keeps the exhaustive search under the step budget.)`,
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_R, MAX_C);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const m = grid.length;
    const n = grid[0]?.length ?? 0;
    const memo = new Map<string, number>();
    const f = (row: number, used: number): number => {
      if (row === m) return 0;
      const key = `${S(row)}:${S(used)}`;
      const hit = memo.get(key);
      if (hit !== undefined) return hit;
      let out = f(row + 1, used);
      for (let col = 0; col < n; col++) {
        if (grid[row]?.[col] === 1 && (used & (1 << col)) === 0) out = Math.max(out, 1 + f(row + 1, used | (1 << col)));
      }
      memo.set(key, out);
      return out;
    };
    return f(0, 0);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Try every way to pair the boys, one boy at a time',
    idea: 'Go through the boys in order. Each boy either invites nobody, or invites one girl he may invite who is still free; try every choice, undo it, and keep the largest number of pairs over all the choices.',
    watch: ['taken', 'i', 'j', 'most'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const taken = new Array(n).fill(false);
  function best(i) {
    if (i === m) {
      return 0;
    }
    let most = best(i + 1);
    for (let j = 0; j < n; j++) {
      if (grid[i][j] === 1 && !taken[j]) {
        taken[j] = true;
        most = Math.max(most, 1 + best(i + 1));
        taken[j] = false;
      }
    }
    return most;
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Stores m, the number of boys (rows).', 'The search stops after the last boy.', 'grid.length counts the rows.', 'Reading grid.length each time is the same, just longer.', 'Naming the sizes of a grid.'),
      N(3, 'Stores n, the number of girls (columns).', 'Each boy\'s choices run over all girls.', 'The length of the first row; all rows have the same length.', 'Same as reading grid[i].length.', 'Naming the sizes of a grid.'),
      N(4, 'Marks every girl as free: taken is all false.', 'A girl may accept only one invitation.', 'An array of n false values.', 'A bit mask of taken girls would also work and suits memoisation.', 'Tracking used items in a backtracking search.'),
      N(5, 'Defines best(i): the most pairs possible from boy i onward, given who is taken.', 'Breaking the choice into one boy at a time makes every option easy to list.', 'A nested recursive function that reads taken.', 'Looping over all permutations of girls would repeat a lot of work.', 'Exhaustive search by recursion.'),
      N(6, 'Checks whether every boy has been decided.', 'With no boys left, no more pairs can be made.', 'Compares i with m.', 'Checking i > m would run one level too far.', 'The base case of a recursion over items.'),
      N(7, 'Returns 0: no boys left means no more pairs.', 'The pairs already made are counted by the callers.', 'A plain return of zero.', 'Returning the pairs themselves would answer a bigger question.', 'The base case value.'),
      N(9, 'Tries the choice "boy i invites nobody" first.', 'Sometimes leaving a boy out frees a girl that two others need.', 'Calls best(i + 1) with nobody newly taken.', 'Skipping this choice would miss answers where a boy must stay single.', 'The "skip this item" branch of backtracking.'),
      N(10, 'Tries each girl j for boy i.', 'Every girl he may invite is a possible choice.', 'j runs from 0 to n - 1.', 'Stopping at the first girl would be a greedy guess, which can be wrong.', 'Listing choices in backtracking.'),
      N(11, 'Checks that boy i may invite girl j and she is still free.', 'Only allowed, untaken pairs are real choices.', 'grid[i][j] === 1 and taken[j] is false.', 'Checking taken later would waste a call.', 'Filtering choices in backtracking.'),
      N(12, 'Pairs boy i with girl j: she is taken.', 'The rest of the search must not use her again.', 'Sets taken[j] to true.', 'Copying the whole taken array for each call avoids the undo but costs more.', 'Making a choice in backtracking.'),
      N(13, 'Counts this pair plus the best for the boys after i, and keeps the larger.', 'This choice may beat the ones tried before.', '1 + best(i + 1), then Math.max with most.', 'An if comparison does the same in two lines.', 'Scoring a choice and keeping the best.'),
      N(14, 'Frees girl j again.', 'The next choice for boy i must start from the same state.', 'Sets taken[j] back to false.', 'Forgetting this undo makes later choices see a girl as taken.', 'Undoing a choice in backtracking.'),
      N(17, 'Returns the best count found for boy i onward.', 'The caller adds it to its own pairs.', 'most holds the largest over all choices.', 'Returning the chosen girls would need more bookkeeping.', 'Returning the best of all branches.'),
      N(19, 'Starts the search at the first boy and returns its result.', 'best(0) covers every boy, so it is the answer.', 'One call; the recursion does the rest.', 'An iterative version needs an explicit stack.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O((n + 1)^m)', space: 'O(m + n)', reason: 'Each of the m boys tries up to n girls or nobody, so the number of branches grows exponentially; memory is the taken flags and the recursion depth.' },
  },
  optimal: {
    name: 'Augmenting paths (Kuhn\'s matching)',
    idea: 'Seat the boys one by one. For boy i, try each girl he may invite: if she is free, pair them; if she is paired, ask her current partner to move to another girl he may invite (recursively). One success adds a pair and never loses an old one. Each girl is tried once per boy.',
    watch: ['match', 'visited', 'i', 'j', 'count'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  const match = new Array(n).fill(-1);
  let visited = [];
  let count = 0;
  let i = 0;
  let got = false;
  function tryBoy(i) {
    for (let j = 0; j < n; j++) {
      if (grid[i][j] === 1 && !visited[j]) {
        visited[j] = true;
        if (match[j] === -1) {
          match[j] = i;
          return true;
        }
        const moved = tryBoy(match[j]);
        if (moved) {
          match[j] = i;
          return true;
        }
      }
    }
    return false;
  }
  for (i = 0; i < m; i++) {
    visited = new Array(n).fill(false);
    got = tryBoy(i);
    if (got) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores m, the number of boys (rows).', 'Every boy gets one attempt to be seated.', 'grid.length counts the rows.', 'Reading grid.length each time is the same, just longer.', 'Naming the sizes of a grid.'),
      N(3, 'Stores n, the number of girls (columns).', 'Each boy\'s attempt runs over all girls.', 'The length of the first row.', 'Same as reading grid[i].length.', 'Naming the sizes of a grid.'),
      N(4, 'Starts every girl unpaired: match[j] = -1.', 'match[j] will hold the boy currently paired with girl j.', 'An array of n entries, all -1.', 'Keeping the pairing per boy instead works too; per girl is what the search needs.', 'Storing a matching in bipartite graphs.'),
      N(5, 'Declares visited, the girls already tried in the current attempt.', 'Without it, two boys could keep asking each other to move forever.', 'Replaced by a fresh array for each boy.', 'A counter-based stamp avoids re-allocating, at the cost of clarity.', 'The visited marks of a depth-first search.'),
      N(6, 'Starts the pair count at 0.', 'It goes up by one for each boy who gets seated.', 'A plain counter.', 'Counting the non -1 entries of match at the end gives the same total.', 'Counting successes.'),
      N(7, 'Declares i, the boy being seated.', 'Declared before the loop so it is visible on every step.', 'Starts at 0; the for loop fills it.', 'let inside the for header would hide it outside the loop.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares got, whether the current boy was seated.', 'The result of each attempt is checked on its own line.', 'Starts false until an attempt succeeds.', 'Using tryBoy(i) inside the if would run the search twice for the record.', 'Storing a call\'s result before testing it.'),
      N(9, 'Defines tryBoy(i): try to seat boy i, moving others if needed.', 'This search for an "augmenting path" is the heart of bipartite matching.', 'A nested recursive function; it returns true on success.', 'A breadth-first version (Hopcroft-Karp) is faster on large graphs.', 'Augmenting-path matching (Kuhn\'s algorithm).'),
      N(10, 'Tries each girl j for boy i.', 'Any girl he may invite could lead to a seat.', 'j runs from 0 to n - 1.', 'Trying free girls first is a common speed-up, not needed for correctness.', 'Listing choices in a depth-first search.'),
      N(11, 'Checks that boy i may invite girl j and she was not tried yet in this attempt.', 'A girl tried once in this attempt cannot help a second time.', 'grid[i][j] === 1 and visited[j] is false.', 'Leaving out the visited test can loop forever between partners.', 'Filtering choices in a depth-first search.'),
      N(12, 'Marks girl j as tried for this attempt.', 'Any deeper request must look at other girls.', 'Sets visited[j] to true.', 'Marking after the recursive call would allow cycles.', 'Marking a node in depth-first search.'),
      N(13, 'Checks whether girl j is unpaired.', 'Then boy i can simply take her.', 'Compares match[j] with -1.', 'Checking free girls in a separate first pass is an optional speed-up.', 'The end of an augmenting path.'),
      N(14, 'Pairs girl j with boy i.', 'She was free, so nobody else loses a partner.', 'Sets match[j] to i.', 'Recording pairs per boy as well would allow printing them.', 'Extending a matching.'),
      N(15, 'Reports success: boy i is seated.', 'The caller can stop trying other girls.', 'Returns true to the caller.', 'Continuing would only find other ways to seat the same boy.', 'Stopping a search at the first success.'),
      N(17, 'Asks girl j\'s current partner to move to another girl.', 'If he can move, girl j becomes free for boy i.', 'A recursive call tryBoy(match[j]); girls already tried are skipped by him.', 'Giving up as soon as the girl is taken would be a greedy mistake.', 'Following an alternating path.'),
      N(18, 'Checks whether the partner managed to move.', 'Only then is girl j free for boy i.', 'Reads the boolean stored in moved.', 'Putting the call inside the if would hide its result from the picture.', 'Branching on a recursive result.'),
      N(19, 'Pairs girl j with boy i.', 'Her old partner already moved to another girl, so nobody is left out.', 'Sets match[j] to i.', 'Swapping in the other order would overwrite the old partner too early.', 'Flipping pairs along an augmenting path.'),
      N(20, 'Reports success up the chain.', 'Every boy along the chain has a new partner now.', 'Returns true to the caller.', 'Continuing would undo nothing but waste work.', 'Finishing an augmenting path.'),
      N(24, 'Reports failure: boy i cannot be seated now.', 'Every girl he may invite is taken by boys who cannot move.', 'Returns false to the caller.', 'Throwing would stop the whole search.', 'The dead end of a depth-first search.'),
      N(26, 'Gives each boy one attempt, in order.', 'Each successful attempt raises the number of pairs by exactly one.', 'i runs from 0 to m - 1.', 'Processing boys with fewer options first can be faster but is not needed.', 'The outer loop of Kuhn\'s algorithm.'),
      N(27, 'Clears the tried-girls flags for this boy\'s attempt.', 'Each attempt may look at every girl once.', 'A new array of n false values.', 'Keeping old flags would wrongly block girls tried for an earlier boy.', 'Restarting a search for each source.'),
      N(28, 'Tries to seat boy i and stores the result.', 'got says whether a new pair was formed.', 'Calls tryBoy(i).', 'Calling it inside the if condition would break the no-side-effect rule of conditions.', 'Running one augmenting search.'),
      N(29, 'Checks whether boy i was seated.', 'Only then does the count go up.', 'Reads the boolean stored in got.', 'Adding got as a number (count += got ? 1 : 0) does the same.', 'Counting successes.'),
      N(30, 'Adds one to the number of pairs.', 'The matching grew by one.', 'count++ adds one.', 'Counting match entries at the end is equivalent.', 'Counting successes.'),
      N(33, 'Returns the number of pairs.', 'After every boy had his attempt, no augmenting path is left, so the matching is the largest.', 'count holds the total.', 'Returning match as well would show who goes with whom.', 'The end of a maximum-matching algorithm.'),
    ],
    complexity: { time: 'O(m·n·(m + n))', space: 'O(m + n)', reason: 'Each of the m attempts is a depth-first search that looks at every allowed pair at most once (m·n cells). match and visited hold n entries; the recursion goes at most m deep.' },
  },
  teaching: {
    statement: 'A class has m boys and n girls going to a party. grid[i][j] is 1 when boy i may invite girl j. Each boy can invite at most one girl and each girl can accept at most one invitation. What is the largest number of invitations that can be accepted at the same time?',
    inputFormat: 'grid: m rows (boys) of n digits (girls), each 0 or 1. Row i, column j is 1 when boy i may invite girl j.',
    outputFormat: 'One number: the largest count of boy-girl pairs that can be formed at once.',
    intuition: 'This is the maximum matching in a bipartite graph: boys on one side, girls on the other, an edge for each 1. Greedily pairing each boy with his first free girl can block later boys; the fix is to let an earlier boy switch to another girl when that frees one for the newcomer. A chain of such switches is an augmenting path.',
    bruteForce: 'Recursively let each boy invite nobody or any free girl he may invite, undoing each choice afterwards, and keep the largest count: exponential, about (n + 1)^m branches.',
    optimal: 'Kuhn\'s augmenting-path algorithm: for each boy, run a depth-first search that seats him, possibly moving current partners along a chain; each search is O(m·n), so O(m·n·(m + n)) overall at worst, tiny for 200 × 200.',
    edgeCases: ['A boy with no 1 in his row can never be paired.', 'Two boys who may only invite the same girl: only one pair is possible.', 'A single cell grid of 1: one pair.', 'All zeros: the answer is 0.'],
    mistakes: ['Greedy pairing (first free girl) without letting earlier boys switch: it misses better matchings.', 'Not resetting the visited flags for each boy, which blocks girls wrongly.', 'Leaving out the visited flags inside an attempt, so two boys ask each other to move forever.'],
    hints: ['Draw boys and girls as two columns of dots with a line for each 1. What is being asked about those lines?', 'If the girl a boy wants is taken, could her partner move to someone else?'],
    interview: 'Name it as maximum bipartite matching. Present Kuhn\'s algorithm with an augmenting-path DFS; mention Hopcroft-Karp for larger inputs and that max-flow with unit capacities solves it too.',
  },
  examples: [
    { name: 'A partner has to switch', raw: { grid: '1 1 0\n1 0 0\n0 1 1' }, why: 'Boy 1 can only invite girl 0, which boy 0 holds; boy 0 moves to girl 1 so all three are paired.' },
    { name: 'Two boys want the same girl', raw: { grid: '1 0\n1 0\n0 0' }, why: 'Only one of the first two boys can be paired and the third may invite nobody: the answer is 1.' },
    { name: 'One boy, one girl', raw: { grid: '1' }, why: 'The smallest grid: one pair.' },
    { name: 'Nobody may invite anybody', raw: { grid: '0 0 0\n0 0 0' }, why: 'All zeros: the answer is 0.' },
    { name: 'More girls than boys', raw: { grid: '0 1 1 0\n0 1 0 0' }, why: 'Boy 1 needs girl 1, so boy 0 must take girl 2: two pairs.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, MAX_R);
    const cols = randInt(rand, 1, MAX_C);
    const p = 0.2 + rand() * 0.6;
    return { grid: gridText(Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? 1 : 0)))) };
  },
});
