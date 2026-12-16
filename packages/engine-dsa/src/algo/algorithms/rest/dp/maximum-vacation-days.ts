import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly flights: number[][];
  readonly days: number[][];
}

const MAX_N = 4;
const MAX_K = 4;

const header = solveNote(
  'returns the most vacation days you can collect over k weeks, starting in city 0 and flying only on Monday mornings',
  'flights (who can fly where) and days (vacation days per city per week)',
  'A plain function fits: both tables are only read and one number comes back.',
  'Planning over time steps where each step you pick a place, limited by which moves are allowed.',
);

function dayGrid(raw: string | undefined, n: number): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('days', 'Enter one row of vacation days per city.');
  if (lines.length !== n) return err('days', `${S(lines.length)} rows given; flights has ${S(n)} cities, so days needs ${S(n)} rows.`);
  const rows: number[][] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const bad = parts.find((p) => !/^\d+$/.test(p) || Number(p) > 7);
    if (bad !== undefined) return err('days', `Row ${S(i + 1)}: "${bad}" is not a whole number from 0 to 7.`);
    if (parts.length > MAX_K) return err('days', `Row ${S(i + 1)} has ${S(parts.length)} weeks; the limit is ${S(MAX_K)}.`);
    if (rows.length > 0 && parts.length !== rows[0]?.length) return err('days', `Row ${S(i + 1)} has ${S(parts.length)} weeks; row 1 has ${S(rows[0]?.length ?? 0)}. Every city needs the same number of weeks.`);
    rows.push(parts.map(Number));
  }
  return { ok: true, input: rows };
}

function draw(v: Vars, input: In): Viz {
  const { days } = input;
  const n = days.length;
  const k = days[0]?.length ?? 0;
  const week = typeof v['week'] === 'number' && v['week'] >= 0 && v['week'] < k ? v['week'] : null;
  const city = typeof v['city'] === 'number' && v['city'] < n ? v['city'] : null;
  const next = typeof v['next'] === 'number' && v['next'] < n ? v['next'] : null;
  const table = Array.isArray(v['cur']) ? (v['cur'] as unknown[]) : null;
  const ahead = Array.isArray(v['dp']) ? (v['dp'] as unknown[]) : null;
  const cells = days.map((row, i) => {
    const out = row.map((x) => S(x));
    if (ahead !== null) out.push(S(ahead[i] ?? ''));
    if (table !== null) out.push(S(table[i] ?? ''));
    return out;
  });
  const colLabels = days[0]?.map((_, j) => `week ${S(j)}`) ?? [];
  if (ahead !== null) colLabels.push('dp (after)');
  if (table !== null) colLabels.push('cur');
  const tones = cells.map((row, i) =>
    row.map((_, j) => (week !== null && j === week && (i === next || i === city) ? ('on' as const) : j < k && week !== null && j < week ? ('muted' as const) : ('plain' as const))),
  );
  const current: [number, number] | null = week !== null && next !== null ? [next, week] : week !== null && city !== null ? [city, week] : null;
  return gridViz(cells, {
    rowLabels: days.map((_, i) => `city ${S(i)}`),
    colLabels,
    tones,
    current,
    deps: week !== null && city !== null ? [[city, week]] : [],
    depsLabel: 'lit: the city you are in and the city tried for this week',
  });
}

export const maximumVacationDays = problem<In, number>({
  id: 'maximum-vacation-days',
  title: 'Maximum Vacation Days',
  source: restCredit(269, 'Maximum Vacation Days', [
    tufPage('maximum-vacation-days', 'Maximum Vacation Days'),
    doocs(568, 'Maximum Vacation Days'),
    leetcode('maximum-vacation-days', 568, 'Maximum Vacation Days'),
  ]),
  family: 'dp',
  catalogueIds: ['t0269'],
  fields: [
    { name: 'flights', label: 'Flights', hint: `One row per city, 0s and 1s: row i, column j is 1 when you can fly from city i to city j. A square table, 1 to ${S(MAX_N)} cities, 0 on the diagonal.`, multiline: true },
    { name: 'days', label: 'Vacation days', hint: `One row per city, one number per week (0 to 7), 1 to ${S(MAX_K)} weeks. Separate numbers with spaces.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} cities and 1–${S(MAX_K)} weeks, days from 0 to 7. (The original allows 100 cities and 100 weeks; this size keeps the plain search, which tries every route, within the step budget.)`,
  parse(raw): Parsed<In> {
    const f = bitGrid(raw['flights'], 'flights', MAX_N, MAX_N);
    if (!f.ok) return f;
    const n = f.input.length;
    if (f.input.some((row) => row.length !== n)) return err('flights', `flights must be square: ${S(n)} rows, so every row needs ${S(n)} columns.`);
    if (f.input.some((row, i) => row[i] !== 0)) return err('flights', 'The diagonal must be 0: staying put is always allowed and is not a flight.');
    const d = dayGrid(raw['days'], n);
    if (!d.ok) return d;
    return { ok: true, input: { flights: f.input, days: d.input } };
  },
  oracle({ flights, days }) {
    const n = flights.length;
    let reach = flights.map((_, c) => (c === 0 ? 0 : -Infinity));
    for (let w = 0; w < (days[0]?.length ?? 0); w++) {
      reach = reach.map((_, d) => {
        let top = -Infinity;
        for (let c = 0; c < n; c++) if (c === d || flights[c]?.[d] === 1) top = Math.max(top, (reach[c] ?? -Infinity) + (days[d]?.[w] ?? 0));
        return top;
      });
    }
    return Math.max(...reach);
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every route',
    idea: 'From city 0 at the start of week 0, try every city you may be in for this week (stay, or fly where a flight exists), add that city\'s days, and recurse into the next week. Each week multiplies the routes by up to n.',
    watch: ['city', 'week', 'next', 'best'],
    listing: `function solve({ flights, days }) {
  const n = flights.length;
  const k = days[0].length;
  function go(city, week) {
    if (week === k) {
      return 0;
    }
    let best = 0;
    for (let next = 0; next < n; next++) {
      if (next === city || flights[city][next] === 1) {
        best = Math.max(best, days[next][week] + go(next, week + 1));
      }
    }
    return best;
  }
  return go(0, 0);
}`,
    notes: [
      header,
      N(2, 'Reads the number of cities, n.', 'The loop over possible next cities runs over all n of them.', 'flights is n by n, so its row count is n.', 'days.length would give the same number.', 'Naming a size once before the search uses it.'),
      N(3, 'Reads the number of weeks, k.', 'The search stops once all k weeks are planned.', 'Every row of days has one entry per week, so row 0 gives k.', 'Passing k in as a field would be the same value.', 'Naming the depth of a recursive plan.'),
      N(4, 'Declares go(city, week): the most days you can still collect from week onward, waking up in city on that Monday.', 'Only the current city and week matter for the rest of the plan, so they are the arguments.', 'It returns a number; the routes are not stored, only their best total.', 'Passing the total collected so far instead would work but makes the result harder to reuse.', 'The usual top-down shape of a choice-per-step search.'),
      N(5, 'Checks whether every week has been planned.', 'After the last week there is nothing left to collect.', 'week reaching k means weeks 0 to k - 1 are done.', 'Stopping at k - 1 would need the last week handled separately.', 'The base case of any step-by-step recursion.'),
      N(6, 'Returns 0 more days.', 'No weeks remain, so nothing can be added.', 'Zero is neutral for the sums the callers build.', 'Returning -Infinity would mark every finished route as impossible.', 'The neutral value at the end of a plan.'),
      N(8, 'Starts best at 0 for this city and week.', 'Staying is always allowed and days are never negative, so 0 is a safe floor.', 'Any real option has a total of at least 0 and replaces it or ties.', '-Infinity also works but 0 is enough here.', 'A running maximum with a safe starting value.'),
      N(9, 'Tries every city as this week\'s city, next.', 'On Monday morning you may stay or take one flight, so every city is a candidate.', 'next runs from 0 to n - 1; the test below filters out the ones you cannot reach.', 'Building an adjacency list first would skip impossible cities faster.', 'Enumerating the choices at one step of a search.'),
      N(10, 'Checks that next is reachable this Monday: it is the same city, or a flight exists.', 'Staying is free but is not in the flights table, which has 0 on its diagonal.', 'next === city covers staying; flights[city][next] === 1 covers flying.', 'Setting the diagonal to 1 first would let one test cover both.', 'Filtering moves by an allowed-moves table.'),
      N(11, 'Adds next\'s days for this week to the best of the remaining weeks from next, and keeps the larger total.', 'Spending week in next earns days[next][week]; the recursion plans the rest.', 'go(next, week + 1) explores every route from there; Math.max keeps the best.', 'Collecting all totals in a list and taking the max costs memory for nothing.', 'Choice + recursion + max: the brute-force core of most DP problems.'),
      N(14, 'Returns the best total for this city and week.', 'The caller adds its own week on top of it.', 'best holds the largest total over all reachable next cities.', 'Returning the route as well would need a list passed along.', 'Finishing a call of a top-down search.'),
      N(16, 'Starts the plan in city 0 at week 0 and returns its best total.', 'The trip always begins in city 0 on the first Monday.', 'go(0, 0) explores every route from that start.', 'Starting from every city would answer a different question.', 'Calling the recursion on the starting state.'),
    ],
    complexity: { time: 'O(n^k)', space: 'O(k)', reason: 'Each of the k weeks branches into up to n cities, so up to n^k routes are walked; the call stack is k deep.' },
  },
  better: {
    name: 'Remember each (city, week) answer',
    idea: 'The best total from a given city at a given week does not depend on how you got there, so the same question is asked many times. Store each answer in a table and reuse it: only n × k different questions exist.',
    watch: ['city', 'week', 'next', 'best'],
    listing: `function solve({ flights, days }) {
  const n = flights.length;
  const k = days[0].length;
  const memo = days.map((row) => row.map(() => -1));
  function go(city, week) {
    if (week === k) {
      return 0;
    }
    if (memo[city][week] !== -1) {
      return memo[city][week];
    }
    let best = 0;
    for (let next = 0; next < n; next++) {
      if (next === city || flights[city][next] === 1) {
        best = Math.max(best, days[next][week] + go(next, week + 1));
      }
    }
    memo[city][week] = best;
    return best;
  }
  return go(0, 0);
}`,
    notes: [
      header,
      N(2, 'Reads the number of cities, n.', 'The loop over candidate cities runs over all n of them.', 'flights is n by n, so its row count is n.', 'days.length gives the same number.', 'Naming a size once before the search uses it.'),
      N(3, 'Reads the number of weeks, k.', 'The recursion stops once all k weeks are planned.', 'Row 0 of days has one entry per week.', 'Any row of days would give the same length.', 'Naming the depth of a recursive plan.'),
      N(4, 'Makes the memo table: one slot per city and week, all -1.', 'Each (city, week) question has one answer worth storing once.', 'It copies the shape of days; -1 means "not solved yet" because real answers are never negative.', 'A Map keyed by "city,week" works too, with more overhead.', 'Top-down dynamic programming: memoising a recursion.'),
      N(5, 'Declares go(city, week): the most days collectable from week onward, starting that Monday in city.', 'The answer depends only on these two values, which is what makes it storable.', 'Same recursion as the plain search, with a table lookup added.', 'Passing the running total in would make the state unstorable.', 'A recursion whose arguments are its whole state.'),
      N(6, 'Checks whether every week has been planned.', 'After the last week there is nothing left to collect.', 'week equal to k ends the plan.', 'Storing this case in the memo too would need a k + 1-th column.', 'The base case of the recursion.'),
      N(7, 'Returns 0 more days.', 'No weeks remain, so nothing can be added.', 'Zero is neutral for the callers\' sums.', 'Returning -Infinity would mark finished routes impossible.', 'The neutral value at the end of a plan.'),
      N(9, 'Checks whether this (city, week) was already solved.', 'A solved question never needs its routes explored again.', 'Any value other than -1 is a stored answer.', 'Testing for undefined in a Map does the same job.', 'The lookup at the top of every memoised call.'),
      N(10, 'Returns the stored answer straight away.', 'This is where the repeated work is saved.', 'memo[city][week] already holds the best total from here.', 'Recomputing would give the same number, slowly.', 'A memo hit, the payoff of caching.'),
      N(12, 'Starts best at 0 for this city and week.', 'Staying is always possible and days are never negative, so 0 is a safe floor.', 'Every real option has a total of at least 0.', '-Infinity also works but is not needed here.', 'A running maximum with a safe starting value.'),
      N(13, 'Tries every city as this week\'s city, next.', 'On Monday you may stay or take one flight, so every city is a candidate.', 'next runs over 0 to n - 1; the test below filters them.', 'An adjacency list would skip unreachable cities faster.', 'Enumerating the choices at one step.'),
      N(14, 'Checks that next is reachable: the same city, or a flight exists.', 'Staying is allowed but is not in the flights table.', 'next === city covers staying; flights[city][next] === 1 covers flying.', 'Setting the diagonal to 1 first would merge the two tests.', 'Filtering moves by an allowed-moves table.'),
      N(15, 'Adds next\'s days for this week to the best of the rest from next, and keeps the larger total.', 'Spending the week in next earns days[next][week]; the call plans the rest (often from the memo).', 'Math.max keeps the best option seen so far.', 'Keeping all totals in a list and taking the max costs memory.', 'Choice + recursion + max, now cached.'),
      N(18, 'Stores the answer for this (city, week).', 'Every later caller asking the same question gets it at once.', 'Written before returning, so the slot is filled exactly once.', 'Forgetting this line turns the code back into the plain search.', 'The store step of memoisation.'),
      N(19, 'Returns the best total for this city and week.', 'The caller adds its own week on top.', 'best holds the largest total over the reachable cities.', 'Returning memo[city][week] is the same value.', 'Finishing a memoised call.'),
      N(21, 'Starts in city 0 at week 0 and returns its best total.', 'The trip always begins in city 0 on the first Monday.', 'go(0, 0) fills the memo as it goes.', 'Starting elsewhere answers a different question.', 'Calling the recursion on the starting state.'),
    ],
    complexity: { time: 'O(n² · k)', space: 'O(n · k)', reason: 'There are n × k states and each tries n next cities once; the memo holds n × k numbers and the stack is k deep.' },
  },
  optimal: {
    name: 'Fill weeks from last to first, keeping one row',
    idea: 'Work backwards. dp[c] is the most days collectable from the following week onward when you are in c. For each week, cur[c] is the best over reachable cities d of days[d][week] + dp[d]. After week 0, dp[0] is the answer. Only one row of n numbers is kept.',
    watch: ['week', 'city', 'next', 'cur', 'dp'],
    listing: `function solve({ flights, days }) {
  const n = flights.length;
  const k = days[0].length;
  let dp = new Array(n).fill(0);
  let cur = [];
  let week = 0;
  let city = 0;
  let next = 0;
  for (week = k - 1; week >= 0; week--) {
    cur = new Array(n).fill(0);
    for (city = 0; city < n; city++) {
      for (next = 0; next < n; next++) {
        if (next === city || flights[city][next] === 1) {
          cur[city] = Math.max(cur[city], days[next][week] + dp[next]);
        }
      }
    }
    dp = cur;
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Reads the number of cities, n.', 'Each row of the table has one slot per city.', 'flights is n by n, so its row count is n.', 'days.length gives the same number.', 'Naming a size once before the loops use it.'),
      N(3, 'Reads the number of weeks, k.', 'The outer loop walks the weeks from k - 1 down to 0.', 'Row 0 of days has one entry per week.', 'Any row of days gives the same length.', 'Naming the number of steps of a bottom-up table.'),
      N(4, 'Starts dp as all zeros: after the last week nothing more can be collected.', 'dp always describes "the weeks after the one being filled"; past the end that is zero days.', 'new Array(n).fill(0) gives one 0 per city.', 'A full n × (k + 1) table would keep every week, using more memory.', 'The base row of a bottom-up DP.'),
      N(5, 'Declares cur, the row being built for the current week.', 'It is declared once here so the watch panel can show it.', 'An empty array until the first week starts.', 'Declaring it inside the loop works but is invisible between weeks.', 'Two-row (rolling) DP: one finished row, one being built.'),
      N(6, 'Declares the week counter before the loop.', 'Declaring loop counters up front keeps each step cheap for the tracer.', 'It is set properly by the for loop below.', 'let week inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(7, 'Declares the city counter, the city you are in on Monday.', 'Same reason: one declaration, reused every week.', 'The middle loop sets it from 0 up.', 'let city inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(8, 'Declares next, the city tried for this week.', 'Same reason: one declaration, reused every pass.', 'The inner loop sets it from 0 up.', 'let next inside the for header is the usual style.', 'Preparing loop variables for a watched listing.'),
      N(9, 'Walks the weeks from the last one back to week 0.', 'A week\'s best depends on the weeks after it, so later weeks must be ready first.', 'week starts at k - 1 and drops by one each pass.', 'Going forward instead needs "best so far" per city with -Infinity for unreachable ones.', 'Bottom-up order: fill a table in the order its answers depend on each other.'),
      N(10, 'Starts a fresh row cur of zeros for this week.', 'dp still holds the following week, so the new answers need their own row.', 'Zero is a safe floor: staying is always allowed and days are never negative.', 'Writing into dp directly would mix this week with the next.', 'The rolling second row of a two-row DP.'),
      N(11, 'Picks the city you wake up in this Monday, city.', 'Each city needs its own best total for this week onward.', 'city runs from 0 to n - 1.', 'Only reachable cities matter, but computing all is simpler and still correct.', 'Filling one table row cell by cell.'),
      N(12, 'Tries every city next where you could spend this week.', 'You may stay or take one flight, so every city is a candidate.', 'next runs from 0 to n - 1; the test below filters it.', 'An adjacency list would skip unreachable cities.', 'Enumerating the choices for one cell.'),
      N(13, 'Checks that next is reachable from city: the same city, or a flight exists.', 'Staying is allowed but the flights table has 0 on its diagonal.', 'next === city covers staying; flights[city][next] === 1 covers flying.', 'Setting the diagonal to 1 first would merge the two tests.', 'Filtering moves by an allowed-moves table.'),
      N(14, 'Keeps the larger of cur[city] and days in next this week plus the best from next afterwards.', 'That is the recurrence: earn this week\'s days, then the best plan from next onward.', 'dp[next] is the already-finished answer for the following weeks.', 'The memo version gets dp[next] by a recursive call; here it is a plain read.', 'The transition of a bottom-up DP.'),
      N(18, 'Makes the finished row the new dp.', 'The week before will read this row as "the weeks after".', 'A plain reassignment; the old row is no longer needed.', 'Copying values into dp works too, at extra cost.', 'Rolling the rows of a two-row DP.'),
      N(20, 'Returns dp[0], the best total starting in city 0 at week 0.', 'After the loop, dp describes week 0 onward, and the trip starts in city 0.', 'A single read from the last row.', 'Returning the max of dp would wrongly let the trip start anywhere.', 'Reading the answer from the final DP row.'),
    ],
    complexity: { time: 'O(n² · k)', space: 'O(n)', reason: 'For each of the k weeks, each of the n cities tries n next cities; only two rows of n numbers are kept.' },
  },
  teaching: {
    statement: 'You may spend k weeks travelling between n cities, starting in city 0. On each Monday morning you can stay where you are or take one flight that exists in the flights table (flights[i][j] = 1 means city i flies to city j). Wherever you are for week j, you can take days[i][j] vacation days in city i. Find the largest total of vacation days over the k weeks.',
    inputFormat: 'flights: an n × n table of 0s and 1s with 0 on the diagonal. days: an n × k table of whole numbers from 0 to 7, one row per city and one column per week.',
    outputFormat: 'One whole number: the most vacation days you can collect in total.',
    intuition: 'What you can still earn from week w depends only on where you are that Monday, not on how you got there. So "best from city c at week w" is a small table of n × k answers, each built from the answers for week w + 1.',
    bruteForce: 'Recursively try every reachable city each week and add up the days: up to n^k routes, O(n^k) time and O(k) stack.',
    optimal: 'Fill the table backwards one week at a time: cur[c] = max over reachable d of days[d][w] + dp[d]. O(n² · k) time, O(n) memory with two rolling rows.',
    edgeCases: ['No flights at all → you stay in city 0 every week and collect its days.', 'A single city and a single week → the answer is that one entry.', 'Some cities are never reachable from city 0 → they must not count, even if their days are large.', 'All days 0 → the answer is 0.'],
    mistakes: ['Forgetting that staying is allowed (the flights diagonal is 0).', 'Returning the max of the final row, which lets the trip start in any city instead of city 0.', 'Reading flights[next][city] instead of flights[city][next]: flights are one-way.'],
    hints: ['Does the best total from a given city and week depend on the route that brought you there?', 'If you already knew the best totals for week w + 1 in every city, how would you get week w?'],
    interview: 'State the state (city, week) and the transition clearly, mention the n^k plain search, then the memo and the backwards table. Point out the rolling row to bring memory down to O(n), and that the answer is dp[0], not the max.',
  },
  examples: [
    { name: 'A one-way ring of three cities', raw: { flights: '0 1 0\n0 0 1\n1 0 0', days: '1 2 6\n4 0 3\n2 5 1' }, why: 'Flights only go 0 → 1 → 2 → 0, so the best plan has to weigh staying against moving on to a better week elsewhere.' },
    { name: 'No flights at all', raw: { flights: '0 0\n0 0', days: '3 1\n7 7' }, why: 'City 1 has more days, but you can never get there: the answer is city 0\'s 3 + 1 = 4.' },
    { name: 'One city, one week', raw: { flights: '0', days: '5' }, why: 'The smallest input: the only plan is to stay, worth 5.' },
    { name: 'Two cities, both ways, three weeks', raw: { flights: '0 1\n1 0', days: '0 6 1\n2 0 5' }, why: 'Switching every week pays best (2 + 6 + 5); the same (city, week) question is reached by several routes, so the memo is reused.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, MAX_K);
    const p = rand();
    const flights = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i !== j && rand() < p ? 1 : 0)).join(' ')).join('\n');
    const days = Array.from({ length: n }, () => Array.from({ length: k }, () => randInt(rand, 0, 7)).join(' ')).join('\n');
    return { flights, days };
  },
});
