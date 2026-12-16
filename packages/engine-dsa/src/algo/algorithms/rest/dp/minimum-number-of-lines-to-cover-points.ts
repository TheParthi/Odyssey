import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly points: number[][];
}

const MAX_N = 6;
const MAX_C = 100;

const header = solveNote(
  'returns the fewest straight lines needed so that every point lies on at least one of them',
  'points',
  'A plain function with an inner helper is enough; nothing here needs a class.',
  'Covering a small set with as few groups as possible, where each group is defined by two members.',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['mask'] === 'number' && v['mask'] >= 0 && v['mask'] < dp.length) marks['mask'] = v['mask'];
    return arrayViz(dp, { marks, highlight: Object.values(marks) });
  }
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const next = typeof v['next'] === 'number' ? v['next'] : 0;
  const at = (name: string): number => (typeof v[name] === 'number' ? (v[name] as number) : -1);
  const cells = input.points.map((p, r) => [S(p[0]), S(p[1]), mask & (1 << r) ? 'yes' : next & (1 << r) ? 'on new line' : 'no']);
  const tones = input.points.map((_, r) => {
    const tone = r === at('i') || r === at('j') ? ('on' as const) : r === at('k') ? ('muted' as const) : mask & (1 << r) ? ('done' as const) : ('plain' as const);
    return [tone, tone, tone];
  });
  return gridViz(cells, {
    rowLabels: input.points.map((_, r) => `point ${S(r)}`),
    colLabels: ['x', 'y', 'covered'],
    tones,
    current: at('i') >= 0 && at('i') < input.points.length ? [at('i'), 2] : null,
    depsLabel: 'covered = already on a chosen line; i and j define the line being tried',
  });
}

function parsePoints(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('points', 'Enter at least one point as "x y", with points separated by semicolons.');
  const parts = text.split(';').map((s) => s.trim()).filter((s) => s !== '');
  if (parts.length > MAX_N) return err('points', `${S(parts.length)} points is over the limit of ${S(MAX_N)}.`);
  const pts: number[][] = [];
  for (const part of parts) {
    const xy = part.split(/[\s,]+/);
    if (xy.length !== 2 || !xy.every((t) => /^-?\d+$/.test(t))) return err('points', `"${part}" is not a point; write two whole numbers like "3 -2".`);
    const [x, y] = xy.map(Number) as [number, number];
    if (Math.abs(x) > MAX_C || Math.abs(y) > MAX_C) return err('points', `"${part}" has a coordinate outside -${S(MAX_C)} to ${S(MAX_C)}.`);
    if (pts.some((p) => p[0] === x && p[1] === y)) return err('points', `The point "${part}" appears twice; every point must be different.`);
    pts.push([x, y]);
  }
  return { ok: true, input: pts };
}

export const minimumNumberOfLinesToCoverPoints = problem<In, number>({
  id: 'minimum-number-of-lines-to-cover-points',
  title: 'Minimum Number of Lines to Cover Points',
  source: restCredit(700, 'Minimum Number of Lines to Cover Points', [
    page('TakeUForward practice page: "Minimum Number of Lines to Cover Points"', 'https://takeuforward.org/practice/dsa/minimum-number-of-lines-to-cover-points'),
    doocs(2152, 'Minimum Number of Lines to Cover Points'),
    leetcode('minimum-number-of-lines-to-cover-points', 2152, 'Minimum Number of Lines to Cover Points'),
  ]),
  family: 'dp',
  catalogueIds: ['t0700'],
  fields: [{ name: 'points', label: 'Points', hint: `1 to ${S(MAX_N)} different points, each "x y" with whole numbers from -${S(MAX_C)} to ${S(MAX_C)}, separated by semicolons.` }],
  limits: `1–${S(MAX_N)} different points with coordinates from -${S(MAX_C)} to ${S(MAX_C)}. (The original allows 10 points; ${S(MAX_N)} keeps the plain search within the step budget.)`,
  parse(raw): Parsed<In> {
    const p = parsePoints(raw['points']);
    if (!p.ok) return p;
    return { ok: true, input: { points: p.input } };
  },
  oracle({ points }) {
    const n = points.length;
    const full = (1 << n) - 1;
    const lines: number[] = [];
    for (let a = 0; a < n; a++) {
      lines.push(1 << a);
      for (let b = a + 1; b < n; b++) {
        let m = 0;
        for (let c = 0; c < n; c++) {
          const [ax, ay] = points[a] as [number, number];
          const [bx, by] = points[b] as [number, number];
          const [cx, cy] = points[c] as [number, number];
          if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) === 0) m |= 1 << c;
        }
        lines.push(m);
      }
    }
    const dist = new Array<number>(full + 1).fill(-1);
    dist[0] = 0;
    const queue = [0];
    for (let h = 0; h < queue.length; h++) {
      const cur = queue[h] ?? 0;
      for (const m of lines) {
        const nx = cur | m;
        if (dist[nx] === -1) {
          dist[nx] = (dist[cur] ?? 0) + 1;
          queue.push(nx);
        }
      }
    }
    return dist[full] ?? 0;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Cover the first uncovered point, every way',
    idea: 'The first point not yet covered must lie on some chosen line. Either it is the last uncovered point (one more line), or the best line through it also passes through another uncovered point j. Try every such j, mark all points on line (i, j) as covered, and recurse. The covered set is a bitmask.',
    watch: ['mask', 'i', 'j', 'k', 'next', 'best'],
    listing: `function solve({ points }) {
  const n = points.length;
  const full = (1 << n) - 1;
  function cover(mask) {
    let i, j, k, next, best;
    if (mask === full) {
      return 0;
    }
    i = 0;
    while (mask & (1 << i)) {
      i++;
    }
    if ((mask | (1 << i)) === full) {
      return 1;
    }
    best = n;
    for (j = i + 1; j < n; j++) {
      if (!(mask & (1 << j))) {
        next = mask;
        for (k = 0; k < n; k++) {
          if ((points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) === (points[j][1] - points[i][1]) * (points[k][0] - points[i][0])) {
            next |= 1 << k;
          }
        }
        best = Math.min(best, 1 + cover(next));
      }
    }
    return best;
  }
  return cover(0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of points in n.', 'Bitmasks and loops run over the n points.', 'points.length, read once.', 'Writing points.length everywhere is longer.', 'Naming the size of a bitmask search.'),
      N(3, 'Builds the mask with all n bits set: every point covered.', 'The search is finished when the covered set equals it.', '(1 << n) - 1 is n ones in binary.', 'Counting covered points instead needs a popcount each time.', 'The "all done" state of a bitmask search.'),
      N(4, 'Declares cover(mask): the fewest extra lines needed when the points in mask are already covered.', 'What remains to do depends only on which points are covered.', 'Bit r of mask is 1 when point r lies on a chosen line.', 'Passing a list of chosen lines carries more than the answer needs.', 'Recursion over subsets stored as bitmasks.'),
      N(5, 'Declares this call\'s working variables.', 'Each recursive call needs its own copies; declaring them first keeps tracing cheap.', 'let with no starting values inside cover.', 'Declaring them where first used is more usual.', 'Local variables of a recursive search.'),
      N(6, 'Checks whether every point is covered.', 'Then no more lines are needed.', 'Compares mask with full.', 'Checking for no uncovered point with a loop is slower.', 'The base case of a covering search.'),
      N(7, 'Returns 0 extra lines.', 'Everything is already covered.', 'Returns the number 0 directly.', 'Returning the lines themselves would be a different question.', 'The empty answer of a minimising recursion.'),
      N(9, 'Starts looking for the first uncovered point at index 0.', 'Some line must cover it, so the search branches on that line only.', 'i = 0, then moved forward below.', 'Picking any uncovered point works, but the first one avoids trying the same set twice.', 'Choosing a branching element in a cover search.'),
      N(10, 'Skips points that are already covered.', 'The branching point must be uncovered.', 'mask & (1 << i) is non-zero while point i is covered.', 'A built-in count-trailing-ones would do it in one step.', 'Finding the lowest clear bit.'),
      N(11, 'Moves i to the next point.', 'Point i was already covered.', 'i grows by one, to the next point.', 'Starting from the previous i is a speed-up, not needed here.', 'Scanning bits from low to high.'),
      N(13, 'Checks whether point i is the only one left.', 'Then a single line through it finishes the job.', 'Adds bit i to mask and compares with full.', 'Without this case, a lone last point would never be covered.', 'A second base case of the search.'),
      N(14, 'Returns 1: one line through the last point.', 'Any line through it will do.', 'Returns the number 1 directly.', 'Recursing with that bit set would also give 1, after one more call.', 'Answering a trivial remaining case.'),
      N(16, 'Starts best at n, more lines than ever needed.', 'n lines always cover n points, so any real option is at most that.', 'Sets best to n, the point count.', 'Infinity also works but prints badly.', 'Seeding a minimum with an upper bound.'),
      N(17, 'Tries each later point j as the second point of point i\'s line.', 'With another uncovered point around, the best line through i passes through at least one of them.', 'j runs from i + 1; points before i are all covered.', 'Starting at 0 would also try covered points, which never helps.', 'Branching on a pair to define a line.'),
      N(18, 'Only pairs i with an uncovered point j.', 'A line through an already covered j is never better than one through an uncovered point.', 'mask & (1 << j) is 0 when j is uncovered.', 'Allowing covered j gives the same answer with more calls.', 'Pruning unhelpful branches.'),
      N(19, 'Starts the new covered set from the current one.', 'Points on line (i, j) are added to it below.', 'Copies mask into next.', 'Modifying mask directly would break the other branches.', 'Building a successor state.'),
      N(20, 'Checks every point k against line (i, j).', 'Any point on that line is covered for free.', 'k runs over all n points.', 'Precomputing each pair\'s mask once saves this loop (the optimal approach).', 'Computing what one choice covers.'),
      N(21, 'Tests whether point k lies on the line through i and j.', 'Points on one line give a zero cross product.', 'Compares (j - i) × (k - i) cross terms; integers keep it exact, unlike slopes.', 'Comparing slopes as decimals fails for vertical lines and rounding.', 'The collinearity test of computational geometry.'),
      N(22, 'Marks point k as covered.', 'It lies on the new line.', 'Sets bit k of next with |=.', 'Pushing k into a list would need a set to avoid repeats.', 'Setting a bit in a mask.'),
      N(25, 'Uses line (i, j) and keeps the smaller total.', 'One line now plus the fewest for what is left.', 'Math.min of best and 1 + cover(next).', 'An if (...) best = ... works the same.', 'The minimising step of a branching search.'),
      N(28, 'Returns the fewest lines from this state.', 'Every useful line through point i has been tried.', 'best holds the minimum.', 'Returning n untouched would mean no line was tried, which cannot happen here.', 'Ending a minimising recursion.'),
      N(30, 'Starts with no point covered.', 'That is the whole question.', 'cover(0): the empty mask.', 'A breadth-first search over masks gives the same answer.', 'Kicking off a bitmask recursion.'),
    ],
    complexity: { time: 'O(n · n!!)', space: 'O(n)', reason: 'Each level pairs the first uncovered point with one of the others, so the search tree has roughly (n - 1)·(n - 3)·… leaves, each step costing O(n) to mark points; the stack is at most n deep.' },
  },
  better: {
    name: 'The same search, memoised on the covered mask',
    idea: 'Different orders of choosing lines often reach the same covered set; the fewest lines still needed from there does not change. Cache cover(mask) in an array of 2^n slots so each set is solved once.',
    watch: ['mask', 'i', 'j', 'k', 'next', 'best', 'memo'],
    listing: `function solve({ points }) {
  const n = points.length;
  const full = (1 << n) - 1;
  const memo = new Array(full + 1).fill(-1);
  function cover(mask) {
    let i, j, k, next, best;
    if (mask === full) {
      return 0;
    }
    if (memo[mask] !== -1) {
      return memo[mask];
    }
    i = 0;
    while (mask & (1 << i)) {
      i++;
    }
    best = 1;
    if ((mask | (1 << i)) !== full) {
      best = n;
      for (j = i + 1; j < n; j++) {
        if (!(mask & (1 << j))) {
          next = mask;
          for (k = 0; k < n; k++) {
            if ((points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) === (points[j][1] - points[i][1]) * (points[k][0] - points[i][0])) {
              next |= 1 << k;
            }
          }
          best = Math.min(best, 1 + cover(next));
        }
      }
    }
    memo[mask] = best;
    return best;
  }
  return cover(0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of points in n.', 'Bitmasks and loops run over the n points.', 'points.length, read once.', 'Writing points.length everywhere is longer.', 'Naming the size of a bitmask search.'),
      N(3, 'Builds the all-covered mask.', 'The search is done when the covered set equals it.', '(1 << n) - 1 is n ones in binary.', 'Counting covered points needs a popcount each time.', 'The goal state of a bitmask search.'),
      N(4, 'Makes one cache slot per covered set, all -1.', 'There are only 2^n covered sets, and many search paths reach the same one.', '-1 means "not solved"; real answers are at least 0.', 'A Map keyed by mask also works; an array is direct.', 'Top-down dynamic programming over subsets.'),
      N(5, 'Declares cover(mask): the fewest extra lines when the points in mask are covered.', 'The answer depends only on mask, so it can be cached.', 'Same meaning as in the plain search.', 'Adding the chosen lines as a parameter would defeat the cache.', 'A recursion over bitmask states.'),
      N(6, 'Declares this call\'s working variables.', 'Each call needs its own; declaring them first keeps tracing cheap.', 'let with no starting values inside cover.', 'Declaring them where first used is more usual.', 'Local variables of a recursive search.'),
      N(7, 'Checks whether every point is covered.', 'Then nothing more is needed.', 'Compares mask with full.', 'Storing memo[full] = 0 up front does the same.', 'The base case of a covering search.'),
      N(8, 'Returns 0 extra lines.', 'Everything is covered.', 'Returns the number 0 directly.', 'Returning the lines would be a different question.', 'The empty answer of a minimising recursion.'),
      N(10, 'Checks whether this covered set was already solved.', 'Then its whole subtree can be skipped.', 'Anything other than -1 is a finished answer.', 'Without it this is the plain search again.', 'The cache lookup of memoised recursion.'),
      N(11, 'Returns the cached answer.', 'An earlier path reached the same covered set.', 'Reads memo[mask].', 'Recomputing gives the same number slowly.', 'A cache hit in memoised recursion.'),
      N(13, 'Starts looking for the first uncovered point.', 'Some line must cover it, so the search branches on it.', 'i starts at index 0.', 'Any uncovered point works; the first avoids duplicate orders.', 'Choosing a branching element.'),
      N(14, 'Skips points that are already covered.', 'The branching point must be uncovered.', 'mask & (1 << i) is non-zero while point i is covered.', 'A count-trailing-ones built-in would do it in one step.', 'Finding the lowest clear bit.'),
      N(15, 'Moves i to the next point.', 'Point i was covered.', 'i grows by one, to the next point.', 'Remembering the previous i is a speed-up, not needed here.', 'Scanning bits from low to high.'),
      N(17, 'Assumes one line is enough: true if i is the last uncovered point.', 'A lone last point needs exactly one line through it.', 'Sets best to 1 for now.', 'Returning early here would skip the cache write.', 'Handling the trivial case before the general one.'),
      N(18, 'Checks whether other points are still uncovered.', 'Only then is there a real choice of lines.', 'Adds bit i and compares with full.', 'An early return 1 would also work but not be cached.', 'Separating the trivial case.'),
      N(19, 'Starts best at n, an upper bound.', 'n lines always cover n points.', 'Sets best to n, the point count.', 'Infinity also works but prints badly.', 'Seeding a minimum with an upper bound.'),
      N(20, 'Tries each later point j as the partner of point i.', 'The best line through i passes through another uncovered point.', 'j runs from i + 1 to n - 1.', 'Starting at 0 only adds covered points, never better.', 'Branching on a pair to define a line.'),
      N(21, 'Only pairs i with an uncovered j.', 'A line through a covered j is never better.', 'mask & (1 << j) is 0 when j is uncovered.', 'Allowing covered j gives the same answer with more calls.', 'Pruning unhelpful branches.'),
      N(22, 'Starts the new covered set from the current one.', 'Points on line (i, j) are added below.', 'Copies mask into next.', 'Changing mask itself would break the other branches.', 'Building a successor state.'),
      N(23, 'Checks every point k against line (i, j).', 'Every point on that line is covered by it.', 'k runs over all n points.', 'Precomputing the line masks once removes this loop (the optimal approach).', 'Computing what one choice covers.'),
      N(24, 'Tests whether point k lies on line (i, j).', 'Collinear points give a zero cross product.', 'Compares the two cross terms using exact integers.', 'Slopes as decimals fail on vertical lines and rounding.', 'The collinearity test.'),
      N(25, 'Marks point k as covered.', 'It lies on the new line.', 'Sets bit k of next with |=.', 'A list of covered indices needs de-duplication.', 'Setting a bit in a mask.'),
      N(28, 'Uses line (i, j) and keeps the smaller total.', 'One line now plus the fewest for what is left.', 'Math.min of best and 1 + cover(next).', 'An if comparison does the same.', 'The minimising step of a branching search.'),
      N(32, 'Saves the answer for this covered set.', 'Any later path reaching the same set reads it.', 'memo[mask] = best.', 'Forgetting this line turns the code back into the plain search.', 'The cache write of memoised recursion.'),
      N(33, 'Returns the fewest lines from this state.', 'The caller adds its own line on top.', 'best, now also cached.', 'Returning memo[mask] is the same value.', 'Ending a memoised call.'),
      N(35, 'Starts with no point covered.', 'That is the whole question.', 'cover(0): the empty mask.', 'Filling the table from the full mask downwards removes the recursion.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(2^n · n²)', space: 'O(2^n)', reason: 'Each of the 2^n covered sets is solved once, trying up to n partners and checking n points for each; the cache has 2^n entries.' },
  },
  optimal: {
    name: 'Precompute each line\'s mask, then fill the table bottom-up',
    idea: 'First compute, for every pair (i, j), the mask of all points on the line through them. Then dp[mask] = the fewest lines still needed when mask is covered, filled from the full mask downwards: a pair\'s line only adds points, so dp[mask | line] is always ready when dp[mask] needs it.',
    watch: ['i', 'j', 'k', 'mask', 'best', 'line', 'dp'],
    listing: `function solve({ points }) {
  const n = points.length;
  const full = (1 << n) - 1;
  const line = Array.from({ length: n }, () => new Array(n).fill(0));
  let i, j, k, mask, best;
  for (i = 0; i < n; i++) {
    for (j = i + 1; j < n; j++) {
      for (k = 0; k < n; k++) {
        if ((points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) === (points[j][1] - points[i][1]) * (points[k][0] - points[i][0])) {
          line[i][j] |= 1 << k;
        }
      }
    }
  }
  const dp = new Array(full + 1).fill(0);
  for (mask = full - 1; mask >= 0; mask--) {
    i = 0;
    while (mask & (1 << i)) {
      i++;
    }
    best = 1;
    if ((mask | (1 << i)) !== full) {
      best = n;
      for (j = i + 1; j < n; j++) {
        if (!(mask & (1 << j))) {
          best = Math.min(best, 1 + dp[mask | line[i][j]]);
        }
      }
    }
    dp[mask] = best;
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Stores the number of points in n.', 'Every table below is sized by n.', 'points.length, read once.', 'Writing points.length everywhere is longer.', 'Naming the size of a bitmask DP.'),
      N(3, 'Builds the all-covered mask.', 'It is the last table entry and the goal state.', '(1 << n) - 1 is n ones in binary.', 'Using 2 ** n - 1 gives the same number.', 'The goal state of a subset DP.'),
      N(4, 'Makes an n × n table for the line masks, all 0.', 'Each pair\'s line is used many times by the DP below.', 'line[i][j] will hold the bits of every point on line (i, j).', 'A flat array indexed by i * n + j works too.', 'Precomputing reusable masks.'),
      N(5, 'Declares every loop variable once.', 'Many names are watched; declaring them up front keeps tracing cheap.', 'let with no starting values; the loops set them.', 'Declaring them in each loop is more usual.', 'Loop variables declared before their loops.'),
      N(6, 'Picks the first point i of a line.', 'Every pair i < j defines one line.', 'i runs over every point.', 'Storing both line[i][j] and line[j][i] is unnecessary; the DP only asks with i < j.', 'Enumerating pairs.'),
      N(7, 'Picks the second point j, after i.', 'Each unordered pair is visited once.', 'j runs from i + 1 to n - 1.', 'Starting j at 0 would do each pair twice.', 'Enumerating unordered pairs.'),
      N(8, 'Checks every point k against line (i, j).', 'The mask must list every point on that line.', 'k runs over all n points, including i and j.', 'Grouping points by reduced slope from i is faster for large n.', 'Building a mask point by point.'),
      N(9, 'Tests whether point k lies on line (i, j).', 'Collinear points give a zero cross product.', 'Compares the two cross terms with exact integers.', 'Decimal slopes fail on vertical lines and rounding.', 'The collinearity test.'),
      N(10, 'Adds point k to the line\'s mask.', 'It lies on the line.', 'Sets bit k of line[i][j] with |=.', 'Pushing k into a list would need converting later.', 'Setting a bit in a mask.'),
      N(15, 'Makes dp, one entry per covered set, all 0.', 'dp[full] must be 0: nothing more to cover. The rest are overwritten.', 'An array of 2^n zeros.', 'Filling with n and setting dp[full] = 0 works too.', 'The table of a subset DP.'),
      N(16, 'Visits covered sets from the full mask downwards.', 'Adding a line only adds bits, so every set it leads to is a larger number and already filled.', 'mask runs from full - 1 down to 0.', 'Recursion with a cache fills the same entries top-down.', 'Ordering subset states so dependencies come first.'),
      N(17, 'Starts looking for the first uncovered point.', 'Some line must cover it.', 'i starts at index 0.', 'Any uncovered point works; the first is simplest.', 'Choosing a branching element.'),
      N(18, 'Skips points covered in this mask.', 'The branching point must be uncovered.', 'mask & (1 << i) is non-zero while point i is covered.', 'A count-trailing-ones built-in finds it in one step.', 'Finding the lowest clear bit.'),
      N(19, 'Moves i to the next point.', 'Point i was covered.', 'i grows by one, to the next point.', 'Precomputing the lowest clear bit per mask is another option.', 'Scanning bits from low to high.'),
      N(21, 'Assumes one line is enough: true if i is the last uncovered point.', 'A lone last point needs exactly one line through it.', 'Sets best to 1 for now.', 'Writing dp[mask] = 1 and continuing works too.', 'Handling the trivial case first.'),
      N(22, 'Checks whether other points are still uncovered.', 'Only then are there real choices.', 'Adds bit i and compares with full.', 'Testing the pair loop for "no partner found" is more roundabout.', 'Separating the trivial case.'),
      N(23, 'Starts best at n, an upper bound.', 'n lines always cover n points.', 'Sets best to n, the point count.', 'Infinity also works but prints badly.', 'Seeding a minimum with an upper bound.'),
      N(24, 'Tries each later point j as the partner of point i.', 'The best line through i passes through another uncovered point.', 'j runs from i + 1 to n - 1.', 'Starting at 0 only adds covered points.', 'Branching on a pair to define a line.'),
      N(25, 'Only pairs i with an uncovered j.', 'A line through a covered j is never better.', 'mask & (1 << j) is 0 when j is uncovered.', 'Allowing covered j gives the same answer with more work.', 'Pruning unhelpful choices.'),
      N(26, 'Uses line (i, j): one line plus the best for the bigger covered set.', 'dp of the bigger set is already final.', 'Reads dp[mask | line[i][j]] and keeps the minimum.', 'Recomputing the line mask here is the memoised version\'s cost.', 'The transition of a subset DP.'),
      N(30, 'Stores the answer for this covered set.', 'Smaller masks read it later.', 'Writes best into dp[mask].', 'Keeping only reachable masks in a Map saves memory but adds lookups.', 'Filling a DP table entry.'),
      N(32, 'Returns the answer for "nothing covered yet".', 'That is the original question.', 'Reads dp[0], the last entry filled.', 'Returning dp[full] would always give 0.', 'Reading the answer off a subset DP.'),
    ],
    complexity: { time: 'O(n³ + 2^n · n)', space: 'O(2^n + n²)', reason: 'The line masks take n³ work; then each of the 2^n covered sets tries at most n partners with one lookup each. The tables hold 2^n and n² entries.' },
  },
  teaching: {
    statement: 'You are given n different points on a plane, each with whole-number coordinates. A straight line can be drawn through any two points, or through a single point. Find the smallest number of straight lines such that every point lies on at least one of them.',
    inputFormat: 'points: a list of different points, each written "x y".',
    outputFormat: 'One whole number: the fewest straight lines that together pass through every point.',
    intuition: 'Some line must go through the first uncovered point, and (unless it is the last one left) the best such line also goes through another uncovered point. With at most 10 points, the set of covered points fits in a bitmask, so each set\'s answer can be worked out once.',
    bruteForce: 'Recursively pick the first uncovered point, try a line to each other uncovered point, mark everything on it as covered, and recurse: exponential, about (n - 1)·(n - 3)·… branches.',
    optimal: 'Precompute the mask of every pair\'s line, then fill dp over covered sets from the full set downwards: O(n³ + 2^n · n) time, O(2^n) memory.',
    edgeCases: ['One point: one line.', 'Two points: one line through both.', 'All points on one line: the answer is 1.', 'Coordinates can be negative; the cross-product test handles them exactly.'],
    mistakes: ['Comparing slopes as decimals, which breaks on vertical lines and rounding.', 'Forgetting that a single leftover point still needs its own line.', 'Counting a point covered twice as a problem — overlapping lines are fine.'],
    hints: ['Which point must every solution cover? Branch on the lines that can cover it.', 'With n ≤ 10, can the set of covered points be a number?'],
    interview: 'Clarify that lines are unbounded and points distinct. Give the branching on the first uncovered point, memoise on the covered bitmask, and precompute each pair\'s line mask with an integer cross product.',
  },
  examples: [
    { name: 'Two crossing lines', raw: { points: '0 0; 1 1; 2 2; 0 3; 1 2; 3 0' }, why: 'Three points lie on y = x and three on x + y = 3, so 2 lines suffice; many paths reach the same covered set.' },
    { name: 'A single point', raw: { points: '5 -4' }, why: 'Edge case: the smallest input still needs one line.' },
    { name: 'All on one line', raw: { points: '-2 -1; 0 0; 4 2; 2 1' }, why: 'Every point is on y = x / 2, so the first line covers everything: 1.' },
    { name: 'No three in a row', raw: { points: '0 0; 4 1; 1 5; 6 6; 3 -3' }, why: 'Every line covers at most two points, so five points need 3 lines, and the last one is a lone point.' },
  ],
  generate(rand) {
    const n = rand() < 0.06 ? MAX_N : randInt(rand, 1, rand() < 0.2 ? MAX_N - 1 : MAX_N - 2);
    const span = rand() < 0.6 ? 3 : MAX_C;
    const seen = new Set<string>();
    const pts: string[] = [];
    while (pts.length < n) {
      const x = randInt(rand, -span, span);
      const y = randInt(rand, -span, span);
      const key = `${S(x)} ${S(y)}`;
      if (!seen.has(key)) {
        seen.add(key);
        pts.push(key);
      }
    }
    return { points: pts.join('; ') };
  },
});
