import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ReshardInput {
  readonly keys: ReadonlyArray<number>;
  readonly from: number;
  readonly to: number;
  readonly scheme: 'modulo' | 'range';
  /** Key space [0, space) for range partitioning. */
  readonly space?: number;
}

export interface ReshardOutput {
  readonly moved: number;
  readonly fraction: number;
  readonly movedKeys: ReadonlyArray<number>;
}

export function solve(input: ReshardInput, rec: Recorder): ReshardOutput {
  if (!Number.isInteger(input.from) || !Number.isInteger(input.to) || input.from < 1 || input.to < 1) throw new Error('Shard counts must be positive integers');
  const space = input.space ?? 0;
  if (input.scheme === 'range' && space < 1) throw new Error('Range partitioning needs a key space');
  const shardOf = (k: number, n: number): number => {
    if (input.scheme === 'modulo') return k % n;
    if (k < 0 || k >= space) throw new Error(`Key ${String(k)} is outside the key space`);
    return Math.floor((k * n) / space);
  };
  const movedKeys: number[] = [];
  for (const k of input.keys) {
    const a = shardOf(k, input.from);
    const b = shardOf(k, input.to);
    if (a !== b) movedKeys.push(k);
    rec.step(`key ${String(k)}: shard ${String(a)} → ${String(b)}${a !== b ? ' (moves)' : ''}`, { k, a, b });
  }
  const fraction = input.keys.length === 0 ? 0 : movedKeys.length / input.keys.length;
  return { moved: movedKeys.length, fraction, movedKeys };
}

const keys = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const p066: BankProblem<ReshardInput, ReshardOutput> = {
  id: 'sd-066',
  source: { number: 66, title: 'Count Keys Moved by Resharding', section: 'Databases', topics: ['Sharding', 'Partitioning', 'Migration'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(66, 'Count Keys Moved by Resharding', 'Databases'),
  statement:
    'A table is split across shards. Under "modulo" a key lives on shard key % n; under "range" with key space [0, space) it lives on shard floor(key × n / space). Going from `from` shards to `to` shards, list the keys whose shard changes, how many there are and what fraction of all keys that is.',
  scenario: 'The database grows from three shards to four. Every key that changes shard must be copied over the network while traffic continues, so the scheme decides whether that is a quarter or most of the data.',
  requirements: ['Both schemes.', 'Keys reported in input order.', 'Bad shard counts and out-of-space keys refused.'],
  constraints: ['Integer keys.'],
  input: '{ keys, from, to, scheme, space? }',
  output: '{ moved, fraction, movedKeys }',
  concepts: ['hash vs range partitioning', 'data movement on resharding', 'consistent hashing motivation', 'online migration'],
  prerequisites: ['Consistent hashing basics'],
  intuition: 'With modulo, changing n reshuffles almost everything because each key’s remainder changes. With ranges, boundaries shift a little and only keys near them move.',
  algorithm: ['For each key compute old and new shard.', 'Collect keys where they differ.'],
  pseudocode: ['moved = [k for k in keys if shard(k, from) != shard(k, to)]'],
  solve,
  code: [
    { src: "if (input.scheme === 'modulo') return k % n;", what: 'Hash-style placement.', why: 'Even spread, but tied to n.', how: 'The key modulo the shard count.' },
    { src: 'return Math.floor((k * n) / space);', what: 'Range placement.', why: 'Contiguous ranges keep neighbours together and move fewer keys.', how: 'Scale the key into n equal ranges.' },
    { src: 'if (a !== b) movedKeys.push(k);', what: 'Detects a move.', why: 'Each move is a network copy during migration.', how: 'Compare old and new shard.' },
    { src: 'const fraction = input.keys.length === 0 ? 0 : movedKeys.length / input.keys.length;', what: 'Share of data moved.', why: 'Migration time scales with it.', how: 'Guarded against no keys.', alternative: 'Consistent hashing moves about 1/(n+1) of keys when adding a node.' },
  ],
  sample: { keys, from: 3, to: 4, scheme: 'range', space: 12 },
  cases: [
    { name: 'range 3 → 4', kind: 'example', input: { keys, from: 3, to: 4, scheme: 'range', space: 12 }, expected: { moved: 6, fraction: 0.5, movedKeys: [3, 6, 7, 9, 10, 11] }, why: 'Boundaries move from 4/8 to 3/6/9.' },
    { name: 'same shard count', kind: 'edge', input: { keys, from: 4, to: 4, scheme: 'modulo' }, expected: { moved: 0, fraction: 0, movedKeys: [] }, why: 'Nothing changes.' },
    { name: 'modulo 3 → 4', kind: 'failure', input: { keys, from: 3, to: 4, scheme: 'modulo' }, expected: { moved: 9, fraction: 0.75, movedKeys: [3, 4, 5, 6, 7, 8, 9, 10, 11] }, why: 'Adding one shard moves three quarters of the data — the reason systems use consistent hashing or fixed virtual partitions.' },
  ],
  invalid: [{ name: 'zero shards', input: { keys, from: 0, to: 2, scheme: 'modulo' }, error: 'positive integers', why: 'Cannot divide by zero shards.' }],
  failureScenarios: ['Modulo resharding moves most data at once (the failure case).', 'Range partitioning with skewed keys leaves hot shards.'],
  alternatives: [
    { name: 'Fixed virtual partitions', tradeoff: 'Move whole partitions; needs a partition map.' },
    { name: 'Consistent hashing', tradeoff: 'Minimal movement; uneven without virtual nodes.' },
  ],
  complexity: { time: 'O(keys)', space: 'O(moved)', note: '' },
  mistakes: ['Assuming only 1/n of keys move under modulo.', 'Off-by-one at range boundaries.', 'Ignoring keys outside the space.'],
  hints: ['Where does each key live before?', 'And after?', 'What fraction differs?'],
  practice: ['Compute modulo 4 → 8 and explain why exactly half move.', 'Add a consistent-hashing scheme.'],
  assessment: [
    { competency: 'predictive', prompt: 'Modulo 2 → 4, keys 0..7. How many move?', options: ['4', '2', '6'], answer: 0, why: 'k%4 differs from k%2 for 2,3,6,7.' },
    { competency: 'conceptual', prompt: 'Why does doubling shards under modulo move exactly half the keys?', answer: 'k % 2n equals k % n for half the keys and k % n + n for the other half.', why: 'Remainders split.' },
  ],
};
