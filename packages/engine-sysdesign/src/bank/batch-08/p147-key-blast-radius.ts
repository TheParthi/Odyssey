import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BlastInput {
  /** parent key encrypts (wraps) child key. */
  readonly wraps: ReadonlyArray<{ readonly parent: string; readonly child: string }>;
  /** Each data object is encrypted with one data key. */
  readonly data: ReadonlyArray<{ readonly object: string; readonly key: string }>;
  readonly compromised: string;
}

export interface BlastOutput {
  readonly keys: ReadonlyArray<string>;
  readonly objects: ReadonlyArray<string>;
}

export function solve(input: BlastInput, rec: Recorder): BlastOutput {
  const children = new Map<string, string[]>();
  const known = new Set<string>();
  for (const w of input.wraps) {
    children.set(w.parent, [...(children.get(w.parent) ?? []), w.child]);
    known.add(w.parent);
    known.add(w.child);
  }
  for (const d of input.data) known.add(d.key);
  if (!known.has(input.compromised)) throw new Error(`Unknown key ${input.compromised}`);
  const reached = new Set([input.compromised]);
  const stack = [input.compromised];
  while (stack.length > 0) {
    const k = stack.pop() ?? '';
    for (const c of children.get(k) ?? []) {
      if (reached.has(c)) continue;
      reached.add(c);
      stack.push(c);
      rec.step(`${k} unwraps ${c}`, { reached: [...reached] });
    }
  }
  const objects = input.data.filter((d) => reached.has(d.key)).map((d) => d.object).sort();
  rec.step(`Exposed: ${String(reached.size)} key(s), ${String(objects.length)} object(s)`, { objects });
  return { keys: [...reached].sort(), objects };
}

const wraps = [
  { parent: 'root', child: 'kek-eu' }, { parent: 'root', child: 'kek-us' },
  { parent: 'kek-eu', child: 'dek1' }, { parent: 'kek-eu', child: 'dek2' }, { parent: 'kek-us', child: 'dek3' },
];
const data = [{ object: 'a', key: 'dek1' }, { object: 'b', key: 'dek2' }, { object: 'c', key: 'dek3' }, { object: 'd', key: 'dek1' }];

export const p147: BankProblem<BlastInput, BlastOutput> = {
  id: 'sd-147',
  source: { number: 147, title: 'Analyze Encryption-Key Blast Radius', section: 'Security', topics: ['Encryption at Rest', 'Envelope Encryption', 'Graphs', 'Security'], difficulty: 'Medium', access: 'free' },
  credit: credit(147, 'Analyze Encryption-Key Blast Radius', 'Security'),
  statement:
    'With envelope encryption, data keys (DEKs) encrypt data and key-encryption keys (KEKs) encrypt other keys. Anyone holding a key can unwrap every key beneath it. Given the wrap relationships, which data key encrypts each object, and one compromised key, return every key the attacker can obtain and every object they can decrypt (both sorted).',
  scenario: 'A regional key is leaked in a misconfigured backup. Security must tell legal exactly which customer files are exposed — and show why a single master key for everything would have been worse.',
  requirements: ['Reachability downward only (children, grandchildren …).', 'Include the compromised key itself.', 'Refuse unknown keys.'],
  constraints: ['Wrapped key material is assumed to be available to the attacker (e.g. stored next to the data).'],
  input: '{ wraps: [{ parent, child }], data: [{ object, key }], compromised }',
  output: '{ keys[], objects[] }',
  concepts: ['envelope encryption', 'key hierarchy', 'blast radius', 'graph reachability'],
  prerequisites: ['DFS / BFS'],
  intuition: 'A key hierarchy is a tree: leaking a node leaks its whole subtree. Smaller subtrees, smaller incidents.',
  algorithm: ['Build parent → children.', 'Depth-first search from the compromised key.', 'Collect objects whose key was reached.'],
  pseudocode: ['reached = dfs(compromised, children)', 'objects = [o for o in data if o.key in reached]'],
  solve,
  code: [
    { src: 'children.set(w.parent, [...(children.get(w.parent) ?? []), w.child]);', what: 'Builds the key graph.', why: 'Exposure flows from a key to everything it wraps.', how: 'Adjacency list.' },
    { src: 'if (reached.has(c)) continue;', what: 'Visits each key once.', why: 'Shared or cyclic wraps must not loop forever.', how: 'A visited set.' },
    { src: 'const objects = input.data.filter((d) => reached.has(d.key)).map((d) => d.object).sort();', what: 'Exposed data.', why: 'This is what the incident report needs.', how: 'Objects whose data key was reached.' },
    { src: "return { keys: [...reached].sort(), objects };", what: 'The blast radius.', why: 'Drives which keys to rotate and which data to re-encrypt.', how: 'Sorted lists.', alternative: 'Keeping the root in an HSM that never exports it makes a root leak far less likely.' },
  ],
  sample: { wraps, data, compromised: 'kek-eu' },
  cases: [
    { name: 'regional key leaked', kind: 'example', input: { wraps, data, compromised: 'kek-eu' }, expected: { keys: ['dek1', 'dek2', 'kek-eu'], objects: ['a', 'b', 'd'] }, why: 'EU subtree only; c is safe.' },
    { name: 'one data key leaked', kind: 'edge', input: { wraps, data, compromised: 'dek3' }, expected: { keys: ['dek3'], objects: ['c'] }, why: 'Smallest possible radius.' },
    { name: 'root key leaked', kind: 'failure', input: { wraps, data, compromised: 'root' }, expected: { keys: ['dek1', 'dek2', 'dek3', 'kek-eu', 'kek-us', 'root'], objects: ['a', 'b', 'c', 'd'] }, why: 'Everything is exposed — why roots live in hardware and are never exported.' },
  ],
  invalid: [{ name: 'unknown key', input: { wraps, data, compromised: 'kek-apac' }, error: 'Unknown key', why: 'Not in the hierarchy.' }],
  failureScenarios: ['A root compromise exposes all data (the failure case).', 'Reusing one DEK for many objects widens each DEK’s blast radius.'],
  alternatives: [
    { name: 'One key per tenant', tradeoff: 'Tenant-sized blast radius; more keys to manage.' },
    { name: 'Single key for everything', tradeoff: 'Simple; any leak exposes all data.' },
  ],
  complexity: { time: 'O(keys + wraps + objects)', space: 'O(keys)', note: '' },
  mistakes: ['Following wraps upward.', 'Forgetting the compromised key itself.', 'Looping on shared keys.'],
  hints: ['What can the leaked key decrypt directly?', 'And what can those keys decrypt?', 'Which objects use any of them?'],
  practice: ['Add per-object DEKs and recompute the radius of kek-eu.', 'List the keys to rotate after the regional leak.'],
  assessment: [
    { competency: 'predictive', prompt: 'kek-us leaked in the sample. Objects?', options: ['c', 'a, b, d', 'all'], answer: 0, why: 'Only dek3 is beneath it.' },
    { competency: 'conceptual', prompt: 'Why use many data keys instead of one?', answer: 'Each leak then exposes only the data under that key, and rotation is cheaper.', why: 'Blast radius.' },
  ],
};
