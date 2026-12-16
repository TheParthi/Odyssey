import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const ALPHA = 'abcdefghijklmnopqrstuvwxyz';
const SHORT = 8;
const LONG_MIN = 27;
const LONG_MAX = 30;

const header = solveNote(
  'returns the least number of one-letter steps (round the alphabet, z next to a) that makes every letter of s different, or -1 if that cannot be done',
  's',
  'A plain function is enough: only the total cost leaves it.',
  'Giving everyone a distinct label or slot on a ring (time slots on a clock, IDs on a circular range) at the least total shift.',
);

/** Cyclic distance between two letters (0–25). */
function ring(a: number, b: number): number {
  const d = Math.abs(a - b);
  return Math.min(d, 26 - d);
}

export const unPalindromicStrings = problem<In, number>({
  id: 'un-palindromic-strings',
  title: 'Un Palindromic Strings',
  source: restCredit(1063, 'Un Palindromic Strings', [tufPage('un-palindromic-strings', 'Un Palindromic Strings')]),
  family: 'greedy',
  catalogueIds: ['t1063'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z only: 1 to ${String(SHORT)} of them, or ${String(LONG_MIN)} to ${String(LONG_MAX)} to see the impossible case.` }],
  limits: `s has 1–${String(SHORT)} lowercase letters (or ${String(LONG_MIN)}–${String(LONG_MAX)}, which is always impossible). The original allows up to 100,000 letters; past 26 the answer is always -1, and eight letters keep every step of the search readable.`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s.length === 0) return err('s', 'Enter a string of lowercase letters.');
    if (!/^[a-z]+$/.test(s)) return err('s', 'Only lowercase letters a–z are accepted.');
    if (s.length > SHORT && s.length < LONG_MIN) return err('s', `${String(s.length)} letters: use 1 to ${String(SHORT)} letters, or ${String(LONG_MIN)} to ${String(LONG_MAX)} to see the impossible case.`);
    if (s.length > LONG_MAX) return err('s', `${String(s.length)} letters is over the limit of ${String(LONG_MAX)}.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const n = s.length;
    if (n > 26) return -1;
    const src = [...s].map((c) => c.charCodeAt(0) - 97);
    const full = (1 << n) - 1;
    let dp = Array.from({ length: full + 1 }, (_, m) => (m === 0 ? 0 : Infinity));
    for (let letter = 0; letter < 26; letter++) {
      const nd = dp.slice();
      for (let m = 0; m <= full; m++) {
        const here = dp[m] ?? Infinity;
        if (here === Infinity) continue;
        for (let i = 0; i < n; i++) {
          if ((m >> i) & 1) continue;
          const c = here + ring(src[i] ?? 0, letter);
          const to = m | (1 << i);
          if (c < (nd[to] ?? Infinity)) nd[to] = c;
        }
      }
      dp = nd;
    }
    return dp[full] ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
    const taken = used.flatMap((u, k) => (u ? [k] : []));
    const w = typeof v['w'] === 'number' ? [v['w']] : [];
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
    return textViz([
      { label: 's', text: input.s.length > 26 ? input.s.slice(0, 26) : input.s, hot: i },
      { label: 'letters taken', text: ALPHA, done: taken, hot: w },
    ]);
  },
  brute: {
    name: 'Cut the ring at every letter, solve each straight line',
    idea: 'In a best answer some gap between two neighbouring letters is never crossed, so cutting the alphabet ring there loses nothing. Try all 26 cuts. On a straight line, sorted letters go to increasing distinct targets, which a table (DP) over the 26 target letters solves. Keep the cheapest cut. Correct, but it repeats the whole line DP 26 times.',
    watch: ['codes', 'best', 'c', 'xs', 'row', 'i', 'cand'],
    pic(v, input) {
      const c = typeof v['c'] === 'number' ? [v['c']] : [];
      return textViz([
        { label: 's', text: input.s.length > 26 ? input.s.slice(0, 26) : input.s },
        { label: 'cut before', text: ALPHA, hot: c },
      ]);
    },
    listing: `function solve({ s }) {
  const n = s.length;
  if (n > 26) {
    return -1;
  }
  const codes = s.split('').map((ch) => ch.charCodeAt(0) - 97);
  let best = Infinity;
  for (let c = 0; c < 26; c++) {
    const xs = codes.map((x) => (x - c + 26) % 26).sort((p, q) => p - q);
    let row = Array(27).fill(0);
    for (let i = 0; i < n; i++) {
      const cand = row.slice(0, 26).map((p, t) => p + Math.abs(xs[i] - t));
      row = [Infinity, ...cand.map((_, t) => Math.min(...cand.slice(0, t + 1)))];
    }
    best = Math.min(best, row[26]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Reads the length of s, n.', 'The impossible case depends only on how many letters there are.', 's.length read once.', 'Counting distinct letters instead would miss that duplicates must all be moved apart.', 'Checking a size limit before any real work.'),
      N(3, 'Checks whether there are more letters than the 26 in the alphabet.', 'Any two equal letters could be swapped onto mirror positions, so all letters must end up different; 27 or more cannot.', 'A single comparison with 26.', 'Running the search anyway would find no valid answer after much more work.', 'Pigeonhole check: more items than distinct slots.'),
      N(4, 'Returns -1: no way to make 27 or more letters all different.', 'The problem asks for -1 when no fix exists.', 'Leaves at once; nothing else is computed.', 'Throwing an error would not match the required output.', 'Early exit for an impossible input.'),
      N(6, 'Turns each letter into its number, a = 0 up to z = 25.', 'Distances on the alphabet ring are easier to work out with numbers.', 'charCodeAt(0) - 97 maps the letter to 0–25.', 'A lookup string with indexOf would do the same more slowly.', 'Converting letters to positions on a ring.'),
      N(7, 'Starts the best total at Infinity.', 'Any real cut gives a smaller total and replaces it.', 'Infinity loses every Math.min comparison.', 'Starting at a large number like 10^9 also works.', 'A running minimum over several tries.'),
      N(8, 'Tries cutting the ring just before letter c, for every c.', 'Some gap is never crossed in a best answer, so one of these cuts is safe.', 'c runs over all 26 letters.', 'Picking a single cut at random can cut through a needed move and overcount.', 'Turning a ring problem into line problems by trying every cut.'),
      N(9, 'Re-numbers the letters so the cut is at 0, then sorts them.', 'After the cut, letter c is position 0 and the line runs to position 25; sorted order is the order targets are assigned in.', '(x - c + 26) % 26 shifts each letter; sort with p - q orders by value.', 'The default sort orders numbers as text, which puts 10 before 9.', 'Preparing a straight-line assignment of sorted items.'),
      N(10, 'Starts the DP row: placing zero letters costs 0 for every target limit.', 'row[t] will mean "least cost to place the letters so far, all on targets below t".', 'An array of 27 zeros, one per limit 0–26.', 'A full (n + 1) × 27 table keeps old rows that are never read again.', 'Rolling one DP row forward.'),
      N(11, 'Places the sorted letters one at a time, i = 0 to n - 1.', 'Each letter must take a target to the right of the previous letter\'s target.', 'i walks the sorted list xs.', 'Trying targets in any order would need to track which ones are taken.', 'A DP that adds one item per row.'),
      N(12, 'Works out the cost of putting letter i on each target t.', 'Earlier letters fit below t (row[t]) plus the distance from xs[i] to t.', 'cand[t] = row[t] + |xs[i] - t| for every t from 0 to 25.', 'Distance on the line is |x - t|; no wrap-around, because the cut is never crossed.', 'Scoring every choice for the current item.'),
      N(13, 'Builds the new row: the cheapest target among those below each limit.', 'row[t + 1] is the best cand over targets 0 to t, and row[0] is impossible.', 'A prefix minimum of cand, with Infinity in front.', 'A running Math.min in a plain loop does the same in O(26) instead of O(26²).', 'Prefix minimum to allow "any target up to t".'),
      N(15, 'Keeps this cut\'s total if it beats the best so far.', 'row[26] is the least cost with every letter placed somewhere on the line.', 'Math.min of the running best and this cut.', 'Remembering the cut too would let you rebuild the final string.', 'Keeping the minimum over all tries.'),
      N(17, 'Returns the least total over all cuts.', 'The safe cut is among those tried, so this is the true minimum.', 'best now holds the smallest row[26] seen.', 'Returning the new string would need the choices stored too.', 'The end of an exhaustive search over cuts.'),
    ],
    complexity: { time: 'O(26³·n)', space: 'O(26 + n)', reason: 'For each of the 26 cuts, each of the n letters builds a 26-entry row with an O(26) prefix scan per entry; only one row is kept.' },
  },
  optimal: {
    name: 'Add letters one by one along the cheapest re-routing',
    idea: 'Place the letters one at a time on free alphabet letters. For each new letter, walk round the ring both ways: stepping across a gap costs +1, or -1 where letters already moved the other way across it (that move is undone). The first walk to reach a free letter at the lowest cost decides. A walk stops early once even undoing every remaining opposite move could not beat the best cost found. Adding along the cheapest path keeps the total minimal at every stage (successive shortest paths).',
    watch: ['used', 'flow', 'total', 'i', 'v', 'bestCost', 'bestTo', 'bestDir', 'cost', 'ahead', 'w', 'x'],
    listing: `function solve({ s }) {
  const n = s.length;
  if (n > 26) {
    return -1;
  }
  const used = Array(26).fill(false);
  const flow = Array(26).fill(0);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const v = s.charCodeAt(i) - 97;
    let bestCost = Infinity;
    let bestTo = v;
    let bestDir = 1;
    let cost = 0;
    let w = v;
    let ahead = flow.filter((f) => f < 0).length;
    for (let k = 0; k < 26 && cost - ahead < bestCost; k++) {
      if (!used[w] && cost < bestCost) {
        bestCost = cost;
        bestTo = w;
        bestDir = 1;
      }
      cost += flow[w] >= 0 ? 1 : -1;
      ahead -= flow[w] < 0 ? 1 : 0;
      w = (w + 1) % 26;
    }
    cost = 0;
    w = v;
    ahead = flow.filter((f) => f > 0).length;
    for (let k = 0; k < 26 && cost - ahead < bestCost; k++) {
      if (!used[w] && cost < bestCost) {
        bestCost = cost;
        bestTo = w;
        bestDir = -1;
      }
      w = (w + 25) % 26;
      cost += flow[w] <= 0 ? 1 : -1;
      ahead -= flow[w] > 0 ? 1 : 0;
    }
    for (let x = v; x !== bestTo; x = (x + bestDir + 26) % 26) {
      if (bestDir === 1) {
        flow[x]++;
      } else {
        flow[(x + 25) % 26]--;
      }
    }
    used[bestTo] = true;
    total += bestCost;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Reads the length of s, n.', 'The impossible case depends only on how many letters there are.', 's.length read once.', 'Counting distinct letters instead would miss that every duplicate must move.', 'Checking a size limit before any real work.'),
      N(3, 'Checks whether there are more letters than the 26 in the alphabet.', 'Equal letters could always be rearranged onto mirror positions, so all letters must differ; 27 or more cannot.', 'A single comparison with 26.', 'Letting the loop run would leave a letter with no free target.', 'Pigeonhole check: more items than distinct slots.'),
      N(4, 'Returns -1: no way to make 27 or more letters all different.', 'The problem asks for -1 when no fix exists.', 'Leaves at once; nothing else is computed.', 'Throwing an error would not match the required output.', 'Early exit for an impossible input.'),
      N(6, 'Marks every alphabet letter as free.', 'used[t] becomes true once some letter of s has been given target t.', 'An array of 26 false values.', 'A Set of taken letters works too; an array is easier to draw.', 'Tracking which slots are occupied.'),
      N(7, 'Sets the movement across every gap to zero.', 'flow[e] counts letters moved across the gap between e and e + 1: positive going forward (a→b), negative going back.', 'An array of 26 zeros; gap 25 is the one between z and a.', 'Storing each letter\'s target instead would make undoing moves harder to price.', 'Keeping net flow on the edges of a ring.'),
      N(8, 'Starts the total cost at 0.', 'Each letter adds the cost of its cheapest re-routing.', 'A running sum that only grows by each path cost.', 'Recomputing the cost from scratch at the end would need the flows summed: the same number.', 'Accumulating cost in an incremental algorithm.'),
      N(9, 'Takes the letters of s one at a time.', 'Each new letter is added to an already optimal placement of the earlier ones.', 'i runs over every index of s.', 'The order does not matter; adding along the cheapest path stays optimal in any order.', 'Successive shortest paths: add one unit at a time.'),
      N(10, 'Turns letter i into its number v, a = 0 to z = 25.', 'The walks below move round the ring by number.', 'charCodeAt(i) - 97.', 'A lookup string with indexOf gives the same number more slowly.', 'Converting a letter to a ring position.'),
      N(11, 'Starts the best cost for this letter at Infinity.', 'Either walk may find the cheapest free letter; anything real beats Infinity.', 'Infinity loses every comparison with a real cost.', 'Starting at 26 would also work, since no path costs more.', 'A running minimum over two searches.'),
      N(12, 'Starts the best target at the letter itself.', 'If the letter is still free it stays where it is, at cost 0.', 'bestTo = v until a walk finds better.', 'Any start works; the first walk always overwrites it.', 'Default choice before a search.'),
      N(13, 'Starts the best direction as forward.', 'The re-linking loop below needs to know which way to step.', '1 means towards z, -1 means towards a.', 'Storing the path itself would use more memory for the same information.', 'Remembering how a search reached its answer.'),
      N(14, 'Starts the forward walk\'s cost at 0.', 'Nothing has been crossed yet.', 'cost grows or shrinks by 1 per gap crossed.', 'Recomputing the cost for each target from scratch would cost O(26) more per target.', 'A running path cost.'),
      N(15, 'Puts the walker w on the letter itself.', 'The walk tries v first, then v + 1, v + 2, … round the ring.', 'w starts at v, the letter being placed.', 'Starting at v + 1 would miss the free-letter-stays-put case.', 'Starting a walk round a ring.'),
      N(16, 'Counts the gaps that still carry letters backward: ahead.', 'Only those gaps can make the forward walk cheaper again (-1 each), so the cost of any letter further on is at least cost - ahead.', 'filter keeps the negative flows and length counts them.', 'Without this bound the walk must go all the way round every time, 26 steps per letter.', 'A lower bound used to stop a search early (pruning).'),
      N(17, 'Walks forward round the ring, at most 26 letters, while a cheaper letter is still possible.', 'The cheapest free letter may be past letters that are already taken; once cost - ahead reaches bestCost no letter further on can beat it.', 'k counts the steps; w is the letter reached; the second test stops the walk early.', 'Walking all 26 letters every time gives the same answer with many more steps.', 'Exploring one direction of a ring, with pruning.'),
      N(18, 'Checks whether letter w is free and reached more cheaply than before.', 'Only a free letter can take the new arrival; ties keep the earlier, closer find.', 'Both tests must hold; the first false one ends the check.', 'Checking used[w] alone would pick the first free letter even when a later one is cheaper.', 'Choosing the best end point of a path.'),
      N(19, 'Records this cost as the best so far.', 'Reaching w forward is the cheapest way found yet.', 'bestCost takes cost.', 'Nothing simpler keeps the minimum.', 'Updating a running minimum.'),
      N(20, 'Records w as the best target.', 'The new letter (or a chain of shifted letters) will end on w.', 'bestTo takes the letter w the walker is on.', 'Storing every candidate would only matter for printing all options.', 'Remembering the best choice.'),
      N(21, 'Records that the best path goes forward.', 'The re-linking step must walk the same way.', 'bestDir is set to 1, meaning towards z.', 'A boolean would do; ±1 also gives the step size.', 'Remembering the direction of a path.'),
      N(23, 'Adds the price of crossing gap w forward.', 'Crossing a gap that already carries letters backward undoes one of them (-1); otherwise it is one more step (+1).', 'flow[w] >= 0 costs 1, a negative flow costs -1.', 'Pricing every gap +1 ignores undoing and overcounts.', 'Residual costs in a min-cost flow.'),
      N(24, 'Uses up one of the backward-carrying gaps if this one was one.', 'The gap just crossed can no longer lower the cost of letters further on.', 'Subtracts 1 when flow[w] < 0, otherwise 0.', 'Recounting with filter every step would give the same number more slowly.', 'Keeping a pruning bound up to date.'),
      N(25, 'Steps the walker forward to the next letter.', 'The walk goes round the ring towards z, then a.', '(w + 1) % 26 wraps z back to a.', 'An if (w === 26) w = 0 also wraps.', 'Moving round a ring.'),
      N(27, 'Resets the cost for the backward walk.', 'The backward walk starts again from the letter itself.', 'cost is set back to 0 before walking.', 'Using a second variable would also work.', 'Reusing a counter for a second search.'),
      N(28, 'Puts the walker back on the letter.', 'The backward walk tries v, v - 1, v - 2, … round the ring.', 'w is set back to v, the letter being placed.', 'Nothing simpler restarts the walk.', 'Starting a second walk round a ring.'),
      N(29, 'Counts the gaps carrying letters forward: the only ones that can make the backward walk cheaper.', 'Going backward, a gap with forward flow costs -1, so every letter further on costs at least cost - ahead.', 'filter keeps the positive flows and length counts them.', 'Reusing the forward count would be wrong: the backward walk is cheapened by the other gaps.', 'A lower bound for the second search.'),
      N(30, 'Walks backward round the ring while a cheaper letter is still possible.', 'The cheapest free letter may lie towards a instead; the walk stops once cost - ahead reaches the best found either way.', 'k counts the steps; w moves down one letter per pass.', 'Checking only one direction misses cheap moves like a → z.', 'Exploring the other direction of a ring, with pruning.'),
      N(31, 'Checks whether letter w is free and cheaper than every target found so far.', 'A strictly cheaper free letter going backward replaces the forward choice.', 'Same test as the forward walk.', 'Using <= would swap equal-cost forward answers for backward ones; the total is the same.', 'Choosing the best end point of a path.'),
      N(32, 'Records this cost as the best so far.', 'Reaching w backward is the cheapest way found yet.', 'bestCost takes cost.', 'Nothing simpler keeps the minimum.', 'Updating a running minimum.'),
      N(33, 'Records w as the best target.', 'The arrival or a shifted chain ends here.', 'bestTo takes the letter w the walker is on.', 'Storing all candidates is not needed for the total.', 'Remembering the best choice.'),
      N(34, 'Records that the best path goes backward.', 'The re-linking step must walk towards a.', 'bestDir is set to -1, meaning towards a.', 'A boolean would do; ±1 also gives the step.', 'Remembering the direction of a path.'),
      N(36, 'Steps the walker back to the previous letter.', 'Going backward crosses the gap below w.', '(w + 25) % 26 is w - 1 with a wrapping to z.', 'w - 1 alone would go negative at a.', 'Moving round a ring the other way.'),
      N(37, 'Adds the price of crossing that gap backward.', 'A gap carrying letters forward is undone for -1; otherwise one more step costs +1.', 'flow[w] <= 0 costs 1, a positive flow costs -1.', 'Pricing every gap +1 ignores undoing and overcounts.', 'Residual costs in a min-cost flow.'),
      N(38, 'Uses up that gap if it carried letters forward.', 'It can no longer lower the cost of letters further back.', 'Subtracts 1 when flow[w] > 0, otherwise 0.', 'Recounting with filter every step gives the same number more slowly.', 'Keeping a pruning bound up to date.'),
      N(40, 'Walks from the letter to the chosen target along the chosen direction.', 'Every gap on the path changes its flow by one.', 'x steps by bestDir round the ring until it reaches bestTo.', 'If the letter was free, the loop runs zero times.', 'Applying an augmenting path.'),
      N(41, 'Checks which way the path goes.', 'Forward and backward crossings change different gaps.', 'bestDir === 1 means forward.', 'Two separate loops would repeat the walking code.', 'Branching on a direction.'),
      N(42, 'Records one more letter moved forward across gap x.', 'The gap between x and x + 1 is crossed going towards z.', 'flow[x] goes up by one (or one backward move is cancelled).', 'Storing moves per letter would be needed only to print the final string.', 'Pushing flow along an edge.'),
      N(44, 'Records one more letter moved backward across the gap below x.', 'The gap between x - 1 and x is crossed going towards a.', 'flow at index x - 1 (wrapping) goes down by one.', 'Using flow[x] here would charge the wrong gap.', 'Pushing flow along an edge the other way.'),
      N(47, 'Marks the target letter as taken.', 'No later letter may end there.', 'used[bestTo] = true.', 'Forgetting this lets two letters share a target.', 'Occupying a slot.'),
      N(48, 'Adds this letter\'s cost to the total.', 'The cheapest path\'s cost is exactly how much the best total grows.', 'total += bestCost (it can be 0 when the letter is free).', 'Summing |flow| over the gaps at the end gives the same number.', 'Accumulating the cost of each augmentation.'),
      N(50, 'Returns the least total number of steps.', 'Every letter now has its own target at the least total cost.', 'total holds the sum of the path costs.', 'Returning used would show which letters are taken, not the cost.', 'The end of successive shortest paths.'),
    ],
    complexity: { time: 'O(26·n)', space: 'O(26)', reason: 'Each of the n letters walks the 26-letter ring twice and re-links at most 26 gaps; only the 26 taken flags and 26 gap flows are stored.' },
  },
  teaching: {
    statement: 'You are given a string of lowercase letters. A single step changes one letter into a neighbouring letter of the alphabet, where z and a also count as neighbours. Make the string so that no rearrangement of its letters ever has the same letter at two mirror positions (first and last, second and second-last, …). Return the least number of steps, or -1 if it cannot be done.',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'One whole number: the least number of steps, or -1.',
    intuition: 'If two letters were equal, some rearrangement could put them on mirror positions. So the real task is: make all letters different. Picture the 26 letters on a clock face; each letter of s must sit on its own spot, and moving it costs its distance round the clock.',
    bruteForce: 'Cut the ring at each of the 26 gaps, solve the straight-line version with a DP over target letters, and keep the cheapest: O(26³·n) in this simple form.',
    optimal: 'Add letters one at a time, each along the cheapest path to a free letter, where crossing a gap that already carries letters the other way undoes a move (-1): O(26·n) time, O(26) memory.',
    edgeCases: ['A single letter: nothing can clash, the answer is 0.', 'More than 26 letters: two must stay equal, the answer is -1.', 'Letters near z and a: moving across the z–a gap is one step.', 'All letters already different: the answer is 0.'],
    mistakes: ['Only checking the current order for mirror clashes, when every rearrangement counts.', 'Measuring distance without the z–a wrap.', 'Moving each duplicate to its nearest free letter for good, when shifting an earlier letter can be cheaper.', 'Forgetting the -1 case for strings longer than 26.'],
    hints: ['If two letters are equal, can you always rearrange them onto mirror positions?', 'Think of the alphabet as a ring of 26 slots. What does each letter of s need?', 'When a new letter arrives on a taken slot, could it be cheaper to push the occupant along instead?'],
    interview: 'First reduce the condition to "all letters distinct" and state the -1 case for n > 26. Then treat it as assigning letters to slots on a ring; mention the cut-the-ring DP, then the incremental cheapest-path method (min-cost flow on a cycle).',
  },
  examples: [
    { name: 'Three pairs', raw: { s: 'abccba' }, why: 'Each letter appears twice; one a goes back across the z–a gap, and the other moves spread b and c apart. Total 5.' },
    { name: 'Two duplicates far apart', raw: { s: 'xxuvva' }, why: 'One x and one v each move one step to a free neighbour: total 2.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The smallest input: nothing to fix, 0 steps.' },
    { name: 'Too many letters', raw: { s: 'abcdefghijklmnopqrstuvwxyza' }, why: 'Twenty-seven letters cannot all differ: -1.' },
    { name: 'A crowd on one letter', raw: { s: 'mmmmm' }, why: 'Five copies spread out to k, l, m, n, o: 2 + 1 + 0 + 1 + 2 = 6.' },
  ],
  generate(rand) {
    if (rand() < 0.12) {
      const n = randInt(rand, LONG_MIN, LONG_MAX);
      return { s: Array.from({ length: n }, () => ALPHA[randInt(rand, 0, 25)] ?? 'a').join('') };
    }
    // Mostly short strings: each letter adds a ring walk to the trace. One in five still reaches the limit range.
    const n = rand() < 0.8 ? randInt(rand, 1, 4) : randInt(rand, 5, SHORT);
    const pools = ['abyz', 'mno', ALPHA, 'aaz', 'cdef'];
    const pool = pools[randInt(rand, 0, pools.length - 1)] ?? ALPHA;
    return { s: Array.from({ length: n }, () => pool[randInt(rand, 0, pool.length - 1)] ?? 'a').join('') };
  },
});
