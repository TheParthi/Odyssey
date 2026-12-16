import type { Parsed } from '../../../types.js';
import { N, S, doocs, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly m: number;
  readonly n: number;
}

const header = solveNote(
  'returns how many valid unlock patterns use at least m and at most n dots',
  'm and n',
  'A plain function with one recursive walker; every call stands on one dot of the pattern.',
  'Counting the size of a search space before choosing how secure a lock pattern is.',
);

/** The 3 × 3 pad: used dots done, the current dot lit, the dot being tried marked. */
function padPic(v: Readonly<Record<string, unknown>>) {
  const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : [];
  const cur = typeof v['cur'] === 'number' ? v['cur'] : 0;
  const next = typeof v['next'] === 'number' && v['next'] <= 9 ? v['next'] : 0;
  const pos = (d: number): readonly [number, number] => [Math.floor((d - 1) / 3), (d - 1) % 3];
  const cells = [0, 1, 2].map((r) => [1, 2, 3].map((c) => S(r * 3 + c)));
  const tones = [0, 1, 2].map((r) => [1, 2, 3].map((c) => {
    const d = r * 3 + c;
    if (d === cur) return 'on' as const;
    if (used[d] === true) return 'done' as const;
    return 'plain' as const;
  }));
  return gridViz(cells, { rowLabels: ['top', 'middle', 'bottom'], colLabels: ['left', 'centre', 'right'], tones, current: cur > 0 ? pos(cur) : null, deps: next > 0 ? [pos(next)] : [], depsLabel: 'the dot being tried next' });
}

export const androidUnlockPatterns = problem<In, number>({
  id: 'android-unlock-patterns',
  title: 'Android Unlock Patterns',
  source: restCredit(483, 'Android Unlock Patterns', [
    tufPage('android-unlock-patterns', 'Android Unlock Patterns'),
    doocs(351, 'Android Unlock Patterns'),
    leetcode('android-unlock-patterns', 351, 'Android Unlock Patterns'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0483'],
  fields: [
    { name: 'm', label: 'Fewest dots m', hint: 'A whole number from 1 to 3.' },
    { name: 'n', label: 'Most dots n', hint: 'A whole number from 1 to 3. If m is larger than n, no pattern qualifies.' },
  ],
  limits: 'm and n from 1 to 3. (The original allows up to 9 dots, which means close to 400,000 patterns; three dots already give 385 patterns and keep the walk traceable.)',
  parse(raw): Parsed<In> {
    const m = intValue(raw['m'], 'm', 1, 3);
    if (!m.ok) return m;
    const n = intValue(raw['n'], 'n', 1, 3);
    if (!n.ok) return n;
    return { ok: true, input: { m: m.input, n: n.input } };
  },
  oracle({ m, n }) {
    const at = (d: number): [number, number] => [Math.floor((d - 1) / 3), (d - 1) % 3];
    let total = 0;
    const grow = (seq: number[]): void => {
      if (seq.length >= m && seq.length <= n) total++;
      if (seq.length >= n) return;
      for (let d = 1; d <= 9; d++) {
        if (seq.includes(d)) continue;
        const last = seq[seq.length - 1];
        if (last !== undefined) {
          const [r1, c1] = at(last);
          const [r2, c2] = at(d);
          if ((r1 + r2) % 2 === 0 && (c1 + c2) % 2 === 0) {
            const middle = ((r1 + r2) / 2) * 3 + (c1 + c2) / 2 + 1;
            if (!seq.includes(middle)) continue;
          }
        }
        grow([...seq, d]);
      }
    };
    grow([]);
    return total;
  },
  format: (o) => S(o),
  pic: padPic,
  brute: {
    name: 'Walk from every dot, working out the crossed dot each time',
    idea: 'Start a pattern on each of the 9 dots. From the current dot, try every unused dot; the move is allowed unless the straight line passes over the centre of a dot that is still unused. Which dot is crossed is worked out from the row and column numbers on every move. Count every pattern whose length is between m and n.',
    watch: ['cur', 'len', 'next', 'count', 'used'],
    listing: `function solve({ m, n }) {
  const crossed = (a, b) => ((a - 1) % 3 + (b - 1) % 3) % 2 === 0 && (Math.floor((a - 1) / 3) + Math.floor((b - 1) / 3)) % 2 === 0 ? (a + b) / 2 : 0;
  const used = new Array(10).fill(false);
  let count = 0;
  function walk(cur, len) {
    if (len >= m) count++;
    if (len === n) return;
    used[cur] = true;
    for (let next = 1; next <= 9; next++) {
      if (!used[next] && (crossed(cur, next) === 0 || used[crossed(cur, next)])) walk(next, len + 1);
    }
    used[cur] = false;
  }
  for (let start = 1; start <= 9; start++) {
    walk(start, 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Defines crossed(a, b): the dot whose centre the line from a to b passes over, or 0 if none.', 'A move may only cross a dot that is already in the pattern.', 'The line from a to b hits a dot centre exactly when the two rows add to an even number and the two columns do too; that dot is the average (a + b) / 2.', 'A hand-written table of the 8 crossing pairs is what the optimal version uses instead.', 'Midpoint tests on a grid: knight-like moves never cross a dot centre.'),
      N(3, 'Creates used: which dots are already in the pattern (index 1 to 9).', 'Dots may not repeat, and crossing is allowed only over used dots.', 'An array of 10 falses; index 0 is unused so dot numbers are indexes.', 'A 9-bit mask works the same and is what the DP version would store.', 'Visited marks in a path search.'),
      N(4, 'Starts count at 0 patterns.', 'Every pattern of an allowed length adds one.', 'A plain counter shared by all calls.', 'Returning counts from each call (as the optimal does) avoids a shared variable.', 'Counting the nodes of a search tree.'),
      N(5, 'Declares walk(cur, len): the pattern so far ends on dot cur and has len dots.', 'Each call extends the pattern by one more dot in every allowed way.', 'used holds the dots already taken; cur is the last one.', 'Storing the whole pattern as a list is clearer but not needed to count.', 'Depth-first search over paths.'),
      N(6, 'Counts this pattern if it is long enough.', 'Every prefix of length m to n is itself a pattern to count.', 'count goes up when len is at least m (len never exceeds n).', 'Counting only at full length n would miss the shorter patterns.', 'Counting every node in a range of depths.'),
      N(7, 'Stops extending once the pattern has n dots.', 'Longer patterns are not wanted.', 'A bare return when len equals n.', 'Checking before the call instead saves the call but needs the test in two places.', 'A depth limit in a search.'),
      N(8, 'Marks cur as used.', 'Later moves may not land on it, and may now cross it.', 'Sets used[cur] to true.', 'Marking in the caller before the call works the same.', 'The "choose" step of backtracking.'),
      N(9, 'Tries every dot as the next one.', 'Any of the 9 dots might be a legal next move.', 'next runs from 1 to 9.', 'Listing only the neighbours would miss the long moves over used dots.', 'The branching loop of a path search.'),
      N(10, 'Moves to next if it is unused and the line to it crosses no unused dot.', 'Those are exactly the two rules of a valid move.', 'Checks used[next], then crossed(cur, next): either no dot is crossed, or the crossed dot is already used. If so, walks on.', 'Testing whole patterns after building them would visit every ordering of dots, legal or not.', 'Checking each move as it is made, so illegal paths are never extended.'),
      N(12, 'Frees cur again.', 'The caller will try other dots, and cur must look unused to them.', 'Sets used[cur] back to false.', 'Forgetting this would make cur look used in unrelated patterns.', 'The "unchoose" step of backtracking.'),
      N(14, 'Tries each of the 9 dots as the first dot.', 'A pattern may start anywhere.', 'start runs from 1 to 9.', 'The optimal version walks only 3 starts and uses symmetry for the rest.', 'Running a search from every source.'),
      N(15, 'Counts all patterns that start on this dot.', 'Each start gives a separate set of patterns.', 'Calls walk with a pattern of length 1.', 'Nothing is returned; walk adds to count directly.', 'The first call of each search.'),
      N(17, 'Returns the number of valid patterns found.', 'Every start and every legal extension has been explored.', 'count holds the total.', 'Returning per-length counts would answer more questions at once.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(9!)', space: 'O(9)', reason: 'Each valid pattern is one call, and there are at most 9 + 9·8 + … + 9! of them; each call loops over 9 dots, a constant. used and the recursion hold at most 9 entries.' },
  },
  optimal: {
    name: 'Crossing table plus symmetry: walk from three dots only',
    idea: 'Write down once which dot each long move crosses (8 pairs, both directions). Then note that the pad looks the same after turning or mirroring it: all four corners start the same number of patterns, and so do all four edge dots. So walk only from dot 1 (a corner), dot 2 (an edge) and dot 5 (the centre), and add 4 × corner + 4 × edge + centre.',
    watch: ['a', 'b', 'c', 'cur', 'len', 'next', 'total', 'used', 'corner', 'edge', 'center'],
    listing: `function solve({ m, n }) {
  const skip = Array.from({ length: 10 }, () => new Array(10).fill(0));
  const pairs = [[1, 3, 2], [4, 6, 5], [7, 9, 8], [1, 7, 4], [2, 8, 5], [3, 9, 6], [1, 9, 5], [3, 7, 5]];
  for (const [a, b, c] of pairs) {
    skip[a][b] = c;
    skip[b][a] = c;
  }
  const used = new Array(10).fill(false);
  let corner = 0, edge = 0, center = 0;
  function walk(cur, len) {
    let total = len >= m ? 1 : 0;
    if (len === n) {
      return total;
    }
    used[cur] = true;
    for (let next = 1; next <= 9; next++) {
      if (!used[next] && (skip[cur][next] === 0 || used[skip[cur][next]])) {
        total += walk(next, len + 1);
      }
    }
    used[cur] = false;
    return total;
  }
  corner = walk(1, 1);
  edge = walk(2, 1);
  center = walk(5, 1);
  return 4 * corner + 4 * edge + center;
}`,
    notes: [
      header,
      N(2, 'Creates skip, a 10 × 10 table: skip[a][b] is the dot crossed going from a to b, or 0.', 'Looking a crossing up is one step; working it out each time repeats arithmetic.', 'Array.from builds 10 separate rows of zeros (index 0 is unused).', 'new Array(10).fill(new Array(10)) would share one row between all ten, a classic bug.', 'Precomputing a small lookup table for a fixed geometry.'),
      N(3, 'Lists the 8 moves that cross a dot: rows, columns and diagonals of length 3.', 'Only moves between the two ends of a line of three cross anything.', 'Each entry is [from, to, crossed dot].', 'Working them out with the midpoint rule (as the brute force does) gives the same 8.', 'Writing small fixed facts out as data.'),
      N(4, 'Goes through the 8 crossing moves.', 'Each must be written into the table.', 'Destructures each entry into a, b and the crossed dot c.', 'Eight separate assignment lines would be longer and easier to mistype.', 'Filling a table from a list of facts.'),
      N(5, 'Records that going from a to b crosses c.', 'walk reads skip[cur][next] for every move.', 'Writes one cell, skip[a][b].', 'A Map keyed by "a-b" strings also works but is slower.', 'Filling a lookup table from data.'),
      N(6, 'Records the same crossing in the reverse direction.', 'A line crosses the same dot whichever end it starts from.', 'The mirrored table cell.', 'Listing 16 directed pairs instead would double the data.', 'Filling a symmetric relation.'),
      N(8, 'Creates used: which dots are already in the pattern.', 'Dots may not repeat, and a crossing is allowed only over used dots.', 'Ten falses; index 0 is never used.', 'A 9-bit mask works the same and is what a DP memo would key on.', 'Visited marks in a path search.'),
      N(9, 'Declares corner, edge and center, the counts from the three representative dots.', 'Declaring them before the walks keeps them readable on every step of the trace.', 'Three numbers that start at 0 and are filled by the three walks below.', 'Declaring each with const at its walk would leave it unreadable until then.', 'Declaring results ahead of the work that fills them.'),
      N(10, 'Declares walk(cur, len): how many wanted patterns extend the current one, itself included.', 'Returning a count lets the three starting walks be weighted by 4, 4 and 1.', 'cur is the last dot, len the number of dots so far; used holds the rest.', 'A shared counter (as in the brute force) cannot be split by start dot as easily.', 'Counting paths with a recursive function that returns a number.'),
      N(11, 'Starts total at 1 if this pattern itself is long enough, else 0.', 'Every pattern of length m to n counts once.', 'A conditional expression on len.', 'Adding the 1 at the end works the same.', 'Counting a node and its subtree together.'),
      N(12, 'Checks whether the pattern already has n dots.', 'Patterns may not be longer than n.', 'Compares len with n.', 'Testing before each recursive call works too but repeats the test per child.', 'A depth limit in a search.'),
      N(13, 'Returns the count for a pattern that cannot grow.', 'At n dots only the pattern itself can count.', 'total is 1 here if m ≤ n, else 0.', 'Falling through would explore longer patterns for nothing.', 'The base case of a bounded search.'),
      N(15, 'Marks cur as used.', 'Later moves may not land on it, and may now pass over it.', 'Sets used[cur] to true.', 'Marking in the caller works the same.', 'The "choose" step of backtracking.'),
      N(16, 'Tries every dot as the next one.', 'Any of the 9 dots might be a legal move.', 'next runs from 1 to 9.', 'Only unused dots can succeed; the test below filters them.', 'The branching loop of a path search.'),
      N(17, 'Checks that next is unused and that any dot crossed on the way is used.', 'Those are the two rules of a legal move.', 'used[next] must be false; skip[cur][next] must be 0 or a used dot.', 'The brute force computes the crossed dot instead of looking it up.', 'Validating a move before extending a path.'),
      N(18, 'Adds every pattern that continues through next.', 'Each legal next dot leads to its own set of longer patterns.', 'A recursive call one dot longer; its count is added to total.', 'An explicit stack would need the used marks restored by hand.', 'Summing the counts of child subtrees.'),
      N(21, 'Frees cur again.', 'The caller will try other dots, which must see cur as unused.', 'Sets used[cur] back to false.', 'Forgetting it makes cur look used in unrelated patterns.', 'The "unchoose" step of backtracking.'),
      N(22, 'Returns the patterns counted from here.', 'The caller adds it to its own total.', 'total includes this pattern (if long enough) and every extension.', 'Memoising on (cur, used) would reuse these counts; not needed at this size.', 'Returning a subtree count.'),
      N(24, 'Counts the patterns that start on corner dot 1.', 'Turning the pad maps dot 1 to 3, 9 and 7, so all corners give this same count.', 'One walk from dot 1.', 'Walking from all four corners would repeat the same work four times.', 'Using symmetry to cut a search.'),
      N(25, 'Counts the patterns that start on edge dot 2.', 'Dots 2, 6, 8 and 4 are turned copies of each other.', 'One walk from dot 2.', 'Walking from all four edge dots would repeat the work.', 'Using symmetry to cut a search.'),
      N(26, 'Counts the patterns that start on the centre dot 5.', 'The centre has no copies; it is counted once.', 'One walk from dot 5.', 'There is nothing to share here.', 'The fixed point of a symmetry.'),
      N(27, 'Returns 4 × corner + 4 × edge + centre.', 'Each corner and each edge dot starts the same number of patterns as its representative.', 'Weights the three counts by how many dots they stand for.', 'Adding nine separate walks gives the same total with three times the work.', 'Combining results across symmetric classes.'),
    ],
    complexity: { time: 'O(9!)', space: 'O(9)', reason: 'Still one call per valid pattern, but only from 3 of the 9 starting dots, about a third of the brute force\'s work, with each crossing looked up in O(1). used and the recursion hold at most 9 entries; the table is fixed size.' },
  },
  teaching: {
    statement: 'A phone lock screen shows 9 dots in a 3 × 3 square, numbered 1 to 9 row by row. A pattern is a sequence of different dots joined by straight lines. A line may pass over the centre of another dot only if that dot is already in the pattern; otherwise the move is not allowed. Two patterns differ if they use different dots or the same dots in a different order. Count the valid patterns that use at least m and at most n dots.',
    inputFormat: 'm and n: whole numbers, the fewest and the most dots a pattern may use.',
    outputFormat: 'One number: how many different valid patterns have between m and n dots.',
    intuition: 'This is counting paths in a small graph with one twist: a long move (along a row, column or main diagonal of three) is allowed only once its middle dot is used. Backtracking counts the paths; a tiny table answers "which dot does this move cross?", and the square\'s symmetry means only one corner, one edge dot and the centre need walking.',
    bruteForce: 'Backtrack from all 9 dots, working out the crossed dot arithmetically on each move, and count every pattern whose length is in range.',
    optimal: 'Same backtracking with a precomputed crossing table, started from dots 1, 2 and 5 only; answer = 4·corner + 4·edge + centre. A bitmask DP over (used set, last dot) is the other standard route.',
    edgeCases: ['m = n = 1: every single dot is a pattern, so 9.', 'm larger than n: no length qualifies, so 0.', 'Moving between two dots that are a knight\'s move apart (like 1 to 8) crosses no dot centre, so it is always allowed.', 'A move over a used dot is allowed: 2, then 1, then 3 is valid.'],
    mistakes: ['Forbidding the move 1 → 8 or 1 → 6 because it "passes near" a dot; only exact centres count.', 'Forgetting that crossing a dot already used is allowed.', 'Building the table with one shared row (fill with the same array) so every row changes together.', 'Counting only patterns of exactly n dots instead of every length from m to n.'],
    hints: ['Which pairs of dots have another dot exactly halfway between them?', 'Do the four corners behave differently from each other?', 'Can you count shorter patterns on the way to longer ones instead of starting over for each length?'],
    interview: 'Clarify the crossing rule with an example (1 → 3 needs 2 used). Code the backtracking with a skip table, then mention the 4·corner + 4·edge + centre symmetry; for all 9 lengths the counts are small enough to precompute. A DP over bitmasks is the follow-up.',
  },
  examples: [
    { name: 'Up to three dots', raw: { m: '1', n: '3' }, why: '9 one-dot + 56 two-dot + 320 three-dot patterns = 385. Shows blocked long moves and long moves over a used dot.' },
    { name: 'Exactly two dots', raw: { m: '2', n: '2' }, why: 'Of the 72 ordered pairs, the 16 long moves (8 lines, both ways) cross an unused dot: 56 remain.' },
    { name: 'Single dots only', raw: { m: '1', n: '1' }, why: 'The smallest case: each of the 9 dots alone, so 9.' },
    { name: 'm larger than n', raw: { m: '3', n: '2' }, why: 'No length is both at least 3 and at most 2, so the answer is 0.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.35 ? 1 : r < 0.8 ? 2 : 3;
    const m = rand() < 0.15 ? randInt(rand, 1, 3) : randInt(rand, 1, n);
    return { m: S(m), n: S(n) };
  },
});
