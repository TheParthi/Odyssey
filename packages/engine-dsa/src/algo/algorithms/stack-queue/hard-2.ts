import { bitGrid, err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet positions 307–310 (Stack / Queues, FAQs): the celebrity problem, the LRU and
 * LFU caches, and counting greater elements to the right of chosen indices.
 *
 * The two caches share one input shape: a capacity and a list of operations, `put k v` and
 * `get k`, separated by commas or new lines. The output has one entry per operation, the way
 * TakeUForward's practice pages print it: `null` for a put (it returns nothing) and the value
 * (or -1 when the key is missing) for a get.
 */

const S = String;

// ───────────────────────────── 307 · Celebrity problem ─────────────────────────────

export interface Party {
  readonly M: number[][];
}

const celebInput = {
  fields: [{ name: 'M', label: 'Who knows whom', hint: 'One row per person, 0s and 1s. Row i, column j is 1 when person i knows person j. Square, up to 6×6, 0 on the diagonal.', multiline: true }],
  limits: '1–6 people; a square 0/1 matrix with 0 on the diagonal. (The original allows up to 3000 people; six keep every cell visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Party> {
    const g = bitGrid(raw['M'], 'M', 6, 6);
    if (!g.ok) return g;
    const M = g.input;
    const n = M.length;
    if (M.some((r) => r.length !== n)) return err('M', `The matrix must be square: ${S(n)} rows need ${S(n)} columns each.`);
    const d = M.findIndex((r, i) => r[i] !== 0);
    if (d >= 0) return err('M', `Row ${S(d + 1)}: a person does not "know" themselves, so the diagonal cell must be 0.`);
    return { ok: true, input: { M } };
  },
};

/** Straight from the definition: known by every other person and knows none of them. */
function celebOracle({ M }: Party): number {
  const n = M.length;
  for (let p = 0; p < n; p++) {
    let ok = true;
    for (let q = 0; q < n; q++) {
      if (q === p) continue;
      if ((M[q]?.[p] ?? 0) !== 1 || (M[p]?.[q] ?? 0) !== 0) ok = false;
    }
    if (ok) return p;
  }
  return -1;
}

function genCeleb(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 6);
  const dense = rand() < 0.5 ? 0.7 : 0.35;
  const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i !== j && rand() < dense ? 1 : 0)));
  if (rand() < 0.55) {
    const c = randInt(rand, 0, n - 1);
    for (let q = 0; q < n; q++) {
      if (q === c) continue;
      (M[c] as number[])[q] = 0;
      (M[q] as number[])[c] = 1;
    }
    if (n > 2 && rand() < 0.3) {
      // Spoil it on purpose: one person does not know the near-celebrity.
      const q = (c + 1) % n;
      (M[q] as number[])[c] = 0;
    }
  }
  return { M: M.map((r) => r.join(' ')).join('\n') };
}

const celebFn: LineNote = N(
  1,
  'Declares solve, which returns the index of the celebrity or -1 when there is none.',
  'The playground and the tests call solve with the parsed matrix M.',
  'M is destructured from the input; M[i][j] is 1 when person i knows person j.',
  'A knows(i, j) function is the interview form; a matrix is the same question asked by lookup.',
  'Any "who points at whom" question: followers, dependencies, votes.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

/** The matrix plus two count columns, for the brute approach. */
function degGrid(M: number[][], knows: number[], knownBy: number[], cur: readonly [number, number] | null, hot: number | null): Viz {
  const n = M.length;
  const cells = M.map((row, i) => [...row.map(S), S(knows[i]), S(knownBy[i])]);
  const tones = M.map((row, i): Tone[] => [
    ...row.map((v, j): Tone => (i === j ? 'muted' : v === 1 ? 'on' : 'plain')),
    i === hot ? 'done' : 'plain',
    i === hot ? 'done' : 'plain',
  ]);
  return gridViz(cells, {
    rowLabels: M.map((_, i) => `P${S(i)}`),
    colLabels: [...M.map((_, j) => `P${S(j)}`), 'knows', 'known by'],
    tones,
    current: cur,
    deps: cur === null ? [] : [[cur[0], n], [cur[1], n + 1]],
    depsLabel: 'counts this cell adds to',
  });
}

/** The matrix with the people already ruled out greyed, for the optimal approach. */
function elimGrid(M: number[][], label: (i: number) => string, out: (i: number) => boolean, cur: readonly [number, number] | null, cand: number | null): Viz {
  const tones = M.map((row, i): Tone[] =>
    row.map((v, j): Tone => (i === j ? 'muted' : out(i) || out(j) ? 'off' : i === cand || j === cand ? 'done' : v === 1 ? 'on' : 'plain')),
  );
  return gridViz(
    M.map((r) => r.map(S)),
    { rowLabels: M.map((_, i) => label(i)), colLabels: M.map((_, j) => `P${S(j)}`), tones, current: cur, deps: [], depsLabel: 'cells compared' },
  );
}

const celebBrute: Approach<Party, number> = {
  key: 'brute',
  name: 'Count who knows whom',
  idea: 'Read every cell once, counting for each person how many people they know and how many know them. A celebrity knows 0 people and is known by n − 1. It always reads all n² cells.',
  listing: `function solve({ M }) {
  const n = M.length;
  const knownBy = new Array(n).fill(0);
  const knows = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (M[i][j] === 1) {
        knows[i] += 1;
        knownBy[j] += 1;
      }
    }
  }
  for (let p = 0; p < n; p++) {
    if (knownBy[p] === n - 1 && knows[p] === 0) {
      return p;
    }
  }
  return -1;
}`,
  syntaxLines: [10, 11, 12, 16, 17, 19],
  notes: [
    celebFn,
    N(2, 'Stores the number of people, n, in a short name.', 'The counts and both loops are sized by it.', 'M.length is the number of rows, one per person.', 'Reading M.length everywhere works too but is noisier to read.', 'Sizing work by the input before starting it.'),
    N(3, 'Creates knownBy: for each person, how many people know them.', 'A celebrity must be known by every one of the other n − 1 people.', 'new Array(n).fill(0) gives n counters that all start at zero.', 'A map would also work, but people are numbered 0 to n − 1, so an array is direct.', 'In-degree counting in any directed graph.'),
    N(4, 'Creates knows: for each person, how many people they know.', 'A celebrity must know nobody, so this count must stay 0.', 'Another array of n zero counters, filled by the same scan.', 'A yes/no flag would be enough here; a count is no extra cost and easier to trace.', 'Out-degree counting in any directed graph.'),
    N(5, 'Walks over every person i as the one doing the knowing.', 'Row i of M lists everybody person i knows.', 'i runs from 0 to n − 1, one row per pass.', 'Walking column by column gives the same counts in a different order.', 'Scanning an adjacency matrix row by row.'),
    N(6, 'Walks over every person j that i might know.', 'Each cell M[i][j] is one possible "i knows j" fact.', 'j runs over all n columns, the diagonal included (it is always 0).', 'Skipping j === i saves one read per row and changes nothing.', 'Reading every pair in an n × n table.'),
    N(7, 'Checks whether person i knows person j.', 'Only a 1 changes the counts; a 0 says nothing new.', 'A strict comparison with 1, since cells only hold 0 or 1.', 'Adding M[i][j] straight into both counts avoids the if, at the cost of clarity.', 'Turning a yes/no table into totals.'),
    N(8, 'Adds one to the number of people i knows.', 'Anyone with knows above 0 can no longer be the celebrity.', 'knows[i] += 1 increments i\'s out-going count.', 'Stopping row i at its first 1 would be faster, but the counts would then be partial.', 'Out-degree of a node in a graph.'),
    N(9, 'Adds one to the number of people who know j.', 'A celebrity needs this count to reach n − 1.', 'knownBy[j] += 1 increments j\'s in-coming count.', 'Nothing simpler: every 1 in column j is one admirer of j.', 'In-degree of a node in a graph, e.g. counting followers.'),
    N(13, 'Looks at each person p as a possible celebrity.', 'The counts are complete now, so each person can be judged at once.', 'p runs from 0 to n − 1; the first match is returned.', 'Two celebrities cannot exist, so returning the first match loses nothing.', 'A second pass over totals gathered by a first pass.'),
    N(14, 'Tests the two rules: known by all n − 1 others and knows nobody.', 'Both must hold; either alone is not enough.', 'Two equality checks joined with &&, read from the counts.', 'Checking knows[p] first would be equally fast; the order does not matter here.', 'Filtering candidates by precomputed degrees.'),
    N(15, 'Returns p, the celebrity.', 'p passed both rules, so p is the answer.', 'A plain return ends the search immediately.', 'Collecting every match first would find the same single person.', 'Early exit once the answer is certain.'),
    N(18, 'Returns -1 because nobody passed both rules.', 'The problem asks for -1 when the party has no celebrity.', 'Reached only after the loop has tried every person.', 'Returning null is another convention; -1 is this problem\'s.', 'Signalling "not found" with an impossible index.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The double loop reads all n² cells once; the two count arrays hold n numbers each.' },
  run({ M }, t) {
    const n = M.length;
    const knownBy = new Array<number>(n).fill(0);
    const knows = new Array<number>(n).fill(0);
    const pic = (cur: readonly [number, number] | null, hot: number | null = null) => degGrid(M, knows, knownBy, cur, hot);
    t.emit('size', 2, `There are ${S(n)} people at the party.`, pic(null), [['n', n]]);
    t.emit('init', 3, 'knownBy counts admirers per person; all start at 0.', pic(null), [['knownBy', [...knownBy]]]);
    t.emit('init', 4, 'knows counts how many people each person knows; all 0.', pic(null), [['knows', [...knows]]]);
    for (let i = 0; i < n; i++) {
      t.emit('row', 5, `Read row ${S(i)}: everyone person ${S(i)} knows.`, pic(null, i), [['i', i]]);
      for (let j = 0; j < n; j++) {
        t.emit('cell', 6, `Look at M[${S(i)}][${S(j)}]: does ${S(i)} know ${S(j)}?`, pic([i, j]), [['i', i], ['j', j]]);
        const yes = M[i]?.[j] === 1;
        t.emit('compare', 7, yes ? `M[${S(i)}][${S(j)}] = 1: person ${S(i)} knows ${S(j)}.` : `M[${S(i)}][${S(j)}] = 0: no fact to count here.`, pic([i, j]), [['M[i][j]', M[i]?.[j]]]);
        if (yes) {
          knows[i] = (knows[i] ?? 0) + 1;
          t.emit('count', 8, `knows[${S(i)}] becomes ${S(knows[i])}.`, pic([i, j], i), [['knows', [...knows]]]);
          knownBy[j] = (knownBy[j] ?? 0) + 1;
          t.emit('count', 9, `knownBy[${S(j)}] becomes ${S(knownBy[j])}.`, pic([i, j], j), [['knownBy', [...knownBy]]]);
        }
      }
    }
    for (let p = 0; p < n; p++) {
      t.emit('person', 13, `Judge person ${S(p)}: known by ${S(knownBy[p])}, knows ${S(knows[p])}.`, pic(null, p), [['p', p]]);
      const ok = knownBy[p] === n - 1 && knows[p] === 0;
      t.emit('test', 14, ok ? `Person ${S(p)} is known by all ${S(n - 1)} others and knows nobody.` : `Person ${S(p)} fails: needs known by ${S(n - 1)} and knows 0.`, pic(null, p), [['p', p]]);
      if (ok) {
        t.emit('return', 15, `Person ${S(p)} is the celebrity.`, pic(null, p), [['answer', p]]);
        return p;
      }
    }
    t.emit('return', 18, 'Nobody passed both rules, so the answer is -1.', pic(null), [['answer', -1]]);
    return -1;
  },
};

export const celebrity: AlgorithmDef<Party, number> = {
  id: 'celebrity',
  title: 'Celebrity problem',
  source: credit(244, 'Celebrity Problem', 307, 'celebrity-problem'),
  family: 'stack-queue',
  catalogueIds: ['t0244'],
  ...celebInput,
  optimalName: 'Eliminate with two pointers, then verify',
  approaches: [celebBrute],
  listing: `function solve({ M }) {
  const n = M.length;
  let top = 0;
  let down = n - 1;
  while (top < down) {
    if (M[top][down] === 1) {
      top += 1;
    } else {
      down -= 1;
    }
  }
  const c = top;
  for (let p = 0; p < n; p++) {
    if (p === c) continue;
    if (M[c][p] === 1 || M[p][c] === 0) {
      return -1;
    }
  }
  return c;
}`,
  syntaxLines: [8, 10, 11, 17, 18, 20],
  notes: [
    celebFn,
    N(2, 'Stores the number of people, n, in a short name.', 'The two pointers start at the ends of the range 0 to n − 1.', 'M.length is the number of rows, one per person.', 'Reading M.length each time works too but is noisier to read.', 'Sizing work by the input before starting it.'),
    N(3, 'Puts the pointer top on person 0.', 'Everyone from top to down is still a possible celebrity.', 'top only ever moves right, past people ruled out.', 'A stack holding all people does the same elimination with O(n) extra memory.', 'Two-pointer narrowing from both ends of a range.'),
    N(4, 'Puts the pointer down on the last person, n − 1.', 'It closes the range of people still in the running.', 'down only ever moves left, past people ruled out.', 'Popping two people off a stack is the stack form of the same idea.', 'Two-pointer narrowing from both ends of a range.'),
    N(5, 'Keeps comparing while two or more people are left.', 'Each comparison rules out exactly one person, so n − 1 rounds leave one.', 'The loop stops when top meets down.', 'A queue or stack of candidates gives the same n − 1 comparisons.', 'Knock-out rounds where each match removes one player.'),
    N(6, 'Asks one question: does top know down?', 'Either answer rules somebody out, which is why one cell is enough.', 'If top knows down, top knows somebody; if not, down is not known by everybody.', 'Reading a whole row or column per person is the O(n²) brute approach.', 'Eliminating candidates with a single comparison, like a tournament.'),
    N(7, 'Rules out top by moving it right.', 'top knows down, and a celebrity knows nobody.', 'top += 1 drops person top from the range.', 'Popping top off a stack would discard it the same way.', 'Discarding a candidate who broke a rule.'),
    N(9, 'Rules out down by moving it left.', 'top does not know down, and a celebrity is known by everybody.', 'down -= 1 drops person down from the range.', 'Popping down off a stack would discard it the same way.', 'Discarding a candidate who broke a rule.'),
    N(12, 'Names the one person left, c, as the only possible celebrity.', 'Everyone else was ruled out for a definite reason.', 'top and down are equal here, so either one is the survivor.', 'Nothing simpler: the survivor is just a name for top.', 'The winner of a knock-out still has to be checked.'),
    N(13, 'Walks over every person p to verify c.', 'Surviving only proves nobody else can be it; c itself may still fail.', 'p runs from 0 to n − 1.', 'Returning c without checking is wrong on parties with no celebrity.', 'Verifying a candidate found by elimination (like the majority vote).'),
    N(14, 'Skips p when p is c itself.', 'Nobody is asked whether they know themselves.', 'continue jumps straight to the next p.', 'Relying on the diagonal being 0 would also work, but only for the first rule.', 'Excluding self-pairs in pairwise checks.'),
    N(15, 'Checks whether c knows p, or p does not know c.', 'Either one breaks the definition of a celebrity.', 'Two cell reads joined with ||; the first true one decides.', 'Counting c\'s row and column sums gives the same verdict with more work.', 'Validating a final answer against every rule.'),
    N(16, 'Returns -1 because the candidate failed a check.', 'No one else could be the celebrity, so there is none.', 'Returning here stops the scan at the first broken rule.', 'Keeping a flag and returning after the loop is longer but equivalent.', 'Early exit on a failed verification.'),
    N(19, 'Returns c, who passed every check.', 'c knows nobody and is known by every other person.', 'Reached only when the loop found no broken rule.', 'Nothing simpler: the answer is the verified survivor.', 'Returning a candidate once it is proven.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'The while loop asks n − 1 questions and the check loop at most 2(n − 1) more; only three indices are stored.' },
  run({ M }, t) {
    const n = M.length;
    let top = 0;
    let down = n - 1;
    const lab = (i: number) => (i === top && i === down ? `P${S(i)} left` : i === top ? `P${S(i)} top` : i === down ? `P${S(i)} down` : `P${S(i)}`);
    const out = (i: number) => i < top || i > down;
    const pic = (cur: readonly [number, number] | null) => elimGrid(M, lab, out, cur, null);
    t.emit('size', 2, `There are ${S(n)} people at the party.`, pic(null), [['n', n]]);
    t.emit('init', 3, 'top starts at person 0.', pic(null), [['top', top]]);
    t.emit('init', 4, `down starts at person ${S(down)}.`, pic(null), [['down', down]]);
    for (;;) {
      t.emit('loop', 5, top < down ? `People ${S(top)} to ${S(down)} are still in the running.` : `Only person ${S(top)} is left in the running.`, pic(null), [['top', top], ['down', down]]);
      if (top >= down) break;
      const k = M[top]?.[down] === 1;
      t.emit('ask', 6, k ? `M[${S(top)}][${S(down)}] = 1: ${S(top)} knows ${S(down)}.` : `M[${S(top)}][${S(down)}] = 0: ${S(top)} does not know ${S(down)}.`, pic([top, down]), [['M[top][down]', M[top]?.[down]]]);
      if (k) {
        top += 1;
        t.emit('drop', 7, `Person ${S(top - 1)} knows someone, so is ruled out.`, pic(null), [['top', top]]);
      } else {
        down -= 1;
        t.emit('drop', 9, `Person ${S(down + 1)} is not known by ${S(top)}, so is ruled out.`, pic(null), [['down', down]]);
      }
    }
    const c = top;
    const vpic = (cur: readonly [number, number] | null) => elimGrid(M, (i) => (i === c ? `P${S(i)} cand` : `P${S(i)}`), () => false, cur, c);
    t.emit('candidate', 12, `Person ${S(c)} survived; now check them against everyone.`, vpic(null), [['c', c]]);
    for (let p = 0; p < n; p++) {
      t.emit('check', 13, `Check person ${S(c)} against person ${S(p)}.`, vpic(null), [['p', p]]);
      if (p === c) {
        t.emit('skip', 14, `Person ${S(p)} is the candidate; skip the self-pair.`, vpic(null), [['p', p]]);
        continue;
      }
      t.emit('skip', 14, `Person ${S(p)} is someone else, so test both rules.`, vpic(null), [['p', p]]);
      const bad = M[c]?.[p] === 1 || M[p]?.[c] === 0;
      t.emit('test', 15, bad ? (M[c]?.[p] === 1 ? `${S(c)} knows ${S(p)}: that breaks the rules.` : `${S(p)} does not know ${S(c)}: that breaks the rules.`) : `${S(p)} knows ${S(c)} and ${S(c)} does not know ${S(p)}.`, vpic([c, p]), [['M[c][p]', M[c]?.[p]], ['M[p][c]', M[p]?.[c]]]);
      if (bad) {
        t.emit('return', 16, `Person ${S(c)} fails, so the party has no celebrity: -1.`, vpic(null), [['answer', -1]]);
        return -1;
      }
    }
    t.emit('return', 19, `Person ${S(c)} passed every check: the celebrity.`, vpic(null), [['answer', c]]);
    return c;
  },
  oracle: celebOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'n people are at a party, numbered 0 to n − 1. M[i][j] is 1 when person i knows person j and 0 otherwise. A celebrity is someone every other person knows, who knows none of them. Return the celebrity\'s number, or -1 when the party has none.',
    inputFormat: 'A square matrix of 0s and 1s, one row per person, 1 to 6 people. The diagonal is 0: nobody is counted as knowing themselves.',
    outputFormat: 'One number: the celebrity\'s index (0-based), or -1 when there is no celebrity.',
    intuition: 'One question, "does a know b?", always rules somebody out: a yes means a knows someone (not a celebrity), a no means b is not known by a (not a celebrity). n − 1 questions leave one survivor, who then has to be checked.',
    bruteForce: 'Count, for every person, how many people they know and how many know them, by reading all n² cells. The celebrity knows 0 and is known by n − 1. O(n²) time, O(n) memory.',
    optimal: 'Keep two pointers at the ends of the line of people. Ask whether top knows down and drop whoever is ruled out, until one person is left; then verify that person against everybody. O(n) time, O(1) memory.',
    edgeCases: ['One person: nobody else exists, so they are trivially known by all others and know nobody: the answer is 0.', 'Nobody knows anybody: the survivor is not known by the others, so the answer is -1.', 'An almost-celebrity whom one person does not know: elimination still picks them, and only the verification catches it.'],
    mistakes: ['Returning the survivor of the elimination without verifying it, which is wrong whenever there is no celebrity.', 'Checking only one rule in the verification (knows nobody) and forgetting the other (known by everybody), or the reverse.', 'Forgetting to skip the diagonal when verifying, which makes every candidate fail the "known by" rule.'],
    hints: ['If person a knows person b, which of the two can no longer be the celebrity?', 'And if a does not know b, who is ruled out then?', 'How many questions does it take to rule out all but one person, and what must you still check about that one?'],
    interview: 'Interviewers usually give a knows(a, b) function and count calls. Explain why one call always eliminates someone, show the stack or two-pointer version in O(n), and do not forget the final verification pass. There can never be two celebrities, which is worth saying out loud.',
  },
  examples: [
    { name: 'A celebrity exists', raw: { M: '0 1 1 0\n0 0 1 1\n0 0 0 0\n1 0 1 0' }, why: 'Person 2 knows nobody and everybody knows them; both pointers move during the elimination.' },
    { name: 'Everyone knows someone', raw: { M: '0 1 0\n0 0 1\n1 0 0' }, why: 'Knowing forms a cycle, so the survivor fails the verification and the answer is -1.' },
    { name: 'Strangers', raw: { M: '0 0 0\n0 0 0\n0 0 0' }, why: 'Nobody knows anybody: the survivor knows nobody but is not known either.' },
    { name: 'Alone', raw: { M: '0' }, why: 'The smallest party: one person is the celebrity by default.' },
  ],
  generate: genCeleb,
};

// ───────────────────────────── Shared by the two caches ─────────────────────────────

export interface CacheOp {
  readonly name: 'put' | 'get';
  readonly key: number;
  readonly value: number;
}
export interface CacheIn {
  readonly cap: number;
  readonly ops: CacheOp[];
}
type CacheOut = Array<number | null>;

const MAX_CACHE_OPS = 12;

/** Parses "put 1 10, get 1" into operations; keys 0–9, values 0–99. */
function parseCacheOps(raw: string | undefined): Parsed<CacheOp[]> {
  const parts = (raw ?? '')
    .split(/[,\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one operation, e.g. "put 2 30, get 2".');
  if (parts.length > MAX_CACHE_OPS) return err('ops', `${S(parts.length)} operations is over the limit of ${S(MAX_CACHE_OPS)}.`);
  const out: CacheOp[] = [];
  for (const p of parts) {
    const w = p.split(/\s+/);
    const name = (w[0] ?? '').toLowerCase();
    if (name === 'put') {
      if (w.length !== 3) return err('ops', `"${p}": put needs a key and a value, e.g. "put 2 30".`);
      const k = intValue(w[1], 'ops', 0, 9);
      const v = intValue(w[2], 'ops', 0, 99);
      if (!k.ok || !v.ok) return err('ops', `"${p}": keys are whole numbers 0–9 and values 0–99.`);
      out.push({ name: 'put', key: k.input, value: v.input });
    } else if (name === 'get') {
      if (w.length !== 2) return err('ops', `"${p}": get needs exactly one key, e.g. "get 2".`);
      const k = intValue(w[1], 'ops', 0, 9);
      if (!k.ok) return err('ops', `"${p}": keys are whole numbers 0–9.`);
      out.push({ name: 'get', key: k.input, value: 0 });
    } else {
      return err('ops', `"${p}" is not an operation. Use "put key value" or "get key".`);
    }
  }
  return { ok: true, input: out };
}

const cacheInput = {
  fields: [
    { name: 'cap', label: 'Capacity', hint: 'How many keys the cache may hold: 1 to 4.' },
    { name: 'ops', label: 'Operations', hint: 'put key value, get key — commas or new lines between. Up to 12; keys 0–9, values 0–99.', multiline: true },
  ],
  limits: 'Capacity 1–4; 1–12 operations; keys 0–9, values 0–99. (The original allows capacity 1000 and 10^5 calls; this size keeps every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<CacheIn> {
    const cap = intValue(raw['cap'], 'cap', 1, 4);
    if (!cap.ok) return cap;
    const ops = parseCacheOps(raw['ops']);
    return ops.ok ? { ok: true, input: { cap: cap.input, ops: ops.input } } : ops;
  },
};

function genCache(rand: () => number): Record<string, string> {
  const cap = randInt(rand, 1, 4);
  const n = randInt(rand, 1, MAX_CACHE_OPS);
  const keys = rand() < 0.7 ? 5 : 9;
  const parts: string[] = [];
  for (let k = 0; k < n; k++) {
    const key = randInt(rand, 0, keys);
    parts.push(rand() < 0.55 ? `put ${S(key)} ${S(randInt(rand, 0, 99))}` : `get ${S(key)}`);
  }
  return { cap: S(cap), ops: parts.join(', ') };
}

const opLabel = (o: CacheOp): string => (o.name === 'put' ? `put ${S(o.key)} ${S(o.value)}` : `get ${S(o.key)}`);
const fmtCache = (o: CacheOut): string => o.map((v) => (v === null ? 'null' : S(v))).join(', ');

/**
 * The cache as a picture: `order` is the keys in the order the structure keeps them, `newestFirst`
 * says which end is the most recent. The table is key → what is stored for it.
 */
function cacheViz(order: ReadonlyArray<number>, table: ReadonlyArray<readonly [number, string]>, hot: number | null, found: boolean | null, newestFirst: boolean): Viz {
  const last = order.length - 1;
  const marks: Record<string, number> = order.length === 0 ? {} : newestFirst ? { newest: 0, oldest: last } : { oldest: 0, newest: last };
  return {
    kind: 'hash',
    values: [...order],
    marks,
    highlight: hot === null ? [] : order.flatMap((k, i) => (k === hot ? [i] : [])),
    table: table.map(([k, v]) => ({ key: S(k), value: v })),
    hot: hot === null ? null : S(hot),
    found,
  };
}

const cacheFn = (how: string): LineNote =>
  N(
    1,
    `Declares solve, which replays the operations on ${how} and returns one answer per operation.`,
    'The playground and the tests call solve with the capacity and the parsed operations.',
    'Each operation is { name, key, value }; value is 0 for a get, which ignores it.',
    'The original asks for a class with get and put methods; replaying calls inside one function shows the same behaviour.',
    'Testing any stateful design by replaying a recorded list of calls.',
  );
const loopNote = (line: number): LineNote =>
  N(line, 'Takes the operations one at a time, in the order they were made.', 'A cache\'s answers depend on everything that happened before, so order matters.', 'for...of walks the array; destructuring names the three fields.', 'An index loop works the same; for...of is shorter to read.', 'Replaying a log of requests against a data structure.');
const nullNote = (line: number): LineNote =>
  N(line, 'Records null as the answer to this put.', 'put returns nothing, and the output keeps one slot per operation.', 'out.push(null) keeps the answers lined up with the operations.', 'Leaving puts out of the output would make the answers harder to match up.', 'Logging the result of every call, even void ones.');
const outInitNote = (line: number): LineNote =>
  N(line, 'Starts the list of answers, one per operation, empty.', 'Every get and put adds exactly one entry to it.', 'An array literal that grows as operations are replayed.', 'Printing each answer at once would also work but cannot be compared afterwards.', 'Collecting results of a sequence of calls.');
const missNote = (line: number): LineNote =>
  N(line, 'Records -1 because the key is not in the cache.', 'A get on a missing key answers -1 and changes nothing.', 'out.push(-1); -1 cannot be a stored value because values are 0 or more.', 'Returning null or throwing are other conventions; -1 is this problem\'s.', 'Cache misses: the caller must fetch the data the slow way.');
const contNote = (line: number): LineNote =>
  N(line, 'Skips the rest of this operation and moves on to the next one.', 'A missed get must not touch the recency order or the counts.', 'continue jumps back to the top of the for loop.', 'An else around the hit branch does the same with one more level of nesting.', 'Early exits that keep the main path flat.');

// ───────────────────────────── 308 · LRU cache ─────────────────────────────

/** Reference LRU: every key remembers the time it was last used; evict the smallest time. */
function lruOracle({ cap, ops }: CacheIn): CacheOut {
  const store = new Map<number, { v: number; at: number }>();
  return ops.map((o, now): number | null => {
    const hit = store.get(o.key);
    if (o.name === 'get') {
      if (hit === undefined) return -1;
      hit.at = now;
      return hit.v;
    }
    if (hit === undefined && store.size >= cap) {
      let victim = -1;
      let best = Infinity;
      for (const [k, e] of store) {
        if (e.at < best) {
          best = e.at;
          victim = k;
        }
      }
      store.delete(victim);
    }
    store.set(o.key, { v: o.value, at: now });
    return null;
  });
}

const lruBrute: Approach<CacheIn, CacheOut> = {
  key: 'brute',
  name: 'One list in recency order',
  idea: 'Keep the entries in a plain array, oldest first. Every operation searches the array for its key and moves it to the end, and eviction removes the front. Each search and each removal costs up to the capacity.',
  listing: `function solve({ cap, ops }) {
  const items = [];
  const out = [];
  for (const { name, key, value } of ops) {
    const at = items.findIndex((e) => e.key === key);
    if (name === 'get') {
      if (at < 0) {
        out.push(-1);
        continue;
      }
      const [e] = items.splice(at, 1);
      items.push(e);
      out.push(e.value);
    } else {
      if (at >= 0) items.splice(at, 1);
      else if (items.length === cap) items.shift();
      items.push({ key, value });
      out.push(null);
    }
  }
  return out;
}`,
  syntaxLines: [10, 14, 19, 20, 22],
  notes: [
    cacheFn('an array kept in recency order'),
    N(2, 'Creates items, the cache: entries { key, value }, least recently used first.', 'The position in the array is the recency: the front is the next to be evicted.', 'Each use moves an entry to the end, so the order is always oldest to newest.', 'A map plus a linked list removes the searching and shifting (the optimal approach).', 'Simple most-recently-used lists, like a short "recent files" menu.'),
    outInitNote(3),
    loopNote(4),
    N(5, 'Searches the array for the entry holding this key.', 'Both get and put need to know whether the key is already cached, and where.', 'findIndex returns the position, or -1 when no entry matches.', 'A hash map answers the same question in O(1) instead of O(capacity).', 'Linear search in a small unsorted list.'),
    N(6, 'Branches on the kind of operation: get here, put in the else.', 'A get reads and refreshes; a put writes and may evict.', 'The name field is either "get" or "put".', 'Two separate functions get and put is the class form of the same split.', 'Dispatching on a command name.'),
    N(7, 'Checks whether the key was not found.', 'A missing key has nothing to return and nothing to refresh.', 'at < 0 means findIndex found no match.', 'Testing at === -1 is the same check written exactly.', 'Handling a cache miss first.'),
    missNote(8),
    contNote(9),
    N(11, 'Takes the entry out of its current position.', 'It was just used, so it must leave its old place in the order.', 'splice(at, 1) removes one entry and shifts the later ones left: O(capacity).', 'A doubly linked list unlinks a node in O(1) without shifting.', 'Moving an item to the front or back of a list.'),
    N(12, 'Puts the entry back at the end of the array.', 'The end holds the most recently used key.', 'push appends in O(1).', 'Inserting at the front instead would just reverse which end is which.', 'Marking an item as most recently used.'),
    N(13, 'Records the stored value as this get\'s answer.', 'A get on a cached key returns its value.', 'e is the entry that was just moved; e.value is its value.', 'Nothing simpler: the value travels with the entry.', 'A cache hit returning the saved data.'),
    N(15, 'For a put on a key already cached, removes the old entry first.', 'The key is about to be added again at the newest end with its new value.', 'splice(at, 1) removes it; the cache size drops by one for a moment.', 'Updating the value in place and then moving the entry is the same work.', 'Replacing an item while refreshing its recency.'),
    N(16, 'For a new key when the cache is full, drops the least recently used entry.', 'Adding one more would go over capacity, and the front entry is the oldest.', 'shift() removes the first entry and moves every other one left: O(capacity).', 'A linked list removes its tail node in O(1).', 'Evicting the oldest item from a bounded cache.'),
    N(17, 'Adds the key with its value at the newest end.', 'A put counts as a use, so the key becomes the most recent.', 'push appends a fresh { key, value } object.', 'Nothing simpler: every put ends with the key at the end.', 'Inserting a just-used item into a recency list.'),
    nullNote(18),
    N(21, 'Returns the answers, one per operation.', 'Every operation has pushed exactly one entry, so they line up.', 'A plain return of the array.', 'Nothing else is needed once every operation has run.', 'Returning a log of results after a replay.'),
  ],
  complexity: { time: 'O(capacity) per operation', space: 'O(capacity)', reason: 'findIndex, splice and shift each walk or shift up to capacity entries; the array never holds more than capacity entries.' },
  run({ cap, ops }, t) {
    const items: Array<{ key: number; value: number }> = [];
    const out: CacheOut = [];
    const pic = (hot: number | null = null, found: boolean | null = null) =>
      cacheViz(
        items.map((e) => e.key),
        items.map((e) => [e.key, S(e.value)] as const),
        hot,
        found,
        false,
      );
    t.emit('init', 2, `items is the empty cache; it may hold ${S(cap)} key(s).`, pic(), [['items', []]]);
    t.emit('init', 3, 'out will collect one answer per operation.', pic(), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 4, `Operation ${S(i + 1)} of ${S(ops.length)}: ${opLabel(o)}.`, pic(), [['name', o.name], ['key', o.key]]);
      const at = items.findIndex((e) => e.key === o.key);
      t.emit('search', 5, at < 0 ? `Key ${S(o.key)} is not in the list (at = -1).` : `Key ${S(o.key)} is at position ${S(at)} of the list.`, pic(o.key, at >= 0), [['at', at]]);
      t.emit('branch', 6, o.name === 'get' ? `It is a get of key ${S(o.key)}.` : `Not a get: it is a put of ${S(o.key)} = ${S(o.value)}.`, pic(o.key, at >= 0), [['name', o.name]]);
      if (o.name === 'get') {
        t.emit('check', 7, at < 0 ? `Key ${S(o.key)} is missing: a cache miss.` : `Key ${S(o.key)} is cached: a cache hit.`, pic(o.key, at >= 0), [['at', at]]);
        if (at < 0) {
          out.push(-1);
          t.emit('answer', 8, `get ${S(o.key)} answers -1.`, pic(o.key, false), [['out', fmtCache(out)]]);
          t.emit('next', 9, 'Nothing changes; go on to the next operation.', pic(), [['out', fmtCache(out)]]);
          return;
        }
        const [e] = items.splice(at, 1) as [{ key: number; value: number }];
        t.emit('remove', 11, `Take key ${S(o.key)} out of position ${S(at)}; later entries shift left.`, pic(), [['items', items.map((x) => x.key)]]);
        items.push(e);
        t.emit('append', 12, `Put key ${S(o.key)} back at the end: now the most recent.`, pic(o.key, true), [['items', items.map((x) => x.key)]]);
        out.push(e.value);
        t.emit('answer', 13, `get ${S(o.key)} answers ${S(e.value)}.`, pic(o.key, true), [['out', fmtCache(out)]]);
        return;
      }
      if (at >= 0) items.splice(at, 1);
      t.emit('check', 15, at >= 0 ? `Key ${S(o.key)} already exists: remove its old entry.` : `Key ${S(o.key)} is new; there is no old entry to remove.`, pic(), [['items', items.map((x) => x.key)]]);
      if (at < 0) {
        const full = items.length === cap;
        const victim = items[0]?.key;
        if (full) items.shift();
        t.emit('evict', 16, full ? `The cache is full: drop key ${S(victim)}, the least recently used.` : `There is room (${S(items.length)} of ${S(cap)}); nothing is dropped.`, pic(), [['items', items.map((x) => x.key)]]);
      }
      items.push({ key: o.key, value: o.value });
      t.emit('append', 17, `Add key ${S(o.key)} with value ${S(o.value)} at the newest end.`, pic(o.key, true), [['items', items.map((x) => x.key)]]);
      out.push(null);
      t.emit('answer', 18, 'put returns nothing, so out records null.', pic(o.key, true), [['out', fmtCache(out)]]);
    });
    t.emit('return', 21, `The answers are ${fmtCache(out)}.`, pic(), [['answer', fmtCache(out)]]);
    return out;
  },
};

interface DNode {
  key: number;
  value: number;
  prev: DNode | null;
  next: DNode | null;
}

const lruEdge = ['A get on a missing key answers -1 and changes nothing, not even the recency order.', 'A put on a key that is already cached updates its value and makes it the most recent, without evicting anything.', 'Key 0 and value 0 are both legal, so "missing" must be tested as "not in the map", never as a falsy value.', 'Capacity 1: every put of a new key evicts the only key there is.'];

export const lruCache: AlgorithmDef<CacheIn, CacheOut> = {
  id: 'lru-cache',
  title: 'LRU cache',
  source: credit(51, 'LRU Cache', 308, 'lru-cache'),
  family: 'stack-queue',
  catalogueIds: ['t0051'],
  ...cacheInput,
  optimalName: 'Hash map plus a doubly linked list',
  approaches: [lruBrute],
  listing: `function solve({ cap, ops }) {
  const map = new Map();
  const head = { key: -1, value: 0, prev: null, next: null };
  const tail = { key: -1, value: 0, prev: head, next: null };
  head.next = tail;
  const unlink = (node) => {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  };
  const addFront = (node) => {
    node.next = head.next;
    node.prev = head;
    head.next.prev = node;
    head.next = node;
  };
  const out = [];
  for (const { name, key, value } of ops) {
    const node = map.get(key);
    if (name === 'get') {
      if (node === undefined) {
        out.push(-1);
        continue;
      }
      unlink(node);
      addFront(node);
      out.push(node.value);
    } else {
      if (node !== undefined) {
        node.value = value;
        unlink(node);
        addFront(node);
      } else {
        if (map.size === cap) {
          const lru = tail.prev;
          unlink(lru);
          map.delete(lru.key);
        }
        const fresh = { key, value, prev: null, next: null };
        addFront(fresh);
        map.set(key, fresh);
      }
      out.push(null);
    }
  }
  return out;
}`,
  syntaxLines: [9, 15, 23, 27, 32, 37, 41, 43, 44, 46],
  notes: [
    cacheFn('a hash map joined to a doubly linked list'),
    N(2, 'Creates map, which finds the list node for any key in O(1).', 'Without it, finding a key would mean walking the list.', 'new Map() with keys as numbers and list nodes as values.', 'A plain object would also work for small integer keys; Map is clearer.', 'Every cache: an index from key to where the data lives.'),
    N(3, 'Creates head, a dummy node before the most recent entry.', 'With a fixed node at each end, inserting and removing never meet a null neighbour.', 'Its key -1 is never a real key; it is never stored in the map.', 'Without dummies every unlink needs special cases for the first and last node.', 'Sentinel nodes in linked-list code.'),
    N(4, 'Creates tail, a dummy node after the least recent entry.', 'tail.prev is always the next key to evict.', 'Its prev already points back at head, so the empty list is head ⇄ tail.', 'Keeping a separate "last" pointer works but needs updating on every change.', 'Sentinel nodes at the end of a queue.'),
    N(5, 'Links head forward to tail, finishing the empty list.', 'The list must be closed in both directions before anything is added.', 'One pointer assignment: head.next = tail.', 'Creating tail first and filling head.next in the literal is equivalent.', 'Initialising a circular or sentinel-bounded list.'),
    N(6, 'Defines unlink, which removes a node from wherever it sits in the list.', 'Both a refresh and an eviction start by taking a node out.', 'An arrow function that rewires the node\'s two neighbours to skip it.', 'Inlining the two lines at each call site repeats them four times.', 'Removing from the middle of a doubly linked list in O(1).'),
    N(7, 'Points the previous node forward past this node.', 'Walking forward must no longer reach the removed node.', 'node.prev.next = node.next; head guarantees node.prev is never null.', 'A singly linked list cannot do this without first finding the previous node.', 'Unlinking: the first of two pointer fixes.'),
    N(8, 'Points the next node back past this node.', 'Walking backward from tail must no longer reach it either.', 'node.next.prev = node.prev; tail guarantees node.next is never null.', 'Nothing simpler: both directions must be repaired.', 'Unlinking: the second of two pointer fixes.'),
    N(10, 'Defines addFront, which puts a node right after head (the most recent spot).', 'Every use of a key moves it to the most recent end.', 'An arrow function that splices the node between head and the old first node.', 'Adding at the back instead just swaps which end means "recent".', 'Pushing onto the front of a deque.'),
    N(11, 'Points the node forward to the current first node.', 'The node is going in front of it.', 'node.next = head.next, read before head.next changes.', 'Doing the head.next assignment first would lose the old first node.', 'Insertion order matters when rewiring pointers.'),
    N(12, 'Points the node back to head.', 'Nothing comes before the most recent node except the dummy.', 'node.prev = head.', 'Nothing simpler: the node\'s two pointers are now set.', 'Linking a new first node.'),
    N(13, 'Points the old first node back to the new node.', 'The backward links must agree with the forward ones.', 'head.next.prev = node, while head.next is still the old first node.', 'Using a saved temporary for the old first node reads the same.', 'Keeping both directions of a doubly linked list in sync.'),
    N(14, 'Points head forward to the new node.', 'The new node is now first: the most recently used.', 'head.next = node, done last so the old first node was still reachable.', 'Nothing simpler: this completes the insert in O(1).', 'Linking a node in at the head of a list.'),
    outInitNote(16),
    loopNote(17),
    N(18, 'Looks the key up in the map, getting its list node or undefined.', 'Both get and put need to know whether the key is cached, and where.', 'map.get is O(1) on average; undefined means not cached.', 'Searching the list costs O(capacity) (the brute approach).', 'An index lookup before touching the data.'),
    N(19, 'Branches on the kind of operation: get here, put in the else.', 'A get reads and refreshes; a put writes and may evict.', 'The name field is either "get" or "put".', 'Two separate methods get and put is the class form of the same split.', 'Dispatching on a command name.'),
    N(20, 'Checks whether the key is missing from the cache.', 'A missing key has no node to read or move.', 'node === undefined, not !node, so the test means "absent" exactly.', 'map.has(key) is the same question without fetching the node.', 'Handling a cache miss first.'),
    missNote(21),
    contNote(22),
    N(24, 'Unlinks the node from its current place in the list.', 'It was just used, so it must move to the most recent end.', 'Calls unlink, which rewires two pointers in O(1).', 'Splicing it out of an array would shift the later entries.', 'Refreshing an item\'s recency.'),
    N(25, 'Adds the node back at the front, the most recent spot.', 'The key was just read, so it is now the most recently used.', 'Calls addFront, which rewires four pointers in O(1).', 'Nothing simpler: unlink plus addFront is "move to front".', 'Move-to-front in any recency list.'),
    N(26, 'Records the node\'s value as this get\'s answer.', 'A cache hit returns the stored value.', 'node.value is read after the move; moving does not change it.', 'Nothing simpler: the value lives in the node.', 'A cache hit returning the saved data.'),
    N(28, 'For a put, checks whether the key is already cached.', 'An existing key is updated and refreshed; a new key needs a new node.', 'node !== undefined means the map had it.', 'Deleting the old node and always inserting a fresh one also works, with more allocation.', 'Upsert: update if present, insert if not.'),
    N(29, 'Overwrites the stored value with the new one.', 'A put on an existing key replaces its value.', 'One field assignment on the node the map already points to.', 'Nothing simpler: the map entry still points to this same node.', 'Updating a cached item in place.'),
    N(30, 'Unlinks the node from its current place.', 'A put is a use too, so the key must move to the most recent end.', 'Calls unlink, O(1).', 'Leaving it in place would let a freshly written key be evicted too early.', 'Refreshing an item\'s recency on write.'),
    N(31, 'Adds the node back at the front.', 'The key was just written, so it is the most recently used.', 'Calls addFront, O(1).', 'Nothing simpler: unlink plus addFront is "move to front".', 'Move-to-front in any recency list.'),
    N(33, 'For a new key, checks whether the cache is already full.', 'Adding one more would exceed the capacity.', 'map.size is the number of cached keys, kept by the Map itself.', 'Keeping a separate counter works but must be updated by hand.', 'Bounded caches that must evict before inserting.'),
    N(34, 'Finds the least recently used node: the one just before tail.', 'Nodes are kept newest at the front, so the oldest is at the back.', 'tail.prev, read in O(1) thanks to the backward link.', 'A singly linked list would need a walk to reach its last node.', 'Picking the eviction victim in an LRU cache.'),
    N(35, 'Unlinks the least recently used node from the list.', 'It is being evicted, so it must leave the list.', 'Calls unlink, O(1).', 'Nothing simpler: the dummy tail means no special case for the last node.', 'Evicting from the back of a queue.'),
    N(36, 'Deletes the evicted key from the map.', 'Otherwise a later get would find a node that is no longer cached.', 'This is why each node stores its key: the map entry is found from the node.', 'Storing only values in nodes would make this deletion impossible in O(1).', 'Keeping an index in sync with the data it points to.'),
    N(38, 'Creates a new node holding the key and its value.', 'A new key needs its own place in the list.', 'An object literal with both pointers null until it is linked.', 'Reusing the evicted node saves an allocation; a fresh one is clearer.', 'Allocating a list node.'),
    N(39, 'Adds the new node at the front, the most recent spot.', 'A key that was just written is the most recently used.', 'Calls addFront, O(1).', 'Nothing simpler: new keys always enter at the recent end.', 'Inserting into a recency list.'),
    N(40, 'Records the new node in the map under its key.', 'Later gets and puts must find it in O(1).', 'map.set(key, fresh).', 'Nothing simpler: the map and the list must always hold the same keys.', 'Indexing a new item as it is stored.'),
    nullNote(42),
    N(45, 'Returns the answers, one per operation.', 'Every operation has pushed exactly one entry, so they line up.', 'A plain return of the array.', 'Nothing else is needed once every operation has run.', 'Returning a log of results after a replay.'),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(capacity)', reason: 'Each operation does one map lookup and a fixed number of pointer changes; the map and the list hold at most capacity entries.' },
  run({ cap, ops }, t) {
    const map = new Map<number, DNode>();
    const head: DNode = { key: -1, value: 0, prev: null, next: null };
    const tail: DNode = { key: -1, value: 0, prev: head, next: null };
    const out: CacheOut = [];
    const order = (): number[] => {
      const ks: number[] = [];
      for (let p = head.next; p !== null && p !== tail; p = p.next) ks.push(p.key);
      return ks;
    };
    const pic = (hot: number | null = null, found: boolean | null = null) =>
      cacheViz(
        order(),
        [...map.entries()].map(([k, n]) => [k, `node(value ${S(n.value)})`] as const),
        hot,
        found,
        true,
      );
    t.emit('init', 2, 'map starts empty: no key has a node yet.', pic(), [['map', '{}']]);
    t.emit('init', 3, 'head is the dummy before the most recent node.', pic(), [['head', 'dummy']]);
    t.emit('init', 4, 'tail is the dummy after the least recent node.', pic(), [['tail', 'dummy']]);
    head.next = tail;
    t.emit('init', 5, 'head ⇄ tail: the list is empty but closed at both ends.', pic(), [['list', '[]']]);
    t.emit('define', 6, 'unlink(node) will remove a node in O(1).', pic(), []);
    t.emit('define', 10, 'addFront(node) will insert a node right after head.', pic(), []);
    const unlink = (node: DNode, hot: number) => {
      (node.prev as DNode).next = node.next;
      t.emit('link', 7, `Node ${S(node.key)}'s previous node now points forward past it.`, pic(hot), [['list', order()]]);
      (node.next as DNode).prev = node.prev;
      t.emit('link', 8, `Node ${S(node.key)}'s next node now points back past it: unlinked.`, pic(hot), [['list', order()]]);
    };
    const addFront = (node: DNode, hot: number) => {
      node.next = head.next;
      t.emit('link', 11, `Node ${S(node.key)} points forward to the current first node.`, pic(hot), [['list', order()]]);
      node.prev = head;
      t.emit('link', 12, `Node ${S(node.key)} points back to head.`, pic(hot), [['list', order()]]);
      (head.next as DNode).prev = node;
      t.emit('link', 13, `The old first node now points back to node ${S(node.key)}.`, pic(hot), [['list', order()]]);
      head.next = node;
      t.emit('link', 14, `head points to node ${S(node.key)}: it is the most recent.`, pic(hot, true), [['list', order()]]);
    };
    t.emit('init', 16, 'out will collect one answer per operation.', pic(), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 17, `Operation ${S(i + 1)} of ${S(ops.length)}: ${opLabel(o)}.`, pic(), [['name', o.name], ['key', o.key]]);
      const node = map.get(o.key);
      t.emit('lookup', 18, node === undefined ? `map has no node for key ${S(o.key)}.` : `map finds the node for key ${S(o.key)} (value ${S(node.value)}).`, pic(o.key, node !== undefined), [['node', node === undefined ? 'undefined' : `node ${S(o.key)}`]]);
      t.emit('branch', 19, o.name === 'get' ? `It is a get of key ${S(o.key)}.` : `Not a get: it is a put of ${S(o.key)} = ${S(o.value)}.`, pic(o.key, node !== undefined), [['name', o.name]]);
      if (o.name === 'get') {
        t.emit('check', 20, node === undefined ? `Key ${S(o.key)} is missing: a cache miss.` : `Key ${S(o.key)} is cached: a cache hit.`, pic(o.key, node !== undefined), []);
        if (node === undefined) {
          out.push(-1);
          t.emit('answer', 21, `get ${S(o.key)} answers -1.`, pic(o.key, false), [['out', fmtCache(out)]]);
          t.emit('next', 22, 'Nothing changes; go on to the next operation.', pic(), [['out', fmtCache(out)]]);
          return;
        }
        t.emit('call', 24, `Unlink node ${S(o.key)} from its place in the list.`, pic(o.key, true), []);
        unlink(node, o.key);
        t.emit('call', 25, `Move node ${S(o.key)} to the front: it was just used.`, pic(o.key, true), []);
        addFront(node, o.key);
        out.push(node.value);
        t.emit('answer', 26, `get ${S(o.key)} answers ${S(node.value)}.`, pic(o.key, true), [['out', fmtCache(out)]]);
        return;
      }
      t.emit('check', 28, node !== undefined ? `Key ${S(o.key)} is already cached: update it.` : `Key ${S(o.key)} is new: it needs a node.`, pic(o.key, node !== undefined), []);
      if (node !== undefined) {
        node.value = o.value;
        t.emit('write', 29, `Node ${S(o.key)} now holds value ${S(o.value)}.`, pic(o.key, true), [['node.value', o.value]]);
        t.emit('call', 30, `Unlink node ${S(o.key)}: a put is a use too.`, pic(o.key, true), []);
        unlink(node, o.key);
        t.emit('call', 31, `Move node ${S(o.key)} to the front.`, pic(o.key, true), []);
        addFront(node, o.key);
      } else {
        const full = map.size === cap;
        t.emit('check', 33, full ? `The cache holds ${S(cap)} of ${S(cap)} keys: evict first.` : `The cache holds ${S(map.size)} of ${S(cap)} keys: there is room.`, pic(o.key, false), [['map.size', map.size]]);
        if (full) {
          const lru = tail.prev as DNode;
          t.emit('victim', 34, `tail.prev is node ${S(lru.key)}, the least recently used.`, pic(lru.key), [['lru', `node ${S(lru.key)}`]]);
          t.emit('call', 35, `Unlink node ${S(lru.key)} from the list.`, pic(lru.key), []);
          unlink(lru, lru.key);
          map.delete(lru.key);
          t.emit('evict', 36, `Delete key ${S(lru.key)} from the map: it is evicted.`, pic(), [['map.size', map.size]]);
        }
        const fresh: DNode = { key: o.key, value: o.value, prev: null, next: null };
        t.emit('new', 38, `Make a new node for key ${S(o.key)} with value ${S(o.value)}.`, pic(), [['fresh', `node ${S(o.key)}`]]);
        t.emit('call', 39, `Insert node ${S(o.key)} at the front.`, pic(), []);
        addFront(fresh, o.key);
        map.set(o.key, fresh);
        t.emit('index', 40, `map now finds node ${S(o.key)} by its key.`, pic(o.key, true), [['map.size', map.size]]);
      }
      out.push(null);
      t.emit('answer', 42, 'put returns nothing, so out records null.', pic(o.key, true), [['out', fmtCache(out)]]);
    });
    t.emit('return', 45, `The answers are ${fmtCache(out)}.`, pic(), [['answer', fmtCache(out)]]);
    return out;
  },
  oracle: lruOracle,
  format: fmtCache,
  teaching: {
    statement: 'Build a cache that holds at most cap keys. get(key) returns the key\'s value, or -1 if it is not cached. put(key, value) stores or updates the value. Both count as a use of the key. When a put would add a new key to a full cache, first remove the key that was used least recently. Replay a list of operations and report each one\'s answer.',
    inputFormat: 'A capacity from 1 to 4, and 1 to 12 operations written "put key value" or "get key", separated by commas or new lines. Keys are 0–9, values 0–99.',
    outputFormat: 'One answer per operation, in order: null for a put, and the value (or -1) for a get.',
    intuition: 'Two needs pull in different directions: finding a key fast wants a hash map, and knowing which key is oldest wants an ordered list. Keep both, and let each map entry point straight at its list node so that moving a node costs a few pointer changes.',
    bruteForce: 'Keep one array ordered oldest to newest. Every operation searches it for the key and moves the entry to the end; eviction removes the front. O(capacity) per operation.',
    optimal: 'A hash map from key to node, and a doubly linked list of nodes from most to least recent, with dummy head and tail nodes. get and put look the node up, unlink it and re-insert it at the front; eviction removes tail.prev and deletes its key from the map. O(1) per operation.',
    edgeCases: lruEdge,
    mistakes: ['Forgetting that put on an existing key also makes it the most recent, so the wrong key is evicted later.', 'Evicting before checking whether the key already exists, which throws out a key for no reason.', 'Removing the node from the list but not deleting its key from the map (or the reverse), so the two disagree.', 'Using a singly linked list: removing a node then needs its predecessor, which costs a walk.'],
    hints: ['Which single structure finds a key in O(1)? Which keeps an order you can update in O(1)?', 'If the map stores a pointer to a list node, what does it cost to move that node to the front?', 'Why does each list node need to store its own key?'],
    interview: 'A classic design question. State the two operations\' O(1) target, explain why you need both a map and a doubly linked list, use dummy head and tail nodes to avoid edge cases, and walk through an eviction. In JavaScript, mention that a Map\'s insertion order can play the list\'s role (delete and re-set to refresh), but be ready to write the list by hand.',
  },
  examples: [
    { name: 'Eviction', raw: { cap: '2', ops: 'put 4 40, put 7 70, get 4, put 5 50, get 7, get 5, get 4' }, why: 'Reading 4 makes 7 the least recent, so adding 5 evicts 7, not 4.' },
    { name: 'Updating a key', raw: { cap: '2', ops: 'put 3 5, put 8 6, put 3 9, put 1 2, get 8, get 3' }, why: 'The second put of 3 updates it and refreshes it, so 8 is the one evicted.' },
    { name: 'Key 0, capacity 1', raw: { cap: '1', ops: 'get 0, put 0 0, get 0, put 6 1, get 0, get 6' }, why: 'Key 0 with value 0 is a real entry, and with room for one key every new put evicts.' },
  ],
  generate: genCache,
};

// ───────────────────────────── 309 · LFU cache ─────────────────────────────

/** Reference LFU: sort the cached keys by (uses, last use) and drop the first. */
function lfuOracle({ cap, ops }: CacheIn): CacheOut {
  const store = new Map<number, { v: number; uses: number; at: number }>();
  return ops.map((o, now): number | null => {
    const hit = store.get(o.key);
    if (o.name === 'get') {
      if (hit === undefined) return -1;
      hit.uses += 1;
      hit.at = now;
      return hit.v;
    }
    if (hit !== undefined) {
      hit.v = o.value;
      hit.uses += 1;
      hit.at = now;
      return null;
    }
    if (store.size >= cap) {
      const ranked = [...store.entries()].sort((x, y) => x[1].uses - y[1].uses || x[1].at - y[1].at);
      store.delete(ranked[0]?.[0] ?? -1);
    }
    store.set(o.key, { v: o.value, uses: 1, at: now });
    return null;
  });
}

/** The LFU cache as a picture: keys in eviction order (first = next to go), and a table. */
function lfuViz(order: ReadonlyArray<number>, table: ReadonlyArray<readonly [string, string]>, hot: number | null, found: boolean | null, marks: Record<string, number> = {}): Viz {
  return {
    kind: 'hash',
    values: [...order],
    marks,
    highlight: hot === null ? [] : order.flatMap((k, i) => (k === hot ? [i] : [])),
    table: table.map(([k, v]) => ({ key: k, value: v })),
    hot: hot === null ? null : S(hot),
    found,
  };
}

interface LfuEntry {
  key: number;
  value: number;
  cnt: number;
  last: number;
}

const lfuBrute: Approach<CacheIn, CacheOut> = {
  key: 'brute',
  name: 'Scan every entry to evict',
  idea: 'Keep each entry with its use count and the time of its last use in a plain array. A lookup searches the array, and an eviction scans all entries for the lowest count, breaking ties by the oldest last use. Each search and scan costs up to the capacity.',
  listing: `function solve({ cap, ops }) {
  const items = [];
  const out = [];
  let time = 0;
  for (const { name, key, value } of ops) {
    time += 1;
    const e = items.find((x) => x.key === key);
    if (name === 'get') {
      if (e === undefined) {
        out.push(-1);
        continue;
      }
      e.cnt += 1;
      e.last = time;
      out.push(e.value);
    } else {
      if (e !== undefined) {
        e.value = value;
        e.cnt += 1;
        e.last = time;
      } else {
        if (items.length === cap) {
          let v = 0;
          for (let i = 1; i < items.length; i++) {
            if (items[i].cnt < items[v].cnt || (items[i].cnt === items[v].cnt && items[i].last < items[v].last)) {
              v = i;
            }
          }
          items.splice(v, 1);
        }
        items.push({ key, value, cnt: 1, last: time });
      }
      out.push(null);
    }
  }
  return out;
}`,
  syntaxLines: [12, 16, 21, 27, 28, 30, 32, 34, 35, 37],
  notes: [
    cacheFn('an array of entries that remember their use counts'),
    N(2, 'Creates items, the cache: entries { key, value, cnt, last }.', 'cnt counts the uses and last says when the latest one was, which is all eviction needs.', 'The array is in no particular order; the eviction scan finds the victim.', 'Grouping keys by count removes the scan (the optimal approach).', 'Small caches where a linear scan is cheap enough.'),
    outInitNote(3),
    N(4, 'Starts a clock, time, at 0.', 'Ties between equal counts go to the key used longest ago, so uses need a time order.', 'time is just an operation counter; no real clock is involved.', 'Keeping entries in recency order instead would avoid the counter but need moves.', 'Logical timestamps for ordering events.'),
    loopNote(5),
    N(6, 'Advances the clock by one for this operation.', 'Every operation happens at a later time than the one before.', 'time += 1, so the first operation happens at time 1.', 'Using the loop index as the time is equivalent.', 'Stamping each event with a counter.'),
    N(7, 'Searches the array for the entry holding this key.', 'Both get and put need to know whether the key is cached.', 'find returns the entry object, or undefined when no entry matches.', 'A hash map answers the same question in O(1).', 'Linear search in a small unsorted list.'),
    N(8, 'Branches on the kind of operation: get here, put in the else.', 'A get reads and counts a use; a put writes and may evict.', 'The name field is either "get" or "put".', 'Two separate methods get and put is the class form of the same split.', 'Dispatching on a command name.'),
    N(9, 'Checks whether the key is missing from the cache.', 'A missing key has nothing to return and no count to raise.', 'e === undefined, not !e, so the test means "absent" exactly.', 'Testing with findIndex and -1 is the same question.', 'Handling a cache miss first.'),
    missNote(10),
    contNote(11),
    N(13, 'Adds one to the entry\'s use count.', 'A get is a use, and counts decide who is evicted.', 'e.cnt += 1 changes the entry inside the array directly.', 'Nothing simpler: the count lives on the entry.', 'Usage counters, as in least-frequently-used caches.'),
    N(14, 'Stamps the entry with the current time.', 'If two keys tie on count, the one used longest ago goes first.', 'e.last = time records this as its latest use.', 'Nothing simpler: one number per entry is enough.', 'Recency stamps for tie-breaking.'),
    N(15, 'Records the stored value as this get\'s answer.', 'A cache hit returns its value.', 'out.push(e.value).', 'Nothing simpler: the value travels with the entry.', 'A cache hit returning the saved data.'),
    N(17, 'For a put, checks whether the key is already cached.', 'An existing key is updated; a new key needs a new entry.', 'e !== undefined means find located it.', 'Nothing simpler: upsert means update if present, insert if not.', 'Upsert in a key–value store.'),
    N(18, 'Overwrites the stored value with the new one.', 'A put on an existing key replaces its value.', 'One field assignment on the entry inside the array.', 'Nothing simpler: the entry stays where it is in the array.', 'Updating a cached item in place.'),
    N(19, 'Adds one to the entry\'s use count.', 'A put on an existing key counts as a use too.', 'e.cnt += 1 on the entry found by the search.', 'Not counting writes is another policy, but not this problem\'s.', 'Usage counters that include writes.'),
    N(20, 'Stamps the entry with the current time.', 'This put is now the key\'s latest use.', 'e.last = time overwrites the older stamp.', 'Nothing simpler: one number per entry is enough.', 'Recency stamps for tie-breaking.'),
    N(22, 'For a new key, checks whether the cache is full.', 'Adding one more would exceed the capacity, so a key must go first.', 'items.length is the number of cached keys.', 'Nothing simpler: the array length is the size.', 'Bounded caches that must evict before inserting.'),
    N(23, 'Guesses that entry 0 is the one to evict.', 'The scan below replaces the guess with any worse-placed entry.', 'v holds an index into items.', 'Starting from the first entry avoids a special "none yet" value.', 'Running minimum by index.'),
    N(24, 'Scans every other entry as a possible victim.', 'Without any ordering, every entry must be compared.', 'i runs from 1 to the last entry.', 'Keeping keys grouped by count makes the victim known without a scan.', 'Linear scan for a minimum.'),
    N(25, 'Checks whether entry i is a better victim than entry v.', 'Fewer uses loses; on equal uses, the older last use loses.', 'Compare counts first, and the times only when the counts are equal.', 'Sorting all entries by (cnt, last) finds the same victim in O(n log n).', 'Minimum by two keys: a primary rule and a tie-breaker.'),
    N(26, 'Makes entry i the current victim.', 'It is used less often, or equally often but longer ago.', 'v = i, a plain index assignment.', 'Nothing simpler: v always points to the worst entry seen so far.', 'Running minimum by index.'),
    N(29, 'Removes the chosen victim from the array.', 'That makes room for the new key.', 'splice(v, 1) removes one entry and shifts the later ones left.', 'Overwriting slot v with the new entry would save the shift.', 'Evicting an item from a bounded cache.'),
    N(31, 'Adds the new key with count 1, stamped with the current time.', 'The put itself is the key\'s first use.', 'push appends a fresh entry object.', 'Nothing simpler: every new key starts with one use.', 'Inserting a newly used item into a cache.'),
    nullNote(33),
    N(36, 'Returns the answers, one per operation.', 'Every operation has pushed exactly one entry, so they line up.', 'A plain return of the array.', 'Nothing else is needed once every operation has run.', 'Returning a log of results after a replay.'),
  ],
  complexity: { time: 'O(capacity) per operation', space: 'O(capacity)', reason: 'find and the eviction scan each walk up to capacity entries, and splice may shift them; the array holds at most capacity entries.' },
  run({ cap, ops }, t) {
    const items: LfuEntry[] = [];
    const out: CacheOut = [];
    let time = 0;
    const pic = (hot: number | null = null, found: boolean | null = null, marks: Record<string, number> = {}) =>
      lfuViz(
        items.map((e) => e.key),
        items.map((e) => [S(e.key), `value ${S(e.value)}, ${S(e.cnt)} use(s), last at ${S(e.last)}`] as const),
        hot,
        found,
        marks,
      );
    t.emit('init', 2, `items is the empty cache; it may hold ${S(cap)} key(s).`, pic(), [['items', []]]);
    t.emit('init', 3, 'out will collect one answer per operation.', pic(), [['out', []]]);
    t.emit('init', 4, 'The clock starts at time 0.', pic(), [['time', 0]]);
    ops.forEach((o, i) => {
      t.emit('op', 5, `Operation ${S(i + 1)} of ${S(ops.length)}: ${opLabel(o)}.`, pic(), [['name', o.name], ['key', o.key]]);
      time += 1;
      t.emit('tick', 6, `This operation happens at time ${S(time)}.`, pic(), [['time', time]]);
      const e = items.find((x) => x.key === o.key);
      t.emit('search', 7, e === undefined ? `Key ${S(o.key)} is not in the array.` : `Key ${S(o.key)} found: ${S(e.cnt)} use(s), value ${S(e.value)}.`, pic(o.key, e !== undefined), [['e', e === undefined ? 'undefined' : `entry ${S(o.key)}`]]);
      t.emit('branch', 8, o.name === 'get' ? `It is a get of key ${S(o.key)}.` : `Not a get: it is a put of ${S(o.key)} = ${S(o.value)}.`, pic(o.key, e !== undefined), [['name', o.name]]);
      if (o.name === 'get') {
        t.emit('check', 9, e === undefined ? `Key ${S(o.key)} is missing: a cache miss.` : `Key ${S(o.key)} is cached: a cache hit.`, pic(o.key, e !== undefined), []);
        if (e === undefined) {
          out.push(-1);
          t.emit('answer', 10, `get ${S(o.key)} answers -1.`, pic(o.key, false), [['out', fmtCache(out)]]);
          t.emit('next', 11, 'Nothing changes; go on to the next operation.', pic(), [['out', fmtCache(out)]]);
          return;
        }
        e.cnt += 1;
        t.emit('count', 13, `Key ${S(o.key)} has now been used ${S(e.cnt)} time(s).`, pic(o.key, true), [['e.cnt', e.cnt]]);
        e.last = time;
        t.emit('stamp', 14, `Key ${S(o.key)} was last used at time ${S(time)}.`, pic(o.key, true), [['e.last', time]]);
        out.push(e.value);
        t.emit('answer', 15, `get ${S(o.key)} answers ${S(e.value)}.`, pic(o.key, true), [['out', fmtCache(out)]]);
        return;
      }
      t.emit('check', 17, e !== undefined ? `Key ${S(o.key)} is already cached: update it.` : `Key ${S(o.key)} is new: it needs an entry.`, pic(o.key, e !== undefined), []);
      if (e !== undefined) {
        e.value = o.value;
        t.emit('write', 18, `Key ${S(o.key)} now holds value ${S(o.value)}.`, pic(o.key, true), [['e.value', o.value]]);
        e.cnt += 1;
        t.emit('count', 19, `The put counts as a use: ${S(e.cnt)} use(s) now.`, pic(o.key, true), [['e.cnt', e.cnt]]);
        e.last = time;
        t.emit('stamp', 20, `Key ${S(o.key)} was last used at time ${S(time)}.`, pic(o.key, true), [['e.last', time]]);
      } else {
        const full = items.length === cap;
        t.emit('check', 22, full ? `The cache holds ${S(cap)} of ${S(cap)} keys: evict first.` : `The cache holds ${S(items.length)} of ${S(cap)} keys: there is room.`, pic(o.key, false), [['size', items.length]]);
        if (full) {
          let v = 0;
          t.emit('guess', 23, `Start by suspecting key ${S(items[0]?.key)} as the victim.`, pic(null, null, { v }), [['v', v]]);
          for (let k = 1; k < items.length; k++) {
            t.emit('scan', 24, `Compare key ${S(items[k]?.key)} with the suspect.`, pic(null, null, { v, i: k }), [['i', k]]);
            const a = items[k] as LfuEntry;
            const b = items[v] as LfuEntry;
            const worse = a.cnt < b.cnt || (a.cnt === b.cnt && a.last < b.last);
            t.emit('compare', 25, worse ? (a.cnt < b.cnt ? `Key ${S(a.key)} has fewer uses (${S(a.cnt)} < ${S(b.cnt)}).` : `Same uses, but key ${S(a.key)} was used earlier (${S(a.last)} < ${S(b.last)}).`) : `Key ${S(a.key)} is not a worse victim than key ${S(b.key)}.`, pic(null, null, { v, i: k }), [['i', k], ['v', v]]);
            if (worse) {
              v = k;
              t.emit('set', 26, `Key ${S(a.key)} is now the suspect.`, pic(null, null, { v }), [['v', v]]);
            }
          }
          const gone = items[v]?.key;
          items.splice(v, 1);
          t.emit('evict', 29, `Evict key ${S(gone)}: fewest uses, oldest among ties.`, pic(), [['items', items.map((x) => x.key)]]);
        }
        items.push({ key: o.key, value: o.value, cnt: 1, last: time });
        t.emit('append', 31, `Add key ${S(o.key)} = ${S(o.value)} with 1 use at time ${S(time)}.`, pic(o.key, true), [['items', items.map((x) => x.key)]]);
      }
      out.push(null);
      t.emit('answer', 33, 'put returns nothing, so out records null.', pic(o.key, true), [['out', fmtCache(out)]]);
    });
    t.emit('return', 36, `The answers are ${fmtCache(out)}.`, pic(), [['answer', fmtCache(out)]]);
    return out;
  },
};

interface LfuNode {
  key: number;
  value: number;
  cnt: number;
}

export const lfuCache: AlgorithmDef<CacheIn, CacheOut> = {
  id: 'lfu-cache',
  title: 'LFU cache',
  source: credit(245, 'LFU Cache', 309, 'lfu-cache'),
  family: 'stack-queue',
  catalogueIds: ['t0245'],
  ...cacheInput,
  optimalName: 'Key map plus one recency-ordered bucket per count',
  approaches: [lfuBrute],
  listing: `function solve({ cap, ops }) {
  const nodes = new Map();
  const buckets = new Map();
  let minFreq = 0;
  const touch = (node) => {
    const old = buckets.get(node.cnt);
    old.delete(node.key);
    if (old.size === 0) {
      buckets.delete(node.cnt);
      if (minFreq === node.cnt) minFreq += 1;
    }
    node.cnt += 1;
    if (!buckets.has(node.cnt)) buckets.set(node.cnt, new Map());
    buckets.get(node.cnt).set(node.key, node);
  };
  const out = [];
  for (const { name, key, value } of ops) {
    const node = nodes.get(key);
    if (name === 'get') {
      if (node === undefined) {
        out.push(-1);
        continue;
      }
      touch(node);
      out.push(node.value);
    } else {
      if (node !== undefined) {
        node.value = value;
        touch(node);
      } else {
        if (nodes.size === cap) {
          const low = buckets.get(minFreq);
          const oldest = low.keys().next().value;
          low.delete(oldest);
          if (low.size === 0) buckets.delete(minFreq);
          nodes.delete(oldest);
        }
        const fresh = { key, value, cnt: 1 };
        nodes.set(key, fresh);
        if (!buckets.has(1)) buckets.set(1, new Map());
        buckets.get(1).set(key, fresh);
        minFreq = 1;
      }
      out.push(null);
    }
  }
  return out;
}`,
  syntaxLines: [11, 15, 23, 26, 30, 37, 43, 45, 46, 48],
  notes: [
    cacheFn('a key map plus one bucket of keys per use count'),
    N(2, 'Creates nodes, which finds the entry { key, value, cnt } for any key in O(1).', 'Every get and put starts by finding its key.', 'new Map() from key to entry object.', 'Searching an array costs O(capacity) (the brute approach).', 'The index of any cache.'),
    N(3, 'Creates buckets: for each use count, the keys with that count, oldest use first.', 'The victim is the oldest key in the lowest-count bucket, so it is found without a scan.', 'Each bucket is a Map, which keeps keys in insertion order and deletes any key in O(1): the job a doubly linked list does in other languages.', 'A hand-written doubly linked list per count is the classic form; a Map gives the same O(1) order and removal in less code.', 'Frequency buckets, as in LFU caches and O(1) frequency counters.'),
    N(4, 'Starts minFreq, the lowest use count of any cached key, at 0.', 'Eviction must find the lowest-count bucket at once.', 'It is set to 1 on every new key and raised when its bucket empties.', 'Scanning the bucket counts for the smallest would cost time on every eviction.', 'Tracking a running minimum alongside a structure.'),
    N(5, 'Defines touch, which records one more use of a cached key.', 'Both a get hit and a put on an existing key are uses.', 'It moves the key from its count bucket to the next count\'s bucket.', 'Inlining it at both call sites repeats nine lines.', 'Promoting an item to a higher frequency level.'),
    N(6, 'Finds the bucket for the key\'s current count.', 'The key must leave this bucket because its count is about to rise.', 'buckets.get(node.cnt); it always exists while the key is cached.', 'Nothing simpler: the count is the bucket\'s name.', 'Looking up the group an item currently belongs to.'),
    N(7, 'Removes the key from that bucket.', 'Its count is changing, so it no longer belongs there.', 'Map.delete is O(1) and keeps the other keys in their order.', 'Removing from an array bucket would shift the rest.', 'Removing from the middle of an ordered set.'),
    N(8, 'Checks whether the bucket is now empty.', 'An empty bucket should not stay around, and it may have been the lowest count.', 'old.size === 0 means no key is left with this count.', 'Keeping empty buckets works but makes minFreq harder to maintain.', 'Cleaning up empty groups.'),
    N(9, 'Deletes the empty bucket.', 'Only counts that some key has should have a bucket.', 'buckets.delete(node.cnt).', 'Leaving it would be harmless here, but wasteful as counts grow.', 'Garbage-collecting empty containers.'),
    N(10, 'Raises minFreq by one if the emptied bucket was the lowest count.', 'The touched key moves to count + 1, so that is now the lowest count.', 'Only this key left the lowest bucket, and it lands exactly one count higher.', 'Recomputing the minimum over all buckets is correct but slower.', 'Maintaining a minimum incrementally instead of recomputing it.'),
    N(12, 'Adds one to the key\'s use count.', 'This is the use being recorded.', 'node.cnt += 1 changes the entry the map points to.', 'Nothing simpler: the count lives on the entry.', 'Usage counters in frequency-based caches.'),
    N(13, 'Creates a bucket for the new count if there is none yet.', 'The key needs a bucket to join.', 'buckets.has checks, buckets.set adds an empty Map.', 'A default-map helper would hide this check.', 'Lazy creation of groups.'),
    N(14, 'Adds the key at the end of its new count\'s bucket.', 'The end means "used most recently" among keys with that count.', 'Map.set appends a new key after the existing ones.', 'Nothing simpler: insertion order is the recency order.', 'Appending to an ordered set.'),
    outInitNote(16),
    loopNote(17),
    N(18, 'Looks the key up, getting its entry or undefined.', 'Both get and put need to know whether the key is cached.', 'nodes.get is O(1) on average.', 'Searching a list costs O(capacity) (the brute approach).', 'An index lookup before touching the data.'),
    N(19, 'Branches on the kind of operation: get here, put in the else.', 'A get reads and counts a use; a put writes and may evict.', 'The name field is either "get" or "put".', 'Two separate methods get and put is the class form of the same split.', 'Dispatching on a command name.'),
    N(20, 'Checks whether the key is missing from the cache.', 'A missing key has no entry to read or count.', 'node === undefined, not !node, so the test means "absent" exactly.', 'nodes.has(key) asks the same question without fetching.', 'Handling a cache miss first.'),
    missNote(21),
    contNote(22),
    N(24, 'Records this get as a use of the key.', 'Counts decide who is evicted, and reads count.', 'Calls touch, which moves the key up one count in O(1).', 'Updating a count without moving buckets would break the eviction order.', 'Counting accesses on read.'),
    N(25, 'Records the entry\'s value as this get\'s answer.', 'A cache hit returns its value.', 'out.push(node.value).', 'Nothing simpler: the value lives in the entry.', 'A cache hit returning the saved data.'),
    N(27, 'For a put, checks whether the key is already cached.', 'An existing key is updated; a new key needs an entry.', 'node !== undefined means the map had it.', 'Nothing simpler: upsert means update if present, insert if not.', 'Upsert in a key–value store.'),
    N(28, 'Overwrites the stored value with the new one.', 'A put on an existing key replaces its value.', 'One field assignment on the entry the map points to.', 'Nothing simpler: the entry stays in the map.', 'Updating a cached item in place.'),
    N(29, 'Records this put as a use of the key.', 'A put on an existing key counts as a use too.', 'Calls touch, O(1).', 'Not counting writes is another policy, but not this problem\'s.', 'Counting accesses on write.'),
    N(31, 'For a new key, checks whether the cache is full.', 'Adding one more would exceed the capacity, so a key must go first.', 'nodes.size is the number of cached keys.', 'Keeping a separate counter works but must be updated by hand.', 'Bounded caches that must evict before inserting.'),
    N(32, 'Takes the bucket of the lowest count, minFreq.', 'The victim has the fewest uses, so it is in this bucket.', 'buckets.get(minFreq), O(1).', 'Scanning every entry for the lowest count is the O(capacity) brute.', 'Jumping straight to the lowest priority level.'),
    N(33, 'Picks the bucket\'s first key: the least recently used of the least used.', 'Ties on count are broken by the oldest use, and a bucket keeps oldest first.', 'low.keys().next().value is the first key in insertion order.', 'Storing a last-used time and scanning for the oldest is the slow way.', 'Taking the front of an ordered set (a queue).'),
    N(34, 'Removes that key from the bucket.', 'It is being evicted.', 'Map.delete, O(1).', 'Nothing simpler: the bucket must no longer list it.', 'Popping the front of a queue.'),
    N(35, 'Deletes the bucket if that emptied it.', 'Only counts that some key has should have a bucket.', 'A one-line if; minFreq is reset to 1 just below anyway.', 'Leaving it empty would be harmless here, but untidy.', 'Garbage-collecting empty containers.'),
    N(36, 'Deletes the evicted key from the key map.', 'Otherwise a later get would find a key that is no longer cached.', 'nodes.delete(oldest).', 'Nothing simpler: the map and the buckets must agree.', 'Keeping an index in sync with the data.'),
    N(38, 'Creates the entry for the new key with count 1.', 'The put itself is the key\'s first use.', 'An object literal; touch later changes its cnt in place.', 'Nothing simpler: every new key starts with one use.', 'Allocating a cache entry.'),
    N(39, 'Records the entry in the key map.', 'Later gets and puts must find it in O(1).', 'nodes.set(key, fresh).', 'Nothing simpler: every cached key is in the map.', 'Indexing a new item as it is stored.'),
    N(40, 'Creates the count-1 bucket if there is none.', 'The new key needs a bucket to join.', 'buckets.has(1) checks, buckets.set adds an empty Map.', 'A default-map helper would hide this check.', 'Lazy creation of groups.'),
    N(41, 'Adds the new key at the end of the count-1 bucket.', 'It is the most recently used of the keys used once.', 'Map.set appends it after the keys already there.', 'Nothing simpler: insertion order is the recency order.', 'Appending to an ordered set.'),
    N(42, 'Sets minFreq to 1.', 'A brand-new key has count 1, which no other key can be below.', 'A plain assignment; it overrides whatever minFreq was.', 'Recomputing the minimum would give 1 every time, so it is skipped.', 'Resetting a running minimum when a smaller value arrives.'),
    nullNote(44),
    N(47, 'Returns the answers, one per operation.', 'Every operation has pushed exactly one entry, so they line up.', 'A plain return of the array.', 'Nothing else is needed once every operation has run.', 'Returning a log of results after a replay.'),
  ],
  complexity: { time: 'O(1) per operation', space: 'O(capacity)', reason: 'Every step is a Map lookup, insert or delete, and minFreq is updated without any scan; the maps hold at most capacity keys between them.' },
  run({ cap, ops }, t) {
    const nodes = new Map<number, LfuNode>();
    const buckets = new Map<number, Map<number, LfuNode>>();
    let minFreq = 0;
    const out: CacheOut = [];
    const counts = () => [...buckets.keys()].sort((a, b) => a - b);
    const keysOf = (f: number) => [...(buckets.get(f)?.keys() ?? [])];
    const pic = (hot: number | null = null, found: boolean | null = null) => {
      const order = counts().flatMap(keysOf);
      return lfuViz(
        order,
        [
          ...counts().map((f) => [`count ${S(f)}`, `keys ${keysOf(f).join(', ')} (oldest first)`] as const),
          ...[...nodes.values()].map((n) => [S(n.key), `value ${S(n.value)}, used ${S(n.cnt)}×`] as const),
        ],
        hot,
        found,
        order.length > 0 ? { 'evict next': 0 } : {},
      );
    };
    const touch = (node: LfuNode) => {
      const c = node.cnt;
      const old = buckets.get(c) as Map<number, LfuNode>;
      t.emit('bucket', 6, `Key ${S(node.key)} sits in the count-${S(c)} bucket: keys ${keysOf(c).join(', ')}.`, pic(node.key, true), [['node.cnt', c]]);
      old.delete(node.key);
      t.emit('leave', 7, `Take key ${S(node.key)} out of the count-${S(c)} bucket.`, pic(node.key, true), [['bucket', keysOf(c)]]);
      const empty = old.size === 0;
      t.emit('check', 8, empty ? `The count-${S(c)} bucket is now empty.` : `The count-${S(c)} bucket still holds ${S(old.size)} key(s).`, pic(node.key, true), [['old.size', old.size]]);
      if (empty) {
        buckets.delete(c);
        t.emit('drop', 9, `Remove the empty count-${S(c)} bucket.`, pic(node.key, true), [['counts', counts()]]);
        const was = minFreq === c;
        if (was) minFreq += 1;
        t.emit('min', 10, was ? `It was the lowest count, so minFreq rises to ${S(minFreq)}.` : `minFreq stays ${S(minFreq)}: a lower count still exists.`, pic(node.key, true), [['minFreq', minFreq]]);
      }
      node.cnt += 1;
      t.emit('count', 12, `Key ${S(node.key)} has now been used ${S(node.cnt)} time(s).`, pic(node.key, true), [['node.cnt', node.cnt]]);
      const had = buckets.has(node.cnt);
      if (!had) buckets.set(node.cnt, new Map());
      t.emit('bucket', 13, had ? `A count-${S(node.cnt)} bucket already exists.` : `Create an empty bucket for count ${S(node.cnt)}.`, pic(node.key, true), [['counts', counts()]]);
      (buckets.get(node.cnt) as Map<number, LfuNode>).set(node.key, node);
      t.emit('join', 14, `Key ${S(node.key)} joins the end of the count-${S(node.cnt)} bucket.`, pic(node.key, true), [['bucket', keysOf(node.cnt)]]);
    };
    t.emit('init', 2, 'nodes starts empty: no key is cached yet.', pic(), [['nodes', '{}']]);
    t.emit('init', 3, 'buckets starts empty: no use counts exist yet.', pic(), [['buckets', '{}']]);
    t.emit('init', 4, 'minFreq starts at 0 while nothing is cached.', pic(), [['minFreq', 0]]);
    t.emit('define', 5, 'touch(node) will move a key up one use count.', pic(), []);
    t.emit('init', 16, 'out will collect one answer per operation.', pic(), [['out', []]]);
    ops.forEach((o, i) => {
      t.emit('op', 17, `Operation ${S(i + 1)} of ${S(ops.length)}: ${opLabel(o)}.`, pic(), [['name', o.name], ['key', o.key]]);
      const node = nodes.get(o.key);
      t.emit('lookup', 18, node === undefined ? `Key ${S(o.key)} has no entry.` : `Key ${S(o.key)} found: value ${S(node.value)}, used ${S(node.cnt)}×.`, pic(o.key, node !== undefined), [['node', node === undefined ? 'undefined' : `entry ${S(o.key)}`]]);
      t.emit('branch', 19, o.name === 'get' ? `It is a get of key ${S(o.key)}.` : `Not a get: it is a put of ${S(o.key)} = ${S(o.value)}.`, pic(o.key, node !== undefined), [['name', o.name]]);
      if (o.name === 'get') {
        t.emit('check', 20, node === undefined ? `Key ${S(o.key)} is missing: a cache miss.` : `Key ${S(o.key)} is cached: a cache hit.`, pic(o.key, node !== undefined), []);
        if (node === undefined) {
          out.push(-1);
          t.emit('answer', 21, `get ${S(o.key)} answers -1.`, pic(o.key, false), [['out', fmtCache(out)]]);
          t.emit('next', 22, 'Nothing changes; go on to the next operation.', pic(), [['out', fmtCache(out)]]);
          return;
        }
        t.emit('call', 24, `Count this get as a use of key ${S(o.key)}.`, pic(o.key, true), []);
        touch(node);
        out.push(node.value);
        t.emit('answer', 25, `get ${S(o.key)} answers ${S(node.value)}.`, pic(o.key, true), [['out', fmtCache(out)]]);
        return;
      }
      t.emit('check', 27, node !== undefined ? `Key ${S(o.key)} is already cached: update it.` : `Key ${S(o.key)} is new: it needs an entry.`, pic(o.key, node !== undefined), []);
      if (node !== undefined) {
        node.value = o.value;
        t.emit('write', 28, `Key ${S(o.key)} now holds value ${S(o.value)}.`, pic(o.key, true), [['node.value', o.value]]);
        t.emit('call', 29, `The put counts as a use of key ${S(o.key)}.`, pic(o.key, true), []);
        touch(node);
      } else {
        const full = nodes.size === cap;
        t.emit('check', 31, full ? `The cache holds ${S(cap)} of ${S(cap)} keys: evict first.` : `The cache holds ${S(nodes.size)} of ${S(cap)} keys: there is room.`, pic(o.key, false), [['nodes.size', nodes.size]]);
        if (full) {
          const low = buckets.get(minFreq) as Map<number, LfuNode>;
          t.emit('lowest', 32, `The lowest count is ${S(minFreq)}; its bucket holds keys ${keysOf(minFreq).join(', ')}.`, pic(), [['minFreq', minFreq]]);
          const oldest = low.keys().next().value as number;
          t.emit('victim', 33, `Key ${S(oldest)} is first there: least used, then least recent.`, pic(oldest), [['oldest', oldest]]);
          low.delete(oldest);
          t.emit('evict', 34, `Take key ${S(oldest)} out of the count-${S(minFreq)} bucket.`, pic(), [['bucket', keysOf(minFreq)]]);
          const emp = low.size === 0;
          if (emp) buckets.delete(minFreq);
          t.emit('drop', 35, emp ? `The count-${S(minFreq)} bucket is empty, so remove it.` : `The count-${S(minFreq)} bucket still has keys; keep it.`, pic(), [['counts', counts()]]);
          nodes.delete(oldest);
          t.emit('evict', 36, `Delete key ${S(oldest)} from nodes: it is evicted.`, pic(), [['nodes.size', nodes.size]]);
        }
        const fresh: LfuNode = { key: o.key, value: o.value, cnt: 1 };
        t.emit('new', 38, `Make an entry for key ${S(o.key)} = ${S(o.value)}, used once.`, pic(), [['fresh', `entry ${S(o.key)}`]]);
        nodes.set(o.key, fresh);
        t.emit('index', 39, `nodes now finds key ${S(o.key)}.`, pic(o.key, true), [['nodes.size', nodes.size]]);
        const had = buckets.has(1);
        if (!had) buckets.set(1, new Map());
        t.emit('bucket', 40, had ? 'A count-1 bucket already exists.' : 'Create an empty bucket for count 1.', pic(o.key, true), [['counts', counts()]]);
        (buckets.get(1) as Map<number, LfuNode>).set(o.key, fresh);
        t.emit('join', 41, `Key ${S(o.key)} joins the end of the count-1 bucket.`, pic(o.key, true), [['bucket', keysOf(1)]]);
        minFreq = 1;
        t.emit('min', 42, 'A new key has count 1, so minFreq becomes 1.', pic(o.key, true), [['minFreq', 1]]);
      }
      out.push(null);
      t.emit('answer', 44, 'put returns nothing, so out records null.', pic(o.key, true), [['out', fmtCache(out)]]);
    });
    t.emit('return', 47, `The answers are ${fmtCache(out)}.`, pic(), [['answer', fmtCache(out)]]);
    return out;
  },
  oracle: lfuOracle,
  format: fmtCache,
  teaching: {
    statement: 'Build a cache that holds at most cap keys and counts how often each key is used. get(key) returns the value, or -1 if the key is not cached. put(key, value) stores or updates it. Both count as a use. When a put would add a new key to a full cache, first remove the key with the fewest uses; if several tie, remove the one among them used least recently. Replay a list of operations and report each one\'s answer.',
    inputFormat: 'A capacity from 1 to 4, and 1 to 12 operations written "put key value" or "get key", separated by commas or new lines. Keys are 0–9, values 0–99.',
    outputFormat: 'One answer per operation, in order: null for a put, and the value (or -1) for a get.',
    intuition: 'Group the keys by how often they were used. Inside each group keep them in order of last use. Then the victim is always the first key of the lowest group, and a use just moves a key from group c to group c + 1. Remember which group is lowest in one number, minFreq.',
    bruteForce: 'Store each key with its use count and last-use time in an array. Each operation searches the array, and an eviction scans every entry for the lowest count, oldest first. O(capacity) per operation.',
    optimal: 'A map from key to entry, and a map from count to an insertion-ordered bucket of keys (a doubly linked list in other languages; a JavaScript Map keeps insertion order and deletes in O(1)). Keep minFreq up to date: it rises by one when its bucket empties during a use, and resets to 1 when a new key arrives. O(1) per operation.',
    edgeCases: ['Two keys with the same lowest count: the one whose latest use is older is evicted.', 'A brand-new key has count 1, so it is the first to go when the next new key arrives, even if older keys are used more.', 'A put on an existing key updates the value and counts as a use; it never evicts.', 'Key 0 and value 0 are legal, so "missing" must mean "not in the map", never a falsy value.'],
    mistakes: ['Forgetting to raise minFreq when the lowest bucket empties during a use, so the next eviction looks in an empty bucket.', 'Forgetting to reset minFreq to 1 after inserting a new key.', 'Evicting before checking whether the put\'s key already exists.', 'Breaking ties by the oldest insertion instead of the oldest use.'],
    hints: ['If keys were grouped by use count, where would the victim be?', 'Inside one count group, what order lets you find the least recent key at once?', 'When can the lowest count change, and by how much?'],
    interview: 'A step up from LRU. Explain the two maps (key → entry, count → ordered keys) and minFreq, and why minFreq only ever rises by one on a use or resets to 1 on an insert. In Java or C++ each bucket is a doubly linked list (or LinkedHashSet); in JavaScript an insertion-ordered Map does the same job.',
  },
  examples: [
    { name: 'Fewest uses goes first', raw: { cap: '2', ops: 'put 1 11, put 2 22, get 1, get 1, put 3 33, get 2, get 3, get 1' }, why: 'Key 1 was used three times and key 2 once, so adding 3 evicts 2.' },
    { name: 'A tie on uses', raw: { cap: '2', ops: 'put 5 50, put 6 60, get 6, get 5, put 7 70, get 6, get 5' }, why: 'Keys 5 and 6 are both used twice; 6\'s latest use is older, so 6 is evicted.' },
    { name: 'Update counts as a use', raw: { cap: '1', ops: 'put 0 0, put 0 8, get 0, put 9 4, get 0, get 9' }, why: 'Key 0 with value 0 is real; its update raises minFreq, and capacity 1 forces an eviction anyway.' },
    { name: 'A new key is fragile', raw: { cap: '2', ops: 'put 2 1, get 2, get 2, put 4 3, put 8 5, get 4, get 8, get 2' }, why: 'Key 4 arrives with one use, so the next new key evicts it, not the busy key 2.' },
  ],
  generate: genCache,
};

// ───────────────────────────── 310 · Number of greater elements to the right ─────────────────────────────

export interface GreaterQ {
  readonly arr: number[];
  readonly indices: number[];
}
type Counts = number[];

const greaterInput = {
  fields: [
    { name: 'arr', label: 'Array', hint: 'Whole numbers from 1 to 20, commas between. Up to 10.' },
    { name: 'indices', label: 'Query indices', hint: '0-based positions in the array, commas between. Up to 5; repeats allowed.' },
  ],
  limits: 'Array: 1–10 numbers, each 1–20. Queries: 1–5 indices, each from 0 to n − 1. (The original allows 10^4 numbers up to 10^5 and 100 queries; this size keeps every step visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<GreaterQ> {
    const arr = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 20 });
    if (!arr.ok) return arr;
    const indices = intList(raw['indices'], 'indices', { min: 1, max: 5, lo: 0, hi: 9 });
    if (!indices.ok) return indices;
    const bad = indices.input.find((q) => q >= arr.input.length);
    if (bad !== undefined) return err('indices', `Index ${S(bad)} is past the end: the array has positions 0 to ${S(arr.input.length - 1)}.`);
    return { ok: true, input: { arr: arr.input, indices: indices.input } };
  },
};

function genGreater(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 10);
  const hi = rand() < 0.3 ? 4 : 20;
  const arr = Array.from({ length: n }, () => randInt(rand, 1, hi));
  const q = randInt(rand, 1, 5);
  const indices = Array.from({ length: q }, () => randInt(rand, 0, n - 1));
  return { arr: arr.join(', '), indices: indices.join(', ') };
}

const greaterOracle = ({ arr, indices }: GreaterQ): Counts => indices.map((q) => arr.filter((x, j) => j > q && x > (arr[q] ?? 0)).length);
const fmtCounts = (o: Counts): string => o.join(', ');

const greaterFn: LineNote = N(
  1,
  'Declares solve, which returns, for each query index, how many later elements are strictly greater.',
  'The playground and the tests call solve with the array and the query indices.',
  'Both lists are destructured from the input object; neither is changed.',
  'A class that answers queries one at a time is another shape; a list of answers is simpler.',
  'Batch query problems: many questions about one fixed array.',
);

const greaterBrute: Approach<GreaterQ, Counts> = {
  key: 'brute',
  name: 'Scan to the right for each query',
  idea: 'For each query index, walk every element after it and count the ones strictly greater. Each query costs up to n steps, so q queries cost O(n·q). With the original limits (q ≤ 100) this is already fast; it only becomes slow when queries are many.',
  listing: `function solve({ arr, indices }) {
  const out = [];
  for (const q of indices) {
    let count = 0;
    for (let j = q + 1; j < arr.length; j++) {
      if (arr[j] > arr[q]) {
        count += 1;
      }
    }
    out.push(count);
  }
  return out;
}`,
  syntaxLines: [8, 9, 11, 13],
  notes: [
    greaterFn,
    N(2, 'Starts the list of answers, one per query, empty.', 'Answers must come back in the same order as the queries.', 'An array literal that grows by one per query.', 'Preallocating with the query count also works.', 'Collecting results of a batch of questions.'),
    N(3, 'Takes the query indices one at a time.', 'Each query is answered independently of the others.', 'for...of walks the indices in the order given.', 'An index loop over indices is the same.', 'Answering queries online, one by one.'),
    N(4, 'Starts this query\'s count at zero.', 'Nothing to the right has been looked at yet.', 'let, because it grows inside the inner loop.', 'arr.slice(q + 1).filter(...).length does the same with a temporary array.', 'Counting matches in a range.'),
    N(5, 'Walks every position after the query index.', 'Only elements to the right of q count.', 'j starts at q + 1 and runs to the end.', 'Starting at 0 would count elements to the left too, which is wrong.', 'Scanning a suffix of an array.'),
    N(6, 'Checks whether arr[j] is strictly greater than arr[q].', 'Equal values do not count; only strictly greater ones.', 'A strict > comparison against the query\'s value.', 'Using >= would wrongly count equal values.', 'Strict versus non-strict comparisons in counting problems.'),
    N(7, 'Adds one to the count.', 'arr[j] is a later element larger than arr[q].', 'count += 1 for each match found.', 'Nothing simpler: each match adds exactly one.', 'Tallying matches.'),
    N(10, 'Stores this query\'s count as its answer.', 'The suffix has been fully scanned, so the count is final.', 'push keeps answers in query order.', 'Nothing simpler: one answer per query.', 'Recording a per-query result.'),
    N(12, 'Returns the answers, one per query, in order.', 'Every query has pushed exactly one count.', 'A plain return of the array.', 'Nothing else is needed after the last query.', 'Returning batch query results.'),
  ],
  complexity: { time: 'O(n·q)', space: 'O(1) besides the answers', reason: 'Each of the q queries scans up to n − 1 later elements; only a counter is kept per query.' },
  run({ arr, indices }, t) {
    const out: Counts = [];
    t.emit('init', 2, 'out will hold one count per query.', arrayViz(arr), [['out', []]]);
    indices.forEach((q, k) => {
      t.emit('query', 3, `Query ${S(k + 1)}: index ${S(q)}, value ${S(arr[q])}.`, arrayViz(arr, { marks: { q }, highlight: [q] }), [['q', q]]);
      let count = 0;
      t.emit('init', 4, 'count starts at 0 for this query.', arrayViz(arr, { marks: { q } }), [['count', 0]]);
      const right: [number, number] | null = q + 1 < arr.length ? [q + 1, arr.length - 1] : null;
      for (let j = q + 1; j < arr.length; j++) {
        t.emit('scan', 5, `Look at arr[${S(j)}] = ${S(arr[j])}.`, arrayViz(arr, { marks: { q, j }, highlight: [j], range: right }), [['j', j]]);
        const gt = (arr[j] ?? 0) > (arr[q] ?? 0);
        t.emit('compare', 6, gt ? `${S(arr[j])} > ${S(arr[q])}: it counts.` : `${S(arr[j])} is not greater than ${S(arr[q])}.`, arrayViz(arr, { marks: { q, j }, highlight: [q, j], range: right }), [['j', j]]);
        if (gt) {
          count += 1;
          t.emit('count', 7, `count becomes ${S(count)}.`, arrayViz(arr, { marks: { q, j }, highlight: [j], range: right }), [['count', count]]);
        }
      }
      out.push(count);
      t.emit('answer', 10, `Index ${S(q)} has ${S(count)} greater element(s) to its right.`, arrayViz(arr, { marks: { q }, range: right }), [['out', [...out]]]);
    });
    t.emit('return', 12, `The answers are ${fmtCounts(out)}.`, arrayViz(arr), [['answer', [...out]]]);
    return out;
  },
};

export const countGreaterRight: AlgorithmDef<GreaterQ, Counts> = {
  id: 'count-greater-right',
  title: 'Number of greater elements to the right',
  source: credit(864, 'Number of Greater Elements to the Right', 310, 'number-of-greater-elements-to-the-right'),
  family: 'stack-queue',
  catalogueIds: ['t0864'],
  ...greaterInput,
  optimalName: 'One right-to-left pass with a Fenwick tree over values',
  approaches: [greaterBrute],
  listing: `function solve({ arr, indices }) {
  const n = arr.length;
  const size = Math.max(...arr);
  const bit = new Array(size + 1).fill(0);
  const greater = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let atMost = 0;
    for (let v = arr[i]; v > 0; v -= v & -v) {
      atMost += bit[v];
    }
    greater[i] = (n - 1 - i) - atMost;
    for (let v = arr[i]; v <= size; v += v & -v) {
      bit[v] += 1;
    }
  }
  return indices.map((q) => greater[q]);
}`,
  syntaxLines: [10, 14, 15, 17],
  notes: [
    greaterFn,
    N(2, 'Stores the array length, n, in a short name.', 'It sizes the answer table and counts the elements to the right.', 'arr.length, the number of elements.', 'Reading arr.length each time works but is noisier.', 'Naming a size used several times.'),
    N(3, 'Finds the largest value, which sets how many value slots the tree needs.', 'The tree counts values 1 to size, one slot per possible value.', 'Math.max over the spread array.', 'For values up to 10^5 one may size it by the limit; sorting and ranking the values (compression) keeps it at n slots.', 'Sizing a counting structure by the value range.'),
    N(4, 'Creates bit, a Fenwick (binary indexed) tree over values, all zero.', 'It will answer "how many seen values are at most x?" in O(log size).', 'Slot v stores the count of seen values in a block of values ending at v; index 0 is unused.', 'A plain count array answers that question in O(size) per query; a segment tree also works with more code.', 'Running rank and inversion counts, order statistics on a stream.'),
    N(5, 'Creates greater, the answer for every index, all zero.', 'Computing every index once lets each query be answered by a lookup.', 'new Array(n).fill(0).', 'Computing only the queried indices needs the same pass anyway.', 'Precomputing answers for all positions before queries arrive.'),
    N(6, 'Walks the array from right to left.', 'When index i is reached, the tree holds exactly the values to its right.', 'i starts at n − 1 and goes down to 0.', 'Left to right would fill the tree with values on the wrong side.', 'Sweeping so that "already seen" means "to the right".'),
    N(7, 'Starts atMost, the number of values to the right that are ≤ arr[i].', 'Greater ones are all the others, so counting these is enough.', 'let, because the query loop adds into it.', 'Counting greater values directly needs a suffix query; a prefix query plus a subtraction is the usual form.', 'Answering "greater than" with "at most" and a total.'),
    N(8, 'Walks the tree from slot arr[i] downwards, one block at a time.', 'Blocks reached this way cover values 1 to arr[i] exactly once.', 'v & -v is v\'s lowest set bit; subtracting it jumps to the block just before; about log2(size) steps.', 'Summing count[1..arr[i]] one value at a time costs O(size).', 'Fenwick prefix-sum query.'),
    N(9, 'Adds that block\'s count of seen values to atMost.', 'Each block covers a separate range of values, so the sum is exact.', 'atMost += bit[v].', 'Nothing simpler: a prefix sum is a sum of blocks.', 'Accumulating a prefix sum.'),
    N(11, 'Stores the count of later values strictly greater than arr[i].', 'n − 1 − i values lie to the right; atMost of them are not greater.', 'greater[i] = (n − 1 − i) − atMost.', 'Querying values above arr[i] directly needs a total query too; this subtraction is one step.', 'Complement counting: greater = all − at most.'),
    N(12, 'Walks the tree from slot arr[i] upwards, one block at a time.', 'Every block whose value range includes arr[i] must count it.', 'Adding the lowest set bit jumps to the next block that covers arr[i]; about log2(size) steps.', 'A plain count array would update one slot but then query slowly.', 'Fenwick point update.'),
    N(13, 'Counts arr[i] in this block.', 'Indices further left will see arr[i] as a value to their right.', 'bit[v] += 1 adds one to that block.', 'Nothing simpler: each covering block gains one.', 'Point update in a prefix-sum structure.'),
    N(16, 'Answers each query by reading the precomputed table.', 'greater already holds the answer for every index.', 'indices.map looks up greater[q] for each query, in order.', 'Re-scanning per query is the O(n·q) brute.', 'Precompute once, answer queries in O(1).'),
  ],
  complexity: { time: 'O(n log V + q)', space: 'O(n + V)', reason: 'Each of the n indices does one query and one update on the tree, about log2(V) steps each, where V is the largest value; each query is then one lookup. The tree has V + 1 slots, the table n.' },
  run({ arr, indices }, t) {
    const n = arr.length;
    const size = Math.max(...arr);
    const bit = new Array<number>(size + 1).fill(0);
    const greater = new Array<number>(n).fill(0);
    const right = (i: number) => Array.from({ length: n - 1 - i }, (_, k) => i + 1 + k);
    const tree = (v: number | null, hi: number[] = []) => arrayViz(bit, { marks: v !== null && v >= 0 && v <= size ? { v } : {}, highlight: hi });
    t.emit('init', 2, `The array has ${S(n)} element(s).`, arrayViz(arr), [['n', n]]);
    t.emit('init', 3, `The largest value is ${S(size)}, so the tree needs slots 1 to ${S(size)}.`, arrayViz(arr), [['size', size]]);
    t.emit('init', 4, `bit has ${S(size + 1)} slots, all 0: no value seen yet.`, tree(null), [['bit', [...bit]]]);
    t.emit('init', 5, 'greater will hold the answer for every index.', arrayViz(arr), [['greater', [...greater]]]);
    for (let i = n - 1; ; i--) {
      t.emit('index', 6, i >= 0 ? `Index ${S(i)} (value ${S(arr[i])}); ${S(n - 1 - i)} value(s) to its right are in the tree.` : 'Every index has been processed.', arrayViz(arr, { marks: i >= 0 ? { i } : {}, settled: right(Math.max(i, -1)) }), [['i', i]]);
      if (i < 0) break;
      const x = arr[i] ?? 0;
      let atMost = 0;
      t.emit('init', 7, `atMost will count values to the right that are ≤ ${S(x)}.`, arrayViz(arr, { marks: { i }, settled: right(i) }), [['atMost', 0]]);
      for (let v = x; ; v -= v & -v) {
        t.emit('walk', 8, v > 0 ? `Read slot ${S(v)}: it covers values ${S(v - (v & -v) + 1)} to ${S(v)}.` : 'v reached 0: the prefix count is complete.', tree(v, v > 0 ? [v] : []), [['v', v]]);
        if (v <= 0) break;
        atMost += bit[v] ?? 0;
        t.emit('add', 9, `bit[${S(v)}] = ${S(bit[v])}, so atMost is now ${S(atMost)}.`, tree(v, [v]), [['atMost', atMost]]);
      }
      greater[i] = n - 1 - i - atMost;
      t.emit('answer', 11, `${S(n - 1 - i)} to the right minus ${S(atMost)} not greater = ${S(greater[i])} greater.`, arrayViz(arr, { marks: { i }, highlight: [i], settled: right(i) }), [['greater', [...greater]]]);
      for (let v = x; ; v += v & -v) {
        t.emit('walk', 12, v <= size ? `Slot ${S(v)} covers values ${S(v - (v & -v) + 1)} to ${S(v)}, which include ${S(x)}.` : `v = ${S(v)} is past ${S(size)}: ${S(x)} is now counted.`, tree(v, v <= size ? [v] : []), [['v', v]]);
        if (v > size) break;
        bit[v] = (bit[v] ?? 0) + 1;
        t.emit('update', 13, `bit[${S(v)}] becomes ${S(bit[v])}.`, tree(v, [v]), [['bit', [...bit]]]);
      }
    }
    const out = indices.map((q) => greater[q] ?? 0);
    t.emit('return', 16, `Look up each query: ${indices.map((q, k) => `index ${S(q)} → ${S(out[k])}`).join(', ')}.`, arrayViz(greater, { highlight: [...indices] }), [['answer', [...out]]]);
    return out;
  },
  oracle: greaterOracle,
  format: fmtCounts,
  teaching: {
    statement: 'Given an array of positive whole numbers and a list of query indices, answer each query with how many elements after that index are strictly greater than the element at it.',
    inputFormat: 'An array of 1 to 10 whole numbers from 1 to 20, and 1 to 5 query indices, each a 0-based position in the array.',
    outputFormat: 'One count per query, in the order the queries were given.',
    intuition: 'A query only cares about values to its right. Sweep from right to left, keeping a count of every value seen so far; then "how many seen values are greater than x" is the question at each index, and a Fenwick tree answers it in O(log V).',
    bruteForce: 'For each query, scan every later element and count the strictly greater ones: O(n·q). With the original limits (n ≤ 10^4, q ≤ 100) that is at most a million comparisons, which is fine in practice; it only falls behind when there are many queries.',
    optimal: 'Sweep right to left with a Fenwick tree over values: at each index, count seen values ≤ arr[i] with a prefix query, subtract from the number seen, then add arr[i]. Every index is answered in O(log V), so all queries together cost O(n log V + q). For the original\'s small query count the gain is modest; it is the method that scales.',
    edgeCases: ['Equal values never count: "greater" is strict, so an array of equal numbers answers 0 everywhere.', 'The last index has nothing to its right, so its answer is always 0.', 'The same index may be queried more than once; each copy gets the same answer.', 'A single element: the only possible query is index 0, answer 0.'],
    mistakes: ['Counting elements greater than or equal (>=) instead of strictly greater.', 'Sweeping left to right with the tree, which counts elements on the wrong side.', 'Forgetting that the number of values to the right of i is n − 1 − i, not n − i.', 'Starting a Fenwick tree at index 0: v & -v is 0 there and the loop never ends.'],
    hints: ['For one query, what does the simplest loop look like, and what does it cost for q queries?', 'If you walked from the right end, which values would you have already seen when you reach index i?', 'Counting "at most x" is a prefix sum over values. Which structure keeps prefix sums while values are added?'],
    interview: 'Start with the per-query scan and its cost; with few queries it is a fine answer, and say so. If asked to do better, precompute every index in one right-to-left pass with a Fenwick tree (or merge sort, as in counting inversions) and answer queries by lookup. Mention coordinate compression when values are large.',
  },
  examples: [
    { name: 'Mixed values', raw: { arr: '4, 9, 2, 7, 5, 8', indices: '0, 2, 5' }, why: 'Three queries with 4, 3 and 0 greater elements to the right; the last index has nothing after it.' },
    { name: 'Duplicates', raw: { arr: '9, 3, 9, 1, 10', indices: '1, 0, 1' }, why: 'The 9 at index 0 does not count the later 9 (strictly greater only), and a repeated query gets the same answer.' },
    { name: 'All equal', raw: { arr: '6, 6, 6, 6', indices: '0, 3' }, why: 'Every comparison is a tie, so every answer is 0.' },
    { name: 'One element', raw: { arr: '12', indices: '0' }, why: 'The smallest input: nothing lies to the right.' },
  ],
  generate: genGreater,
};
