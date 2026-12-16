import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface StripeInput {
  /** Data fragments per stripe. */
  readonly k: number;
  /** Parity fragments per stripe; any k of the k + m fragments rebuild the data. */
  readonly m: number;
  /** Per stripe, per fragment: true if the fragment is readable. */
  readonly stripes: ReadonlyArray<ReadonlyArray<boolean>>;
}

export type Health = 'healthy' | 'degraded' | 'at-risk' | 'lost';

export interface StripeOutput {
  readonly health: ReadonlyArray<Health>;
  readonly storageOverhead: number;
  readonly counts: Readonly<Record<Health, number>>;
}

export function solve(input: StripeInput, rec: Recorder): StripeOutput {
  const { k, m } = input;
  if (!Number.isInteger(k) || !Number.isInteger(m) || k < 1 || m < 0) throw new Error('k must be ≥ 1 and m ≥ 0, whole numbers');
  const counts: Record<Health, number> = { healthy: 0, degraded: 0, 'at-risk': 0, lost: 0 };
  const health = input.stripes.map((s, i) => {
    if (s.length !== k + m) throw new Error(`Stripe ${String(i)} has ${String(s.length)} fragments, expected ${String(k + m)}`);
    const lostCount = s.filter((ok) => !ok).length;
    const h: Health = lostCount === 0 ? 'healthy' : lostCount > m ? 'lost' : lostCount === m ? 'at-risk' : 'degraded';
    counts[h]++;
    rec.step(`Stripe ${String(i)}: ${String(lostCount)} of ${String(k + m)} fragments unreadable, tolerance ${String(m)} → ${h}`, { stripe: i, lostCount, h });
    return h;
  });
  const storageOverhead = (k + m) / k;
  rec.step(`Storage overhead (k + m) / k = ${storageOverhead.toFixed(2)}×`, { storageOverhead, counts });
  return { health, storageOverhead, counts };
}

export const p074: BankProblem<StripeInput, StripeOutput> = {
  id: 'sd-074',
  source: { number: 74, title: 'Analyze Erasure-Coded Stripe Health', section: 'Storage Systems', topics: ['Erasure Coding', 'Reliability', 'Capacity'], difficulty: 'Medium', access: 'free' },
  credit: credit(74, 'Analyze Erasure-Coded Stripe Health', 'Storage Systems'),
  statement:
    'Data is stored in stripes of k data fragments plus m parity fragments; any k readable fragments rebuild the stripe. Classify each stripe: healthy (nothing lost), degraded (some lost, still more than one spare), at-risk (exactly m lost: one more loss destroys it), lost (more than m lost). ' +
    'Also report the storage overhead (k + m) / k and counts per class.',
  scenario: 'An object store uses (6, 3) erasure coding. After two disks fail in one rack, operations must know which stripes to repair first — the ones one failure away from data loss.',
  requirements: ['Classify by number of unreadable fragments versus m.', 'Every stripe must have k + m fragments.', 'm = 0 is allowed (no redundancy).'],
  constraints: ['Which fragments are lost does not matter for an MDS code like Reed–Solomon; only how many.'],
  input: '{ k, m, stripes: boolean[][] }',
  output: '{ health[], storageOverhead, counts }',
  concepts: ['(k, m) erasure codes', 'fault tolerance m', 'repair priority', 'storage overhead vs replication'],
  prerequisites: ['Problem 73 (XOR parity)'],
  intuition: 'A stripe can lose up to m pieces. What matters operationally is how many more losses each stripe can absorb.',
  algorithm: ['For each stripe count unreadable fragments.', '0 → healthy; < m → degraded; = m → at-risk; > m → lost.', 'Overhead = (k + m) / k.'],
  pseudocode: ['lost = count(not ok)', 'h = lost == 0 ? healthy : lost > m ? lost : lost == m ? at-risk : degraded'],
  solve,
  code: [
    { src: 'const lostCount = s.filter((ok) => !ok).length;', what: 'Counts unreadable fragments.', why: 'With an MDS code only the count matters.', how: 'false means unreadable.' },
    { src: "const h: Health = lostCount === 0 ? 'healthy' : lostCount > m ? 'lost' : lostCount === m ? 'at-risk' : 'degraded';", what: 'The classification.', why: 'Repair order: at-risk first, then degraded.', how: 'Lost is checked before at-risk so m = 0 classifies correctly.' },
    { src: 'counts[h]++;', what: 'Tallies classes.', why: 'A dashboard needs the totals.', how: 'Indexed by class name.' },
    { src: 'const storageOverhead = (k + m) / k;', what: 'Raw bytes stored per byte of data.', why: 'Compares with 3× for triple replication.', how: '(6, 3) gives 1.5×.', alternative: 'Triple replication: 3× overhead, survives 2 losses, trivial reads and repairs.' },
  ],
  sample: { k: 6, m: 3, stripes: [[true, true, true, true, true, true, true, true, true], [false, true, true, true, true, true, true, true, true], [false, false, false, true, true, true, true, true, true], [false, false, false, false, true, true, true, true, true]] },
  cases: [
    { name: 'four stripes, four states', kind: 'example', input: { k: 6, m: 3, stripes: [[true, true, true, true, true, true, true, true, true], [false, true, true, true, true, true, true, true, true], [false, false, false, true, true, true, true, true, true], [false, false, false, false, true, true, true, true, true]] }, expected: { health: ['healthy', 'degraded', 'at-risk', 'lost'], storageOverhead: 1.5, counts: { healthy: 1, degraded: 1, 'at-risk': 1, lost: 1 } }, why: '0, 1, 3, 4 losses with m = 3.' },
    { name: 'no redundancy', kind: 'failure', input: { k: 2, m: 0, stripes: [[true, true], [true, false]] }, expected: { health: ['healthy', 'lost'], storageOverhead: 1, counts: { healthy: 1, degraded: 0, 'at-risk': 0, lost: 1 } }, why: 'Any loss is data loss.' },
    { name: 'm = 1 degrades straight to at-risk', kind: 'edge', input: { k: 3, m: 1, stripes: [[true, true, false, true]] }, expected: { health: ['at-risk'], storageOverhead: 4 / 3, counts: { healthy: 0, degraded: 0, 'at-risk': 1, lost: 0 } }, why: 'With one parity, one loss leaves no margin.' },
  ],
  invalid: [{ name: 'wrong fragment count', input: { k: 2, m: 1, stripes: [[true, true]] }, error: 'expected 3', why: 'Malformed stripe.' }],
  failureScenarios: ['Correlated failures (one rack holding several fragments of the same stripe) turn degraded into lost at once — place fragments across failure domains.', 'Slow repairs let at-risk stripes accumulate.'],
  alternatives: [
    { name: 'Replication', tradeoff: 'Higher overhead, cheaper reads and repairs.' },
    { name: 'Locally repairable codes', tradeoff: 'Repair reads fewer fragments; slightly more overhead.' },
  ],
  complexity: { time: 'O(stripes × (k + m))', space: 'O(stripes)', note: '' },
  mistakes: ['Treating m lost as safe.', 'Comparing with k instead of m.', 'Ignoring m = 0.'],
  hints: ['How many fragments can a stripe lose?', 'How many has it lost?', 'How close is it to the edge?'],
  practice: ['Compare (10, 4) with 3× replication: overhead and tolerance.', 'Given 12 racks, place a (6, 3) stripe so a rack failure loses at most one fragment.'],
  assessment: [
    { competency: 'predictive', prompt: '(4, 2) stripe with 2 unreadable fragments?', options: ['degraded', 'at-risk', 'lost'], answer: 1, why: 'Exactly m lost.' },
    { competency: 'conceptual', prompt: 'Why repair at-risk stripes before degraded ones?', answer: 'One more failure destroys an at-risk stripe; degraded stripes still have spare tolerance.', why: 'Repair priority.' },
  ],
  equal: approx(1e-9),
};
