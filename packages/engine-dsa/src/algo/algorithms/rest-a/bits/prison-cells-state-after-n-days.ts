import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly cells: number[];
  readonly n: number;
}

const header = solveNote(
  'returns the eight cells (0 = empty, 1 = occupied) as they stand after n days of the neighbour rule',
  'cells (eight 0/1 values, left to right) and n (the number of days)',
  'A plain function is enough; the state is small and nothing needs a class.',
  'Cellular automata and any simulation whose states must eventually repeat.',
);

const rowOf = (cells: ReadonlyArray<number>): number => cells.reduce((acc: number, bit: number): number => acc * 2 + bit, 0);

function cellsViz(rows: ReadonlyArray<{ label: string; value: number }>, hot: number | null): Viz {
  return { kind: 'bits', width: 8, rows: rows.map((r) => ({ label: r.label, value: r.value })), hot };
}

export const prisonCellsStateAfterNDays = problem<In, number[]>({
  id: 'prison-cells-state-after-n-days',
  title: 'Prison Cells State After N Days',
  source: restCredit(1348, 'Prison Cells State After N Days', [tufPage('prison-cells-state-after-n-days', 'Prison Cells State After N Days')]),
  family: 'bits',
  catalogueIds: ['t1348'],
  fields: [
    { name: 'cells', label: 'Cells', hint: 'Exactly eight values, each 0 (empty) or 1 (occupied), left to right.' },
    { name: 'n', label: 'Days n', hint: 'A whole number from 1 to 200.' },
  ],
  limits: 'Exactly 8 cells, each 0 or 1; n from 1 to 200. (The original allows n up to 1,000,000,000; 200 keeps the day-by-day simulation short enough to step through, and the cycle trick is still visible.)',
  parse(raw): Parsed<In> {
    const c = intList(raw['cells'], 'cells', { min: 8, max: 8, lo: 0, hi: 1 });
    if (!c.ok) return (raw['cells'] ?? '').trim() === '' ? err('cells', 'Enter exactly eight values, each 0 or 1.') : c;
    const n = intValue(raw['n'], 'n', 1, 200);
    if (!n.ok) return n;
    return { ok: true, input: { cells: c.input, n: n.input } };
  },
  oracle({ cells, n }) {
    let text = cells.join('');
    const days = Math.min(n, ((n - 1) % 14) + 1);
    for (let d = 0; d < days; d++) {
      let out = '0';
      for (let i = 1; i < 7; i++) out += text.charAt(i - 1) === text.charAt(i + 1) ? '1' : '0';
      text = out + '0';
    }
    return [...text].map((ch): number => Number(ch));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const rows: { label: string; value: number }[] = [{ label: 'day 0', value: rowOf(input.cells) }];
    if (Array.isArray(v['cur'])) rows.push({ label: `day ${S(typeof v['day'] === 'number' ? v['day'] : 0)} (cur)`, value: rowOf(v['cur'] as number[]) });
    if (Array.isArray(v['next'])) rows.push({ label: 'next', value: rowOf(v['next'] as number[]) });
    if (typeof v['state'] === 'number') rows.push({ label: `state at day ${S(typeof v['day'] === 'number' ? v['day'] : 0)}`, value: v['state'] });
    return cellsViz(rows, rows.length - 1);
  },
  brute: {
    name: 'Simulate every day',
    idea: 'Apply the rule once per day, n times: a middle cell is occupied tomorrow exactly when its two neighbours agree today, and the two end cells always end up empty. Correct, but the work grows with n, which is hopeless for n near a billion.',
    watch: ['cur', 'day', 'next'],
    listing: `function solve({ cells, n }) {
  let cur = cells.slice();
  for (let day = 1; day <= n; day++) {
    const next = cur.map((_, i) => (i > 0 && i < 7 && cur[i - 1] === cur[i + 1] ? 1 : 0));
    cur = next;
  }
  return cur;
}`,
    notes: [
      header,
      N(2, 'Copies the starting cells into cur.', 'cur holds today\'s row; the caller\'s array is left untouched.', 'slice makes a fresh array of the same eight values.', 'Changing cells in place would mix today\'s and tomorrow\'s values.', 'Any simulation that keeps the current generation.'),
      N(3, 'Runs one pass per day, from day 1 up to day n.', 'Each pass turns the row of one day into the row of the next.', 'day counts the passes; the loop stops after the n-th one.', 'A while loop counting down n works the same way.', 'Step-by-step simulation for a fixed number of rounds.'),
      N(4, 'Builds tomorrow\'s row from today\'s, cell by cell.', 'Every new cell depends only on today\'s neighbours, so a fresh array is needed.', 'Ends (i = 0 and i = 7) get 0; a middle cell gets 1 when cur[i - 1] equals cur[i + 1].', 'Updating cur in place would read already-changed neighbours.', 'Double buffering: read the old generation, write the new one.'),
      N(5, 'Makes the new row the current row.', 'The next pass must start from tomorrow\'s values.', 'cur now points at the array next just built.', 'Copying values back one by one costs the same and adds lines.', 'Swapping generations at the end of a round.'),
      N(7, 'Returns the row after the last day.', 'After n passes cur is the state on day n.', 'The array of eight 0/1 values is the answer.', 'Returning a string of digits would need a different output format.', 'The end of a fixed-length simulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass of eight cells per day, n days; only two rows of eight cells are kept.' },
  },
  optimal: {
    name: 'Row as a byte, skip the repeating cycle',
    idea: 'Pack the eight cells into one number. There are at most 2^8 rows, so the states must repeat. Remember the day each state was first seen; when one repeats, the gap is the cycle length, so jump forward by whole cycles and simulate only the days left over.',
    watch: ['state', 'seen', 'day', 'period'],
    listing: `function solve({ cells, n }) {
  let state = cells.reduce((acc, bit) => acc * 2 + bit, 0);
  const seen = new Map();
  let day = 0;
  while (day < n) {
    if (seen.has(state)) {
      const period = day - seen.get(state);
      day = n - ((n - day) % period);
      seen.clear();
      continue;
    }
    seen.set(state, day);
    state = ~((state << 1) ^ (state >> 1)) & 126;
    day++;
  }
  return Array.from({ length: 8 }, (_, i) => (state >> (7 - i)) & 1);
}`,
    notes: [
      header,
      N(2, 'Packs the eight cells into one number, state.', 'One integer is cheap to compare and to use as a map key.', 'Reading left to right, each cell becomes the next binary digit: cell 0 is bit 7.', 'A string such as "01011001" would also work as a key, but the rule then needs a loop.', 'Bitmask encoding of a small fixed-size state.'),
      N(3, 'Creates seen, a map from a state to the day it was first met.', 'A repeated state means the rows from then on repeat forever.', 'Map keys are the packed numbers; values are day counts.', 'An array of 256 slots works too, since there are only 2^8 states.', 'Cycle detection by remembering visited states.'),
      N(4, 'Starts the day counter at 0.', 'state currently holds the row on day 0.', 'day is the day whose row state holds.', 'Counting down from n would make the cycle arithmetic harder to read.', 'Tracking time in a simulation.'),
      N(5, 'Keeps going until the row for day n is reached.', 'Each pass either advances one day or jumps by whole cycles.', 'The test day < n is re-checked after every pass.', 'A for loop does not fit, because the jump changes day by more than one.', 'A simulation loop with a possible fast-forward.'),
      N(6, 'Checks whether this state was seen on an earlier day.', 'A repeat proves the sequence has entered a cycle.', 'Map.has looks the number up in constant time.', 'Comparing against every earlier row would be quadratic.', 'Floyd-free cycle detection with a hash map.'),
      N(7, 'Measures the cycle length, period.', 'The same row came back after exactly this many days.', 'Today minus the day this state was first recorded.', 'Assuming the known cycle of 14 works here but is not something to rely on in an interview.', 'Getting the period of a repeating sequence.'),
      N(8, 'Jumps forward by as many whole cycles as fit.', 'Whole cycles return to this same row, so they can be skipped without simulating.', 'Only (n - day) % period days are left after the jump.', 'Simulating the remaining days one by one would undo the saving.', 'Fast-forwarding through a periodic process.'),
      N(9, 'Forgets the recorded days.', 'After the jump the old day numbers no longer match, and fewer than a cycle of days remain.', 'Map.clear empties the map, so no second jump can happen.', 'A boolean "jumped" flag would do the same job.', 'Resetting bookkeeping after a fast-forward.'),
      N(10, 'Goes back to the loop test.', 'The jump may already have reached day n, so the test must run before stepping.', 'continue skips the rest of the body for this pass.', 'An else branch around the step would also work.', 'Re-checking a loop condition after changing its variable.'),
      N(12, 'Records today as the first day this state was seen.', 'A later repeat needs this day to measure the cycle.', 'Map.set stores state → day.', 'Storing only a set of states would lose the day and the period.', 'Remembering the first visit of each state.'),
      N(13, 'Computes tomorrow\'s row with three bit operations.', 'A cell is 1 when its two neighbours are equal, which is "not XOR" of the shifted rows.', 'state << 1 lines each left neighbour up, state >> 1 each right one; ~ of their XOR gives equality; & 126 keeps bits 1 to 6, so both ends become 0.', 'A loop over the eight cells gives the same row in eight steps.', 'Updating every cell at once with word-level bit tricks.'),
      N(14, 'Moves on to the next day.', 'state now describes the row of this new day.', 'day grows by one.', 'Nothing simpler keeps day in step with state.', 'Advancing time in a simulation.'),
      N(16, 'Unpacks state back into eight 0/1 values.', 'The answer is asked for as a list of cells, left to right.', 'Cell i is bit 7 - i: shift right by that much and keep the lowest bit.', 'Building a string of digits would need converting again.', 'Decoding a bitmask into an array.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most 2^8 = 256 distinct rows exist, so at most 256 days are simulated before a repeat and fewer than a cycle after the jump, whatever n is; the map holds at most 256 entries.' },
  },
  teaching: {
    statement: 'Eight cells stand in a row, each empty (0) or occupied (1). Every day all cells change at once: a cell that has a neighbour on both sides becomes occupied when those two neighbours were both occupied or both empty, and empty otherwise. The first and last cells have only one neighbour, so they are always empty after a day passes. Given the starting row and a number of days n, report the row after n days.',
    inputFormat: 'cells: eight values, each 0 or 1, left to right. n: the number of days (1 or more).',
    outputFormat: 'The eight values of the row after n days, as a list.',
    intuition: 'Each row is one of only 256 possible patterns, and tomorrow depends only on today. So the sequence of rows must eventually repeat, and once a row repeats, everything after it repeats with the same period. Skip all the whole cycles and only simulate what is left.',
    bruteForce: 'Simulate day by day, n times: O(n) work, fine for small n but far too slow when n is around a billion.',
    optimal: 'Pack the row into a byte, compute the next day with shifts and XOR, record the first day each byte appears, and jump forward by whole periods on the first repeat: constant work, at most 256 simulated days.',
    edgeCases: ['n = 1: one day only, the ends are already forced to 0.', 'An all-empty row: on day 1 every middle cell has equal (empty) neighbours, so it fills up.', 'n far larger than the cycle: only the remainder of the days matters.', 'The day-0 row may never come back, because its ends can be 1 and later rows cannot.'],
    mistakes: ['Updating the row in place, so a cell reads a neighbour that has already changed today.', 'Expecting the starting row to be part of the cycle; the cycle may only start from day 1.', 'Forgetting that the end cells become 0 instead of keeping their old value.'],
    hints: ['How many different rows of eight 0/1 cells can there be?', 'If the row on day 5 equals the row on day 19, what is the row on day 33?'],
    interview: 'Explain the pigeonhole argument for why a cycle must appear, then store first-seen days in a map. Mention that the period here turns out to be 14 (or a divisor of it), but derive it at run time rather than hard-coding it.',
  },
  examples: [
    { name: 'Long run with a cycle jump', raw: { cells: '0, 1, 0, 1, 1, 0, 0, 1', n: '40' }, why: 'Forty days are more than one cycle, so the fast version detects a repeat and skips ahead.' },
    { name: 'One day only (smallest n)', raw: { cells: '1, 0, 0, 1, 0, 0, 1, 0', n: '1' }, why: 'A single application of the rule; no state can repeat yet.' },
    { name: 'All empty to start', raw: { cells: '0, 0, 0, 0, 0, 0, 0, 0', n: '3' }, why: 'Every middle cell has two equal neighbours on day 0, so the row fills in from the middle.' },
    { name: 'Largest n, ends start occupied', raw: { cells: '1, 1, 0, 0, 1, 0, 1, 1', n: '200' }, why: 'The largest n allowed here: one jump skips many whole cycles, and the day-0 row (with occupied ends) never comes back.' },
  ],
  generate(rand) {
    const cells = Array.from({ length: 8 }, (): number => (rand() < 0.5 ? 0 : 1));
    const n = rand() < 0.5 ? randInt(rand, 1, 12) : randInt(rand, 13, 200);
    return { cells: cells.join(', '), n: S(n) };
  },
});
