import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly people: number[];
  readonly limit: number;
}

const header = solveNote(
  'returns the fewest boats that carry everyone, with at most two people per boat and a weight limit per boat',
  'people and limit',
  'A plain function is enough; a list of weights and one limit are the whole input.',
  'Packing items in pairs under a capacity, such as seating riders two to a vehicle.',
);

/** Independent check: exact search over subsets (memoised); the lowest person left rides alone or with one other. */
function fewestBoats(people: ReadonlyArray<number>, limit: number): number {
  const n = people.length;
  const memo = new Map<number, number>();
  const go = (mask: number): number => {
    if (mask === 0) return 0;
    const seen = memo.get(mask);
    if (seen !== undefined) return seen;
    let a = 0;
    while ((mask & (1 << a)) === 0) a++;
    const rest = mask & ~(1 << a);
    let best = 1 + go(rest);
    for (let b = a + 1; b < n; b++) {
      if ((rest & (1 << b)) !== 0 && (people[a] ?? 0) + (people[b] ?? 0) <= limit) best = Math.min(best, 1 + go(rest & ~(1 << b)));
    }
    memo.set(mask, best);
    return best;
  };
  return go((1 << n) - 1);
}

export const boatsToSavePeople = problem<In, number>({
  id: 'boats-to-save-people',
  title: 'Boats to Save People',
  source: xCredit('x011', 'Boats to Save People', [
    page('TakeUForward article: "Boats to Save People"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/boats-to-save-people'),
    doocs(881, 'Boats to Save People'),
    leetcode('boats-to-save-people', 881, 'Boats to Save People'),
  ]),
  family: 'greedy',
  catalogueIds: ['x011'],
  fields: [
    { name: 'people', label: 'Weights', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 10 of them, none above the limit.' },
    { name: 'limit', label: 'Boat limit', hint: 'A whole number from 1 to 100: the most weight one boat can carry.' },
  ],
  limits: '1–10 people, each weighing 1 to the limit; limit from 1 to 100. (The original allows up to 50,000 people and a limit up to 30,000.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['people'], 'people', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const l = intValue(raw['limit'], 'limit', 1, 100);
    if (!l.ok) return l;
    const heavy = a.input.find((w) => w > l.input);
    if (heavy !== undefined) return err('people', `A person weighing ${S(heavy)} is over the boat limit of ${S(l.input)}; every person must fit in a boat alone.`);
    return { ok: true, input: { people: a.input, limit: l.input } };
  },
  oracle({ people, limit }) {
    return fewestBoats(people, limit);
  },
  format: (o) => S(o),
  pic(v, input) {
    const w = Array.isArray(v['w']) ? (v['w'] as number[]) : input.people;
    const marks: Record<string, number> = {};
    for (const name of ['i', 'j', 'lo', 'hi']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < w.length) marks[name] = x;
    }
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : null;
    const settled: number[] = [];
    if (used !== null) used.forEach((u, k) => {
      if (u) settled.push(k);
    });
    else if (typeof v['lo'] === 'number' && typeof v['hi'] === 'number') {
      const lo = v['lo'];
      const hi = v['hi'];
      w.forEach((_, k) => {
        if (k < lo || k > hi) settled.push(k);
      });
    }
    return arrayViz(w, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Seat the heaviest, search for the heaviest partner who fits',
    idea: 'Sort heaviest first. Each person not yet seated takes a new boat and looks down the list for the heaviest unseated person who still fits beside them. Checking every later person for every boat costs about n²/2 comparisons.',
    watch: ['w', 'used', 'i', 'j', 'boats'],
    listing: `function solve({ people, limit }) {
  const w = people.slice().sort((x, y) => y - x);
  const used = w.map(() => false);
  let boats = 0;
  let j = 0;
  for (let i = 0; i < w.length; i++) {
    if (used[i]) {
      continue;
    }
    used[i] = true;
    boats++;
    for (j = i + 1; j < w.length; j++) {
      if (!used[j] && w[i] + w[j] <= limit) {
        used[j] = true;
        break;
      }
    }
  }
  return boats;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the weights sorted heaviest first, w.', 'The heaviest people are the hardest to pair, so they choose first.', 'slice copies; sort with y - x puts larger numbers first.', 'Sorting people itself would change the caller\'s list.', 'Greedy choices that handle the most constrained item first.'),
      N(3, 'Marks everyone as not yet seated, used.', 'A person already sharing a boat must not be seated again.', 'map builds a list of false values, one per person.', 'Removing seated people from w with splice would shift every index.', 'Tracking which items are taken in a greedy pass.'),
      N(4, 'Starts the boat count at 0.', 'No boats have been used before anyone is seated.', 'A plain counter that grows by one per boat.', 'Counting pairs and computing n - pairs at the end also works.', 'Counting how many groups a greedy pass forms.'),
      N(5, 'Declares j, the partner index, outside the loops.', 'Keeping it in one place lets the trace show it at every step.', 'It is reset to i + 1 each time a partner search starts.', 'Declaring it inside the inner for would be equally correct.', 'Sharing an index variable between nested loops.'),
      N(6, 'Walks through the people from heaviest to lightest, i.', 'Every person must end up in some boat.', 'i runs over every index of the sorted copy.', 'A while loop over a queue of unseated people would also work.', 'The outer loop of a greedy assignment.'),
      N(7, 'Checks whether person i already shares a boat.', 'A person picked as someone\'s partner is already seated.', 'Looks up the flag in used.', 'Filtering seated people out first would need a new list each time.', 'Skipping items a greedy pass has already placed.'),
      N(8, 'Skips to the next person.', 'Seating them again would count an extra, empty boat.', 'continue jumps straight to the next i.', 'Wrapping the rest of the body in an else block does the same.', 'Skipping finished items inside a loop.'),
      N(10, 'Seats person i in a new boat.', 'They are the heaviest person still waiting, and they need some boat.', 'Sets their flag in used to true.', 'Marking them later, after the partner search, would let them pick themselves.', 'Claiming an item before searching for its partner.'),
      N(11, 'Counts that boat.', 'Every unseated person reaching this line opens exactly one boat.', 'boats grows by one.', 'Counting at the end from the pairs found would need another list.', 'Counting groups as they open.'),
      N(12, 'Looks at each later, lighter person j as a partner.', 'Going down the list, the first fit is the heaviest partner who fits.', 'j runs from i + 1 to the end of the list.', 'Starting from the lightest person instead is the idea behind the two-pointer version.', 'Searching for the best partner in a greedy pairing.'),
      N(13, 'Checks that j is free and fits beside i.', 'Two people share a boat only when their total stays within the limit.', 'Both conditions must hold; && stops at the first false one.', 'Testing < limit would wrongly refuse a total exactly at the limit.', 'Checking a candidate pair against a capacity.'),
      N(14, 'Seats person j in the same boat.', 'They are the heaviest unseated person who fits with i.', 'Sets their flag in used to true.', 'Remembering the pair as well would let us print each boat.', 'Pairing two items under a capacity.'),
      N(15, 'Stops looking for a partner.', 'A boat holds at most two people, so one partner is enough.', 'break leaves the inner loop only.', 'Without it, i would collect several partners and overfill the boat.', 'Ending a search at the first good candidate.'),
      N(19, 'Returns the number of boats used.', 'Everyone has been seated, each boat holding one or two people.', 'boats counts the boats opened at line 11.', 'Returning the pairs instead would answer a different question.', 'The end of a greedy assignment.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'Sorting costs O(n log n), but each boat may scan every later person, about n²/2 checks in all; the copy and the flags take O(n).' },
  },
  optimal: {
    name: 'Sort, then pair the heaviest with the lightest',
    idea: 'Sort the weights. The heaviest person left always takes a boat. If the lightest person left fits beside them, they go together; otherwise nobody fits beside the heaviest, who goes alone. Two pointers walk inward, one boat per step.',
    watch: ['w', 'lo', 'hi', 'boats'],
    listing: `function solve({ people, limit }) {
  const w = people.slice().sort((x, y) => x - y);
  let lo = 0;
  let hi = w.length - 1;
  let boats = 0;
  while (lo <= hi) {
    if (w[lo] + w[hi] <= limit) {
      lo++;
    }
    hi--;
    boats++;
  }
  return boats;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the weights sorted lightest first, w.', 'The lightest and heaviest people left sit at the two ends.', 'slice copies; sort with x - y orders numbers by value, not as text.', 'Counting sort would be faster for small weights but needs a bucket array.', 'Any two-pointer pairing over values.'),
      N(3, 'Puts lo on the lightest person.', 'The lightest person is the best partner anyone can get.', 'Index 0 of the sorted copy.', 'Searching for a partner from scratch each time is the slower version.', 'Opening a squeeze from both ends.'),
      N(4, 'Puts hi on the heaviest person.', 'The heaviest person is the hardest to pair and is handled first.', 'The last index of the sorted copy.', 'Starting from the lightest person would need a different pairing rule.', 'Opening a squeeze from both ends.'),
      N(5, 'Starts the boat count at 0.', 'No boats are used before anyone boards.', 'A plain counter that grows by one per pass.', 'Computing n minus the number of pairs at the end gives the same count.', 'Counting the groups a greedy pass forms.'),
      N(6, 'Keeps going while someone is still waiting.', 'lo > hi means every person has boarded; lo == hi is one last person alone.', 'The pointers move inward until they cross.', 'Using lo < hi would forget the last single person.', 'The main loop of a two-pointer pairing.'),
      N(7, 'Checks whether the lightest fits beside the heaviest.', 'If even the lightest person does not fit, nobody does.', 'Adds the two end weights and compares with the limit.', 'Using < limit would wrongly refuse a total exactly at the limit.', 'Testing the cheapest pairing first.'),
      N(8, 'Boards the lightest person too.', 'They fit, and pairing them with the heaviest never costs an extra boat.', 'lo moves one step to the right.', 'Saving the lightest for a later boat cannot reduce the count.', 'Using up the left end of a squeeze.'),
      N(10, 'Boards the heaviest person.', 'The heaviest person takes this boat in every case.', 'hi moves one step to the left.', 'Moving hi only when a pair forms would leave a lone heavy person waiting forever.', 'Using up the right end of a squeeze.'),
      N(11, 'Counts this boat.', 'Each pass sends exactly one boat, with one or two people in it.', 'boats grows by one.', 'Counting pairs instead needs a subtraction at the end.', 'Counting groups as they leave.'),
      N(13, 'Returns the number of boats used.', 'The pointers crossed, so everyone is on a boat.', 'boats counts one boat per pass of the loop.', 'Returning the boats themselves would need a list of pairs.', 'The end of a two-pointer pairing.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n) and the squeeze is one pass of at most n steps; the sorted copy takes O(n) memory (O(1) extra if the input may be sorted in place).' },
  },
  teaching: {
    statement: 'Each person has a weight, and every boat can carry at most two people whose total weight is at most the limit. Nobody is heavier than the limit, so everyone fits in a boat alone. Return the smallest number of boats that carries everybody.',
    inputFormat: 'people: a list of whole-number weights (each between 1 and limit). limit: the most weight one boat can carry.',
    outputFormat: 'One whole number: the fewest boats needed.',
    intuition: 'The heaviest person always needs a boat. The best partner to give them is the lightest person: if that one does not fit, nobody does, and if they do fit, using the lightest person here never hurts anyone else, since anyone heavier who paired with them could pair with whoever they were going to.',
    bruteForce: 'Sort heaviest first; each unseated person opens a boat and scans for the heaviest unseated partner who fits: O(n^2) comparisons, O(n) memory for the flags.',
    optimal: 'Sort once, then a two-pointer squeeze: the heaviest goes every step, the lightest joins when the pair fits. O(n log n) time for the sort, O(n) for the copy.',
    edgeCases: ['One person: one boat.', 'A pair that totals exactly the limit is allowed.', 'Everyone weighs the limit: nobody can share, n boats.', 'Everyone very light: still two per boat at most, so the answer is n / 2 rounded up.'],
    mistakes: ['Letting a boat carry three light people; the rule is at most two.', 'Looping while lo < hi, which forgets the last person when n is odd.', 'Sorting with the default sort, which orders numbers as text (10 before 9).'],
    hints: ['Who is hardest to place: the lightest or the heaviest person?', 'If the heaviest person cannot share with the lightest one, can they share with anyone?'],
    interview: 'Confirm "at most two per boat" first; with more seats this becomes bin packing, which is much harder. Give the greedy argument for pairing heaviest with lightest, then the squeeze.',
  },
  examples: [
    { name: 'Everyone pairs up', raw: { people: '2, 7, 4, 5, 3, 6', limit: '9' }, why: 'Sorted 2..7: 2+7, 3+6 and 4+5 each total 9, exactly the limit, so three boats.' },
    { name: 'Heaviest rides alone', raw: { people: '9, 8, 3, 2', limit: '10' }, why: '9 fits with nobody; 8 and 2 share; 3 rides alone: 3 boats.' },
    { name: 'A single person', raw: { people: '4', limit: '5' }, why: 'The smallest input: one person, one boat.' },
    { name: 'Second person already seated', raw: { people: '1, 1, 1', limit: '2' }, why: 'The first boat takes two of the 1s, so the brute force skips a seated person; the last one rides alone: 2 boats.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const limit = randInt(rand, 1, rand() < 0.5 ? 12 : 100);
    const w: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, limit));
    return { people: w.join(', '), limit: S(limit) };
  },
});
