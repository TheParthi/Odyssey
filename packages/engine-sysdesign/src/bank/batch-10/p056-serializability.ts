import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ScheduleInput {
  readonly ops: ReadonlyArray<{ readonly txn: string; readonly op: 'r' | 'w'; readonly item: string }>;
}

export interface ScheduleOutput {
  readonly edges: ReadonlyArray<string>;
  readonly serializable: boolean;
  readonly order: ReadonlyArray<string> | null;
}

export function solve(input: ScheduleInput, rec: Recorder): ScheduleOutput {
  const txns = new Set<string>();
  const edges = new Set<string>();
  input.ops.forEach((a, i) => {
    if (a.op !== 'r' && a.op !== 'w') throw new Error(`Unknown operation ${String(a.op)}`);
    txns.add(a.txn);
    for (const b of input.ops.slice(i + 1)) {
      if (b.txn !== a.txn && b.item === a.item && (a.op === 'w' || b.op === 'w')) {
        const e = `${a.txn}->${b.txn}`;
        if (!edges.has(e)) rec.step(`${a.op}${a.txn}(${a.item}) before ${b.op}${b.txn}(${b.item}) conflict → edge ${e}`, { e });
        edges.add(e);
      }
    }
  });
  const indeg = new Map([...txns].map((t) => [t, 0]));
  for (const e of edges) { const to = e.split('->')[1] ?? ''; indeg.set(to, (indeg.get(to) ?? 0) + 1); }
  const order: string[] = [];
  const ready = [...txns].filter((t) => indeg.get(t) === 0).sort();
  while (ready.length > 0) {
    const t = ready.shift() ?? '';
    order.push(t);
    for (const e of edges) {
      const [from, to] = e.split('->');
      if (from !== t || to === undefined) continue;
      indeg.set(to, (indeg.get(to) ?? 0) - 1);
      if (indeg.get(to) === 0) { ready.push(to); ready.sort(); }
    }
  }
  const serializable = order.length === txns.size;
  rec.step(serializable ? `Acyclic: equivalent serial order ${order.join(', ')}` : 'Cycle in the precedence graph: not conflict-serializable', { serializable });
  return { edges: [...edges].sort(), serializable, order: serializable ? order : null };
}

const op = (txn: string, o: 'r' | 'w', item: string) => ({ txn, op: o, item });

export const p056: BankProblem<ScheduleInput, ScheduleOutput> = {
  id: 'sd-056',
  source: { number: 56, title: 'Analyze Transaction Serializability', section: 'Databases', topics: ['ACID', 'Isolation', 'Conflict Serializability', 'Graphs'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(56, 'Analyze Transaction Serializability', 'Databases'),
  statement:
    'Given an interleaved schedule of reads and writes, build the precedence graph: an edge Ti → Tj whenever an operation of Ti comes before a conflicting operation of Tj (same item, different transactions, at least one write). The schedule is conflict-serializable exactly when the graph has no cycle. ' +
    'Return the sorted edges, the verdict and an equivalent serial order (topological, alphabetically first when free) or null.',
  scenario: 'A database promises “serializable” isolation. Checking a recorded interleaving tells whether it really behaved as if transactions ran one at a time.',
  requirements: ['Conflicts: r-w, w-r, w-w on the same item.', 'Topological order with alphabetical tie-break.', 'Unknown operations are refused.'],
  constraints: ['No aborts; all transactions commit.'],
  input: '{ ops: [{ txn, op: r | w, item }] }',
  output: '{ edges[], serializable, order | null }',
  concepts: ['conflict serializability', 'precedence graphs', 'cycle detection', 'isolation anomalies'],
  prerequisites: ['Topological sort', 'Problem 53'],
  intuition: 'Each conflict fixes which transaction must come first in any equivalent serial run. If those constraints loop, no serial order can satisfy them.',
  algorithm: ['Add an edge for every ordered conflicting pair.', 'Topologically sort (Kahn).', 'All nodes sorted ⇔ acyclic.'],
  pseudocode: ['for i < j: if conflict(op[i], op[j]): edge(op[i].txn → op[j].txn)', 'order = kahn(graph); serializable = len(order) == |T|'],
  solve,
  code: [
    { src: "if (b.txn !== a.txn && b.item === a.item && (a.op === 'w' || b.op === 'w')) {", what: 'The conflict test.', why: 'Only conflicting pairs constrain the order; two reads commute.', how: 'Same item, different transactions, one write.' },
    { src: 'const ready = [...txns].filter((t) => indeg.get(t) === 0).sort();', what: 'Transactions with no predecessor.', why: 'They can go first in a serial order.', how: 'In-degree zero.' },
    { src: 'if (indeg.get(to) === 0) { ready.push(to); ready.sort(); }', what: 'Releases successors.', why: 'Kahn’s algorithm builds the order step by step.', how: 'Alphabetical among ready ones.' },
    { src: 'const serializable = order.length === txns.size;', what: 'Cycle detection.', why: 'Nodes on a cycle never reach in-degree zero.', how: 'Compare counts.', alternative: 'Real databases prevent cycles as they happen (locking, SSI) rather than checking afterwards.' },
  ],
  sample: { ops: [op('T1', 'r', 'x'), op('T2', 'w', 'x'), op('T1', 'w', 'y'), op('T2', 'r', 'y')] },
  cases: [
    { name: 'serializable interleaving', kind: 'example', input: { ops: [op('T1', 'r', 'x'), op('T2', 'w', 'x'), op('T1', 'w', 'y'), op('T2', 'r', 'y')] }, expected: { edges: ['T1->T2'], serializable: true, order: ['T1', 'T2'] }, why: 'Every conflict points the same way.' },
    { name: 'only reads', kind: 'edge', input: { ops: [op('T2', 'r', 'x'), op('T1', 'r', 'x')] }, expected: { edges: [], serializable: true, order: ['T1', 'T2'] }, why: 'No conflicts at all.' },
    { name: 'lost update', kind: 'failure', input: { ops: [op('T1', 'r', 'x'), op('T2', 'r', 'x'), op('T1', 'w', 'x'), op('T2', 'w', 'x')] }, expected: { edges: ['T1->T2', 'T2->T1'], serializable: false, order: null }, why: 'Both read the old balance and both write: one update is lost.' },
  ],
  invalid: [{ name: 'unknown operation', input: { ops: [{ txn: 'T1', op: 'x' as 'r', item: 'a' }] }, error: 'Unknown operation', why: 'Only r and w.' }],
  failureScenarios: ['Read-modify-write without locking produces lost updates (the failure case).', 'Snapshot isolation allows some non-serializable schedules (write skew).'],
  alternatives: [
    { name: 'Two-phase locking', tradeoff: 'Guarantees serializability; blocking and deadlocks.' },
    { name: 'Optimistic validation', tradeoff: 'No blocking; aborts on conflict.' },
  ],
  complexity: { time: 'O(n² + T + E)', space: 'O(T + E)', note: 'n operations.' },
  mistakes: ['Adding edges for read-read pairs.', 'Reversing edge direction.', 'Calling any interleaving non-serializable.'],
  hints: ['Which pairs of operations conflict?', 'Which transaction must come first for each?', 'Do the arrows form a loop?'],
  practice: ['Find a schedule that is serializable but not serial.', 'Add a third transaction that creates a cycle of length 3.'],
  assessment: [
    { competency: 'predictive', prompt: 'w1(x) r2(x) w2(y) r1(y). Serializable?', options: ['no', 'yes'], answer: 0, why: 'T1→T2 on x, T2→T1 on y.' },
    { competency: 'conceptual', prompt: 'Why do two reads not create an edge?', answer: 'Swapping two reads never changes what either reads or what is stored.', why: 'Commuting operations.' },
  ],
};
