import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PathSpan { readonly id: string; readonly parent: string | null; readonly name: string; readonly start: number; readonly end: number }

export function solve(input: { readonly spans: ReadonlyArray<PathSpan> }, rec: Recorder): ReadonlyArray<string> {
  const roots = input.spans.filter((s) => s.parent === null);
  const root = roots[0];
  if (roots.length !== 1 || root === undefined) throw new Error('A trace needs exactly one root span');
  const byId = new Map(input.spans.map((s) => [s.id, s] as const));
  for (const s of input.spans) {
    const seen = new Set<string>();
    let x: PathSpan | undefined = s;
    while (x !== undefined && x.parent !== null) {
      if (seen.has(x.id)) throw new Error('Cycle in span parents');
      seen.add(x.id);
      x = byId.get(x.parent);
    }
  }
  const children = new Map<string, PathSpan[]>();
  for (const s of input.spans) if (s.parent !== null) children.set(s.parent, [...(children.get(s.parent) ?? []), s]);
  const path: string[] = [];
  const visited = new Set<string>();
  let cur: PathSpan | undefined = root;
  while (cur !== undefined) {
    if (visited.has(cur.id)) throw new Error('Cycle in span parents');
    visited.add(cur.id);
    path.push(cur.name);
    const parentEnd = cur.end;
    const waitedOn: PathSpan[] = (children.get(cur.id) ?? []).filter((c) => c.end <= parentEnd);
    const next: PathSpan | undefined = [...waitedOn].sort((a, b) => b.end - a.end || (b.end - b.start) - (a.end - a.start) || (a.name < b.name ? -1 : 1))[0];
    rec.step(`${cur.name}: ${next === undefined ? 'no awaited children — path ends' : `waited longest for ${next.name} (ends ${String(next.end)})`}`, { path: [...path] });
    cur = next;
  }
  return path;
}

const sp = (id: string, parent: string | null, name: string, start: number, end: number): PathSpan => ({ id, parent, name, start, end });
const spans = [
  sp('1', null, 'checkout', 0, 100), sp('2', '1', 'auth', 0, 10), sp('3', '1', 'cart', 10, 40), sp('4', '1', 'pay', 40, 95),
  sp('5', '3', 'db', 15, 35), sp('6', '4', 'fraud', 45, 60), sp('7', '4', 'bank', 50, 90), sp('8', '7', 'tls', 50, 55),
];

export const p145: BankProblem<{ readonly spans: ReadonlyArray<PathSpan> }, ReadonlyArray<string>> = {
  id: 'sd-145',
  source: { number: 145, title: 'Find a Trace Critical Path', section: 'Observability', topics: ['Distributed Tracing', 'Observability', 'Trees', 'Depth First Search'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(145, 'Find a Trace Critical Path', 'Observability'),
  statement:
    'A trace is a tree of spans with start and end times. Starting at the root, follow the child the parent was waiting on last: among children that end no later than the parent (others are detached async work), pick the one that ends latest (ties: longer duration, then name). Continue until a span has no such child. ' +
    'Return the span names on this path. Exactly one root is required and cycles are refused.',
  scenario: 'Checkout takes 100 ms. Which chain of calls actually decided that number? Speeding up anything off the critical path changes nothing for the user.',
  requirements: ['Latest-ending awaited child.', 'Async (outliving) children ignored.', 'One root.'],
  constraints: ['Simplified: one child per level is followed.'],
  input: '{ spans: [{ id, parent, name, start, end }] }',
  output: 'string[]',
  concepts: ['critical path analysis', 'span trees', 'async work', 'latency attribution'],
  prerequisites: ['Problem 142', 'Problem 146'],
  intuition: 'A parent finishes right after its slowest awaited child. Follow that child, then its slowest child, and so on — that chain is where the time went.',
  algorithm: ['Build child lists.', 'From the root, filter children ending ≤ parent end.', 'Follow the latest-ending one.'],
  pseudocode: ['cur = root', 'while cur: path += cur; cur = argmax_end(children(cur) with end <= cur.end)'],
  solve,
  code: [
    { src: "if (roots.length !== 1 || root === undefined) throw new Error('A trace needs exactly one root span');", what: 'Requires one root.', why: 'Multiple roots mean spans from different traces or lost parents.', how: 'Count null parents.' },
    { src: 'if (visited.has(cur.id)) throw new Error', what: 'Cycle guard.', why: 'Corrupt parent ids could loop forever.', how: 'Track visited spans.' },
    { src: 'const waitedOn: PathSpan[] = (children.get(cur.id) ?? []).filter((c) => c.end <= parentEnd);', what: 'Ignores detached work.', why: 'A fire-and-forget child that outlives its parent did not delay it.', how: 'End within the parent.' },
    { src: 'const next: PathSpan | undefined = [...waitedOn].sort((a, b) => b.end - a.end || (b.end - b.start) - (a.end - a.start) || (a.name < b.name ? -1 : 1))[0];', what: 'Picks the bottleneck child.', why: 'The last child to finish is what the parent was waiting for.', how: 'Latest end, then longest, then name.', alternative: 'A full critical-path algorithm walks backwards and can switch between sequential children.' },
  ],
  sample: { spans },
  cases: [
    { name: 'checkout trace', kind: 'example', input: { spans }, expected: ['checkout', 'pay', 'bank', 'tls'], why: 'pay ends at 95, bank at 90 inside it.' },
    { name: 'single span', kind: 'edge', input: { spans: [sp('r', null, 'root', 0, 5)] }, expected: ['root'], why: 'No children.' },
    { name: 'async child outlives the parent', kind: 'failure', input: { spans: [sp('r', null, 'root', 0, 100), sp('w', 'r', 'work', 0, 98), sp('e', 'r', 'async-email', 10, 300)] }, expected: ['root', 'work'], why: 'Naively following the latest end would blame the email, which the request never waited for.' },
  ],
  invalid: [{ name: 'two roots', input: { spans: [sp('a', null, 'a', 0, 1), sp('b', null, 'b', 0, 1)] }, error: 'exactly one root', why: 'Not one trace.' }, { name: 'parent cycle', input: { spans: [sp('r', null, 'root', 0, 10), sp('a', 'b', 'a', 1, 2), sp('b', 'a', 'b', 2, 3)] }, error: 'Cycle', why: 'a and b name each other as parent: corrupt ids, refused as the statement promises.' }],
  failureScenarios: ['Async spans mistaken for bottlenecks (the failure case).', 'Clock skew between hosts distorts child end times.'],
  alternatives: [
    { name: 'Self-time ranking (problem 146)', tradeoff: 'Finds expensive spans; ignores whether they were on the path.' },
    { name: 'Flame graphs', tradeoff: 'Whole picture; harder to read for one request.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: '' },
  mistakes: ['Following the longest child instead of the latest-ending.', 'Including async children.', 'Stopping at the first level.'],
  hints: ['Which children did the parent wait for?', 'Which finished last?', 'Repeat from there.'],
  practice: ['Return the time spent on the path in each span’s own work.', 'Handle sequential children with backward walking.'],
  assessment: [
    { competency: 'predictive', prompt: 'Parent 0–50; children A 0–45, B 0–30. Next on path?', options: ['A', 'B'], answer: 0, why: 'Ends latest.' },
    { competency: 'conceptual', prompt: 'Why does optimising a span off the critical path not reduce latency?', answer: 'The parent still waits for the critical child, so finishing other work sooner changes nothing.', why: 'Bottleneck.' },
  ],
};
