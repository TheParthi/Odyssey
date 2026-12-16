import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly lane1: number[];
  readonly lane2: number[];
}

const MAX_MILES = 6;

const header = solveNote(
  'returns the most coins a rider can end up with over one stretch of a two-lane road, switching lanes at most twice',
  'lane1 and lane2, the coins (or tolls) of each mile on each lane',
  'A plain function is enough: the two lanes are only read and one number comes back.',
  'Choosing one stretch of a route plus a few mode changes, such as switching lanes, trains or tariffs.',
);

function draw(v: Vars, input: In): Viz {
  const cells = [input.lane1.map(S), input.lane2.map(S)];
  const i = typeof v['i'] === 'number' ? v['i'] : typeof v['s'] === 'number' ? v['s'] : -1;
  const lane = typeof v['lane'] === 'number' ? v['lane'] : -1;
  const n = input.lane1.length;
  const tones = cells.map((row, r) => row.map((_, c) => (c === i && (lane === -1 || lane === r) ? ('on' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels: ['lane 1', 'lane 2'],
    colLabels: input.lane1.map((_, k) => `mile ${S(k)}`),
    current: i >= 0 && i < n && lane >= 0 ? [lane, i] : null,
    depsLabel: 'the mile (and lane) being looked at',
  });
}

export const maximumCoinCollection = problem<In, number>({
  id: 'maximum-coin-collection',
  title: 'Maximum Coin Collection',
  source: restCredit(502, 'Maximum Coin Collection', [
    tufPage('maximum-coin-collection', 'Maximum Coin Collection'),
    doocs(3466, 'Maximum Coin Collection'),
    leetcode('maximum-coin-collection', 3466, 'Maximum Coin Collection'),
  ]),
  family: 'dp',
  catalogueIds: ['t0502'],
  fields: [
    { name: 'lane1', label: 'Lane 1 coins per mile', hint: `Whole numbers from -50 to 50, separated by commas; a negative number is a toll. 1 to ${S(MAX_MILES)} miles.` },
    { name: 'lane2', label: 'Lane 2 coins per mile', hint: 'The same number of miles as lane 1, whole numbers from -50 to 50.' },
  ],
  limits: `1–${S(MAX_MILES)} miles, each value from -50 to 50, both lanes the same length. (The original allows 100,000 miles and values up to ±10^9; six miles keeps the plain recursion inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['lane1'], 'lane1', { min: 1, max: MAX_MILES, lo: -50, hi: 50 });
    if (!a.ok) return a;
    const b = intList(raw['lane2'], 'lane2', { min: 1, max: MAX_MILES, lo: -50, hi: 50 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('lane2', `Lane 2 has ${S(b.input.length)} miles but lane 1 has ${S(a.input.length)}; both lanes must be the same length.`);
    return { ok: true, input: { lane1: a.input, lane2: b.input } };
  },
  oracle({ lane1, lane2 }) {
    const n = lane1.length;
    let best = -Infinity;
    for (let s = 0; s < n; s++) {
      for (let e = s; e < n; e++) {
        const len = e - s + 1;
        for (let pick = 0; pick < 2 ** len; pick++) {
          let switches = 0;
          let prev = 0;
          let sum = 0;
          for (let t = 0; t < len; t++) {
            const on = (pick >> t) & 1;
            if (on !== prev) switches++;
            prev = on;
            sum += on === 0 ? (lane1[s + t] ?? 0) : (lane2[s + t] ?? 0);
          }
          if (switches <= 2 && sum > best) best = sum;
        }
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every entry mile and every way to ride on',
    idea: 'For each mile where the rider could enter, recursively choose at every next mile whether to stop, stay in the lane or switch (while switches remain). Entering on lane 2 already spends one switch. Every route is tried, so the work grows quickly with the road length.',
    watch: ['s', 'i', 'lane', 'k', 'v', 'go', 'best'],
    listing: `function solve({ lane1, lane2 }) {
  const n = lane1.length;
  function ride(i, lane, k) {
    const v = lane === 0 ? lane1[i] : lane2[i];
    if (i === n - 1) {
      return v;
    }
    let go = Math.max(0, ride(i + 1, lane, k));
    if (k > 0) {
      go = Math.max(go, ride(i + 1, 1 - lane, k - 1));
    }
    return v + go;
  }
  let best = -Infinity;
  for (let s = 0; s < n; s++) {
    best = Math.max(best, ride(s, 0, 2), ride(s, 1, 1));
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of miles in n.', 'The recursion needs to know where the road ends.', 'Both lanes have the same length, so lane1.length is enough.', 'Reading lane1.length every time works too, just more wordy.', 'Naming a size used in several places.'),
      N(3, 'Declares ride(i, lane, k): the best total from mile i on, collecting mile i in this lane with k switches left.', 'The future only depends on where the rider is, which lane, and how many switches remain.', 'Three parameters; the mile i itself is always collected.', 'Passing the coins so far as a parameter would mix past and future and block caching later.', 'A "choose at each position" recursion with a small budget.'),
      N(4, 'Reads the coins (or toll) of mile i in the current lane.', 'The rider is on mile i, so this value is always collected.', 'lane 0 reads lane1, lane 1 reads lane2.', 'Packing the lanes into one 2-row array would make this lanes[lane][i].', 'Looking up the value of the current state.'),
      N(5, 'Checks whether mile i is the last mile of the road.', 'After the last mile the rider has to leave, so nothing more can be added.', 'i equal to n - 1 is the end.', 'Checking i === n inside the call would need a value for "past the end".', 'The base case of a recursion along a line.'),
      N(6, 'Returns just this mile\'s value: the road ends here.', 'There is no next mile to stay on or switch to.', 'v alone is the whole remaining total.', 'Returning 0 would forget to collect the last mile.', 'A base case that still counts the current cell.'),
      N(8, 'Takes the better of leaving now (0) and staying in this lane for the next mile.', 'Leaving adds nothing; staying adds the best ride from the next mile in the same lane.', 'Math.max(0, …) lets the rider exit when the rest would only lose coins.', 'Forgetting the 0 forces the rider to the end of the road.', 'The "stop or continue" choice in a best-subarray search.'),
      N(9, 'Checks whether a lane switch is still allowed.', 'At most two switches are allowed in total, so k must be above 0.', 'k counts the switches still left.', 'Counting switches used and comparing with 2 is the same test.', 'Guarding a choice that spends a limited budget.'),
      N(10, 'Also tries switching lanes for the next mile, keeping the better option.', 'A switch might reach a richer lane; it costs one switch.', 'ride(i + 1, 1 - lane, k - 1) flips the lane and spends one switch.', 'Allowing the switch without the check would let the rider weave forever.', 'Adding a second branch to a recursion.'),
      N(12, 'Returns this mile\'s value plus the best way to carry on.', 'Mile i is collected and go is the best continuation (possibly 0 for leaving).', 'A plain sum of v and go.', 'Returning only go would drop mile i.', 'Combining the current value with the best future.'),
      N(14, 'Starts best at minus infinity.', 'Every value may be negative, so 0 is not a safe start: the rider must ride at least one mile.', '-Infinity loses every Math.max.', 'Starting at 0 would wrongly allow riding no miles at all.', 'A running maximum that can end up negative.'),
      N(15, 'Tries every mile s as the entry point.', 'The stretch can start anywhere along the road.', 's runs from the first to the last mile.', 'Adding a "not started yet" state to the recursion is another way.', 'Trying every start of a subarray.'),
      N(16, 'Rides from s in lane 1 (two switches) and from s in lane 2 (one switch used), keeping the best.', 'The rider always enters in lane 1, but may switch at once, which costs one switch.', 'ride(s, 0, 2) and ride(s, 1, 1), folded into best.', 'Starting only in lane 1 misses routes that begin by switching.', 'Collecting the best over all starting states.'),
      N(18, 'Returns the most coins found over all entries and routes.', 'Every start and every allowed route has been tried.', 'best holds the maximum.', 'Returning the route too would need it carried through the recursion.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n)', reason: 'A call d miles after the start can be reached by about d²/2 switch patterns, so one start costs about n³ calls and all starts about n⁴ (exponential if switches were unlimited); the call stack is n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each (mile, lane, switches left)',
    idea: 'ride(i, lane, k) depends only on its three arguments, and there are just n · 2 · 3 of them. Store each answer the first time and return it on every later call, so every start reuses the work of the others.',
    watch: ['s', 'i', 'lane', 'k', 'v', 'go', 'best'],
    listing: `function solve({ lane1, lane2 }) {
  const n = lane1.length;
  const memo = lane1.map(() => [[null, null, null], [null, null, null]]);
  function ride(i, lane, k) {
    if (memo[i][lane][k] !== null) {
      return memo[i][lane][k];
    }
    const v = lane === 0 ? lane1[i] : lane2[i];
    if (i === n - 1) {
      return v;
    }
    let go = Math.max(0, ride(i + 1, lane, k));
    if (k > 0) {
      go = Math.max(go, ride(i + 1, 1 - lane, k - 1));
    }
    memo[i][lane][k] = v + go;
    return v + go;
  }
  let best = -Infinity;
  for (let s = 0; s < n; s++) {
    best = Math.max(best, ride(s, 0, 2), ride(s, 1, 1));
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of miles in n.', 'The recursion needs to know where the road ends.', 'Both lanes are the same length, so lane1.length is enough.', 'Reading lane1.length each time would also work.', 'Naming a size used in several places.'),
      N(3, 'Makes a memo table: per mile, two lanes, three switch counts, all empty.', 'Each (mile, lane, switches left) state needs one place for its answer.', 'null means "not worked out yet"; real answers can be negative, so -1 cannot be the marker.', 'A Map keyed by "i,lane,k" also works but is slower.', 'Top-down dynamic programming over a small state space.'),
      N(4, 'Declares ride(i, lane, k), the best total from mile i on in this lane with k switches left.', 'Same state as the plain recursion; only the caching is new.', 'Three parameters; mile i is always collected.', 'Changing the state would change what the memo table means.', 'Any recursion whose calls repeat with the same arguments.'),
      N(5, 'Checks whether this state was already solved.', 'Different starts and routes reach the same state; a second visit can reuse the answer.', 'Anything other than null is a finished answer.', 'Using undefined as the marker works the same.', 'The cache lookup of memoised recursion.'),
      N(6, 'Returns the stored answer without recomputing it.', 'The whole subtree under this state was explored once already.', 'Reads memo[i][lane][k] straight back.', 'Recomputing gives the same number, only slower.', 'A cache hit in memoised recursion.'),
      N(8, 'Reads the coins (or toll) of mile i in the current lane.', 'Mile i is always collected.', 'lane 0 reads lane1, lane 1 reads lane2.', 'A 2-row lanes array would make this lanes[lane][i].', 'Looking up the value of the current state.'),
      N(9, 'Checks whether mile i is the last mile.', 'After it the rider has to leave.', 'i equal to n - 1 ends the road.', 'Storing this base case in the memo would be harmless but adds nothing.', 'The base case of a recursion along a line.'),
      N(10, 'Returns just this mile\'s value.', 'No next mile exists to stay on or switch to.', 'v is the whole remaining total.', 'Returning 0 would drop the last mile.', 'A base case that still counts the current cell.'),
      N(12, 'Takes the better of leaving now and staying in this lane.', 'Leaving adds 0; staying adds the best ride from the next mile in this lane.', 'Math.max(0, …); the recursive call may now be a cache hit.', 'Without the 0 the rider would be forced to the road\'s end.', 'The "stop or continue" choice.'),
      N(13, 'Checks whether a switch is still allowed.', 'At most two switches in total.', 'k is the number of switches left.', 'Counting used switches instead is equivalent.', 'Guarding a choice that spends a budget.'),
      N(14, 'Also tries switching lanes for the next mile.', 'The other lane may be richer; the switch spends one of k.', 'ride(i + 1, 1 - lane, k - 1), kept if larger.', 'Skipping the guard would allow unlimited switches.', 'A second branch of the recursion.'),
      N(16, 'Saves this state\'s answer in the memo table.', 'Every later call with the same (i, lane, k) can return at once.', 'Writes v + go into memo[i][lane][k].', 'Saving before go is final would store a wrong total.', 'Filling the cache after a state is solved.'),
      N(17, 'Returns this mile\'s value plus the best continuation.', 'The caller adds it to its own value.', 'The same sum that was just stored.', 'Returning memo[i][lane][k] is the same value.', 'Ending a memoised call.'),
      N(19, 'Starts best at minus infinity.', 'All values may be negative and at least one mile must be ridden.', '-Infinity loses every Math.max.', 'Starting at 0 would allow riding nothing.', 'A running maximum that may end negative.'),
      N(20, 'Tries every mile s as the entry point.', 'The stretch can begin anywhere.', 's runs over all miles; later starts mostly hit the cache.', 'A "not entered yet" state in the recursion is the alternative.', 'Trying every start of a subarray.'),
      N(21, 'Rides from s in lane 1 with two switches, or in lane 2 with one switch spent.', 'Entry is always in lane 1, but switching at once is allowed and counts.', 'Two calls folded into best with Math.max.', 'Forgetting the lane-2 entry misses routes that switch at once.', 'Taking the best over all starting states.'),
      N(23, 'Returns the most coins over every entry and route.', 'All starts are tried and every state solved once.', 'best holds the maximum.', 'Returning the route needs it tracked alongside.', 'The end of a memoised search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 6n states, each solved once with at most two recursive calls; the memo table and the call stack are O(n).' },
  },
  optimal: {
    name: 'Bottom-up from the last mile, six running totals',
    idea: 'Walk from the last mile back to the first. For each lane and each number of switches left, the best ride starting at mile i is its value plus the best of: leave, stay, or switch into the next mile\'s totals. Only the next mile\'s 2 × 3 totals are kept.',
    watch: ['i', 'lane', 'k', 'v', 'go', 'cur', 'next', 'best'],
    listing: `function solve({ lane1, lane2 }) {
  const n = lane1.length;
  let next = [[-Infinity, -Infinity, -Infinity], [-Infinity, -Infinity, -Infinity]];
  let best = -Infinity;
  for (let i = n - 1; i >= 0; i--) {
    const cur = [[0, 0, 0], [0, 0, 0]];
    for (let lane = 0; lane < 2; lane++) {
      for (let k = 0; k < 3; k++) {
        const v = lane === 0 ? lane1[i] : lane2[i];
        let go = Math.max(0, next[lane][k]);
        if (k > 0) {
          go = Math.max(go, next[1 - lane][k - 1]);
        }
        cur[lane][k] = v + go;
      }
    }
    best = Math.max(best, cur[0][2], cur[1][1]);
    next = cur;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of miles in n.', 'The loop starts from the last mile.', 'Both lanes have this length.', 'Using lane2.length would be identical.', 'Naming a size before a loop.'),
      N(3, 'Sets the totals "past the end of the road" to minus infinity.', 'Nobody can ride past the last mile, so staying or switching there must never win.', 'A 2 × 3 table: lane, then switches left.', 'Treating the last mile as a special case also works but adds branches.', 'Seeding a bottom-up table with an impossible value.'),
      N(4, 'Starts best at minus infinity.', 'All values may be negative and the rider must ride at least one mile.', '-Infinity loses every Math.max.', 'Starting at 0 would allow riding nothing.', 'A running maximum that may end negative.'),
      N(5, 'Walks the miles from last to first.', 'The best ride from mile i needs the answers for mile i + 1 first.', 'i counts down from n - 1 to 0.', 'Going forwards needs the states turned around ("best ride ending here").', 'Bottom-up dynamic programming filled from the end.'),
      N(6, 'Makes a fresh 2 × 3 table for mile i.', 'The new totals must not overwrite next while it is still being read.', 'Zeros are placeholders; every slot is filled below.', 'Updating next in place would mix two miles\' values.', 'Rolling two rows of a dynamic-programming table.'),
      N(7, 'Takes each lane in turn.', 'The rider at mile i may be in either lane.', 'lane 0 is lane 1 of the road, lane 1 is lane 2.', 'Writing both lanes out by hand doubles the code.', 'Looping over a small state dimension.'),
      N(8, 'Takes each count of switches left: 0, 1 or 2.', 'How many switches remain decides whether switching is possible.', 'k runs from 0 to 2.', 'Counting switches used instead flips the indices.', 'Looping over a budget dimension.'),
      N(9, 'Reads the value of mile i in this lane.', 'Mile i is always collected in this state.', 'lane 0 reads lane1, lane 1 reads lane2.', 'A 2-row lanes array would make this lanes[lane][i].', 'Looking up the value of the current state.'),
      N(10, 'Takes the better of leaving after mile i and staying in this lane.', 'Leaving adds 0; staying adds the next mile\'s total in the same lane and budget.', 'Math.max(0, next[lane][k]); past the end next is -Infinity, so 0 wins.', 'Leaving out the 0 forces the ride to the end.', 'The "stop or continue" choice.'),
      N(11, 'Checks whether a switch is still allowed.', 'A switch spends one of the k left.', 'k above 0 means yes.', 'Comparing switches used with 2 is the same.', 'Guarding a transition that spends a budget.'),
      N(12, 'Also tries switching into the other lane for the next mile.', 'The other lane\'s total with one fewer switch may be bigger.', 'next[1 - lane][k - 1], kept if larger.', 'Using next[1 - lane][k] would not charge for the switch.', 'A second transition of the state machine.'),
      N(14, 'Stores the best ride starting at mile i in this lane with k switches left.', 'It is this mile\'s value plus the best way to carry on.', 'cur[lane][k] = v + go.', 'Storing go alone would drop the mile\'s own value.', 'Filling one cell of the dynamic-programming row.'),
      N(17, 'Updates best with the rides that enter at mile i.', 'The rider enters in lane 1 with 2 switches, or switches at once and holds 1.', 'cur[0][2] and cur[1][1] are those two entries.', 'Taking cur[1][2] would give a free switch at entry.', 'Reading the answer for every possible start.'),
      N(18, 'Makes this mile\'s table the "next" table for mile i - 1.', 'Only one mile ahead is ever needed.', 'A plain reassignment; cur is fresh each pass, so nothing is shared.', 'Keeping all n tables would allow printing the route, at O(n) memory.', 'Rolling the state backwards.'),
      N(20, 'Returns the most coins over every entry mile.', 'Each mile was tried as an entry on line 17.', 'best holds the maximum.', 'Returning cur[0][2] alone would force entry at mile 0.', 'Reading the answer off a rolling table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the miles with six small updates each; only two 2 × 3 tables are kept at any time.' },
  },
  teaching: {
    statement: 'A road has two lanes and n miles. On every mile each lane holds some coins (a negative number is a toll you must pay). A rider joins the road at any mile in lane 1, rides forward over a run of consecutive miles (at least one), and leaves whenever they like. They may change lanes at most twice; a change happens right before collecting a mile, and they may change the moment they join. Find the largest total they can end up with.',
    inputFormat: 'lane1: the value of each mile in lane 1. lane2: the value of each mile in lane 2. Both lists have the same length.',
    outputFormat: 'One whole number: the largest total over every allowed stretch and lane plan (it may be negative).',
    intuition: 'At any mile the only things that matter for the rest of the ride are the lane you are in and how many switches you still have. That is 6 states per mile, and each state\'s best future is its own value plus the best of leaving, staying or switching.',
    bruteForce: 'Try every entry mile, and from it every stop/stay/switch choice recursively. With only two switches there are about n³ routes per start, so O(n⁴) overall.',
    optimal: 'Fill the 2 × 3 states from the last mile backwards, keeping one row; every mile is also tried as an entry. O(n) time, O(1) memory.',
    edgeCases: ['A single mile: the rider can still switch at once, so the answer is the larger of the two lanes\' values.', 'Every value negative: the answer is the least bad single mile reachable (lane 2 needs one switch, which is always allowed).', 'A route that would need three switches is not allowed, even if it is richer.', 'With real limits (values up to 10^9 over 10^5 miles) totals overflow 32 bits; use 64-bit numbers.'],
    mistakes: ['Starting best at 0, which allows riding no miles at all.', 'Forgetting that entering in lane 2 already uses one switch.', 'Forcing the rider to ride to the end of the road instead of letting them leave early.'],
    hints: ['What do you need to know about the past to decide the rest of the ride?', 'If staying on would only lose coins, what should the rider do?', 'How does "start anywhere" fit into a table filled from the end?'],
    interview: 'Clarify that the stretch is consecutive, at least one mile long, and that switching on entry counts. State the 6-state recurrence, then show the O(n)-time, O(1)-memory rolling version, and mention 64-bit totals.',
  },
  examples: [
    { name: 'Weaving between lanes', raw: { lane1: '3, -4, 2, -6, 5', lane2: '-1, 6, -2, 4, -3' }, why: 'The richest miles alternate lanes, so the two switches have to be spent wisely.' },
    { name: 'One mile, switch at once', raw: { lane1: '-5', lane2: '7' }, why: 'The smallest road: the rider joins in lane 1 but switches immediately to collect 7.' },
    { name: 'Only tolls', raw: { lane1: '-3, -2', lane2: '-4, -1' }, why: 'Every mile costs money, so the best plan is the cheapest single mile.' },
    { name: 'Three switches would help', raw: { lane1: '5, -9, 5, -9, 5', lane2: '-9, 5, -9, 5, -9' }, why: 'Collecting every 5 needs four switches; with two the rider must settle for less.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_MILES);
    const lo = rand() < 0.3 ? -50 : -10;
    const a = Array.from({ length: n }, () => randInt(rand, lo, 20));
    const b = Array.from({ length: n }, () => randInt(rand, lo, 20));
    return { lane1: a.join(', '), lane2: b.join(', ') };
  },
});
