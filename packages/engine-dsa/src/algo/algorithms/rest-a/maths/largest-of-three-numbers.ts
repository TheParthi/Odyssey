import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
  readonly C: number;
}

const header = solveNote(
  'returns the largest of the three numbers A, B and C',
  'A, B and C, three whole numbers that may be negative',
  'A plain function is enough: three values in, one value out.',
  'Choosing the best of a few fixed candidates, such as three quotes or three test scores.',
);

function picture(v: Vars, input: In): Viz {
  const vals = [input.A, input.B, input.C];
  const best = typeof v['best'] === 'number' ? v['best'] : null;
  const tones: Array<Array<'plain' | 'on'>> = [vals.map((x): 'plain' | 'on' => (best !== null && x === best ? 'on' : 'plain'))];
  return gridViz([vals.map(S)], {
    rowLabels: [best === null ? 'values' : `best so far ${S(best)}`],
    colLabels: ['A', 'B', 'C'],
    tones,
    depsLabel: 'the three numbers; the highlighted one equals the best seen so far',
  });
}

export const largestOfThreeNumbers = problem<In, number>({
  id: 'largest-of-three-numbers',
  title: 'Largest of Three Numbers',
  source: restCredit(1209, 'Largest of Three Numbers', [tufPage('largest-of-three-numbers', 'Largest of Three Numbers')]),
  family: 'math',
  catalogueIds: ['t1209'],
  fields: [
    { name: 'A', label: 'A', hint: 'A whole number from -1000 to 1000.' },
    { name: 'B', label: 'B', hint: 'A whole number from -1000 to 1000.' },
    { name: 'C', label: 'C', hint: 'A whole number from -1000 to 1000.' },
  ],
  limits: 'A, B and C from -1000 to 1000, the same as the original limits.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['A'], 'A', -1000, 1000);
    if (!a.ok) return a;
    const b = intValue(raw['B'], 'B', -1000, 1000);
    if (!b.ok) return b;
    const c = intValue(raw['C'], 'C', -1000, 1000);
    if (!c.ok) return c;
    return { ok: true, input: { A: a.input, B: b.input, C: c.input } };
  },
  oracle({ A, B, C }) {
    const sorted: number[] = [A, B, C].sort((x, y) => y - x);
    return sorted[0] ?? A;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Test each candidate against both others',
    idea: 'For each of A, B and C in turn, ask whether it is at least as large as the other two; the first one that passes is the answer. Every candidate needs two comparisons, so up to four are spent where two would do.',
    watch: [],
    listing: `function solve({ A, B, C }) {
  if (A >= B && A >= C) {
    return A;
  }
  if (B >= A && B >= C) {
    return B;
  }
  return C;
}`,
    notes: [
      header,
      N(2, 'Checks whether A is at least as large as both B and C.', 'If it is, nothing beats A and it is the answer.', 'Two comparisons joined with &&; >= lets ties count as a win.', 'Using > would reject A when it ties with the largest other value.', 'Testing one candidate against all rivals.'),
      N(3, 'Returns A when it beat or tied both others.', 'A is the largest value, so the search can stop.', 'The number itself is returned unchanged.', 'Storing it and returning later would give the same result.', 'Stopping as soon as a winner is proven.'),
      N(5, 'Checks whether B is at least as large as both A and C.', 'A lost, so the answer is B or C; B wins if it beats both.', 'Two more comparisons, again with >= so ties pass.', 'Skipping B >= A (already known false for A) would save one test.', 'Repeating the same all-rivals test for the next candidate.'),
      N(6, 'Returns B when it beat or tied both others.', 'B is the largest value.', 'The number itself is returned unchanged.', 'An else-if chain would read the same way.', 'Stopping on the second proven winner.'),
      N(8, 'Returns C when neither A nor B was the largest.', 'Some value must be the largest, and A and B were ruled out.', 'Reached only when both checks above were false.', 'Testing C the same way would be a wasted comparison.', 'The last candidate wins by elimination.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most four comparisons for three values and nothing stored; for k values this method costs O(k²).' },
  },
  optimal: {
    name: 'Running maximum',
    idea: 'Start with best = A, then let B and C each replace it if larger. Two comparisons in total, and the same idea scales to any number of values with one comparison each.',
    watch: ['best'],
    listing: `function solve({ A, B, C }) {
  let best = A;
  if (B > best) {
    best = B;
  }
  if (C > best) {
    best = C;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at A.', 'With only one value seen, it is the largest so far.', 'A plain copy of the first number.', 'Starting at -Infinity would add one extra comparison with A.', 'Opening a running maximum with the first item.'),
      N(3, 'Checks whether B is larger than the best so far.', 'Only a strictly larger value needs to replace best.', 'One comparison; negative numbers compare correctly.', 'Math.max(best, B) does the test and update in one call.', 'Updating a running maximum.'),
      N(4, 'Makes B the new best.', 'B beat every value seen so far.', 'A plain assignment.', 'Keeping the old value would lose the larger one.', 'Recording a new maximum.'),
      N(6, 'Checks whether C is larger than the best so far.', 'C is the last value that could still change the answer.', 'One comparison against whichever of A and B won.', 'Comparing C with A and B separately repeats work already done.', 'The last step of a running maximum.'),
      N(7, 'Makes C the new best.', 'C beat both earlier values.', 'A plain assignment.', 'Returning C here directly would also work, but one exit is simpler to read.', 'Recording a new maximum.'),
      N(9, 'Returns the largest value seen.', 'Every number has been compared, so best is the maximum.', 'Returns the number unchanged.', 'Returning the name of the winner (A, B or C) would be a different question.', 'The end of a running-maximum scan.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly two comparisons and one stored value; for k values it is k - 1 comparisons, O(k).' },
  },
  teaching: {
    statement: 'You are given three whole numbers A, B and C, any of which may be negative. Report the largest of the three. If several share the largest value, that value is the answer.',
    inputFormat: 'A, B and C: whole numbers from -1000 to 1000.',
    outputFormat: 'One number: the largest of the three.',
    intuition: 'Carry the best value found so far. Each new number either beats it and takes its place, or does not and is forgotten.',
    bruteForce: 'Check each value against both of the others (A >= B and A >= C, and so on): up to four comparisons.',
    optimal: 'Keep a running maximum: best = A, then compare with B and with C: two comparisons, O(1) memory.',
    edgeCases: ['All three negative: the one closest to zero wins (-2 beats -9 and -40).', 'Ties: when two or three values share the maximum, that value is still the answer.', 'All three equal.'],
    mistakes: ['Using > in the brute force, so a value tied for largest fails every test.', 'Comparing C only with A and forgetting B.', 'Starting best at 0, which is wrong when every value is negative.'],
    hints: ['After looking at A and B, what single value do you need to remember?', 'Does starting from 0 work when all three numbers are negative?'],
    interview: 'Write the running maximum and mention that it generalises to a list in one pass; also mention the zero-start trap for negative inputs.',
  },
  examples: [
    { name: 'Middle value largest', raw: { A: '3', B: '17', C: '9' }, why: 'B wins; the brute force needs its second test, the running maximum replaces best once.' },
    { name: 'Last value largest, all negative', raw: { A: '-40', B: '-9', C: '-2' }, why: 'Negative values; -2 is the largest, so both approaches reach their last update.' },
    { name: 'First value largest', raw: { A: '850', B: '-3', C: '120' }, why: 'A wins at once; best is never replaced.' },
    { name: 'Tie for the largest', raw: { A: '5', B: '5', C: '1' }, why: 'Two values share the maximum; >= in the brute force accepts A on the tie.' },
  ],
  generate(rand) {
    const a = randInt(rand, -1000, 1000);
    const b = rand() < 0.15 ? a : randInt(rand, -1000, 1000);
    const c = rand() < 0.15 ? b : randInt(rand, -1000, 1000);
    return { A: S(a), B: S(b), C: S(c) };
  },
});
