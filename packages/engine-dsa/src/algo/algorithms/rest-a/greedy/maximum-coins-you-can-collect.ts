import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, nums, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly piles: number[];
}

const MAX = 6;

const header = solveNote(
  'returns the most coins you can end up with when the piles are dealt out three at a time and you always get the middle pile of each three',
  'piles',
  'A plain function is enough; the answer is one number.',
  'Sharing rounds where a stronger player always takes first and you take second.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const maximumCoinsYouCanCollect = problem<In, number>({
  id: 'maximum-coins-you-can-collect',
  title: 'Maximum Coins You Can Collect',
  source: restCredit(1186, 'Maximum Coins You Can Collect', [tufPage('maximum-coins-you-can-collect', 'Maximum Coins You Can Collect')]),
  family: 'greedy',
  catalogueIds: ['t1186'],
  fields: [{ name: 'piles', label: 'Piles', hint: 'Coins in each pile, whole numbers from 1 to 100, separated by commas. 3 or 6 piles.' }],
  limits: 'Exactly 3 or 6 piles, each holding 1–100 coins. (The original allows up to 100,000 piles of up to 10,000 coins; six piles keep the full search of groupings watchable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['piles'], 'piles', { min: 3, max: MAX, lo: 1, hi: 100 });
    if (!a.ok) return a;
    if (a.input.length % 3 !== 0) return err('piles', `There are ${String(a.input.length)} piles; the count must be a multiple of 3 (3 or 6 here).`);
    return { ok: true, input: { piles: a.input } };
  },
  oracle({ piles }) {
    const n = piles.length;
    const memo = new Map<number, number>();
    const go = (used: number): number => {
      if (used === (1 << n) - 1) return 0;
      const seen = memo.get(used);
      if (seen !== undefined) return seen;
      let first = 0;
      while ((used >> first) & 1) first++;
      let most = 0;
      for (let p = first + 1; p < n; p++) {
        if ((used >> p) & 1) continue;
        for (let q = p + 1; q < n; q++) {
          if ((used >> q) & 1) continue;
          const three: number[] = [piles[first] ?? 0, piles[p] ?? 0, piles[q] ?? 0].sort((x, y) => x - y);
          most = Math.max(most, (three[1] ?? 0) + go(used | (1 << first) | (1 << p) | (1 << q)));
        }
      }
      memo.set(used, most);
      return most;
    };
    return go(0);
  },
  format: (o) => S(o),
  pic(v) {
    const i = at(v['i']);
    const a = nums(v['a']);
    return arrayViz(a, { marks: i === null || i >= a.length ? {} : { i }, highlight: i === null || i >= a.length ? [] : [i] });
  },
  brute: {
    name: 'Try every way to form the groups',
    idea: 'Take the first pile left; it must go into some group of three, so try it with every pair of other piles. In each group you get the middle pile; then solve the rest the same way and keep the best total. This checks every possible grouping, which grows explosively with the number of piles.',
    watch: ['left', 'a', 'b', 'trio', 'top'],
    pic: (v) => {
      const left = nums(v['left']);
      const a = at(v['a']);
      const b = at(v['b']);
      const hot: number[] = [0];
      if (a !== null && a < left.length) hot.push(a);
      if (b !== null && b < left.length) hot.push(b);
      return arrayViz(left, { highlight: left.length === 0 ? [] : hot });
    },
    listing: `function solve({ piles }) {
  function best(left) {
    if (left.length === 0) return 0;
    let top = 0;
    for (let a = 1; a < left.length; a++) {
      for (let b = a + 1; b < left.length; b++) {
        const trio = [left[0], left[a], left[b]].sort((x, y) => x - y);
        const rest = left.filter((_, i) => i !== 0 && i !== a && i !== b);
        top = Math.max(top, trio[1] + best(rest));
      }
    }
    return top;
  }
  return best(piles);
}`,
    notes: [
      header,
      N(2, 'Defines best(left): the most coins you can get from the piles in left.', 'After one group is chosen, the rest is the same problem on fewer piles.', 'It returns a number and calls itself on smaller lists.', 'A loop over permutations of all piles would test the same groupings many times over.', 'Exhaustive search by recursion on what is left.'),
      N(3, 'Returns 0 when no piles are left.', 'With nothing left there are no more coins to collect.', 'The empty list is the base case that stops the recursion.', 'Checking for exactly three piles instead would also work but needs its own rule.', 'The base case of a recursive search.'),
      N(4, 'Starts the best total for this list at 0.', 'Any real grouping gives at least 1 coin, so it will replace this.', 'top keeps the running maximum over all choices below.', 'Starting at -Infinity also works but 0 is enough here.', 'A running maximum over choices.'),
      N(5, 'Picks the second pile, at index a, for the group with the first pile.', 'The first pile left must be in some group; fixing it avoids trying the same grouping in many orders.', 'a runs from 1 to the end of left.', 'Letting all three picks vary freely would count each group six times.', 'Canonical choice: always place the first remaining item.'),
      N(6, 'Picks the third pile, at index b, after a.', 'Each unordered pair (a, b) is tried once.', 'b runs from a + 1 to the end of left.', 'Starting b at 1 would try each pair twice.', 'Enumerating unordered pairs.'),
      N(7, 'Sorts the three chosen piles from smallest to largest.', 'The middle pile of the three is the one you receive.', 'The three values are put in an array and sorted numerically with x - y.', 'Comparing three numbers by hand avoids the sort but is harder to read.', 'Finding the median of three.'),
      N(8, 'Builds rest, the piles not in this group.', 'They must be grouped next, by the same rule.', 'filter keeps every index except 0, a and b.', 'Removing three items with splice would change left for the other choices.', 'Passing a smaller copy into a recursive call.'),
      N(9, 'Keeps the larger of top and this grouping\'s total.', 'Your middle pile here plus the best from the rest is what this choice is worth.', 'trio[1] is the middle pile; best(rest) solves the remaining piles.', 'Storing every total and taking the max later uses more memory.', 'Choosing the best branch of a search.'),
      N(12, 'Returns the best total for this list of piles.', 'The caller adds it to its own middle pile.', 'top holds the maximum over every first group tried.', 'Returning the grouping as well would need extra bookkeeping.', 'The end of a recursive maximisation.'),
      N(14, 'Asks for the best total over all the piles.', 'That is exactly the answer the problem wants.', 'best(piles) starts the search from the full list.', 'A loop that builds groups without recursion would need its own stack.', 'Starting an exhaustive search.'),
    ],
    complexity: { time: 'O(n! / ((n/3)! · 6^(n/3)))', space: 'O(n^2)', reason: 'Every way to split n piles into unordered groups of three is tried once; the recursion is n/3 calls deep, each holding a copy of the remaining piles.' },
  },
  optimal: {
    name: 'Sort and take every second pile from the top two thirds',
    idea: 'Alice always takes the biggest pile of a group, so the best you can do is take the second biggest of all, then the fourth biggest, and so on, while Bob soaks up the smallest piles. Sorted ascending, Bob gets the lowest third and you get every second pile starting right after it.',
    watch: ['a', 'i', 'total'],
    listing: `function solve({ piles }) {
  const a = piles.slice().sort((x, y) => x - y);
  let total = 0;
  for (let i = a.length / 3; i < a.length; i += 2) {
    total += a[i];
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the piles, a.', 'Once sorted, which pile each player gets follows a fixed pattern.', 'slice copies; sort with x - y orders the numbers by value.', 'Sorting piles itself would change the caller\'s data.', 'Greedy problems that hand out items by size.'),
      N(3, 'Starts your coin total at zero.', 'Your piles are added one by one.', 'A plain number that only grows.', 'A reduce over the chosen indices would also work.', 'Summing a selected subset.'),
      N(4, 'Steps i through your piles: index n/3, then every second index after it.', 'The lowest third goes to Bob; in the rest, each pair is (yours, Alice\'s) from small to large.', 'i starts at a.length / 3 and grows by 2 until it passes the end.', 'Walking from the top down (skip the largest, take the next) gives the same piles.', 'Taking every second item from a sorted range.'),
      N(5, 'Adds the pile at i to your total.', 'This is the middle pile of one group under the best grouping.', 'total grows by a[i].', 'Recording the chosen indices would let you print the grouping.', 'Accumulating a greedy choice.'),
      N(7, 'Returns your total number of coins.', 'Every one of your n/3 piles has been added.', 'total is the answer.', 'Returning the list of piles would answer a different question.', 'The end of a greedy sum.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy costs O(n log n); the loop then visits n/3 piles. The copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'There are 3m piles of coins. In each round you pick any three piles that are still on the table. Alice takes the pile with the most coins of the three, you take the middle one, and Bob takes the one with the fewest. Rounds continue until all piles are taken. Choose the groups so that you collect as many coins as possible, and return that number.',
    inputFormat: 'piles: a list of positive whole numbers whose length is a multiple of 3.',
    outputFormat: 'One number: the most coins you can collect.',
    intuition: 'Alice will always take the largest pile in your group, so the largest pile overall is lost to her. The best you can hope for in that round is the second largest, and the cheapest third pile to give away is the smallest one. Repeat: the bottom third of the piles goes to Bob, and you take every second pile in the rest.',
    bruteForce: 'Try every way to split the piles into groups of three and sum your middle piles: the number of groupings grows faster than exponentially.',
    optimal: 'Sort, then add every second pile starting at index n/3: O(n log n) time.',
    edgeCases: ['Exactly three piles: you get the middle one, nothing to choose.', 'All piles equal: every grouping gives the same total.', 'Many large and few small piles: Bob still only takes the smallest third.'],
    mistakes: ['Taking every second pile from the bottom instead of starting at n/3.', 'Trying to give Alice small piles; she always takes the largest of the group you form.', 'Sorting numbers as text with the default sort.'],
    hints: ['Who gets the largest pile overall, whatever you do?', 'Which piles would you happily give to Bob?'],
    interview: 'Explain the exchange argument: pairing the two largest left with the smallest left never hurts you. Then the code is a sort and a strided sum.',
  },
  examples: [
    { name: 'Six piles', raw: { piles: '9, 8, 7, 6, 5, 1' }, why: 'You get 8 and 6: the smallest piles (1 and 5) go to Bob.' },
    { name: 'Three piles', raw: { piles: '2, 7, 3' }, why: 'The smallest case: one group, you get the middle pile, 3.' },
    { name: 'All equal', raw: { piles: '4, 4, 4, 4, 4, 4' }, why: 'Every grouping gives the same 8 coins.' },
    { name: 'Two big, four small', raw: { piles: '1, 50, 2, 3, 60, 4' }, why: 'Bob takes 1 and 2; you get 3 and 50 by grouping (1, 50, 60) and (2, 3, 4), giving 53.' },
  ],
  generate(rand) {
    const n = 3 * randInt(rand, 1, 2);
    const hi = rand() < 0.5 ? 6 : 100;
    const piles: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { piles: piles.join(', ') };
  },
});
