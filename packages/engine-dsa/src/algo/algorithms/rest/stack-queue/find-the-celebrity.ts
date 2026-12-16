import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly graph: number[][];
}

const MAX_N = 6;

const header = solveNote(
  'finds the one person everybody knows who knows nobody, asking only knows(a, b) questions, or returns -1',
  'graph, the hidden "who knows whom" matrix that the Party object answers questions about',
  'The matrix is wrapped in a Party object so the listing reaches it only through knows(a, b), as in the real problem.',
  'Interactive problems where the data sits behind a query API and the number of queries matters.',
);

function parseGraph(raw: string | undefined): Parsed<In> {
  const g = bitGrid((raw ?? '').replace(/;/g, '\n'), 'graph', MAX_N, MAX_N);
  if (!g.ok) return g;
  const n = g.input.length;
  if (n < 2) return err('graph', 'Enter at least 2 people (2 rows).');
  for (const [i, row] of g.input.entries()) {
    if (row.length !== n) return err('graph', `The matrix must be square: ${S(n)} rows need ${S(n)} columns, but row ${S(i + 1)} has ${S(row.length)}.`);
    if (row[i] !== 1) return err('graph', `Everyone knows themselves: row ${S(i + 1)}, column ${S(i + 1)} must be 1.`);
  }
  return { ok: true, input: { graph: g.input } };
}

/** The matrix, the candidate's row and column lit, the pair being asked about as the current cell. */
function draw(v: Readonly<Record<string, unknown>>, input: In, candName: string): Viz {
  const n = input.graph.length;
  const cand = v[candName];
  const c = typeof cand === 'number' ? cand : -1;
  const a = v['a'];
  const b = v['b'];
  const labels = Array.from({ length: n }, (_, k) => `p${S(k)}`);
  return gridViz(
    input.graph.map((row) => row.map((x) => S(x))),
    {
      rowLabels: labels,
      colLabels: labels,
      tones: input.graph.map((row, r) => row.map((_, col) => (r === c || col === c ? ('on' as const) : ('plain' as const)))),
      current: typeof a === 'number' && typeof b === 'number' ? [a, b] : null,
      deps: [],
      depsLabel: 'row a, column b: does a know b?',
    },
  );
}

/** Line 25 stores the matrix, which never changes and is drawn already, so it is described rather than copied into every step. */
const keepSay = (_v: Readonly<Record<string, unknown>>, input: In): string =>
  `Keeps the ${S(input.graph.length)} × ${S(input.graph.length)} who-knows-whom matrix in this.graph; knows(a, b) reads every answer from it. It never changes, so the picture shows it instead of the variables panel.`;

export const findTheCelebrity = problem<In, number>({
  id: 'find-the-celebrity',
  title: 'Find the Celebrity',
  source: restCredit(358, 'Find the Celebrity', [
    tufPage('find-the-celebrity', 'Find the Celebrity'),
    doocs(277, 'Find the Celebrity'),
    leetcode('find-the-celebrity', 277, 'Find the Celebrity'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0358'],
  fields: [
    {
      name: 'graph',
      label: 'Who knows whom',
      hint: `A square 0/1 matrix, one row per line (or separated by ;): row a, column b is 1 when person a knows person b. 2 to ${S(MAX_N)} people; the diagonal is all 1.`,
      multiline: true,
    },
  ],
  limits: `2–${S(MAX_N)} people; entries 0 or 1; everyone knows themselves. (The original allows up to 100 people and also asks for few knows calls, at most 3n.)`,
  parse: (raw) => parseGraph(raw['graph']),
  oracle({ graph }) {
    const n = graph.length;
    const hits = graph
      .map((_, c) => c)
      .filter((c) => graph.every((row, o) => o === c || (row[c] === 1 && graph[c]?.[o] === 0)));
    return hits.length === 1 && n > 0 ? (hits[0] ?? -1) : -1;
  },
  format: (o) => S(o),
  pic: (v, input) => draw(v, input, 'cand'),
  brute: {
    name: 'Test every person as the celebrity',
    idea: 'For each person c, ask about every other person o: c must not know o, and o must know c. The first person who passes every test is the celebrity; if nobody passes, there is none. This may ask about every ordered pair, close to 2n² knows calls.',
    watch: ['n', 'c', 'o', 'ok', 'out', 'back', 'a', 'b', 'this.calls', 'party.calls'],
    say: { 25: keepSay },
    pic: (v, input) => draw(v, input, 'c'),
    listing: `function solve({ graph }) {
  const party = new Party(graph);
  const n = graph.length;
  for (let c = 0; c < n; c++) {
    let ok = true;
    for (let o = 0; o < n; o++) {
      if (o === c) {
        continue;
      }
      const out = party.knows(c, o);
      const back = party.knows(o, c);
      if (out || !back) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return c;
    }
  }
  return -1;
}
class Party {
  constructor(graph) {
    this.graph = graph;
    this.calls = 0;
  }
  knows(a, b) {
    this.calls++;
    return this.graph[a][b] === 1;
  }
}`,
    notes: [
      header,
      N(2, 'Creates party, the object that answers knows(a, b).', 'In the real problem the matrix is hidden; only the knows API can be used.', 'new wraps the matrix and starts a call counter.', 'Reading graph[a][b] directly would hide how many questions the method asks.', 'Modelling a hidden API so the query count can be seen.'),
      N(3, 'Stores n, the number of people.', 'Both loops run over everyone, numbered 0 to n - 1.', 'The matrix has one row per person.', 'In the real problem n is passed in; here it is read from the matrix size.', 'Fixing the size of the search once.'),
      N(4, 'Tries each person c as the possible celebrity.', 'Without any shortcut, every person must be tested.', 'c runs from 0 to n - 1.', 'Testing only one well-chosen candidate is the optimal idea.', 'Checking every candidate against a definition.'),
      N(5, 'Assumes c passes until a test fails, with ok = true.', 'c is the celebrity only if every other person agrees with the definition.', 'A flag that one failed test turns off.', 'A helper function returning true or false would avoid the flag.', 'An "all of them pass" check inside a loop.'),
      N(6, 'Walks every other person o to test against c.', 'The celebrity must relate to everyone in the same way.', 'o runs from 0 to n - 1; c itself is skipped next.', 'Starting o at c + 1 would miss the people before c.', 'Testing one item against all others.'),
      N(7, 'Checks whether o is c itself.', 'Everyone knows themselves, which would wrongly fail the test.', 'Plain index comparison.', 'Ignoring the diagonal inside the test would mix two ideas in one condition.', 'Skipping the self pair in a pairwise check.'),
      N(8, 'Skips the self pair.', 'Knowing yourself says nothing about being a celebrity.', 'continue jumps to the next o.', 'Wrapping the rest in an else block adds nesting for no gain.', 'Leaving out one case of a loop.'),
      N(10, 'Asks whether c knows o, saving the answer in out.', 'A celebrity knows nobody else, so a yes rules c out.', 'One knows call; the counter in Party goes up.', 'Putting the call inside the if condition would hide that it is a query.', 'Querying a hidden relation.'),
      N(11, 'Asks whether o knows c, saving the answer in back.', 'Everyone must know the celebrity, so a no rules c out.', 'A second knows call with the arguments swapped.', 'Asking only when out is false would save calls; asking both keeps the test plain.', 'Querying the relation in the other direction.'),
      N(12, 'Checks whether c fails against o: c knows o, or o does not know c.', 'Either one breaks the definition of a celebrity.', '|| is true if either failure happened.', 'Checking the two failures in two ifs is the same but longer.', 'Rejecting a candidate on the first counterexample.'),
      N(13, 'Marks c as not the celebrity.', 'One failed test is enough to rule c out.', 'Sets the flag to false.', 'Returning straight away would skip the remaining candidates.', 'Recording a failed check.'),
      N(14, 'Stops testing c.', 'More tests cannot bring c back.', 'break leaves the inner loop.', 'Carrying on would only waste knows calls.', 'Early exit once a candidate fails.'),
      N(17, 'Checks whether c passed every test.', 'If so, c knows nobody and everybody knows c.', 'Reads the flag the inner loop left.', 'Counting passes and comparing with n - 1 works too.', 'Acting on the result of an "all pass" check.'),
      N(18, 'Returns c, the celebrity.', 'At most one person can be a celebrity, so the first one found is the answer.', 'Returns straight away; later candidates are not tested.', 'Collecting all passing people and checking there is one is never needed.', 'Returning the first match of a search.'),
      N(21, 'Returns -1: there is no celebrity.', 'Every person failed at least one test.', 'The problem\'s agreed value for "none".', 'Returning null would not match the expected integer answer.', 'The not-found case of a search.'),
      N(23, 'Declares the Party class that stands for the hidden API.', 'The real problem offers only knows(a, b); the class makes that limit visible.', 'Its body holds the constructor and one method.', 'A closure over the matrix would serve equally well.', 'Wrapping data behind a query interface.'),
      N(24, 'Runs when a Party is created with the matrix.', 'The object needs the relation to answer questions.', 'Stores the matrix and a call counter.', 'Copying the matrix is unnecessary; it is only read.', 'Setting up a read-only service object.'),
      N(25, 'Keeps the matrix in this.graph.', 'knows reads its answers from here.', 'Stores a reference; nothing is copied.', 'An adjacency list would also work but a matrix answers in O(1).', 'Holding a relation as an adjacency matrix.'),
      N(26, 'Starts this.calls, the number of knows questions asked, at 0.', 'The interview cares about how many questions a method needs.', 'A plain counter increased on every call.', 'Counting outside the class would miss calls made elsewhere.', 'Instrumenting an API to measure its use.'),
      N(28, 'Defines knows(a, b): does person a know person b?', 'This is the only question the algorithm may ask.', 'Takes two person numbers and returns true or false.', 'Returning the raw 0/1 would work but a boolean reads clearer.', 'The query method of an interactive problem.'),
      N(29, 'Counts this question.', 'The total shows the cost of the method.', 'this.calls goes up by one.', 'Logging each pair instead would also show which questions were asked.', 'Counting calls to an API.'),
      N(30, 'Answers whether a knows b.', 'Row a, column b of the matrix holds the answer.', 'Compares the entry with 1 to give a boolean.', 'A Set of "a,b" strings would also answer in O(1) but costs more memory.', 'Looking up a relation in an adjacency matrix.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates may be tested against all n - 1 others with two knows calls each, so up to about 2n² calls.' },
  },
  optimal: {
    name: 'Eliminate to one candidate, then verify',
    idea: 'One question removes one person: if cand knows i, cand is not the celebrity (a celebrity knows nobody), so i becomes the candidate; if not, i is not the celebrity (everyone knows the celebrity). After one pass only one candidate is left, and a second pass checks it against everyone. At most 3(n - 1) knows calls.',
    watch: ['n', 'cand', 'i', 'knowsI', 'out', 'back', 'a', 'b', 'this.calls', 'party.calls'],
    say: { 25: keepSay },
    listing: `function solve({ graph }) {
  const party = new Party(graph);
  const n = graph.length;
  let cand = 0;
  for (let i = 1; i < n; i++) {
    const knowsI = party.knows(cand, i);
    if (knowsI) {
      cand = i;
    }
  }
  for (let i = 0; i < n; i++) {
    if (i === cand) {
      continue;
    }
    const out = party.knows(cand, i);
    const back = party.knows(i, cand);
    if (out || !back) {
      return -1;
    }
  }
  return cand;
}
class Party {
  constructor(graph) {
    this.graph = graph;
    this.calls = 0;
  }
  knows(a, b) {
    this.calls++;
    return this.graph[a][b] === 1;
  }
}`,
    notes: [
      header,
      N(2, 'Creates party, the object that answers knows(a, b).', 'In the real problem the matrix is hidden; only the knows API can be used.', 'new wraps the matrix and starts a call counter.', 'Reading graph[a][b] directly would hide how many questions the method asks.', 'Modelling a hidden API so the query count can be seen.'),
      N(3, 'Stores n, the number of people.', 'Both passes run over everyone, numbered 0 to n - 1.', 'The matrix has one row per person.', 'In the real problem n is passed in; here it is read from the matrix size.', 'Fixing the size of the search once.'),
      N(4, 'Starts with person 0 as the candidate cand.', 'Someone has to be the first candidate; the pass will replace them if needed.', 'A plain index that only ever moves forward.', 'Starting from the last person and walking down works the same way.', 'The elimination (tournament) technique.'),
      N(5, 'Walks the other people i from 1 to n - 1.', 'Each question about cand and i rules out one of the two.', 'One pass, one knows call per person.', 'Comparing all pairs would ask many more questions (the brute force).', 'A single elimination pass.'),
      N(6, 'Asks whether cand knows i, saving the answer in knowsI.', 'The answer rules out exactly one of them, whichever it is.', 'One knows call; the counter in Party goes up.', 'Putting the call inside the if would run it again when the condition is recorded.', 'Querying a hidden relation.'),
      N(7, 'Checks whether cand knows i.', 'A celebrity knows nobody, so if cand knows i, cand is out.', 'Reads the saved answer.', 'Asking whether i knows cand instead also works, with the roles swapped.', 'Deciding which of two to eliminate.'),
      N(8, 'Makes i the new candidate.', 'cand is ruled out; i may still be the celebrity.', 'Moves cand forward to i.', 'Keeping a list of survivors is unnecessary: only one survives.', 'Advancing the surviving candidate.'),
      N(11, 'Walks every person i again to verify cand.', 'The first pass only proved nobody else can be the celebrity; cand itself may still fail.', 'i runs from 0 to n - 1; cand is skipped next.', 'Checking only people after cand misses those before it, who were never tested against cand in both directions.', 'The verification pass after elimination.'),
      N(12, 'Checks whether i is cand itself.', 'Everyone knows themselves, which would wrongly fail the test.', 'Plain index comparison.', 'Ignoring the diagonal inside the test would mix two ideas in one condition.', 'Skipping the self pair in a pairwise check.'),
      N(13, 'Skips the self pair.', 'Knowing yourself says nothing about being a celebrity.', 'continue jumps to the next i.', 'Wrapping the rest in an else block adds nesting for no gain.', 'Leaving out one case of a loop.'),
      N(15, 'Asks whether cand knows i, saving the answer in out.', 'A celebrity must know nobody else.', 'One knows call; the counter goes up.', 'Some answers were already known from the first pass and could be cached to save calls.', 'Querying the relation outward from the candidate.'),
      N(16, 'Asks whether i knows cand, saving the answer in back.', 'Everyone must know the celebrity.', 'A second knows call with the arguments swapped.', 'Asking only when out is false would save a call in the failing case.', 'Querying the relation inward to the candidate.'),
      N(17, 'Checks whether cand fails against i.', 'If cand knows i, or i does not know cand, cand is not a celebrity, and nobody else can be.', '|| is true if either failure happened.', 'Two separate ifs are the same but longer.', 'Rejecting the last candidate on a counterexample.'),
      N(18, 'Returns -1: there is no celebrity.', 'The only possible candidate failed, so nobody qualifies.', 'The problem\'s agreed value for "none".', 'Going back to try other people is pointless; the first pass ruled them out.', 'The not-found case after verification.'),
      N(21, 'Returns cand, the celebrity.', 'cand passed every test in both directions.', 'Returns the person\'s number.', 'Returning true would lose who it is.', 'Returning a verified answer.'),
      N(23, 'Declares the Party class that stands for the hidden API.', 'The real problem offers only knows(a, b); the class makes that limit visible.', 'Its body holds the constructor and one method.', 'A closure over the matrix would serve equally well.', 'Wrapping data behind a query interface.'),
      N(24, 'Runs when a Party is created with the matrix.', 'The object needs the relation to answer questions.', 'Stores the matrix and a call counter.', 'Copying the matrix is unnecessary; it is only read.', 'Setting up a read-only service object.'),
      N(25, 'Keeps the matrix in this.graph.', 'knows reads its answers from here.', 'Stores a reference; nothing is copied.', 'An adjacency list would also work but a matrix answers in O(1).', 'Holding a relation as an adjacency matrix.'),
      N(26, 'Starts this.calls, the number of knows questions asked, at 0.', 'The interview cares about how many questions a method needs.', 'A plain counter increased on every call.', 'Counting outside the class would miss calls made elsewhere.', 'Instrumenting an API to measure its use.'),
      N(28, 'Defines knows(a, b): does person a know person b?', 'This is the only question the algorithm may ask.', 'Takes two person numbers and returns true or false.', 'Returning the raw 0/1 would work but a boolean reads clearer.', 'The query method of an interactive problem.'),
      N(29, 'Counts this question.', 'The total shows the cost of the method: here at most 3(n - 1).', 'this.calls goes up by one.', 'Logging each pair instead would also show which questions were asked.', 'Counting calls to an API.'),
      N(30, 'Answers whether a knows b.', 'Row a, column b of the matrix holds the answer.', 'Compares the entry with 1 to give a boolean.', 'A Set of "a,b" strings would also answer in O(1) but costs more memory.', 'Looking up a relation in an adjacency matrix.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The elimination pass asks n - 1 questions and the check asks at most 2(n - 1), so at most 3(n - 1) knows calls and a few counters.' },
  },
  teaching: {
    statement: 'At a party of n people, numbered 0 to n - 1, a celebrity is someone whom every other person knows but who knows none of them. You cannot see who knows whom; you may only call knows(a, b), which says whether a knows b. Return the celebrity\'s number, or -1 if there is none. Here the hidden relation is given as a 0/1 matrix and the listing reaches it only through knows.',
    inputFormat: 'graph: an n × n matrix of 0s and 1s, one row per line; row a, column b is 1 when a knows b; the diagonal is 1.',
    outputFormat: 'The celebrity\'s number from 0 to n - 1, or -1 when nobody fits.',
    intuition: 'Every single question rules someone out: if a knows b, a cannot be the celebrity; if a does not know b, b cannot be. So n - 1 questions leave one candidate, who then has to be checked against everyone.',
    bruteForce: 'Test every person against every other person in both directions: O(n²) knows calls.',
    optimal: 'One elimination pass to find the only possible candidate, then one verification pass: O(n) time, at most 3(n - 1) knows calls, O(1) extra space. A stack of all people, popping two and pushing back the survivor, is the same idea in stack form.',
    edgeCases: ['Two people: one knows the other and not the reverse.', 'Everyone knows everyone: the last candidate knows others, so there is no celebrity.', 'An almost-celebrity that one person does not know: the verification pass must catch it.', 'The celebrity is person 0, so the candidate never moves.'],
    mistakes: ['Skipping the verification pass and returning the last candidate even when there is none.', 'Verifying only people after the candidate and missing those before it.', 'Counting knows(i, i) as a failure because the diagonal is 1.'],
    hints: ['What does one answer of knows(a, b) tell you about who cannot be the celebrity?', 'After ruling out n - 1 people, what is left to check?'],
    interview: 'Say up front that at most one celebrity can exist. Give the elimination pass and the check, and count the calls: 3(n - 1), with a saving possible by caching answers from the first pass. Mention the stack version as the same idea, and that the matrix lookup stands in for an expensive API call.',
  },
  examples: [
    { name: 'Celebrity found after a switch', raw: { graph: '1 0 1 1\n1 1 1 0\n0 0 1 0\n0 1 1 1' }, why: 'Person 0 knows person 2, so the candidate switches to 2, who then passes every check.' },
    { name: 'Almost a celebrity', raw: { graph: '1 1 1\n0 1 0\n0 0 1' }, why: 'Person 1 knows nobody, but person 2 does not know person 1, so the check fails and the answer is -1.' },
    { name: 'Everyone knows everyone', raw: { graph: '1 1 1\n1 1 1\n1 1 1' }, why: 'The last candidate knows the others, so it fails at once.' },
    { name: 'Two people', raw: { graph: '1 1\n0 1' }, why: 'The smallest party: person 1 is known by 0 and knows nobody else.' },
    { name: 'Celebrity is person 0', raw: { graph: '1 0 0 0 0\n1 1 0 1 0\n1 0 1 0 0\n1 1 1 1 1\n1 0 0 1 1' }, why: 'The first candidate is right, so it never changes during the first pass.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const g = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r === c ? 1 : rand() < 0.5 ? 1 : 0)));
    if (rand() < 0.6) {
      const c = randInt(rand, 0, n - 1);
      for (let o = 0; o < n; o++) {
        if (o === c) continue;
        const row = g[o];
        const crow = g[c];
        if (row !== undefined) row[c] = 1;
        if (crow !== undefined) crow[o] = 0;
      }
      if (rand() < 0.3) {
        const o = (c + 1) % n;
        const row = g[o];
        if (row !== undefined) row[c] = 0;
      }
    }
    return { graph: g.map((row) => row.join(' ')).join('\n') };
  },
});
