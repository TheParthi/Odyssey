import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly numPeople: number;
}

const MAX_PEOPLE = 10;
const MOD = 1_000_000_007;

const header = solveNote(
  'returns how many ways an even number of people around a table can all shake hands in pairs with no two handshakes crossing, modulo 1,000,000,007',
  'numPeople',
  'A plain function is enough: one number comes in and one count goes out.',
  'Counting non-crossing pairings, bracket sequences, triangulations and other Catalan-number structures.',
);

function draw(v: Vars, input: In): Viz {
  const table = Array.isArray(v['dp']) ? (v['dp'] as number[]) : Array.isArray(v['memo']) ? (v['memo'] as number[]) : null;
  if (table !== null) {
    const marks: Record<string, number> = {};
    const at = typeof v['i'] === 'number' ? v['i'] : typeof v['m'] === 'number' ? v['m'] : -1;
    if (at >= 0 && at < table.length) marks[Array.isArray(v['dp']) ? 'i' : 'm'] = at;
    if (typeof v['a'] === 'number' && v['a'] >= 0 && v['a'] < table.length) marks['a'] = v['a'];
    return arrayViz(table, { marks, highlight: Object.values(marks) });
  }
  const m = typeof v['m'] === 'number' ? v['m'] : input.numPeople;
  const marks: Record<string, number> = {};
  if (typeof v['a'] === 'number' && v['a'] + 1 < m) marks['partner'] = v['a'] + 1;
  return arrayViz(Array.from({ length: Math.max(m, 1) }, (_, k) => k + 1), { marks, highlight: [0, ...Object.values(marks)] });
}

export const handshakesThatDontCross = problem<In, number>({
  id: 'handshakes-that-dont-cross',
  title: "Handshakes That Don't Cross",
  source: restCredit(538, "Handshakes That Don't Cross", [
    tufPage('handshakes-that-dont-cross', "Handshakes That Don't Cross"),
    doocs(1259, "Handshakes That Don't Cross"),
    leetcode('handshakes-that-dont-cross', 1259, "Handshakes That Don't Cross"),
  ]),
  family: 'dp',
  catalogueIds: ['t0538'],
  fields: [{ name: 'numPeople', label: 'People', hint: `An even whole number from 2 to ${S(MAX_PEOPLE)}: the people sitting around the table.` }],
  limits: `numPeople even, 2–${S(MAX_PEOPLE)}. (The original allows up to 1000, answer modulo 1,000,000,007; ten people keep the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['numPeople'], 'numPeople', 2, MAX_PEOPLE);
    if (!n.ok) return n;
    if (n.input % 2 !== 0) return err('numPeople', `${S(n.input)} people cannot all be paired up; enter an even number.`);
    return { ok: true, input: { numPeople: n.input } };
  },
  oracle({ numPeople }) {
    const partner = new Array<number>(numPeople).fill(-1);
    const pairs: [number, number][] = [];
    const crosses = (p: [number, number], q: [number, number]): boolean => (p[0] < q[0] && q[0] < p[1] && p[1] < q[1]) || (q[0] < p[0] && p[0] < q[1] && q[1] < p[1]);
    let count = 0;
    const go = (): void => {
      const first = partner.indexOf(-1);
      if (first === -1) {
        count++;
        return;
      }
      for (let other = first + 1; other < numPeople; other++) {
        if (partner[other] !== -1) continue;
        const chord: [number, number] = [first, other];
        if (pairs.some((p) => crosses(p, chord))) continue;
        partner[first] = other;
        partner[other] = first;
        pairs.push(chord);
        go();
        pairs.pop();
        partner[first] = -1;
        partner[other] = -1;
      }
    };
    go();
    return count % MOD;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Choose the first person\'s partner, recurse on both sides',
    idea: 'Number the people round the table. Person 1 shakes hands with someone; that handshake splits the others into the people between them and the people beyond, and no handshake may cross it. Count each side the same way and multiply. Every partner choice is tried, with no memory of earlier answers.',
    watch: ['m', 'a', 'total'],
    listing: `function solve({ numPeople }) {
  const MOD = 1000000007;
  function ways(m) {
    if (m === 0) {
      return 1;
    }
    let total = 0;
    for (let a = 0; a < m; a += 2) {
      total = (total + ways(a) * ways(m - 2 - a)) % MOD;
    }
    return total;
  }
  return ways(numPeople);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts grow very fast, so they are kept as remainders.', 'A prime just over a billion.', 'BigInt avoids the modulus but is slower and not what is asked.', 'Counting modulo a prime.'),
      N(3, 'Declares ways(m): the number of non-crossing pairings of m people sitting in an arc.', 'Both sides of a handshake are arcs of people with the same rule inside.', 'One parameter: how many people are in the arc.', 'Passing the actual people would carry more than needed: only their number matters.', 'Recursion on the size of a sub-problem.'),
      N(4, 'Checks whether the arc is empty.', 'No people left means one way: do nothing.', 'm equal to 0, no one left.', 'Stopping at m = 2 (one way) also works, with one more base case.', 'The base case of a Catalan recursion.'),
      N(5, 'Returns 1 for the empty arc.', 'Multiplying by 1 leaves the other side\'s count unchanged.', 'A plain 1, not 0.', 'Returning 0 would make every product 0.', 'The neutral value of a product of counts.'),
      N(7, 'Starts total at 0 for this arc.', 'The counts of every partner choice are added into it.', 'A plain zero, the empty sum.', 'Collecting the counts in an array and summing later is the same.', 'A running sum over choices.'),
      N(8, 'Tries each partner for the first person, leaving a people between them.', 'a must be even: an odd number of people trapped between them could not all pair up.', 'a runs 0, 2, 4, … below m; the partner is person a + 2 of the arc.', 'Trying odd a too would only add zeros.', 'Branching over the first element\'s partner.'),
      N(9, 'Adds (ways inside) × (ways outside) for this partner.', 'The two sides are independent, so their counts multiply.', 'ways(a) inside, ways(m - 2 - a) outside, summed modulo MOD.', 'The product is exact at these tiny sizes; the faster versions use a safe mul for large ones.', 'The Catalan recurrence C(h) = Σ C(i) · C(h - 1 - i).'),
      N(11, 'Returns the count for this arc.', 'Every partner choice has been added.', 'total holds the sum modulo MOD.', 'Returning a list of pairings would be a different question.', 'Ending a counting recursion.'),
      N(13, 'Counts the pairings of everyone at the table.', 'Cutting the circle at person 1 makes it an arc of numPeople people.', 'ways(numPeople).', 'Working in pairs (numPeople / 2) gives the same numbers.', 'Kicking off the recursion.'),
    ],
    complexity: { time: 'O(3^(n/2))', space: 'O(n)', reason: 'Each call for m people makes calls for every even split, and the same sizes are recounted again and again, so the calls grow about three-fold per pair; the stack is n/2 deep.' },
  },
  better: {
    name: 'Same recursion, remembering each arc size',
    idea: 'ways(m) depends only on m, and there are just numPeople / 2 + 1 different arc sizes. Store each count once; multiply with a safe mul so that products of two large remainders stay exact.',
    watch: ['m', 'a', 'total', 'memo'],
    listing: `function solve({ numPeople }) {
  const MOD = 1000000007;
  const memo = new Array(numPeople + 1).fill(-1);
  function mul(x, y) {
    return ((x * (y >>> 16)) % MOD * 65536 + x * (y & 65535)) % MOD;
  }
  function ways(m) {
    if (m === 0) {
      return 1;
    }
    if (memo[m] !== -1) {
      return memo[m];
    }
    let total = 0;
    for (let a = 0; a < m; a += 2) {
      total = (total + mul(ways(a), ways(m - 2 - a))) % MOD;
    }
    memo[m] = total;
    return total;
  }
  return ways(numPeople);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts are kept as remainders.', 'A prime just over a billion; two remainders multiplied can reach 10^18.', 'BigInt would multiply exactly but is slower.', 'Counting modulo a prime.'),
      N(3, 'Makes memo: one slot per arc size, -1 meaning unknown.', 'Each arc size is counted once and reused.', 'new Array(numPeople + 1).fill(-1); only even slots are used.', 'Indexing by pairs (m / 2) halves the table.', 'Top-down dynamic programming over one integer.'),
      N(4, 'Declares mul(x, y): x · y modulo MOD without losing digits.', 'x · y can reach 10^18, beyond the 2^53 that numbers store exactly.', 'y is split into its high and low 16 bits; each partial product stays below 2^47.', 'BigInt(x) * BigInt(y) % BigInt(MOD) is simpler but slower.', 'Safe modular multiplication in JavaScript.'),
      N(5, 'Returns (x · high part · 65536 + x · low part) modulo MOD.', 'Splitting y keeps every intermediate value exact.', 'y >>> 16 is the high half, y & 65535 the low half.', 'Splitting into more pieces is needed only for bigger moduli.', 'Multiplying large remainders.'),
      N(7, 'Declares ways(m): non-crossing pairings of m people in an arc.', 'The state is the same as in the plain recursion; only the caching is new.', 'One parameter: the arc size.', 'Changing the state would change what each slot means.', 'Any recursion whose calls repeat with the same arguments.'),
      N(8, 'Checks whether the arc is empty.', 'An empty arc has exactly one pairing: none.', 'm equal to 0, no one left.', 'Seeding memo[0] = 1 instead does the same.', 'The base case of the recursion.'),
      N(9, 'Returns 1 for the empty arc.', 'It multiplies the other side unchanged.', 'A plain 1, not 0.', 'Returning 0 would zero every product.', 'The neutral value of a product of counts.'),
      N(11, 'Checks whether this arc size was already counted.', 'Smaller arcs are asked for by many larger ones.', 'Any value other than -1 is a finished count.', 'A Map would do the same with more overhead.', 'The cache lookup of memoised recursion.'),
      N(12, 'Returns the stored count.', 'Recounting would repeat a whole subtree.', 'Reads the stored memo[m].', 'Recomputing gives the same number, slower.', 'A cache hit in memoised recursion.'),
      N(14, 'Starts total at 0.', 'Each partner choice adds its count.', 'A plain zero, the empty sum.', 'An array of terms summed later is the same.', 'A running sum over choices.'),
      N(15, 'Tries each partner for the first person, leaving an even a people between.', 'Odd a would trap someone without a partner.', 'a runs 0, 2, 4, … below m.', 'Trying odd a too would only add zeros.', 'Branching over the first element\'s partner.'),
      N(16, 'Adds ways(a) × ways(m - 2 - a), multiplied safely.', 'The inside and outside are independent; their counts multiply.', 'mul keeps the product exact before the modulus.', 'Plain * would lose digits once counts pass about 9 · 10^7.', 'The Catalan recurrence with modular arithmetic.'),
      N(18, 'Stores the count for this arc size.', 'Later calls return it at once.', 'memo[m] takes total.', 'Storing before the loop ends would save a partial sum.', 'Filling the cache.'),
      N(19, 'Returns the count for this arc.', 'The caller multiplies it with the other side.', 'total, already reduced modulo MOD.', 'Returning memo[m] is the same value.', 'Ending a memoised call.'),
      N(21, 'Counts the pairings of everyone.', 'The circle, cut at person 1, is an arc of numPeople people.', 'ways(numPeople) fills the table as it goes.', 'A bottom-up loop fills it in order; that is the next approach.', 'Kicking off top-down dynamic programming.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There are n/2 + 1 arc sizes and each sums over at most n/2 partner choices once; the memo and the stack hold O(n) entries.' },
  },
  optimal: {
    name: 'Bottom-up over the number of pairs',
    idea: 'Let dp[i] be the pairings of i pairs (2i people). The first person\'s partner leaves a pairs inside and i - 1 - a outside, so dp[i] = Σ dp[a] · dp[i - 1 - a]. Fill dp from 0 pairs up; every term is ready when needed.',
    watch: ['i', 'a', 'dp'],
    listing: `function solve({ numPeople }) {
  const MOD = 1000000007;
  const h = numPeople / 2;
  const dp = new Array(h + 1).fill(0);
  let a = 0;
  function mul(x, y) {
    return ((x * (y >>> 16)) % MOD * 65536 + x * (y & 65535)) % MOD;
  }
  dp[0] = 1;
  for (let i = 1; i <= h; i++) {
    for (a = 0; a < i; a++) {
      dp[i] = (dp[i] + mul(dp[a], dp[i - 1 - a])) % MOD;
    }
  }
  return dp[h];
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'Counts are kept as remainders.', 'A prime just over a billion.', 'BigInt would avoid it but is slower.', 'Counting modulo a prime.'),
      N(3, 'Works out h, the number of handshakes (pairs).', 'Counting by pairs avoids odd sizes altogether.', 'numPeople / 2, exact because numPeople is even.', 'Indexing by people leaves every odd slot unused.', 'Choosing the natural size for a table.'),
      N(4, 'Makes dp with h + 1 zeros: dp[i] for 0..h pairs.', 'Each entry is built as a sum, so it starts at 0.', 'new Array(h + 1).fill(0).', 'A memo with -1 markers is the top-down version.', 'A 1-D counting table.'),
      N(5, 'Declares a, the number of pairs inside the first handshake.', 'It is watched on every step, so it is declared before the loops.', 'Starts at 0; the inner loop sets it.', 'let a inside the for would hide it between passes.', 'Declaring a loop variable early.'),
      N(6, 'Declares mul(x, y): x · y modulo MOD, exactly.', 'Two remainders multiplied can reach 10^18, past exact number range.', 'y is split into 16-bit halves; each partial product stays below 2^47.', 'BigInt multiplication is simpler but slower.', 'Safe modular multiplication in JavaScript.'),
      N(7, 'Returns (x · high part · 65536 + x · low part) modulo MOD.', 'Each piece stays exact before the modulus.', 'y >>> 16 is the high half, y & 65535 the low half.', 'More pieces are needed only for bigger moduli.', 'Multiplying large remainders.'),
      N(9, 'Sets dp[0] = 1: zero pairs can be arranged in one way.', 'Every larger count is built from it.', 'A single assignment.', 'Starting from dp[1] = 1 needs dp[0] anyway inside the sum.', 'The base value of the Catalan numbers.'),
      N(10, 'Builds the count for i pairs, from 1 up to h.', 'dp[i] needs only dp of fewer pairs.', 'i runs from 1 to h.', 'Recursion with a memo gives the same values top-down.', 'Bottom-up dynamic programming.'),
      N(11, 'Tries every number a of pairs inside the first person\'s handshake.', 'The rest, i - 1 - a pairs, sit outside it.', 'a runs from 0 to i - 1.', 'Using symmetry to halve the loop works but adds a special middle case.', 'Summing over the first element\'s partner.'),
      N(12, 'Adds dp[a] · dp[i - 1 - a] to dp[i].', 'Inside and outside are arranged independently, so their counts multiply.', 'mul keeps the product exact; the sum is reduced modulo MOD.', 'The closed form C(2i, i) / (i + 1) needs modular inverses.', 'The Catalan recurrence.'),
      N(15, 'Returns dp[h], the pairings for all h handshakes.', 'The table now holds the counts up to h pairs.', 'Reads the last entry.', 'Returning the whole table would answer every size at once.', 'Reading the answer off a table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n/2 pair counts the inner loop runs at most n/2 times with O(1) work; the table holds n/2 + 1 numbers.' },
  },
  teaching: {
    statement: 'An even number of people sit around a round table. Everyone shakes hands with exactly one other person at the same time, so there are numPeople / 2 handshakes. Draw each handshake as a straight line across the table: no two lines may cross. Count the different ways this can be done, modulo 1,000,000,007.',
    inputFormat: 'numPeople: an even whole number, at least 2.',
    outputFormat: 'One whole number: the count of non-crossing ways to pair everyone up, modulo 1,000,000,007.',
    intuition: 'Fix person 1. Whoever they shake hands with, the line splits the table: the people on one side can only shake hands among themselves, and so can the people on the other side. Each side must hold an even number of people. Count each side the same way and multiply.',
    bruteForce: 'Recurse on arc sizes: for every partner of the first person, multiply the counts of the two sides, recomputing the same sizes again and again; about 3^(n/2) calls.',
    optimal: 'Fill dp[i] = Σ dp[a] · dp[i - 1 - a] over the number of pairs i, with safe modular multiplication: O(n²) time, O(n) memory. These are the Catalan numbers.',
    edgeCases: ['2 people → one handshake, 1 way.', '4 people → 2 ways (the two "neighbour" pairings; the diagonal pairing crosses).', 'Counts pass the modulus for about 40 people, so products of two remainders need care.'],
    mistakes: ['Letting the first person shake hands with someone who leaves an odd number of people on one side.', 'Multiplying two remainders with plain * once they are large: the product loses digits past 2^53.', 'Returning 0 instead of 1 for an empty side, which wipes out every product.'],
    hints: ['Who can person 1 shake hands with, if the people between them must also pair up among themselves?', 'Once person 1\'s handshake is fixed, are the two sides independent?'],
    interview: 'Recognise the Catalan numbers. Give the split-by-first-person recurrence, then the O(n²) table. Mention the closed form C(2h, h) / (h + 1) with modular inverses for O(n), and the overflow trap when multiplying remainders in JavaScript.',
  },
  examples: [
    { name: 'Four people', raw: { numPeople: '4' }, why: 'Small enough to draw: pair neighbours one way or the other; the two diagonals would cross. Answer 2.' },
    { name: 'Six people', raw: { numPeople: '6' }, why: 'The first person has three possible partners; the counts 2 + 1 + 2 give 5.' },
    { name: 'Two people', raw: { numPeople: '2' }, why: 'The smallest input: one handshake, one way.' },
    { name: 'Ten people', raw: { numPeople: '10' }, why: 'The largest input here; the same arc sizes are reused many times (answer 42).' },
  ],
  generate(rand) {
    return { numPeople: S(2 * randInt(rand, 1, MAX_PEOPLE / 2)) };
  },
});
