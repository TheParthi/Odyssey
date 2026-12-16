import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TimedSpan { readonly id: string; readonly parent: string | null; readonly name: string; readonly start: number; readonly end: number }

export function solve(input: { readonly spans: ReadonlyArray<TimedSpan> }, rec: Recorder): ReadonlyArray<readonly [string, number]> {
  for (const s of input.spans) if (s.end < s.start) throw new Error(`Span ${s.name} ends before it starts`);
  return input.spans.map((s) => {
    const kids = input.spans
      .filter((c) => c.parent === s.id)
      .map((c) => [Math.max(c.start, s.start), Math.min(c.end, s.end)] as const)
      .filter(([a, b]) => b > a)
      .sort((x, y) => x[0] - y[0]);
    let covered = 0;
    let curStart = -Infinity;
    let curEnd = -Infinity;
    for (const [a, b] of kids) {
      if (a > curEnd) { if (curEnd > curStart) covered += curEnd - curStart; curStart = a; curEnd = b; }
      else curEnd = Math.max(curEnd, b);
    }
    if (curEnd > curStart) covered += curEnd - curStart;
    const exclusive = s.end - s.start - covered;
    rec.step(`${s.name}: duration ${String(s.end - s.start)} − children union ${String(covered)} = ${String(exclusive)}`, { exclusive });
    return [s.name, exclusive] as const;
  });
}

const sp = (id: string, parent: string | null, name: string, start: number, end: number): TimedSpan => ({ id, parent, name, start, end });
const spans = [sp('r', null, 'root', 0, 100), sp('a', 'r', 'A', 10, 40), sp('b', 'r', 'B', 30, 60), sp('c', 'r', 'C', 90, 120), sp('b1', 'b', 'B1', 35, 45)];

export const p146: BankProblem<{ readonly spans: ReadonlyArray<TimedSpan> }, ReadonlyArray<readonly [string, number]>> = {
  id: 'sd-146',
  source: { number: 146, title: 'Calculate Trace Span Exclusive Time', section: 'Observability', topics: ['Distributed Tracing', 'Observability', 'Intervals', 'Sorting'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(146, 'Calculate Trace Span Exclusive Time', 'Observability'),
  statement:
    'A span’s exclusive (self) time is its duration minus the time covered by its direct children. Children may run in parallel (overlap) or stick out past the parent; clip each child to the parent, merge overlapping intervals, and subtract the union’s length. ' +
    'Return [name, exclusive time] for every span in input order. A span ending before it starts is refused.',
  scenario: 'A profiler says the API handler took 100 ms, but its database calls took 120 ms in total. Self-time explains how both can be true and where the handler’s own time went.',
  requirements: ['Clip to the parent.', 'Merge overlaps.', 'Input order output.'],
  constraints: ['Only direct children are subtracted.'],
  input: '{ spans: [{ id, parent, name, start, end }] }',
  output: '[name, exclusive][]',
  concepts: ['self time vs total time', 'interval union', 'parallel child spans', 'profiling'],
  prerequisites: ['Merge intervals', 'Problem 145'],
  intuition: 'Lay the children on the parent’s timeline and shade the time any child is running. Whatever is left unshaded is the parent working on its own.',
  algorithm: ['Clip children to the parent.', 'Sort by start and merge.', 'Duration − merged length.'],
  pseudocode: ['iv = sorted(clip(children))', 'covered = len(union(iv))', 'self = end − start − covered'],
  solve,
  code: [
    { src: '.map((c) => [Math.max(c.start, s.start), Math.min(c.end, s.end)] as const)', what: 'Clips children.', why: 'Time outside the parent cannot reduce its self-time.', how: 'Intersect with the parent interval.' },
    { src: 'if (a > curEnd) { if (curEnd > curStart) covered += curEnd - curStart; curStart = a; curEnd = b; }', what: 'Closes a merged block.', why: 'Parallel children must not be subtracted twice.', how: 'A gap starts a new block.' },
    { src: 'else curEnd = Math.max(curEnd, b);', what: 'Extends an overlapping block.', why: 'Overlap counts once.', how: 'Take the later end.' },
    { src: 'const exclusive = s.end - s.start - covered;', what: 'The self time.', why: 'Shows where the span itself spent time.', how: 'Duration minus the union.', alternative: 'Some tools split overlapping child time proportionally instead of using the union.' },
  ],
  sample: { spans },
  cases: [
    { name: 'overlapping and overhanging children', kind: 'example', input: { spans }, expected: [['root', 40], ['A', 30], ['B', 20], ['C', 30], ['B1', 10]], why: 'Root: children cover 10–60 and 90–100.' },
    { name: 'single span', kind: 'edge', input: { spans: [sp('x', null, 'X', 5, 12)] }, expected: [['X', 7]], why: 'No children.' },
    { name: 'parallel children', kind: 'failure', input: { spans: [sp('r', null, 'root', 0, 10), sp('x', 'r', 'X', 0, 10), sp('y', 'r', 'Y', 0, 10)] }, expected: [['root', 0], ['X', 10], ['Y', 10]], why: 'Subtracting child durations naively gives −10 ms of self-time.' },
  ],
  invalid: [{ name: 'negative duration', input: { spans: [sp('x', null, 'X', 5, 1)] }, error: 'ends before it starts', why: 'Impossible span.' }],
  failureScenarios: ['Naive subtraction goes negative with parallel children (the failure case).', 'Clock skew makes children appear outside parents.'],
  alternatives: [
    { name: 'Total time only', tradeoff: 'Simple; double-counts nested work.' },
    { name: 'Sampling profilers', tradeoff: 'True CPU self-time; no cross-service view.' },
  ],
  complexity: { time: 'O(n² + n log n)', space: 'O(n)', note: 'Grouping children by parent first makes it O(n log n).' },
  mistakes: ['Subtracting child durations directly.', 'Not clipping overhanging children.', 'Including grandchildren.'],
  hints: ['When is at least one child running?', 'Do children overlap?', 'What part sticks out of the parent?'],
  practice: ['Group children by parent in one pass.', 'Compute self-time per service.'],
  assessment: [
    { competency: 'predictive', prompt: 'Parent 0–20; children 0–10 and 5–15. Self time?', options: ['5', '0', '−5'], answer: 0, why: 'Union 0–15.' },
    { competency: 'conceptual', prompt: 'Why merge child intervals before subtracting?', answer: 'Parallel children overlap in time, and that time was only spent once from the parent’s point of view.', why: 'Union length.' },
  ],
};
