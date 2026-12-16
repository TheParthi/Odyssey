import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly applicants: number[];
  readonly apartments: number[];
  readonly k: number;
}

const header = solveNote(
  'returns how many applicants can each get a different apartment whose size is within k of the size they asked for',
  'applicants, apartments and k',
  'A plain function is enough; the matching is built and counted in one call.',
  'Assigning rooms, seats or slots to people who will accept anything close to what they asked for.',
);

function matchCount({ applicants, apartments, k }: In): number {
  const owner: number[] = apartments.map(() => -1);
  const tryApplicant = (p: number, seen: boolean[]): boolean => {
    for (let r = 0; r < apartments.length; r++) {
      if (seen[r] === true || Math.abs((apartments[r] ?? 0) - (applicants[p] ?? 0)) > k) continue;
      seen[r] = true;
      const cur = owner[r] ?? -1;
      if (cur === -1 || tryApplicant(cur, seen)) {
        owner[r] = p;
        return true;
      }
    }
    return false;
  };
  let total = 0;
  for (let p = 0; p < applicants.length; p++) if (tryApplicant(p, apartments.map(() => false))) total++;
  return total;
}

export const apartments = problem<In, number>({
  id: 'apartments',
  title: 'Apartments',
  source: restCredit(1143, 'Apartments', [
    page('TakeUForward practice page: "Apartments"', 'https://takeuforward.org/practice/dsa/apartments'),
    page('CSES 1084 (a similar task)', 'https://cses.fi/problemset/task/1084', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1143'],
  fields: [
    { name: 'applicants', label: 'Wanted sizes', hint: 'Whole numbers from 1 to 1000000000, one per applicant, separated by commas. 1 to 8 of them.' },
    { name: 'apartments', label: 'Apartment sizes', hint: 'Whole numbers from 1 to 1000000000, one per apartment, separated by commas. 1 to 8 of them.' },
    { name: 'k', label: 'Tolerance k', hint: 'A whole number from 0 to 1000000000: the largest allowed difference between wanted and actual size.' },
  ],
  limits: '1–8 applicants and 1–8 apartments, sizes 1 to 10⁹, k from 0 to 10⁹. (The original allows 2 × 10⁵ of each; eight keeps both lists readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['applicants'], 'applicants', { min: 1, max: 8, lo: 1, hi: 1000000000 });
    if (!a.ok) return a;
    const b = intList(raw['apartments'], 'apartments', { min: 1, max: 8, lo: 1, hi: 1000000000 });
    if (!b.ok) return b;
    const k = intValue(raw['k'], 'k', 0, 1000000000);
    if (!k.ok) return k;
    return { ok: true, input: { applicants: a.input, apartments: b.input, k: k.input } };
  },
  oracle: (input) => matchCount(input),
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['b'])) {
      const b = v['b'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['j'] === 'number' && v['j'] < b.length) marks['j'] = v['j'];
      return arrayViz(b, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] < input.apartments.length) marks['j'] = v['j'];
    if (typeof v['pick'] === 'number' && v['pick'] >= 0) marks['pick'] = v['pick'];
    const taken = Array.isArray(v['taken']) ? (v['taken'] as boolean[]) : [];
    return arrayViz(input.apartments, { marks, highlight: Object.values(marks), settled: taken.flatMap((t, x) => (t ? [x] : [])) });
  },
  brute: {
    name: 'Each applicant scans every apartment',
    idea: 'Serve the applicants from the smallest wanted size up. For each one, look through every apartment and take the smallest free one within k. This is the right greedy choice, but the scan costs O(m) per applicant.',
    watch: ['want', 'taken', 'matched', 'size', 'pick', 'j'],
    listing: `function solve({ applicants, apartments, k }) {
  const want = applicants.slice().sort((p, q) => p - q);
  const taken = new Array(apartments.length).fill(false);
  let matched = 0;
  for (const size of want) {
    let pick = -1;
    for (let j = 0; j < apartments.length; j++) {
      if (!taken[j] && Math.abs(apartments[j] - size) <= k && (pick === -1 || apartments[j] < apartments[pick])) {
        pick = j;
      }
    }
    if (pick !== -1) {
      taken[pick] = true;
      matched++;
    }
  }
  return matched;
}`,
    notes: [
      header,
      N(2, 'Copies the wanted sizes and sorts them, smallest first.', 'Serving small requests first means a small apartment is never wasted on someone who could take a bigger one.', 'slice copies; the comparator p - q sorts numbers by value.', 'Serving in input order can block a later applicant and lose a match.', 'Greedy matching between two sets of numbers.'),
      N(3, 'Creates one taken flag per apartment, all false.', 'Each apartment can go to only one applicant.', 'new Array(m).fill(false) makes the flags.', 'Removing apartments from a list also works but shifts elements each time.', 'Marking used resources in a scan-based greedy.'),
      N(4, 'Starts the match count at 0.', 'Each successful assignment adds one.', 'matched is the answer being built.', 'Counting true flags at the end gives the same number.', 'Counting the result of a greedy loop.'),
      N(5, 'Takes the applicants one by one, smallest wanted size first.', 'The sorted order is what makes the greedy choice safe.', 'size is the wanted size of the current applicant.', 'Walking indices into want works the same.', 'The outer loop of a one-by-one assignment.'),
      N(6, 'Sets pick to -1, meaning no apartment chosen yet.', 'The scan below may find none that fits.', '-1 is not a valid index, so it cannot be mistaken for one.', 'A separate boolean "found" works but adds a variable.', 'A "best so far" index with a none value.'),
      N(7, 'Looks at every apartment j.', 'The smallest fitting free apartment could be anywhere in the unsorted list.', 'j runs over all m indices.', 'Sorting the apartments would let the scan stop early; that is the optimal version.', 'A linear search for the best candidate.'),
      N(8, 'Checks that apartment j is free, within k, and smaller than the current pick.', 'Among the fitting apartments the smallest one is the least useful to later, larger applicants.', 'Three tests joined by &&: free, |size difference| ≤ k, and smaller than pick (or no pick yet).', 'Taking the first fitting apartment instead can waste a big one and lose a match.', 'Filtering and minimising in one test.'),
      N(9, 'Remembers apartment j as the best pick so far.', 'It fits and is the smallest fitting one seen.', 'Stores the index, not the size, so it can be marked taken.', 'Storing the size alone would lose which apartment it was.', 'Updating a running minimum by index.'),
      N(12, 'Checks whether any apartment fitted.', 'An applicant with no fitting free apartment simply goes without.', 'pick is still -1 when the scan found nothing.', 'Nothing simpler tells the two cases apart.', 'Acting only when a search succeeded.'),
      N(13, 'Marks the picked apartment as taken.', 'Nobody else may get it.', 'Sets its flag to true.', 'Forgetting this lets two applicants share one apartment.', 'Consuming a resource in a greedy assignment.'),
      N(14, 'Counts one more matched applicant.', 'This applicant now has an apartment.', 'matched grows by one.', 'Nothing else needs updating.', 'Counting successes.'),
      N(17, 'Returns the number of matched applicants.', 'Every applicant has been served or skipped.', 'matched is the size of the matching built.', 'Returning the pairs would answer a different question.', 'The end of a greedy assignment.'),
    ],
    complexity: { time: 'O(n log n + n · m)', space: 'O(n + m)', reason: 'Sorting the n requests costs O(n log n); each request then scans all m apartments. The sorted copy and the flags take linear memory.' },
  },
  optimal: {
    name: 'Sort both lists, walk two pointers',
    idea: 'Sort both lists. Look at the smallest unserved applicant and the smallest unused apartment: if the apartment is too small for this applicant it is too small for everyone after, so skip it; if it is too big, nobody can give this applicant anything, so skip the applicant; otherwise pair them.',
    watch: ['a', 'b', 'i', 'j', 'matched'],
    listing: `function solve({ applicants, apartments, k }) {
  const a = applicants.slice().sort((p, q) => p - q);
  const b = apartments.slice().sort((p, q) => p - q);
  let i = 0;
  let j = 0;
  let matched = 0;
  while (i < a.length && j < b.length) {
    if (b[j] < a[i] - k) {
      j++;
    } else if (b[j] > a[i] + k) {
      i++;
    } else {
      matched++;
      i++;
      j++;
    }
  }
  return matched;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the wanted sizes into a.', 'In sorted order each pointer only ever needs to move forward.', 'slice copies; p - q sorts by value, not as text.', 'Sorting the input itself would change the caller\'s data.', 'Preparing two sorted lists for a merge-like walk.'),
      N(3, 'Sorts a copy of the apartment sizes into b.', 'Both lists sorted lets one comparison decide which side to skip.', 'Same copy-and-sort as line 2.', 'A sorted multiset with "lower bound" search also works, at O(log m) per applicant.', 'Preparing two sorted lists for a merge-like walk.'),
      N(4, 'Puts i on the smallest wanted size.', 'i marks the next applicant still waiting.', 'i starts at index 0 of the sorted a.', 'Nothing simpler tracks the waiting applicants.', 'Opening a two-list walk.'),
      N(5, 'Puts j on the smallest apartment.', 'j marks the next apartment still free.', 'j starts at index 0 of the sorted b.', 'Nothing simpler tracks the free apartments.', 'Opening a two-list walk.'),
      N(6, 'Starts the match count at 0.', 'Each pairing adds one.', 'matched is the answer being built.', 'Counting at the end would need the pairs stored.', 'Counting the result of a greedy walk.'),
      N(7, 'Keeps going while both an applicant and an apartment remain.', 'When either list runs out, no more pairs can be made.', 'Each pass moves at least one pointer, so the loop ends after at most n + m passes.', 'Looping over applicants only would need an inner search.', 'The main loop of a two-pointer merge.'),
      N(8, 'Checks whether apartment j is too small for applicant i.', 'If it is below a[i] - k, it is also too small for every later, larger request.', 'Compares b[j] with the lowest size applicant i accepts.', 'Using <= would wrongly throw away an apartment exactly k smaller.', 'Discarding an item that can never be used.'),
      N(9, 'Skips apartment j.', 'No remaining applicant can take it.', 'j moves forward by one.', 'Moving i would lose an applicant who might still be served.', 'Advancing the pointer whose item is useless.'),
      N(10, 'Checks whether apartment j is too big for applicant i.', 'If even the smallest free apartment is above a[i] + k, applicant i can get nothing.', 'Compares b[j] with the highest size applicant i accepts.', 'Using >= would refuse an apartment exactly k bigger, which is allowed.', 'Discarding a request that can never be met.'),
      N(11, 'Skips applicant i.', 'Every free apartment is too big for them.', 'i moves forward by one.', 'Moving j would throw away an apartment a later applicant may need.', 'Advancing the pointer whose item is hopeless.'),
      N(13, 'Counts a match: apartment j goes to applicant i.', 'It fits, and it is the smallest one left, so giving it away harms nobody later.', 'matched grows by one.', 'Searching for a "better" apartment for i cannot raise the total.', 'The greedy pairing step.'),
      N(14, 'Moves past the served applicant.', 'Applicant i now has an apartment.', 'i grows by one, to the next request.', 'Both pointers must move, or the pair would be counted again.', 'Consuming the left item of a pair.'),
      N(15, 'Moves past the given-away apartment.', 'Apartment j is no longer free.', 'j grows by one, to the next apartment.', 'Leaving j would let two applicants share it.', 'Consuming the right item of a pair.'),
      N(18, 'Returns the number of matched applicants.', 'One list ran out, so no further pair is possible.', 'matched is the size of the matching.', 'Returning the pairs would need them recorded inside the loop.', 'The end of a two-pointer walk.'),
    ],
    complexity: { time: 'O(n log n + m log m)', space: 'O(n + m)', reason: 'Sorting dominates; the walk moves a pointer every pass, so it takes at most n + m passes. The sorted copies take linear memory.' },
  },
  teaching: {
    statement: 'Some applicants each ask for an apartment of a certain size, and some apartments of given sizes are free. An applicant accepts an apartment if its size differs from the wanted size by at most k. Each applicant gets at most one apartment and each apartment goes to at most one applicant. Return the largest number of applicants who can be housed.',
    inputFormat: 'applicants: the wanted sizes. apartments: the available sizes. k: the allowed difference (0 means an exact match is needed).',
    outputFormat: 'One whole number: the most applicants that can get an apartment.',
    intuition: 'Sort both lists. The smallest waiting applicant should get the smallest free apartment that fits: any apartment too small for them is too small for everyone after, and using the smallest fitting one keeps the bigger ones for bigger requests.',
    bruteForce: 'Serve requests in sorted order and scan all apartments for the smallest free fitting one: O(n log n + n · m) time.',
    optimal: 'Sort both lists and walk two pointers, skipping whichever item can never be used: O(n log n + m log m) time, O(n + m) memory.',
    edgeCases: ['k = 0: only exact sizes match.', 'No apartment fits anyone: the answer is 0.', 'More apartments than applicants (or the reverse): the walk stops when either list ends.', 'Sizes near 10⁹ with k near 10⁹: a[i] - k can go negative and a[i] + k can pass 2³¹ in 32-bit languages.'],
    mistakes: ['Serving applicants in input order instead of sorted order.', 'Using < and > the wrong way round in the two skip tests, or adding = to them.', 'Computing a[i] + k in a 32-bit int in Java or C++, which overflows.'],
    hints: ['If the smallest free apartment is too small for the smallest waiting applicant, who could ever use it?', 'If it is too big for that applicant, can anything else fit them?'],
    interview: 'Clarify "within k" is inclusive. State the exchange argument for pairing the smallest request with the smallest fitting apartment, then the two-pointer walk; mention that a general bipartite matching would also work but is far slower and ignores the sorted structure.',
  },
  examples: [
    { name: 'A leftover apartment that is too small', raw: { applicants: '12, 3, 7, 20', apartments: '9, 4, 25, 6', k: '2' }, why: 'Three sizes fit someone, but 9 is below 12 - 2 and 25 is above 20 + 2: two matches.' },
    { name: 'Exact sizes only (k = 0)', raw: { applicants: '5, 5, 8', apartments: '5, 8, 8', k: '0' }, why: 'With no tolerance, the second 5 finds nothing and is skipped; the answer is 2.' },
    { name: 'Nothing fits', raw: { applicants: '1, 2', apartments: '50', k: '3' }, why: 'The only apartment is too big for everyone, so each applicant is skipped: 0.' },
    { name: 'Smallest fitting apartment first', raw: { applicants: '10, 14', apartments: '13, 9', k: '4' }, why: 'Giving 13 to the 10-applicant would leave 14 with nothing; giving 9 houses both.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const m = randInt(rand, 1, 8);
    const hi = rand() < 0.85 ? 30 : 1000000000;
    const k = rand() < 0.2 ? 0 : randInt(rand, 0, hi < 100 ? 5 : 1000000000);
    const a = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const b = Array.from({ length: m }, () => randInt(rand, 1, hi));
    return { applicants: a.join(', '), apartments: b.join(', '), k: S(k) };
  },
});
