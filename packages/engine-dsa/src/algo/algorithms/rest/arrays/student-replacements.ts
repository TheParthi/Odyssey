import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly ranks: number[];
}

const MAX_N = 10;

const header = solveNote(
  'returns how many times a newly arrived student replaces the one currently selected',
  'ranks',
  'A plain function fits: the arrivals are read in order and one count comes back.',
  'Counting how often a running record (best score, lowest price) is broken.',
);

export const studentReplacements = problem<In, number>({
  id: 'student-replacements',
  title: 'Student Replacements',
  source: restCredit(1067, 'Student Replacements', [tufPage('student-replacements', 'Student Replacements')]),
  family: 'array',
  catalogueIds: ['t1067'],
  fields: [{ name: 'ranks', label: 'Ranks in arrival order', hint: '1 to 10 whole numbers from 1 to 20, separated by commas. A lower rank is better.' }],
  limits: '1–10 students, ranks 1–20. (The original allows 100,000 students with ranks up to 100,000; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['ranks'], 'ranks', { min: 1, max: MAX_N, lo: 1, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { ranks: a.input } };
  },
  oracle({ ranks }) {
    return ranks.filter((r, i) => i > 0 && r < Math.min(...ranks.slice(0, i))).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.ranks.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && typeof v['i'] === 'number' && v['j'] < v['i']) marks['j'] = v['j'];
    return arrayViz(input.ranks, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Compare each arrival with everyone before',
    idea: 'A student replaces the current pick exactly when their rank is strictly better than every earlier student\'s, because the pick is always the best seen so far. Check that by scanning all earlier ranks for each student: O(n²).',
    watch: ['i', 'j', 'better', 'count'],
    listing: `function solve({ ranks }) {
  let count = 0;
  for (let i = 1; i < ranks.length; i++) {
    let better = true;
    for (let j = 0; j < i; j++) {
      if (ranks[j] <= ranks[i]) {
        better = false;
      }
    }
    if (better) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the replacement count at 0.', 'The first student is picked without replacing anyone.', 'It grows by one for each replacement found.', 'Collecting the replacing students and taking the length works too.', 'Counting events while scanning a sequence.'),
      N(3, 'Takes each arriving student i after the first.', 'Student 0 is picked automatically and can never be a replacement.', 'i runs from 1 to the last index.', 'Starting at 0 would need a special case for the empty "before" list.', 'Scanning arrivals in order.'),
      N(4, 'Assumes student i beats everyone before until proved wrong.', 'One earlier rank that is as good or better is enough to rule i out.', 'A flag starts true and may be cleared by the inner loop.', 'Using every() over a slice expresses the same test in one call.', 'The "for all" check written as a flag.'),
      N(5, 'Walks every earlier student j.', 'The current pick is the best of all of them, so all are compared.', 'j runs from 0 to i - 1.', 'Stopping at the first failure with break would save a few steps.', 'Comparing one item with all its predecessors.'),
      N(6, 'Checks whether earlier student j ranks as well or better.', 'Ties do not replace: the newcomer must be strictly better.', 'A lower or equal rank at j means i is not strictly the best.', 'Using < here would let ties count as replacements, which is wrong.', 'Testing for a counterexample.'),
      N(7, 'Marks student i as not a replacement.', 'An earlier student is at least as good, so i is not picked.', 'The flag becomes false and stays false.', 'Breaking out here would end the scan early with the same result.', 'Clearing a "for all" flag.'),
      N(10, 'Checks whether student i beat everyone before.', 'Only a strictly better student replaces the current pick.', 'The flag survived every comparison.', 'Comparing with a stored minimum is the optimal idea.', 'Acting on the result of a "for all" check.'),
      N(11, 'Counts one more replacement.', 'Student i is strictly better than the current pick.', 'count grows by one.', 'Nothing simpler keeps a running total.', 'Counting events.'),
      N(14, 'Returns the number of replacements.', 'Every arrival has been checked against everyone before.', 'count holds the total.', 'Returning the replacing ranks would answer a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Student i is compared with i earlier students, about n²/2 comparisons in all; only a flag and a count are kept.' },
  },
  optimal: {
    name: 'Remember the current pick',
    idea: 'Keep the rank of the student currently selected. Each arrival is compared with it once: a strictly lower rank becomes the new pick and counts as a replacement. One pass, O(n).',
    watch: ['i', 'chosen', 'count'],
    listing: `function solve({ ranks }) {
  let chosen = ranks[0];
  let count = 0;
  for (let i = 1; i < ranks.length; i++) {
    if (ranks[i] < chosen) {
      chosen = ranks[i];
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Selects the first student\'s rank as the current pick.', 'The first arrival is always selected automatically.', 'ranks[0] exists because there is at least one student.', 'Starting at Infinity would wrongly count the first student as a replacement.', 'Seeding a running minimum with the first item.'),
      N(3, 'Starts the replacement count at 0.', 'No one has been replaced yet.', 'It grows by one each time the pick changes.', 'Counting changes of chosen afterwards would need the history stored.', 'Counting events while scanning a sequence.'),
      N(4, 'Takes each later arrival i in order.', 'Each newcomer is compared with the pick once.', 'i runs from 1 to the last index.', 'Starting at 0 compares the first student with itself, harmless but pointless.', 'A single linear scan.'),
      N(5, 'Checks whether the newcomer is strictly better than the pick.', 'Only a strictly lower rank replaces; a tie keeps the current pick.', 'One comparison with the stored rank.', 'Using <= would count ties as replacements.', 'Testing for a new record low.'),
      N(6, 'Makes the newcomer the current pick.', 'Later arrivals must now beat this better rank.', 'chosen takes the newcomer\'s rank.', 'Storing the index instead would also allow naming the student.', 'Updating a running minimum.'),
      N(7, 'Counts one more replacement.', 'The pick just changed.', 'count grows by one.', 'Nothing simpler keeps a running total.', 'Counting events.'),
      N(10, 'Returns the number of replacements.', 'Every arrival has been compared with the pick.', 'count holds the total.', 'Returning chosen would give the final best rank instead.', 'The end of a running-record scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each student is compared once with the stored pick; only the pick and the count are kept.' },
  },
  teaching: {
    statement: 'Students arrive one after another, each with a rank (a lower rank is better). The first student is selected straight away. After that, whenever a student arrives whose rank is strictly better than the selected student\'s, that student replaces the selected one. Return how many replacements happen.',
    inputFormat: 'ranks: the students\' ranks, in arrival order.',
    outputFormat: 'One number: the count of replacements.',
    intuition: 'The selected student is always the best seen so far, so a replacement is just a new record low. Remember the current record and count how often it is broken.',
    bruteForce: 'For each arrival, check that it beats every earlier rank: O(n²) time, O(1) memory.',
    optimal: 'Keep the current pick\'s rank; count each strictly lower arrival and make it the new pick: O(n) time, O(1) memory.',
    edgeCases: ['One student → 0 replacements.', 'Equal ranks never replace: [2, 2, 3] gives 0.', 'Strictly falling ranks replace every time: n - 1 replacements.', 'With 100,000 students the O(n²) scan is too slow.'],
    mistakes: ['Counting ties as replacements (using <= instead of <).', 'Counting the first student\'s selection as a replacement.', 'Forgetting to update the pick, so later arrivals are compared with the first student only.'],
    hints: ['Who is the selected student at any moment, compared with everyone seen so far?', 'What single number do you need to remember to decide each arrival?'],
    interview: 'Restate it as "count new strict minimums in a stream". Confirm that ties do not count and that the first pick is free; then the one-pass answer is immediate.',
  },
  examples: [
    { name: 'One replacement', raw: { ranks: '4, 1, 2' }, why: 'Rank 1 beats rank 4; rank 2 does not beat 1: answer 1.' },
    { name: 'Ties do not count', raw: { ranks: '2, 2, 3' }, why: 'Nobody is strictly better than the first student: answer 0.' },
    { name: 'One student', raw: { ranks: '1' }, why: 'The smallest input: the only student is selected and never replaced.' },
    { name: 'Records keep falling', raw: { ranks: '9, 7, 8, 7, 3, 5, 1' }, why: '7, 3 and 1 each set a new best; the second 7 only ties: answer 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 5 : 20;
    const ranks = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { ranks: ranks.join(', ') };
  },
});
