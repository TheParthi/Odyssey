import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

type Query = [number, number];

interface In {
  readonly queries: Query[];
}

const header = solveNote(
  'returns A(m, n), the Ackermann function, for every query [m, n], in the order the queries were given',
  'queries, a list of [m, n] pairs',
  'A plain function with a helper; each query is answered on its own and collected into one list.',
  'Learning how deep recursion can go: the Ackermann function is the classic example of a function that grows faster than any loop nest.',
);

const MAX_Q = 3;

function parseQueries(raw: string | undefined): Parsed<Query[]> {
  const parts = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (parts.length === 0) return err('queries', 'Type at least one query as two whole numbers "m n", such as 2 3. Separate queries with ; or new lines.');
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)} here, so every recursive call stays visible.`);
  const out: Query[] = [];
  for (const [k, p] of parts.entries()) {
    const xs = p.split(/[\s,]+/);
    if (xs.length !== 2 || !xs.every((x) => /^\d+$/.test(x))) return err('queries', `Query ${S(k + 1)} ("${p}") should be two whole numbers "m n".`);
    const m = Number(xs[0]);
    const n = Number(xs[1]);
    if (m > 3) return err('queries', `Query ${S(k + 1)}: m = ${S(m)} is above 3. A(4, n) is astronomically large.`);
    if (n > 4) return err('queries', `Query ${S(k + 1)}: n = ${S(n)} is above 4, the original limit.`);
    if (m === 3 && n > 1) return err('queries', `Query ${S(k + 1)}: with m = 3, n must be 0 or 1 here. A(3, ${S(n)}) needs over 500 plain recursive calls, too many to step through.`);
    out.push([m, n]);
  }
  return { ok: true, input: out };
}

function stackMachine(m0: number, n0: number): number {
  const levels: number[] = [m0];
  let v = n0;
  while (levels.length > 0) {
    const m = levels.pop() ?? 0;
    if (m === 0) v += 1;
    else if (v === 0) {
      v = 1;
      levels.push(m - 1);
    } else {
      levels.push(m - 1, m);
      v -= 1;
    }
  }
  return v;
}

function picture(v: Vars, input: In): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  const rows = input.queries.map((q, k): string[] => [S(q[0]), S(q[1]), k < out.length ? S(out[k]) : '']);
  const cell = (k: string): string => (typeof v[k] === 'number' ? S(v[k]) : '');
  rows.push([cell('m'), cell('n'), cell('value')]);
  const cur = Math.min(out.length, input.queries.length - 1);
  const tones = rows.map((_, k): Array<'plain' | 'on' | 'done'> => (k === rows.length - 1 ? ['on', 'on', 'on'] : k < out.length ? ['done', 'done', 'done'] : k === cur ? ['on', 'on', 'plain'] : ['plain', 'plain', 'plain']));
  const label = v['memo'] instanceof Map ? `this call (${S(v['memo'].size)} answers remembered)` : 'this call';
  return gridViz(rows, {
    rowLabels: [...input.queries.map((_, k) => `query ${S(k)}`), label],
    colLabels: ['m', 'n', 'A(m, n)'],
    tones,
    current: [rows.length - 1, 0],
    depsLabel: 'the queries, their answers so far, and the call being worked on',
  });
}

export const ackermannQueries = problem<In, number[]>({
  id: 'ackermann-queries',
  title: 'Ackermann Queries',
  source: restCredit(1460, 'Ackermann Queries', [tufPage('ackerman-queries', 'Ackermann Queries')]),
  family: 'recursion',
  catalogueIds: ['t1460'],
  fields: [{ name: 'queries', label: 'Queries', hint: 'Up to 3 queries "m n", separated by ; or new lines. m from 0 to 3, n from 0 to 4 (n at most 1 when m = 3).' }],
  limits: '1–3 queries; m from 0 to 3 and n from 0 to 4, but n only 0 or 1 when m = 3. The original allows up to 100 queries and any n up to 4 with m = 3 (A(3, 4) = 125 needs 10,307 plain recursive calls), which is far too many steps to watch.',
  parse(raw): Parsed<In> {
    const q = parseQueries(raw['queries']);
    if (!q.ok) return q;
    return { ok: true, input: { queries: q.input } };
  },
  oracle({ queries }) {
    return queries.map(([m, n]) => stackMachine(m, n));
  },
  format: (o) => o.map(S).join(' '),
  pic: picture,
  brute: {
    name: 'Follow the definition with plain recursion',
    idea: 'Write the three rules exactly as recursive calls: A(0, n) = n + 1, A(m, 0) = A(m - 1, 1), and otherwise A(m - 1, A(m, n - 1)). It is obviously correct, but the same small calls are recomputed again and again, so the call count explodes.',
    watch: ['m', 'n', 'out', 'q'],
    listing: `function solve({ queries }) {
  const out = [];
  function ack(m, n) {
    if (m === 0) return n + 1;
    if (n === 0) return ack(m - 1, 1);
    return ack(m - 1, ack(m, n - 1));
  }
  for (const q of queries) {
    out.push(ack(q[0], q[1]));
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list, out.', 'One answer per query must come back, in the same order as the queries.', 'An empty array; each finished query pushes its value onto the end.', 'Mapping queries to answers in one expression would hide the per-query steps.', 'Collecting the results of independent queries.'),
      N(3, 'Enters ack(m, n), one call of the Ackermann function.', 'Each rule of the definition becomes one line of this helper, so the code mirrors the maths.', 'The step shows the m and n this particular call received.', 'An explicit stack of pending levels would avoid deep recursion but hides the definition.', 'Any recursive definition that is translated directly into code.'),
      N(4, 'Base rule: when m is 0 the answer is simply n + 1.', 'This is the only rule that returns without calling again, so every chain of calls ends here.', 'The condition is tested; if true, n + 1 is returned at once.', 'Testing n === 0 first would be wrong: A(0, 0) must be 1 by this rule.', 'The base case of a recursive function, checked before anything else.'),
      N(5, 'Second rule: when n is 0, the answer is A(m - 1, 1).', 'Lowers m by one, so this branch always moves toward the base rule.', 'Returns whatever the smaller call returns, without further work.', 'Returning 1 here would be wrong for every m above 0.', 'A recursive case that shrinks one argument while resetting another.'),
      N(6, 'General rule: first works out A(m, n - 1), then feeds it to A(m - 1, …).', 'This nested call is what makes the function grow so fast: the inner answer becomes the next n.', 'The inner call runs to completion first; its value is the second argument of the outer call.', 'Evaluating the outer call first is impossible, it needs the inner value as its n.', 'Nested recursion, where a call result becomes another call\'s argument.'),
      N(8, 'Takes the queries one at a time, as q.', 'Each query is independent, so they are simply answered in order.', 'for … of walks the list from the first query to the last.', 'An index loop would work too but needs q = queries[i] on a separate line.', 'Answering a batch of independent queries.'),
      N(9, 'Computes A(q[0], q[1]) and appends it to out.', 'The answer list must keep the same order as the queries.', 'ack runs all its recursive calls, then push adds the final value.', 'Storing answers by index would also keep the order.', 'Recording one result per query.'),
      N(11, 'Returns the list of answers.', 'Every query has been answered in order.', 'out holds one number per query.', 'Printing inside the loop would mix output with computation.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q · A(m, n)²)', space: 'O(A(m, n))', reason: 'For m ≤ 3 the call count grows roughly with the square of the answer (measured: 106 calls for A(3, 1) = 13, 10,307 for A(3, 4) = 125); the recursion can be about A(m, n) calls deep.' },
  },
  better: {
    name: 'Recursion that remembers answers',
    idea: 'Same three rules, but every finished call stores its answer in a map keyed by "m,n". When a pair comes up again, inside one query or in a later query, the stored answer is returned at once instead of being recomputed.',
    watch: ['m', 'n', 'key', 'value', 'memo', 'out', 'q'],
    listing: `function solve({ queries }) {
  const memo = new Map();
  const out = [];
  function ack(m, n) {
    const key = m + ',' + n;
    if (memo.has(key)) return memo.get(key);
    let value = n + 1;
    if (m > 0 && n === 0) {
      value = ack(m - 1, 1);
    } else if (m > 0) {
      value = ack(m - 1, ack(m, n - 1));
    }
    memo.set(key, value);
    return value;
  }
  for (const q of queries) {
    out.push(ack(q[0], q[1]));
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates memo, a map from "m,n" to the value A(m, n).', 'Answers found once never need to be computed again, and the map is shared by all queries.', 'A Map with string keys such as "2,3".', 'A 2D array would need a size bound on n, which grows during the recursion.', 'Memoising a recursive function whose arguments repeat.'),
      N(3, 'Starts the empty answer list, out.', 'One answer per query must come back, in query order.', 'An empty array that each query appends to.', 'Building the list with map would hide the steps.', 'Collecting results of independent queries.'),
      N(4, 'Enters ack(m, n) for one pair.', 'Each call either reuses a stored answer or computes it once from the definition.', 'The step shows this call\'s m and n.', 'An iterative version would need an explicit stack of pending levels.', 'A memoised recursive helper.'),
      N(5, 'Builds the map key for this pair, such as "1,4".', 'The map needs one value that names both arguments together.', 'Joins m and n with a comma; the comma keeps "1,12" apart from "11,2".', 'm * 1000 + n also works while n stays below 1000.', 'Keying a cache by several arguments.'),
      N(6, 'Returns the stored answer if this pair was solved before.', 'This is the whole saving: a repeated pair costs one lookup instead of a full recursion.', 'memo.has checks the key; memo.get returns the value stored for it.', 'Checking memo.get(key) !== undefined works too, with one lookup.', 'The first line of every memoised function.'),
      N(7, 'Starts value at n + 1, the answer when m is 0.', 'The base rule needs no further calls, so it is the default.', 'A plain addition; the branches below replace it when m is above 0.', 'A separate if (m === 0) block would repeat the store-and-return lines.', 'Setting the base case as the default value.'),
      N(8, 'Checks the second rule: m above 0 and n equal to 0.', 'Then the answer is A(m - 1, 1) by definition.', 'Both parts must hold; && stops at the first false one.', 'Checking n === 0 alone would wrongly catch A(0, 0).', 'Choosing which recursive rule applies.'),
      N(9, 'Sets value to A(m - 1, 1).', 'The second rule lowers m by one and resets n to 1.', 'The recursive call may itself find its answer in memo.', 'Returning directly would skip storing this pair\'s answer.', 'A recursive case whose result is stored before returning.'),
      N(10, 'Otherwise, when m is above 0 (and n is too), uses the general rule.', 'With m > 0 and n > 0 only the nested rule is left.', 'This branch is taken only when the first test failed.', 'A plain else would also catch m = 0, which must keep n + 1.', 'The last case of a three-way definition.'),
      N(11, 'Sets value to A(m - 1, A(m, n - 1)).', 'The inner answer becomes the n of the outer call, exactly as defined.', 'The inner call finishes first; both calls benefit from memo.', 'Splitting it into two lines would show the inner value but adds a variable.', 'Nested recursion with a cache.'),
      N(13, 'Stores the answer for this pair in memo.', 'Any later call with the same m and n will now return at once.', 'memo.set(key, value) adds or overwrites the entry.', 'Storing before computing is impossible: the value is not known yet.', 'The write step of memoisation, just before returning.'),
      N(14, 'Returns the value for this pair.', 'The caller, a query or an outer call, needs this number.', 'value now holds A(m, n).', 'Returning memo.get(key) would just read back the same number.', 'The end of a memoised call.'),
      N(16, 'Takes the queries one at a time, as q.', 'Queries are independent, but they share memo, so later ones can be cheap.', 'for … of walks the list in order.', 'Clearing memo between queries would waste the shared work.', 'Answering a batch of queries with a shared cache.'),
      N(17, 'Computes A(q[0], q[1]) and appends it to out.', 'Keeps one answer per query, in order.', 'ack returns the value, push adds it at the end.', 'Writing out[i] by index gives the same order.', 'Recording one result per query.'),
      N(19, 'Returns the list of answers.', 'Every query has been answered.', 'out has one number per query.', 'Returning memo itself would expose the internal cache.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q + m · A(m, n))', space: 'O(m · A(m, n))', reason: 'Each distinct pair is computed once; for m ≤ 3 there are about m · A(m, n) of them (measured: 315 pairs for A(3, 4) = 125). Repeated pairs cost one map lookup.' },
  },
  optimal: {
    name: 'Closed form for each level m',
    idea: 'For small m the recursion has a simple closed form: A(0, n) = n + 1, A(1, n) = n + 2, A(2, n) = 2n + 3 and A(3, n) = 2^(n + 3) - 3. Each follows by induction on n from the rules, so every query is answered with one formula and no recursion.',
    watch: ['q', 'm', 'n', 'value', 'out'],
    listing: `function solve({ queries }) {
  const out = [];
  for (const q of queries) {
    const m = q[0];
    const n = q[1];
    let value = n + 1;
    if (m === 1) {
      value = n + 2;
    } else if (m === 2) {
      value = 2 * n + 3;
    } else if (m === 3) {
      value = 2 ** (n + 3) - 3;
    }
    out.push(value);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the empty answer list, out.', 'One answer per query comes back, in query order.', 'An empty array filled by push.', 'Preallocating an array of queries.length works as well.', 'Collecting results of independent queries.'),
      N(3, 'Takes the queries one at a time, as q.', 'Each query is answered by a formula, independently of the others.', 'for … of walks the list in order.', 'An index loop is equivalent.', 'A loop over a batch of queries.'),
      N(4, 'Reads m, the level of the function.', 'The level decides which closed form applies.', 'The first number of the pair.', 'Destructuring [m, n] in the loop header does the same in one line.', 'Naming the parts of a pair before using them.'),
      N(5, 'Reads n, the second argument.', 'Every formula is written in terms of n.', 'The second number of the pair.', 'Reading q[1] inside each formula would be harder to read.', 'Naming the parts of a pair before using them.'),
      N(6, 'Starts value at n + 1, which is A(0, n).', 'Level 0 is the definition\'s base rule, so it is the default.', 'Plain addition; the branches below override it for m from 1 to 3.', 'An explicit if (m === 0) branch would say the same thing.', 'A default value overridden by special cases.'),
      N(7, 'Checks whether this is level 1.', 'A(1, n) = A(0, A(1, n - 1)) adds 1 for each step of n, starting from A(1, 0) = 2.', 'A plain comparison.', 'A lookup table of functions by m would also work.', 'Choosing a formula by level.'),
      N(8, 'Sets value to n + 2, the closed form of A(1, n).', 'Starting at 2 and adding 1 n times gives n + 2.', 'One addition, no recursion at all.', 'Calling the recursion here would undo the saving.', 'A closed form proved by induction.'),
      N(9, 'Otherwise checks for level 2.', 'A(2, n) = A(1, A(2, n - 1)) adds 2 per step, starting from A(2, 0) = A(1, 1) = 3.', 'Taken only when m is not 1.', 'Separate ifs would also work, since m has one value.', 'Choosing a formula by level.'),
      N(10, 'Sets value to 2n + 3, the closed form of A(2, n).', 'Starting at 3 and adding 2 n times gives 2n + 3.', 'One multiplication and one addition.', 'A loop adding 2 n times would be O(n) for no gain.', 'A closed form proved by induction.'),
      N(11, 'Otherwise checks for level 3.', 'A(3, n) = A(2, A(3, n - 1)) doubles and adds 3 each step, starting from A(3, 0) = A(2, 1) = 5.', 'Taken only when m is not 1 or 2.', 'A plain else would also catch m = 0, which must keep n + 1.', 'Choosing a formula by level.'),
      N(12, 'Sets value to 2^(n + 3) - 3, the closed form of A(3, n).', 'x → 2x + 3 means x + 3 doubles each step; 5 + 3 = 8 = 2³, so after n steps x + 3 = 2^(n + 3).', '** is exponentiation; n + 3 is at most 7 in the original, so the result is small.', 'A shift 1 << (n + 3) gives the same power of two.', 'Turning a doubling recurrence into a power of two.'),
      N(14, 'Appends this query\'s value to out.', 'Keeps one answer per query, in order.', 'push adds at the end.', 'Writing out[i] by index gives the same order.', 'Recording one result per query.'),
      N(16, 'Returns the list of answers.', 'Every query has been answered by its formula.', 'out has one number per query.', 'Joining into a string belongs to the printing, not to the algorithm.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(q)', space: 'O(1)', reason: 'Each query is one formula with a fixed number of operations; apart from the answer list, only a few numbers are kept.' },
  },
  teaching: {
    statement: 'The Ackermann function A(m, n) is defined on whole numbers by three rules: A(0, n) = n + 1; A(m, 0) = A(m - 1, 1) when m > 0; and A(m, n) = A(m - 1, A(m, n - 1)) when both are above 0. You are given a list of queries, each a pair [m, n] with m from 0 to 3 and n from 0 to 4. Return A(m, n) for every query, in the same order.',
    inputFormat: 'queries: one or more pairs "m n", separated by ; or new lines.',
    outputFormat: 'The answers, one per query in the given order, separated by spaces.',
    intuition: 'Each level m applies level m - 1 over and over. Level 0 adds 1, so level 1 adds 1 n times (n + 2), level 2 adds 2 n times (2n + 3), and level 3 doubles-plus-3 n times, which is a power of two. The recursion is correct but repeats work; once you see the pattern per level, a formula answers each query instantly.',
    bruteForce: 'Translate the three rules into a recursive function and call it for each query. Correct, but A(3, 4) alone makes 10,307 calls (measured), growing roughly with the square of the answer.',
    optimal: 'Use the closed form for each level: n + 1, n + 2, 2n + 3, 2^(n + 3) - 3. O(1) per query. A memoised recursion is the middle step: each distinct (m, n) pair is computed once.',
    edgeCases: ['m = 0: the answer is just n + 1, with no recursion at all.', 'n = 0 with m > 0: the second rule applies, e.g. A(3, 0) = A(2, 1) = 5.', 'A single query: the list has one answer.', 'The same query twice: both answers are equal, and a memo makes the second one free.'],
    mistakes: ['Checking n === 0 before m === 0, which turns A(0, 0) into A(-1, 1) and never ends.', 'Swapping the arguments in the nested rule: it is A(m - 1, A(m, n - 1)), not A(A(m - 1, n), n - 1).', 'Expecting the plain recursion to be fast because the inputs look tiny: m = 4 is already astronomically large, and even m = 3 makes thousands of calls.'],
    hints: ['Work out A(1, 0), A(1, 1), A(1, 2) by hand. What does each step of n add?', 'If level m - 1 has a formula f, then A(m, n) = f applied n times to A(m, 0). What does applying x → 2x + 3 repeatedly give?'],
    interview: 'State that the definition always terminates (each call lowers m, or keeps m and lowers n) and that naive recursion is exponential-ish in practice and deeply recursive. Offer memoisation, then the per-level closed forms, since m is at most 3; mention that the values outgrow 64 bits quickly beyond these limits.',
  },
  examples: [
    { name: 'One query per level', raw: { queries: '1 3; 2 2; 3 1' }, why: 'Levels 1, 2 and 3: A(1, 3) = 5, A(2, 2) = 7, A(3, 1) = 13, which match n + 2, 2n + 3 and 2^(n + 3) - 3.' },
    { name: 'Smallest query', raw: { queries: '0 0' }, why: 'm = 0 and n = 0: the base rule gives 1 with no recursion.' },
    { name: 'n = 0 on high levels', raw: { queries: '2 0; 3 0' }, why: 'The second rule: A(2, 0) = A(1, 1) = 3 and A(3, 0) = A(2, 1) = 5.' },
    { name: 'The same query twice', raw: { queries: '2 3; 2 3' }, why: 'Both answers are 9; with a memo the second query is a single lookup.' },
  ],
  generate(rand) {
    const q = randInt(rand, 1, MAX_Q);
    const parts: string[] = [];
    for (let k = 0; k < q; k++) {
      const m = randInt(rand, 0, 3);
      const n = randInt(rand, 0, m === 3 ? 1 : 4);
      parts.push(`${S(m)} ${S(n)}`);
    }
    return { queries: parts.join('; ') };
  },
});
