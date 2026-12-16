import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

const PRIMES = [2, 3, 5, 7, 11, 13];
const MAX_PRIME = 13;

interface In {
  readonly primeOne: number;
  readonly primeTwo: number;
}

const header = solveNote(
  'returns the largest price that cannot be paid exactly with any mix of coins worth primeOne and primeTwo',
  'primeOne and primeTwo',
  'A plain function is enough; the numbers are small and nothing needs a class.',
  'Coin and stamp puzzles: the largest amount two coin sizes can never make (the Frobenius number).',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['can'])) {
    const can = (v['can'] as unknown[]).map((b) => (b === true ? 1 : 0));
    const marks: Record<string, number> = {};
    if (typeof v['x'] === 'number' && v['x'] < can.length) marks['x'] = v['x'];
    if (typeof v['last'] === 'number' && v['last'] > 0) marks['last'] = v['last'];
    return arrayViz(can, { marks, highlight: Object.values(marks), settled: can.flatMap((b, i) => (b === 1 ? [i] : [])) });
  }
  const shown = [input.primeOne, input.primeTwo];
  if (typeof v['x'] === 'number') shown.push(v['x']);
  if (typeof v['a'] === 'number') shown.push(v['a']);
  if (typeof v['answer'] === 'number') shown.push(v['answer']);
  return arrayViz(shown, { highlight: shown.length > 2 ? [shown.length - 1] : [] });
}

/** Independent answer: list every amount i·p + j·q up to p·q, then take the largest amount missing. */
function oracleLargest({ primeOne, primeTwo }: In): number {
  const top = primeOne * primeTwo;
  const made = new Set<number>();
  for (let i = 0; i * primeOne <= top; i++) {
    for (let j = 0; i * primeOne + j * primeTwo <= top; j++) made.add(i * primeOne + j * primeTwo);
  }
  let best = 0;
  for (let x = 1; x <= top; x++) if (!made.has(x)) best = x;
  return best;
}

function prime(raw: string | undefined, field: string): Parsed<number> {
  const p = intValue(raw, field, 2, MAX_PRIME);
  if (!p.ok) return p;
  if (!PRIMES.includes(p.input)) return err(field, `${S(p.input)} is not a prime. Use one of ${PRIMES.join(', ')}.`);
  return p;
}

export const mostExpensiveItemThatCanNotBeBought = problem<In, number>({
  id: 'most-expensive-item-that-can-not-be-bought',
  title: 'Most Expensive Item That Can Not Be Bought',
  source: restCredit(582, 'Most Expensive Item That Can Not Be Bought', [
    tufPage('most-expensive-item-that-can-not-be-bought', 'Most Expensive Item That Can Not Be Bought'),
    doocs(2979, 'Most Expensive Item That Can Not Be Bought'),
    leetcode('most-expensive-item-that-can-not-be-bought', 2979, 'Most Expensive Item That Can Not Be Bought'),
  ]),
  family: 'math',
  catalogueIds: ['t0582'],
  fields: [
    { name: 'primeOne', label: 'First coin, primeOne', hint: `A prime from 2 to ${S(MAX_PRIME)}.` },
    { name: 'primeTwo', label: 'Second coin, primeTwo', hint: `A different prime from 2 to ${S(MAX_PRIME)}.` },
  ],
  limits: `primeOne and primeTwo are two different primes from 2 to ${S(MAX_PRIME)}. (The original allows primes below 10⁴ with a product below 10⁵; small primes keep the table of amounts readable.)`,
  parse(raw): Parsed<In> {
    const a = prime(raw['primeOne'], 'primeOne');
    if (!a.ok) return a;
    const b = prime(raw['primeTwo'], 'primeTwo');
    if (!b.ok) return b;
    if (a.input === b.input) return err('primeTwo', 'The two primes must be different.');
    return { ok: true, input: { primeOne: a.input, primeTwo: b.input } };
  },
  oracle: oracleLargest,
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Count down and test each price',
    idea: 'Every price from p·q upwards can be paid, so walk down from p·q and test each price: try every number of first coins and see whether the rest is a multiple of the second coin. The first price that fails is the answer.',
    watch: ['x', 'a', 'ok'],
    listing: `function solve({ primeOne, primeTwo }) {
  let x = primeOne * primeTwo;
  let a = 0;
  let ok = true;
  while (ok) {
    x--;
    ok = false;
    for (a = 0; a <= x; a += primeOne) {
      if ((x - a) % primeTwo === 0) {
        ok = true;
      }
    }
  }
  return x;
}`,
    notes: [
      header,
      N(2, 'Starts x at the product p·q.', 'Every price from p·q − p − q + 1 upwards can be paid, so the answer lies below p·q.', 'One multiplication.', 'Starting higher only adds prices that always pass.', 'Choosing a safe upper bound for a downward search.'),
      N(3, 'Declares a, the amount paid with first coins.', 'Trying each multiple of primeOne covers every mix of coins.', 'Declared before the loops.', 'Counting coins instead of amounts works the same.', 'A loop variable over multiples.'),
      N(4, 'Starts ok as true so the loop runs at least once.', 'ok says whether the current price can be paid.', 'Set to the real answer for each x inside the loop.', 'A do … while loop would avoid the dummy start, but the engine does not use it.', 'Priming a loop flag.'),
      N(5, 'Keeps going while the last price tested could be paid.', 'The first price that cannot be paid, going down, is the largest such price.', 'Stops as soon as ok stays false.', 'Testing every price and keeping the largest failure works too, with more work.', 'A downward search that stops at the first hit.'),
      N(6, 'Moves to the next lower price.', 'Prices are tested from the top down.', 'x shrinks by one.', 'Stepping by more could skip the answer.', 'Walking a range downward.'),
      N(7, 'Assumes the price cannot be paid until a mix is found.', 'One working mix is enough to set it back to true.', 'Reset for every x.', 'Forgetting this would carry the previous price\'s result.', 'Resetting a found flag.'),
      N(8, 'Tries paying a = 0, p, 2p, … up to x with first coins.', 'Any payment uses some number of first coins.', 'a grows by primeOne each pass.', 'Looping over second coins instead gives the same answer.', 'Enumerating one part of a two-part sum.'),
      N(9, 'Checks whether the rest is a multiple of the second coin.', 'Then the rest is paid with second coins and x is reachable.', 'The remainder of (x − a) divided by primeTwo is 0.', 'A table of reachable amounts avoids the division (the next method).', 'Testing divisibility.'),
      N(10, 'Notes that x can be paid.', 'The search must keep going down.', 'Sets the flag to true.', 'Breaking out of the inner loop here would save steps.', 'Recording a success.'),
      N(14, 'Returns the first price going down that cannot be paid.', 'Every larger price could be paid, so this is the most expensive unpayable item.', 'x is the value that left ok false.', 'Returning x + 1 would give the smallest payable streak start instead.', 'The result of a downward search.'),
    ],
    complexity: { time: 'O((p + q)·q)', space: 'O(1)', reason: 'Exactly p + q prices are tested from the top (the answer is p·q − p − q), each trying up to x/p, about q, multiples of the first coin. Only three numbers are kept.' },
  },
  better: {
    name: 'Table of payable amounts',
    idea: 'Fill a yes/no table for every amount from 0 to p·q: amount x can be paid if x − p or x − q can. Walk the table upwards and remember the last amount that could not be paid.',
    watch: ['x', 'can', 'last'],
    listing: `function solve({ primeOne, primeTwo }) {
  const limit = primeOne * primeTwo;
  const can = new Array(limit + 1).fill(false);
  can[0] = true;
  let x = 0;
  let last = 0;
  for (x = 1; x <= limit; x++) {
    can[x] = (x >= primeOne && can[x - primeOne]) || (x >= primeTwo && can[x - primeTwo]);
    if (!can[x]) {
      last = x;
    }
  }
  return last;
}`,
    notes: [
      header,
      N(2, 'Sets the table size to p·q.', 'Every amount from p·q upwards can be paid, so nothing larger needs checking.', 'One multiplication.', 'A smaller bound, (p − 1)(q − 1), also works but needs the theory first.', 'Bounding a dynamic-programming table.'),
      N(3, 'Creates the table can, all false.', 'can[x] will say whether amount x can be paid exactly.', 'limit + 1 entries, amounts 0 to limit.', 'A Set of payable amounts works but is slower to test.', 'A reachability table for coin sums.'),
      N(4, 'Marks amount 0 as payable.', 'Paying nothing needs no coins; every other amount builds on it.', 'Sets can[0] to true.', 'Leaving it false would make every amount unpayable.', 'The base case of a coin table.'),
      N(5, 'Declares x, the amount being decided.', 'Each step can show which amount it is on.', 'Declared before the loop.', 'A let in the for header works the same.', 'A loop variable over amounts.'),
      N(6, 'Starts last at 0: no unpayable amount seen yet.', 'last ends as the largest amount that could not be paid.', 'Updated whenever an amount fails.', 'Scanning the table backwards at the end does the same.', 'A running "most recent failure".'),
      N(7, 'Decides amounts 1 to limit in increasing order.', 'Each amount depends only on smaller ones.', 'x grows by one each pass.', 'Going down would read amounts not decided yet.', 'The fill order of a one-dimensional table.'),
      N(8, 'Marks x payable if removing one coin of either kind leaves a payable amount.', 'Any payment of x ends with some last coin, p or q.', 'Two guarded lookups joined by ||.', 'Counting the number of ways would be a different question.', 'The unbounded-coin reachability rule.'),
      N(9, 'Checks whether x cannot be paid.', 'Unpayable amounts are candidates for the answer.', 'Negates the table entry.', 'Collecting all of them in a list shows the full gap set.', 'Filtering failures.'),
      N(10, 'Records x as the latest unpayable amount.', 'Amounts come in increasing order, so the last one recorded is the largest.', 'A plain assignment.', 'Math.max would do the same with more work.', 'Keeping the most recent failure.'),
      N(13, 'Returns the largest unpayable amount.', 'All amounts up to p·q have been decided.', 'last is never 0, since 1 cannot be paid with two primes.', 'Returning the whole table would answer every amount at once.', 'The result of a table scan.'),
    ],
    complexity: { time: 'O(p·q)', space: 'O(p·q)', reason: 'One pass over p·q + 1 amounts, each decided in O(1) from two earlier entries; the table holds p·q + 1 yes/no values.' },
  },
  optimal: {
    name: 'Sylvester\'s formula',
    idea: 'For two coprime coin values (two different primes always are), the largest amount that cannot be paid is p·q − p − q. One line, no search.',
    watch: ['answer'],
    listing: `function solve({ primeOne, primeTwo }) {
  const answer = primeOne * primeTwo - primeOne - primeTwo;
  return answer;
}`,
    notes: [
      header,
      N(2, 'Computes p·q − p − q.', 'Sylvester showed this is the largest amount two coprime coins cannot make.', 'One multiplication and two subtractions.', 'The table and the countdown reach the same number with p·q work.', 'The Frobenius number of two coprime values.'),
      N(3, 'Returns that amount.', 'No search is needed: the formula is exact for coprime coins.', 'Returns the number just computed.', 'For three or more coin values no such simple formula exists.', 'Closed-form answers to counting questions.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One multiplication and two subtractions, whatever the primes are; nothing is stored.' },
  },
  teaching: {
    statement: 'A shop accepts only two kinds of coins, worth primeOne and primeTwo (two different primes), and you have as many of each as you like. An item can be bought only if its price can be paid exactly. Find the price of the most expensive item that can never be bought.',
    inputFormat: 'primeOne and primeTwo: two different prime numbers.',
    outputFormat: 'One whole number: the largest price that no mix of the two coins adds up to.',
    intuition: 'Two different primes share no factor. Taking second coins 0 to p − 1 times hits every remainder modulo p once, and each remainder is first reached at some multiple of q below p·q. After the slowest remainder (the one needing (p − 1)·q) every price is payable, so the last gap is (p − 1)·q − p = p·q − p − q.',
    bruteForce: 'Walk down from p·q and, for each price, try every count of first coins until the rest divides by the second coin; the first price that fails is the answer.',
    optimal: 'Use Sylvester\'s formula p·q − p − q in O(1). A yes/no table of payable amounts up to p·q is the middle step and shows the pattern.',
    edgeCases: ['Coins 2 and 3: only 1 cannot be paid, so the answer is 1.', 'Coin 2 with any odd prime q: every odd price below q fails; the answer is q − 2.', 'The order of the two primes does not matter: the formula is symmetric.', 'Equal values are not allowed: with one coin size the unpayable prices never end.'],
    mistakes: ['Writing p·q − 1 or (p − 1)(q − 1) — the second is the count-related bound, not the answer.', 'Applying the formula to coins that share a factor, where infinitely many prices fail.', 'Counting down from too low a start, so a payable streak is mistaken for the end.'],
    hints: ['Fix the number of second coins. Which remainders modulo the first coin can you reach?', 'After which price is every remainder already covered?'],
    interview: 'Say that the primes make the coins coprime, which is what guarantees a largest unpayable price. Show the table first if the formula is not known, then state Sylvester\'s result and a short proof sketch via remainders.',
  },
  examples: [
    { name: 'Coins 3 and 7', raw: { primeOne: '3', primeTwo: '7' }, why: '3·7 − 3 − 7 = 11: 11 cannot be paid, but 12, 13, 14 and everything after can.' },
    { name: 'Smallest primes', raw: { primeOne: '2', primeTwo: '3' }, why: 'Only the price 1 fails, so the answer is 1.' },
    { name: 'Larger first coin', raw: { primeOne: '13', primeTwo: '5' }, why: 'The bigger coin first: the countdown steps through multiples of 13; the answer is 47.' },
    { name: 'Two with an odd prime', raw: { primeOne: '2', primeTwo: '11' }, why: 'All odd prices below 11 fail; the largest is 9.' },
  ],
  generate(rand) {
    const i = randInt(rand, 0, PRIMES.length - 1);
    let j = randInt(rand, 0, PRIMES.length - 2);
    if (j >= i) j++;
    return { primeOne: S(PRIMES[i] ?? 2), primeTwo: S(PRIMES[j] ?? 3) };
  },
});
