import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type FieldType = 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null';

export interface DriftInput {
  readonly baseline: Readonly<Record<string, FieldType>>;
  readonly records: ReadonlyArray<Readonly<Record<string, unknown>>>;
}

export interface DriftOutput {
  readonly added: ReadonlyArray<string>;
  readonly missing: ReadonlyArray<{ readonly field: string; readonly records: number }>;
  readonly typeChanged: ReadonlyArray<{ readonly field: string; readonly expected: FieldType; readonly seen: ReadonlyArray<FieldType> }>;
}

const TYPES: ReadonlyArray<string> = ['string', 'number', 'boolean', 'object', 'array', 'null'];

function typeOf(v: unknown): FieldType {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  const t = typeof v;
  return t === 'string' || t === 'number' || t === 'boolean' ? t : 'object';
}

export function solve(input: DriftInput, rec: Recorder): DriftOutput {
  for (const [f, t] of Object.entries(input.baseline)) if (!TYPES.includes(t)) throw new Error(`${f}: unknown type ${t}`);
  const added = new Set<string>();
  const missingCount = new Map<string, number>();
  const seen = new Map<string, Set<FieldType>>();
  input.records.forEach((r, i) => {
    for (const f of Object.keys(input.baseline)) if (!(f in r)) missingCount.set(f, (missingCount.get(f) ?? 0) + 1);
    for (const [f, v] of Object.entries(r)) {
      if (!(f in input.baseline)) { added.add(f); continue; }
      seen.set(f, (seen.get(f) ?? new Set()).add(typeOf(v)));
    }
    rec.step(`record ${String(i)}: fields [${Object.keys(r).join(', ')}]`, { added: [...added] });
  });
  const missing = [...missingCount].sort(([a], [b]) => (a < b ? -1 : 1)).map(([field, records]) => ({ field, records }));
  const typeChanged = Object.entries(input.baseline)
    .filter(([f, t]) => [...(seen.get(f) ?? [])].some((s) => s !== t))
    .map(([field, expected]) => ({ field, expected, seen: [...(seen.get(field) ?? [])].sort() }))
    .sort((a, b) => (a.field < b.field ? -1 : 1));
  rec.step(`added [${[...added].sort().join(', ')}], missing ${String(missing.length)}, type changes ${String(typeChanged.length)}`, {});
  return { added: [...added].sort(), missing, typeChanged };
}

const baseline: Record<string, FieldType> = { ts: 'string', level: 'string', msg: 'string', latency_ms: 'number' };

export const p139: BankProblem<DriftInput, DriftOutput> = {
  id: 'sd-139',
  source: { number: 139, title: 'Detect Structured Log Schema Drift', section: 'Observability', topics: ['Logging', 'Schemas', 'Data Quality', 'Observability'], difficulty: 'Medium', access: 'free' },
  credit: credit(139, 'Detect Structured Log Schema Drift', 'Observability'),
  statement:
    'Structured (JSON) logs are expected to follow a baseline schema: field → type (string, number, boolean, object, array, null). Compare a batch of records with it and report: fields not in the baseline (added, sorted), baseline fields absent from some records with how many (missing), and baseline fields seen with any other type, listing every type seen (typeChanged). ' +
    'Refuse unknown types in the baseline.',
  scenario: 'A dashboard of p99 latency goes flat. A deploy changed latency_ms from 15 to "15ms" and renamed msg to message; queries silently stopped matching.',
  requirements: ['Types as listed; arrays and null are distinct types.', 'Sorted output.', 'Missing counts per field.'],
  constraints: ['Top-level fields only.'],
  input: '{ baseline: { field: type }, records: object[] }',
  output: '{ added[], missing[], typeChanged[] }',
  concepts: ['schema drift', 'structured logging contracts', 'data quality checks', 'silent breakage'],
  prerequisites: ['Hash maps', 'JSON'],
  intuition: 'Log queries are code that depends on field names and types. Detect contract changes before the dashboards quietly go wrong.',
  algorithm: ['Per record: count missing baseline fields; collect unknown fields; collect types seen.', 'Report differences.'],
  pseudocode: ['for r in records:', '  for f in baseline: if f not in r: missing[f] += 1', '  for f, v in r: if f not in baseline: added.add(f) else seen[f].add(type(v))'],
  solve,
  code: [
    { src: "if (Array.isArray(v)) return 'array';", what: 'Arrays are their own type.', why: 'typeof says "object" for arrays, which would hide a change.', how: 'Checked before typeof.' },
    { src: 'for (const f of Object.keys(input.baseline)) if (!(f in r)) missingCount.set(f, (missingCount.get(f) ?? 0) + 1);', what: 'Counts missing fields.', why: 'A renamed field shows up as missing plus added.', how: 'Per record.' },
    { src: 'if (!(f in input.baseline)) { added.add(f); continue; }', what: 'New fields.', why: 'Often harmless, sometimes a rename.', how: 'Not in the baseline.' },
    { src: '.filter(([f, t]) => [...(seen.get(f) ?? [])].some((s) => s !== t))', what: 'Type changes.', why: 'A number becoming a string breaks numeric queries.', how: 'Any seen type other than expected.', alternative: 'Enforcing a schema at the log library (typed fields) stops drift at the source.' },
  ],
  sample: { baseline, records: [{ ts: 't1', level: 'info', msg: 'ok', latency_ms: 12 }, { ts: 't2', level: 'info', msg: 'ok', latency_ms: '15ms', user_id: 'u1' }, { ts: 't3', level: 'warn', message: 'slow', latency_ms: 9 }] },
  cases: [
    { name: 'a careless deploy', kind: 'example', input: { baseline, records: [{ ts: 't1', level: 'info', msg: 'ok', latency_ms: 12 }, { ts: 't2', level: 'info', msg: 'ok', latency_ms: '15ms', user_id: 'u1' }, { ts: 't3', level: 'warn', message: 'slow', latency_ms: 9 }] }, expected: { added: ['message', 'user_id'], missing: [{ field: 'msg', records: 1 }], typeChanged: [{ field: 'latency_ms', expected: 'number', seen: ['number', 'string'] }] }, why: 'Rename, new field and a type change.' },
    { name: 'no records', kind: 'edge', input: { baseline, records: [] }, expected: { added: [], missing: [], typeChanged: [] }, why: 'Nothing to compare.' },
    { name: 'nulls sneak in', kind: 'failure', input: { baseline: { user: 'string' }, records: [{ user: null }] }, expected: { added: [], missing: [], typeChanged: [{ field: 'user', expected: 'string', seen: ['null'] }] }, why: 'A field "present" but null breaks queries that expect a string.' },
  ],
  invalid: [{ name: 'unknown baseline type', input: { baseline: { a: 'int' as FieldType }, records: [] }, error: 'unknown type', why: 'Not a JSON type.' }],
  failureScenarios: ['Renames break saved queries silently (example).', 'Type changes make metric extraction drop data (latency_ms as string).'],
  alternatives: [
    { name: 'Schema registry with validation', tradeoff: 'Blocks bad logs at write time; needs adoption.' },
    { name: 'Schemaless search only', tradeoff: 'Nothing breaks loudly; things break quietly.' },
  ],
  complexity: { time: 'O(records × fields)', space: 'O(fields)', note: '' },
  mistakes: ['Treating arrays as objects.', 'Ignoring nulls.', 'Reporting renames only as additions.'],
  hints: ['Which baseline fields are absent?', 'Which fields are new?', 'Which fields changed type?'],
  practice: ['Detect likely renames: a missing and an added field with the same values.', 'Allow optional fields in the baseline.'],
  assessment: [
    { competency: 'diagnostic', prompt: 'A latency panel shows no data after a deploy; logs still flow. First check?', answer: 'Whether the latency field was renamed or changed type in the new version’s logs.', why: 'Schema drift.' },
    { competency: 'predictive', prompt: 'Baseline n: number; record n: [1]. Seen type?', options: ['array', 'object', 'number'], answer: 0, why: 'Arrays are distinct.' },
  ],
};
