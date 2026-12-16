import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly prices: string[];
  readonly target: number;
}

const MAX = 6;
const PRICE = /^\d{1,2}\.\d{3}$/;

const header = solveNote(
  'returns the smallest total rounding error, as text with 3 decimals, when every price is rounded down or up so the rounded prices add up to target; "-1" if no choice does',
  'prices and target',
  'A plain function; the prices are converted to whole thousandths first so no decimal rounding creeps in.',
  'Invoices and budgets: rounding line items to whole units while keeping a fixed total.',
);

function parsePrices(raw: string | undefined): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('prices', 'Enter at least one price with exactly 3 decimals, such as 1.250, separated by commas.');
  if (parts.length > MAX) return err('prices', `${String(parts.length)} prices is over the limit of ${String(MAX)}.`);
  for (const p of parts) {
    if (!PRICE.test(p)) return err('prices', `"${p}" must have exactly 3 decimals, like 4.500.`);
    if (Number(p) > 20) return err('prices', `${p} is above the limit of 20.000.`);
  }
  return { ok: true, input: parts };
}

export const minimizeRoundingErrorToMeetTarget = problem<In, string>({
  id: 'minimize-rounding-error-to-meet-target',
  title: 'Minimize Rounding Error to Meet Target',
  source: restCredit(635, 'Minimize Rounding Error to Meet Target', [
    page('TakeUForward practice page: "Minimize Rounding Error to Meet Target"', 'https://takeuforward.org/practice/dsa/minimize-rounding-error-to-meet-target'),
    doocs(1058, 'Minimize Rounding Error to Meet Target'),
    leetcode('minimize-rounding-error-to-meet-target', 1058, 'Minimize Rounding Error to Meet Target'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0635'],
  fields: [
    { name: 'prices', label: 'Prices', hint: 'Numbers from 0.000 to 20.000, each with exactly 3 decimals, separated by commas. 1 to 6 of them.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 0 to 120: what the rounded prices must add up to.' },
  ],
  limits: '1–6 prices from 0.000 to 20.000 with exactly 3 decimals; target 0 to 120. (The original allows 500 prices up to 1000.000 and a target up to 10^6.)',
  parse(raw): Parsed<In> {
    const p = parsePrices(raw['prices']);
    if (!p.ok) return p;
    const t = intValue(raw['target'], 'target', 0, 120);
    if (!t.ok) return t;
    return { ok: true, input: { prices: p.input, target: t.input } };
  },
  oracle({ prices, target }) {
    let table = new Map<number, number>([[0, 0]]);
    for (const p of prices) {
      const [whole = '0', frac = '000'] = p.split('.');
      const w = Number(whole);
      const f = Number(frac);
      const next = new Map<number, number>();
      const options: Array<[number, number]> = f === 0 ? [[w, 0]] : [[w, f], [w + 1, 1000 - f]];
      for (const [sum, cost] of table) {
        for (const [add, extra] of options) {
          const old = next.get(sum + add);
          if (old === undefined || cost + extra < old) next.set(sum + add, cost + extra);
        }
      }
      table = next;
    }
    const best = table.get(target);
    if (best === undefined) return '-1';
    return `${S(Math.floor(best / 1000))}.${S(best % 1000).padStart(3, '0')}`;
  },
  format: (o) => o,
  pic(v) {
    const marks: Record<string, number> = {};
    if (Array.isArray(v['fracs'])) {
      const fr = v['fracs'] as number[];
      if (typeof v['i'] === 'number' && v['i'] < fr.length) marks['i'] = v['i'];
      return arrayViz(fr, { marks, highlight: Object.values(marks) });
    }
    const m = Array.isArray(v['milli']) ? (v['milli'] as number[]) : [];
    for (const name of ['b', 'i']) {
      const x = v[name];
      if (typeof x === 'number' && x < m.length) marks[name] = x;
    }
    return arrayViz(m, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every down/up choice',
    idea: 'Each price is rounded down or up, so n prices give 2^n choices. Read each choice from the bits of a mask, add up the rounded values and the errors, and keep the smallest error among the choices whose sum hits the target.',
    watch: ['milli', 'mask', 'b', 'sum', 'error', 'best'],
    listing: `function solve({ prices, target }) {
  const milli = prices.map((p) => Math.round(Number(p) * 1000));
  const n = milli.length;
  let best = -1;
  let mask = 0;
  let b = 0;
  let sum = 0;
  let error = 0;
  for (mask = 0; mask < (1 << n); mask++) {
    sum = 0;
    error = 0;
    for (b = 0; b < n; b++) {
      if ((mask >> b) & 1) {
        sum += Math.ceil(milli[b] / 1000);
        error += Math.ceil(milli[b] / 1000) * 1000 - milli[b];
      } else {
        sum += Math.floor(milli[b] / 1000);
        error += milli[b] - Math.floor(milli[b] / 1000) * 1000;
      }
    }
    if (sum === target && (best === -1 || error < best)) {
      best = error;
    }
  }
  if (best === -1) {
    return '-1';
  }
  return (best / 1000).toFixed(3);
}`,
    notes: [
      header,
      N(2, 'Turns every price into whole thousandths: milli.', 'Whole numbers add and subtract exactly, so errors like 0.1 + 0.2 never drift.', 'Number reads the text, × 1000 shifts three places, Math.round removes tiny float noise.', 'Working with the decimals directly would risk results like 1.0499999.', 'Exact money arithmetic in the smallest unit.'),
      N(3, 'Stores the number of prices, n.', 'The masks run over n bits, one per price.', 'Reads the length once.', 'Writing milli.length everywhere is equivalent.', 'Naming a loop bound.'),
      N(4, 'Starts best at -1, meaning no choice has hit the target yet.', 'If it is still -1 at the end the answer is "-1".', 'Any real error is 0 or more, so -1 cannot be mistaken for one.', 'Infinity as the start would also work, with a different final check.', 'A sentinel for "nothing found".'),
      N(5, 'Declares mask, the current choice.', 'Bit b of mask says whether price b is rounded up.', 'Declared before the loop so it stays watchable.', 'Recursion over the prices enumerates the same choices.', 'Bitmask enumeration of subsets.'),
      N(6, 'Declares b, the price index inside a choice.', 'Declared once for the inner loop.', 'The for loop resets it to 0 each time.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
      N(7, 'Declares sum, the rounded total of a choice.', 'Declared once and reset for each mask.', 'Starts at 0 before each mask.', 'A const computed with reduce would hide the steps.', 'A running sum reused across passes.'),
      N(8, 'Declares error, the rounding error of a choice in thousandths.', 'Declared once and reset for each mask.', 'Starts at 0 before each mask.', 'Keeping it as a decimal would bring float noise.', 'A running sum reused across passes.'),
      N(9, 'Runs over every mask from 0 to 2^n − 1.', 'Each mask is one way to round all the prices.', '1 << n shifts a 1 left n times, which is 2^n.', 'Recursion with two branches per price is the same search.', 'Exhaustive search over subsets.'),
      N(10, 'Resets sum for this choice.', 'Each mask is scored on its own.', 'A plain assignment of 0.', 'Forgetting this would carry totals over from the last mask.', 'Resetting an accumulator.'),
      N(11, 'Resets error for this choice.', 'Each mask is scored on its own.', 'A plain assignment of 0.', 'Forgetting this would mix two choices\' errors.', 'Resetting an accumulator.'),
      N(12, 'Visits each price b of this choice.', 'Every price contributes its rounded value and its error.', 'b runs from 0 to n − 1.', 'Looping over set bits only would still need the unset ones.', 'Decoding a mask bit by bit.'),
      N(13, 'Checks whether bit b of the mask is set.', 'A set bit means "round price b up".', 'Shifts the mask right by b and keeps the lowest bit.', 'mask & (1 << b) tests the same bit.', 'Reading one bit of a mask.'),
      N(14, 'Adds price b rounded up to the sum.', 'This choice rounds it up.', 'Math.ceil of the price in whole units.', 'For a whole price ceil and floor agree, so both branches give the same.', 'Applying one rounding choice.'),
      N(15, 'Adds the round-up error, in thousandths.', 'Rounding up overshoots by the distance to the next whole number.', 'ceil × 1000 minus the price in thousandths.', 'Math.abs(rounded − price) on decimals gives the same with float noise.', 'Measuring a rounding error exactly.'),
      N(17, 'Adds price b rounded down to the sum.', 'This choice rounds it down.', 'Math.floor of the price in whole units.', 'Math.trunc is the same for non-negative prices.', 'Applying one rounding choice.'),
      N(18, 'Adds the round-down error, in thousandths.', 'Rounding down loses the fractional part.', 'The price minus floor × 1000.', 'milli[b] % 1000 is the same number.', 'Measuring a rounding error exactly.'),
      N(21, 'Checks that this choice hits the target and beats the best so far.', 'Only choices summing to target count; among them the smallest error wins.', 'best === -1 lets the first valid choice in.', 'Collecting all valid errors and taking the minimum later uses more memory.', 'Filtering and keeping a minimum in one test.'),
      N(22, 'Records this choice\'s error as the best.', 'It is the smallest error seen for a valid choice.', 'A plain assignment.', 'Storing the mask too would show which prices go up.', 'Updating a running minimum.'),
      N(25, 'Checks whether no choice hit the target.', 'Then the target is out of reach of any rounding.', 'best is still the sentinel -1.', 'Checking the floor and ceiling totals first avoids the search.', 'Detecting an impossible request.'),
      N(26, 'Returns the text "-1".', 'The problem asks for "-1" when no rounding reaches the target.', 'A string, to match the type of the normal answer.', 'Returning the number -1 would mix types.', 'Signalling an impossible request.'),
      N(28, 'Returns the smallest error with 3 decimals.', 'The answer is asked for as text such as "1.050".', 'Thousandths divided by 1000, then toFixed(3).', 'Building the string from whole and part digits gives the same text.', 'Formatting an exact amount for output.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'There are 2^n masks and each reads all n bits; only the converted prices and a few counters are stored.' },
  },
  optimal: {
    name: 'Round everything down, then lift the largest fractions',
    idea: 'Rounding every price down gives the lowest reachable total; each non-whole price rounded up adds exactly 1. So the target fixes how many prices go up, and the cheapest ones to lift are those with the largest fractional parts (they are already closest to the next whole number).',
    watch: ['milli', 'low', 'fracs', 'ups', 'i', 'error'],
    listing: `function solve({ prices, target }) {
  const milli = prices.map((p) => Math.round(Number(p) * 1000));
  const fracs = [];
  let low = 0;
  let ups = 0;
  let error = 0;
  let i = 0;
  for (i = 0; i < milli.length; i++) {
    low += Math.floor(milli[i] / 1000);
    if (milli[i] % 1000 !== 0) {
      fracs.push(milli[i] % 1000);
    }
  }
  if (target < low || target > low + fracs.length) {
    return '-1';
  }
  ups = target - low;
  fracs.sort((a, b) => b - a);
  for (i = 0; i < fracs.length; i++) {
    if (i < ups) {
      error += 1000 - fracs[i];
    } else {
      error += fracs[i];
    }
  }
  return (error / 1000).toFixed(3);
}`,
    notes: [
      header,
      N(2, 'Turns every price into whole thousandths: milli.', 'Exact whole numbers keep the error free of float noise.', 'Number reads the text, × 1000 shifts three places, Math.round cleans the result.', 'Splitting the text at the dot gives the same two parts.', 'Exact money arithmetic in the smallest unit.'),
      N(3, 'Starts the list of fractional parts, fracs.', 'Only non-whole prices have a real down/up choice; their fractions decide the cost.', 'An empty array filled by the first pass.', 'Keeping every price\'s fraction, zeros included, also works if zeros are never lifted.', 'Collecting the items a greedy will rank.'),
      N(4, 'Starts low, the total with every price rounded down, at 0.', 'It is the smallest total any rounding can reach.', 'The first pass adds each price\'s whole part.', 'Summing ceilings instead and lowering from the top is the mirror image.', 'A baseline for a counting argument.'),
      N(5, 'Declares ups, how many prices must be rounded up.', 'Declared once so the variables panel always shows it.', 'Set after the range check.', 'A const at that point is the usual style.', 'Naming a derived count.'),
      N(6, 'Starts the total error at 0, in thousandths.', 'The second pass adds each price\'s error.', 'A whole-number accumulator.', 'Accumulating decimals would bring float noise.', 'A running sum of costs.'),
      N(7, 'Declares the index i for both passes.', 'Declared once so it stays watchable.', 'Each for loop resets it to 0.', 'Two loop-scoped counters are the usual style.', 'Reusing a loop counter.'),
      N(8, 'Walks every price once.', 'Each price adds to low and maybe to fracs.', 'i runs over all prices.', 'Two separate passes for low and fracs also work.', 'A single preparation pass.'),
      N(9, 'Adds price i rounded down to low.', 'low is the total when nothing is rounded up.', 'Math.floor of thousandths / 1000.', 'Integer division by 1000 in other languages.', 'Building a baseline total.'),
      N(10, 'Checks whether price i has a fractional part.', 'A whole price rounds to itself either way and costs nothing.', 'The remainder modulo 1000 is the fraction in thousandths.', 'Comparing floor and ceil gives the same test.', 'Separating free items from real choices.'),
      N(11, 'Stores the fractional part of price i.', 'It is the cost of rounding down; 1000 minus it is the cost of rounding up.', 'Pushes the remainder in thousandths.', 'Storing the index would allow saying which prices went up.', 'Collecting the keys to rank.'),
      N(14, 'Checks whether the target is out of reach.', 'Totals can only range from low (all down) to low + the number of non-whole prices (all up).', 'Two comparisons on the ends of that range.', 'Running the search and finding nothing reaches the same verdict slowly.', 'Feasibility check before a greedy.'),
      N(15, 'Returns the text "-1".', 'No rounding sums to the target.', 'A string, like the normal answer.', 'Returning the number -1 would mix types.', 'Signalling an impossible request.'),
      N(17, 'Works out how many prices to round up: ups.', 'Each one rounded up raises the total by exactly 1 from low.', 'Subtracts low from target.', 'Counting down from the all-up total is the mirror image.', 'Turning a sum target into a count.'),
      N(18, 'Sorts the fractions from largest to smallest.', 'A large fraction costs little to round up (1 − f) and a lot to round down (f), so those go up first.', 'The comparator b − a gives descending order.', 'A selection of the ups largest values without a full sort also works.', 'Ranking items for a greedy pick.'),
      N(19, 'Walks the sorted fractions.', 'The first ups of them go up, the rest go down.', 'i runs over the sorted list.', 'Summing the two parts with slices is the same.', 'Applying a ranked decision.'),
      N(20, 'Checks whether fraction i is among the first ups.', 'Those are the ones chosen to round up.', 'Compares the position with ups.', 'Splitting the list at ups avoids the test.', 'The cut point of a greedy split.'),
      N(21, 'Adds the round-up error of fraction i.', 'Rounding up overshoots by 1 minus the fraction.', '1000 − fraction in thousandths.', 'Computing ceil − price is the same.', 'Paying the cost of an up-choice.'),
      N(23, 'Adds the round-down error of fraction i.', 'Rounding down loses exactly the fraction.', 'Adds the fraction in thousandths.', 'Computing price − floor is the same.', 'Paying the cost of a down-choice.'),
      N(26, 'Returns the total error with 3 decimals.', 'The answer is wanted as text such as "1.050".', 'Thousandths / 1000, then toFixed(3).', 'Formatting from whole and part digits gives the same text.', 'Formatting an exact amount for output.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Converting and scanning is O(n); sorting the fractional parts is O(n log n). The converted prices and fractions take O(n).' },
  },
  teaching: {
    statement: 'You get a list of prices, each with exactly three decimals, and a whole-number target. Round every price either down or up to a whole number so that the rounded prices add up exactly to target. Among all such roundings, find the smallest total rounding error (the sum of how far each price moved). Return it as text with three decimals, or the text "-1" if no rounding reaches the target.',
    inputFormat: 'prices: numbers from 0.000 upward written with exactly 3 decimals. target: a whole number of 0 or more.',
    outputFormat: 'Text: the smallest total error with exactly 3 decimals (such as "1.050"), or "-1" when the target cannot be reached.',
    intuition: 'Round everything down first. Each non-whole price you then round up adds exactly 1, so the target tells you how many must go up. Moving a price with fraction f up costs 1 − f instead of f, which is cheapest for the largest fractions.',
    bruteForce: 'Try all 2^n down/up choices, keep those summing to target, take the smallest error: O(2^n · n).',
    optimal: 'Check the target lies between the all-down and all-up totals, then round up the (target − low) largest fractions: O(n log n).',
    edgeCases: ['A single price → only its floor or ceiling can match the target.', 'target = 0 → every price must round down to 0, which needs all prices below 1.', 'Whole prices such as 3.000 have no choice and add no error.', 'Target below the all-down total or above the all-up total → "-1".'],
    mistakes: ['Counting whole prices as able to go up by 1.', 'Working in floating point and printing 1.0499999 instead of 1.050.', 'Lifting the smallest fractions instead of the largest.', 'Returning the number -1 when the answer is expected as text.'],
    hints: ['What is the smallest total you can reach, and how much does each round-up add?', 'If exactly m prices must go up, which m make the error smallest?', 'Work in thousandths to keep the arithmetic exact.'],
    interview: 'Ask how whole prices count and how the answer is formatted. Present the counting argument (all-down baseline, +1 per lift), then the sort by fraction; mention a selection algorithm could replace the sort.',
  },
  examples: [
    { name: 'Lift the two largest fractions', raw: { prices: '1.250, 3.800, 2.500, 0.900', target: '8' }, why: 'All down gives 6, so two prices go up: 0.900 and 3.800 cost 0.1 + 0.2, the others cost 0.25 + 0.5: total 1.050.' },
    { name: 'Target out of reach', raw: { prices: '2.100, 4.400', target: '9' }, why: 'The totals possible are 6, 7 or 8; 9 cannot be made, so the answer is "-1".' },
    { name: 'Whole prices only', raw: { prices: '3.000, 5.000', target: '8' }, why: 'Nothing has a fraction, so the only total is 8 and the error is 0.000.' },
    { name: 'Target zero', raw: { prices: '0.400, 0.700', target: '0' }, why: 'Both must round down to 0: error 0.4 + 0.7 = 1.100.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    let low = 0;
    let open = 0;
    const list: string[] = [];
    for (let k = 0; k < n; k++) {
      const whole = randInt(rand, 0, 19);
      const frac = rand() < 0.25 ? 0 : randInt(rand, 1, 999);
      low += whole;
      if (frac > 0) open++;
      list.push(`${S(whole)}.${S(frac).padStart(3, '0')}`);
    }
    const target = Math.max(0, Math.min(120, low + randInt(rand, -1, open + 1)));
    return { prices: list.join(', '), target: S(target) };
  },
});
