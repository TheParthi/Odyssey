import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns the name of the winner, "William" (who moves first) or "Jax", when both play perfectly',
  'n',
  'A plain function: the game is decided by n alone, so no object is needed to hold state.',
  'Two-player games with perfect play: decide each position as winning or losing for the player to move.',
);

const MAX = 300;

function gameOracle(n: number): string {
  const moverWins: boolean[] = [];
  for (let m = 1; m <= n; m++) {
    const moves: number[] = [];
    for (let f = 2; f < m; f++) if (m % f === 0) moves.push(f);
    moverWins[m] = moves.length === 0 || moves.some((f) => moverWins[f] === false);
  }
  return moverWins[n] === true ? 'William' : 'Jax';
}

function rowsOf(v: Readonly<Record<string, unknown>>, names: ReadonlyArray<string>, input: In) {
  const rows = [{ label: 'n', text: S(input.n) }];
  for (const name of names) {
    const x = v[name];
    if (typeof x === 'number' || typeof x === 'boolean') rows.push({ label: name, text: S(x) });
  }
  return rows;
}

export const winOrLose = problem<In, string>({
  id: 'win-or-lose',
  title: 'Win or Lose',
  source: restCredit(881, 'Win or Lose', [page('TakeUForward practice page: "Win or Lose"', 'https://takeuforward.org/practice/dsa/win-or-lose')]),
  family: 'math',
  catalogueIds: ['t0881'],
  fields: [{ name: 'n', label: 'n', hint: `One whole number from 1 to ${S(MAX)}: the starting number of the game.` }],
  limits: `1 ≤ n ≤ ${S(MAX)} here so the game-search brute force stays readable; the original allows 1 ≤ n ≤ 10⁹.`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 1, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle: ({ n }) => gameOracle(n),
  format: (o) => o,
  pic(v, input) {
    return textViz(rowsOf(v, ['m', 'f', 'hasMove', 'next'], input), 'the number on the table (m) and the factor being tried (f)');
  },
  brute: {
    name: 'Search the game tree',
    idea: 'A position is a number m. The player to move wins at once if m has no factor between 1 and m. Otherwise they win exactly when some factor f leaves the other player in a losing position. Ask that question recursively for every factor.',
    watch: ['m', 'f', 'hasMove', 'next'],
    listing: `function solve({ n }) {
  return moverWins(n) ? 'William' : 'Jax';
}
function moverWins(m) {
  let hasMove = false;
  for (let f = 2; f < m; f++) {
    if (m % f === 0) {
      hasMove = true;
      const next = moverWins(f);
      if (!next) return true;
    }
  }
  return !hasMove;
}`,
    notes: [
      header,
      N(2, 'Asks whether the first player wins from n and names the winner.', 'William moves first, so the position n is decided for him.', 'moverWins(n) is true or false; the ternary turns it into a name.', 'Returning the boolean would leave the naming to the caller.', 'Turning a game-value search into the answer asked for.'),
      N(4, 'Declares moverWins(m): does the player to move win from m?', 'Every position of the game is one number, so one function decides them all.', 'It recurses on smaller factors, which always reach a number with no move.', 'A bottom-up table over 1..n gives the same values without recursion.', 'Classic win/lose search on impartial games.'),
      N(5, 'Starts by assuming there is no legal move.', 'With no move, the player to move wins under this game\'s rule.', 'A flag set to true as soon as one factor is found.', 'Counting the factors would work too, but only "any?" matters.', 'Remembering whether any option existed.'),
      N(6, 'Tries every candidate factor f from 2 to m - 1.', 'Moves are exactly the factors other than 1 and m.', 'f runs upward; non-divisors are skipped below.', 'Trying only up to √m and pairing factors is faster, at the cost of clarity.', 'Listing the moves of a position.'),
      N(7, 'Checks whether f divides m.', 'Only a factor is a legal move.', 'The remainder m % f is 0 for a factor.', 'Precomputing factor lists would cost memory.', 'Filtering candidates into legal moves.'),
      N(8, 'Records that at least one move exists.', 'The no-move win no longer applies to this position.', 'Sets the flag to true.', 'Setting it once outside the loop would need a separate factor search.', 'Marking that an option exists.'),
      N(9, 'Asks whether the opponent would win after moving to f.', 'After this move the other player faces f.', 'A recursive call on the smaller number f.', 'Without memo some positions are solved more than once; fine at this size.', 'Looking one move ahead in a game search.'),
      N(10, 'Wins at once when the opponent would lose from f.', 'One move to a losing position is enough to win.', 'If next is false, return true straight away.', 'Checking every move first would waste time once a win is known.', 'Short-circuiting a game search on the first winning move.'),
      N(13, 'Reports the result when no winning move was found.', 'With no move at all the mover wins; with moves but none winning, the mover loses.', '!hasMove is true only when the loop found no factor.', 'Returning false here would wrongly make primes losing.', 'Deciding a position from all its options.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(log n)', reason: 'Each call scans up to m candidate factors and may recurse into every proper factor; summed over the factor chain this stays below n² steps. Each factor is at most half of its number, so the recursion is at most log₂ n deep.' },
  },
  optimal: {
    name: 'Count prime factors',
    idea: 'A prime (or 1) has no move, so the player facing it wins. A product of exactly two primes can only be turned into a prime, which hands the win to the opponent: the mover loses. Anything with three or more prime factors can be turned into a product of two primes, so the mover wins. Jax wins only when n has exactly two prime factors, counted with repeats.',
    watch: ['rest', 'p', 'count'],
    pic(v, input) {
      return textViz(rowsOf(v, ['rest', 'p', 'count'], input), 'what is left of n, the prime being divided out, and the prime factors counted');
    },
    listing: `function solve({ n }) {
  let rest = n;
  let count = 0;
  for (let p = 2; p * p <= rest; p++) {
    while (rest % p === 0) {
      rest = rest / p;
      count++;
    }
  }
  if (rest > 1) count++;
  if (count === 2) return 'Jax';
  return 'William';
}`,
    notes: [
      header,
      N(2, 'Copies n into rest, the part not yet factored.', 'Dividing out primes shrinks rest; n itself stays as given.', 'A plain copy of the number.', 'Dividing n directly works but hides the original value.', 'Trial-division factorisation.'),
      N(3, 'Starts the prime-factor count at 0.', 'Only the count of prime factors, with repeats, decides the game.', 'A counter raised once per prime divided out.', 'Storing the factors in a list is not needed for the answer.', 'Counting prime factors with multiplicity (often written Ω(n)).'),
      N(4, 'Tries each p from 2 while p² is at most rest.', 'If rest has no factor up to its square root, what is left is 1 or a prime.', 'p grows by one; the bound uses the shrinking rest.', 'Testing all p up to n would take n steps instead of √n.', 'Trial division up to the square root.'),
      N(5, 'Keeps dividing while p divides rest.', 'A prime can appear several times, as in 12 = 2 · 2 · 3.', 'Loops until p no longer divides rest.', 'An if would count each prime only once and miss repeats.', 'Stripping all copies of one prime factor.'),
      N(6, 'Removes one copy of p from rest.', 'That copy has been counted; the rest still needs factoring.', 'Exact division, since p divides rest.', 'Math.floor is not needed: the remainder is 0.', 'Shrinking the number during factorisation.'),
      N(7, 'Counts that copy of p.', 'Every prime factor, repeated ones included, adds one move-depth to the game.', 'count grows by one.', 'Stopping once count reaches 3 is a valid speed-up, left out for clarity.', 'Counting prime factors with multiplicity.'),
      N(10, 'Counts the prime left over, if any.', 'A rest above 1 after the loop has no factor up to its square root, so it is prime.', 'Adds one to count when rest > 1.', 'Forgetting this misses the largest prime factor, as in 2 · 13.', 'The last step of trial division.'),
      N(11, 'Returns "Jax" when n has exactly two prime factors.', 'Then every move leaves a prime, and the player facing a prime wins.', 'Compares count with 2.', 'Testing count < 3 would wrongly include primes and 1.', 'Turning a number-theory fact into a game result.'),
      N(12, 'Returns "William" in every other case.', 'With 0 or 1 prime factors William cannot move and wins; with 3 or more he moves to a two-prime number.', 'The default answer.', 'Listing the cases separately says the same thing with more lines.', 'The fall-through answer of a case analysis.'),
    ],
    complexity: { time: 'O(√n)', space: 'O(1)', reason: 'Trial division stops once p² passes what is left of n, so at most about √n values of p are tried; only three numbers are kept.' },
  },
  teaching: {
    statement: 'William and Jax play with a whole number n; William goes first. On a turn, the player replaces the current number with one of its factors that is neither 1 nor the number itself. A player who has no such factor to choose wins the game. Both play perfectly. Return "William" or "Jax", the winner.',
    inputFormat: 'n: a positive whole number, the starting number.',
    outputFormat: 'The winner\'s name as text: "William" or "Jax".',
    intuition: 'Note the unusual rule: being stuck is good. Primes and 1 are wins for whoever faces them. A number with exactly two prime factors only moves to a prime, so it loses. Every number with three or more prime factors can move to a two-prime number and wins.',
    bruteForce: 'Recursively mark each position winning or losing by trying all of its factors: about O(n²) time, O(log n) recursion depth.',
    optimal: 'Count the prime factors of n with repeats by trial division; Jax wins exactly when the count is 2: O(√n) time, O(1) memory.',
    edgeCases: ['n = 1 → William has no move, so William wins.', 'n prime → William has no move and wins.', 'n = p² such as 49 → William must pick 7, Jax is stuck and wins.', 'n = p · q with p ≠ q → Jax wins too.'],
    mistakes: ['Assuming the usual rule (stuck loses) and swapping every answer.', 'Counting distinct primes instead of primes with repeats: 12 = 2 · 2 · 3 has three.', 'Forgetting the last prime left after trial division.'],
    hints: ['Who wins if n is prime? And if n is a product of two primes?', 'From a number with many prime factors, can you always reach a product of exactly two?'],
    interview: 'Restate the rule (no move = win) before anything else. Solve small n by hand or with the recursive search, spot the pattern by number of prime factors, then prove it and count factors in O(√n).',
  },
  examples: [
    { name: 'Three prime factors', raw: { n: '12' }, why: '12 = 2 · 2 · 3: William moves to 4, Jax must move to 2, William is stuck and wins.' },
    { name: 'Square of a prime', raw: { n: '49' }, why: 'The only move is 7; Jax then has no move and wins.' },
    { name: 'Smallest n', raw: { n: '1' }, why: 'No factor exists at all, so William, stuck at the start, wins.' },
    { name: 'A prime', raw: { n: '13' }, why: 'A prime has no allowed factor either: William wins without moving.' },
    { name: 'Two different primes', raw: { n: '15' }, why: 'Both moves (3 or 5) leave Jax stuck, so Jax wins.' },
    { name: 'Power of two', raw: { n: '4' }, why: 'The only move is 2 and nothing is left over after dividing: two prime factors, Jax wins.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 20) : randInt(rand, 1, MAX);
    return { n: S(n) };
  },
});
