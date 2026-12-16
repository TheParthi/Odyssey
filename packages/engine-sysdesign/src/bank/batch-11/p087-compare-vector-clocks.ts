import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type Clock = Readonly<Record<string, number>>;

export interface CompareInput { readonly a: Clock; readonly b: Clock }

export function solve(input: CompareInput, rec: Recorder): 'before' | 'after' | 'equal' | 'concurrent' {
  for (const c of [input.a, input.b]) for (const v of Object.values(c)) if (!Number.isInteger(v) || v < 0) throw new Error('Counters must be non-negative integers');
  let aLess = false;
  let bLess = false;
  for (const node of new Set([...Object.keys(input.a), ...Object.keys(input.b)])) {
    const x = input.a[node] ?? 0;
    const y = input.b[node] ?? 0;
    if (x < y) aLess = true;
    if (y < x) bLess = true;
    rec.step(`${node}: a=${String(x)} b=${String(y)}`, { node, x, y });
  }
  const verdict = aLess && bLess ? 'concurrent' : aLess ? 'before' : bLess ? 'after' : 'equal';
  rec.step(`a is ${verdict} b`, { verdict });
  return verdict;
}

export const p087: BankProblem<CompareInput, 'before' | 'after' | 'equal' | 'concurrent'> = {
  id: 'sd-087',
  source: { number: 87, title: 'Compare Two Vector Clocks', section: 'Distributed System Concepts', topics: ['Vector Clocks', 'Causality', 'Distributed Systems'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(87, 'Compare Two Vector Clocks', 'Distributed System Concepts'),
  statement:
    'A vector clock maps node ids to counters (missing = 0). Clock a happened "before" b if every entry of a ≤ b’s and at least one is smaller; "after" if the reverse; "equal" if all match; otherwise "concurrent" (neither saw the other). Return the relation of a to b.',
  scenario: 'Two phones edit the same shopping list offline. On sync, the server must tell whether one edit already includes the other or whether they conflict and need merging.',
  requirements: ['Missing entries are 0.', 'Four outcomes.', 'Bad counters refused.'],
  constraints: ['Counters are non-negative integers.'],
  input: '{ a, b }',
  output: '"before" | "after" | "equal" | "concurrent"',
  concepts: ['happened-before', 'vector clocks', 'concurrent updates', 'siblings / conflicts'],
  prerequisites: ['Problem 82 (Lamport clocks)'],
  intuition: 'Each entry says how much of that node’s history you have seen. If you have seen everything the other has, and more, you came after.',
  algorithm: ['Union of nodes.', 'Track whether a is ever smaller and whether b is ever smaller.', 'Both → concurrent.'],
  pseudocode: ['for n in keys(a) ∪ keys(b): compare a[n], b[n]', 'both less somewhere → concurrent'],
  solve,
  code: [
    { src: 'for (const node of new Set([...Object.keys(input.a), ...Object.keys(input.b)])) {', what: 'All nodes from both clocks.', why: 'A node missing on one side still matters.', how: 'Union of both key sets.' },
    { src: 'const x = input.a[node] ?? 0;', what: 'Missing means zero.', why: 'That clock has seen no events from the node.', how: 'Default to 0.' },
    { src: 'if (x < y) aLess = true;', what: 'Records that b knows more here.', why: 'One smaller entry is enough to rule out “after”.', how: 'Sets the aLess flag.' },
    { src: "const verdict = aLess && bLess ? 'concurrent' : aLess ? 'before' : bLess ? 'after' : 'equal';", what: 'The relation.', why: 'Partial order: some pairs are incomparable.', how: 'From the two flags.', alternative: 'Lamport timestamps give a total order but cannot detect concurrency.' },
  ],
  sample: { a: { A: 2, B: 1 }, b: { A: 2, B: 3, C: 1 } },
  cases: [
    { name: 'a before b', kind: 'example', input: { a: { A: 2, B: 1 }, b: { A: 2, B: 3, C: 1 } }, expected: 'before', why: 'b has seen everything a has, and more.' },
    { name: 'a after b', kind: 'example', input: { a: { A: 3, B: 1 }, b: { A: 1 } }, expected: 'after', why: 'Reverse.' },
    { name: 'two empty clocks', kind: 'edge', input: { a: {}, b: { A: 0 } }, expected: 'equal', why: 'Zero entries match missing ones.' },
    { name: 'offline edits on two phones', kind: 'failure', input: { a: { A: 1 }, b: { B: 1 } }, expected: 'concurrent', why: 'Neither saw the other: a real conflict. Last-writer-wins here would silently drop one edit.' },
  ],
  invalid: [{ name: 'negative counter', input: { a: { A: -1 }, b: {} }, error: 'non-negative integers', why: 'Counters only grow from 0.' }],
  failureScenarios: ['Resolving concurrent clocks with wall-clock timestamps loses updates (the failure case).', 'Clocks grow with the number of writers.'],
  alternatives: [
    { name: 'Dotted version vectors', tradeoff: 'Accurate per-key causality with fewer false conflicts; more complex.' },
    { name: 'Last-writer-wins timestamps', tradeoff: 'Tiny metadata; silently drops concurrent writes.' },
  ],
  complexity: { time: 'O(nodes)', space: 'O(nodes)', note: '' },
  mistakes: ['Ignoring nodes present in only one clock.', 'Calling incomparable clocks equal.', 'Comparing sums.'],
  hints: ['Is a ever bigger than b?', 'Is b ever bigger than a?', 'What if both?'],
  practice: ['Merge two concurrent clocks.', 'Explain why sums of entries cannot decide causality.'],
  assessment: [
    { competency: 'predictive', prompt: '{A:2,B:0} vs {A:1,B:1}?', options: ['concurrent', 'after', 'before'], answer: 0, why: 'A bigger in a, B bigger in b.' },
    { competency: 'conceptual', prompt: 'What does “concurrent” mean for two vector clocks?', answer: 'Neither event could have known about the other, so they may conflict and need merging.', why: 'Causality.' },
  ],
};
