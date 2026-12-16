import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface ProtoField { readonly number: number; readonly name: string; readonly type: string }

export interface ProtoInput {
  readonly old: ReadonlyArray<ProtoField>;
  readonly next: ReadonlyArray<ProtoField>;
  /** Field numbers reserved in the new schema. */
  readonly reserved: ReadonlyArray<number>;
}

export interface ProtoOutput {
  readonly compatible: boolean;
  readonly errors: ReadonlyArray<string>;
  readonly warnings: ReadonlyArray<string>;
}

export function solve(input: ProtoInput, rec: Recorder): ProtoOutput {
  for (const schema of [input.old, input.next]) {
    if (new Set(schema.map((f) => f.number)).size !== schema.length) throw new Error('Field numbers must be unique within a schema');
  }
  const byNum = new Map(input.next.map((f) => [f.number, f]));
  const reserved = new Set(input.reserved);
  const errors: Array<[number, string]> = [];
  const warnings: Array<[number, string]> = [];
  for (const o of input.old) {
    const n = byNum.get(o.number);
    if (n === undefined) {
      if (!reserved.has(o.number)) errors.push([o.number, `field ${String(o.number)} (${o.name}) removed without reserving its number`]);
    } else {
      if (n.type !== o.type) errors.push([o.number, `field ${String(o.number)} type changed ${o.type} → ${n.type}`]);
      if (n.name !== o.name) warnings.push([o.number, `field ${String(o.number)} renamed ${o.name} → ${n.name} (breaks JSON clients)`]);
    }
    rec.step(`field ${String(o.number)} ${o.name}: ${n === undefined ? (reserved.has(o.number) ? 'removed, number reserved' : 'removed, NOT reserved') : `now ${n.name} ${n.type}`}`, { number: o.number });
  }
  for (const n of input.next) if (reserved.has(n.number)) errors.push([n.number, `field ${String(n.number)} (${n.name}) uses a reserved number`]);
  const order = (xs: Array<[number, string]>) => xs.sort((a, b) => a[0] - b[0]).map(([, m]) => m);
  return { compatible: errors.length === 0, errors: order(errors), warnings: order(warnings) };
}

const old: ProtoField[] = [{ number: 1, name: 'id', type: 'int64' }, { number: 2, name: 'name', type: 'string' }, { number: 3, name: 'email', type: 'string' }];

export const p032: BankProblem<ProtoInput, ProtoOutput> = {
  id: 'sd-032',
  source: { number: 32, title: 'Validate Protobuf Schema Evolution', section: 'Caching', topics: ['gRPC', 'Protobuf', 'Schema Evolution'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(32, 'Validate Protobuf Schema Evolution', 'Caching'),
  statement:
    'Check whether a new version of a protobuf message stays wire-compatible with the old. Errors: a field whose type changed; a removed field whose number is not reserved; a new field that uses a reserved number. Warning: a field renamed with the same number and type (fine for binary, breaks JSON). ' +
    'Messages are sorted by field number. Compatible means no errors.',
  scenario: 'A mobile app from last year still sends the old message format. The server team wants a CI check that rejects schema changes that would make those requests decode wrongly.',
  requirements: ['Rules exactly as stated.', 'Duplicate numbers are refused.', 'Deterministic message order.'],
  constraints: ['Any type change counts as breaking (no wire-type subtleties).'],
  input: '{ old: fields[], next: fields[], reserved: number[] }',
  output: '{ compatible, errors[], warnings[] }',
  concepts: ['field numbers as identity', 'backward/forward compatibility', 'reserved fields', 'schema linting'],
  prerequisites: ['Problem 28 (varints)'],
  intuition: 'On the wire a protobuf field is just its number. Change what a number means, or let someone reuse it, and old and new code disagree silently.',
  algorithm: ['For each old field: missing → must be reserved; present → compare type and name.', 'New fields must avoid reserved numbers.'],
  pseudocode: ['for o in old: n = next[o.number]', '  if not n: error unless reserved', '  else: type differs → error; name differs → warning', 'for n in next: n.number in reserved → error'],
  solve,
  code: [
    { src: 'if (!reserved.has(o.number)) errors.push', what: 'Removed fields must be reserved.', why: 'Otherwise a future field can reuse the number and old clients misread it.', how: 'Checks the reserved set.' },
    { src: 'if (n.type !== o.type) errors.push', what: 'Type changes break decoding.', why: 'Old readers would interpret the bytes as the wrong type.', how: 'Same number, different type.' },
    { src: 'if (n.name !== o.name) warnings.push', what: 'Renames are only a warning.', why: 'Binary encoding uses numbers, but JSON uses names.', how: 'Same number and type.' },
    { src: 'for (const n of input.next) if (reserved.has(n.number)) errors.push', what: 'Reserved numbers stay unused.', why: 'Reservation is only useful if enforced.', how: 'Every new-schema field.', alternative: 'Tools like buf breaking run these rules (and many more) in CI.' },
  ],
  sample: { old, next: [{ number: 1, name: 'id', type: 'int64' }, { number: 2, name: 'full_name', type: 'string' }, { number: 4, name: 'phone', type: 'string' }], reserved: [3] },
  cases: [
    { name: 'safe evolution with a rename', kind: 'example', input: { old, next: [{ number: 1, name: 'id', type: 'int64' }, { number: 2, name: 'full_name', type: 'string' }, { number: 4, name: 'phone', type: 'string' }], reserved: [3] }, expected: { compatible: true, errors: [], warnings: ['field 2 renamed name → full_name (breaks JSON clients)'] }, why: 'email removed properly; phone gets a new number.' },
    { name: 'unchanged', kind: 'edge', input: { old, next: old, reserved: [] }, expected: { compatible: true, errors: [], warnings: [] }, why: 'Nothing to report.' },
    { name: 'careless change', kind: 'failure', input: { old, next: [{ number: 1, name: 'id', type: 'string' }, { number: 2, name: 'name', type: 'string' }], reserved: [] }, expected: { compatible: false, errors: ['field 1 type changed int64 → string', 'field 3 (email) removed without reserving its number'], warnings: [] }, why: 'Old clients send id as a number; the server now expects a string.' },
  ],
  invalid: [{ name: 'duplicate numbers', input: { old, next: [{ number: 1, name: 'a', type: 'int64' }, { number: 1, name: 'b', type: 'int64' }], reserved: [] }, error: 'unique', why: 'Not a valid schema.' }],
  failureScenarios: ['Reusing a deleted field number makes old clients write data into the wrong field.', 'Type changes corrupt values silently rather than failing.'],
  alternatives: [
    { name: 'New message type for big changes', tradeoff: 'No ambiguity; two versions to support.' },
    { name: 'JSON with schemas', tradeoff: 'Readable; names are the contract, larger payloads.' },
  ],
  complexity: { time: 'O(fields)', space: 'O(fields)', note: '' },
  mistakes: ['Deleting fields without reserving.', 'Thinking renames are always safe.', 'Changing int64 to string.'],
  hints: ['What identifies a field on the wire?', 'What can happen to a freed number?', 'Who reads field names?'],
  practice: ['Allow int32 → int64 as compatible and explain why it is safe on the wire.', 'Also reserve removed names.'],
  assessment: [
    { competency: 'predictive', prompt: 'Field 5 removed, 5 reserved, new field 6 added. Compatible?', options: ['yes', 'no'], answer: 0, why: 'All rules satisfied.' },
    { competency: 'conceptual', prompt: 'Why reserve removed field numbers?', answer: 'So no future field reuses them, which would make old clients’ data be read as the new field.', why: 'Number reuse.' },
  ],
};
