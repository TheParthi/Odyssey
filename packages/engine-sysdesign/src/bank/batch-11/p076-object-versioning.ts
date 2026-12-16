import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type VersionOp =
  | { readonly op: 'put'; readonly key: string; readonly value: string }
  | { readonly op: 'get'; readonly key: string; readonly version?: string }
  | { readonly op: 'delete'; readonly key: string; readonly version?: string }
  | { readonly op: 'list'; readonly key: string };

export interface VersionInput { readonly ops: ReadonlyArray<VersionOp> }

interface Version { readonly id: string; readonly value: string | null }

export function solve(input: VersionInput, rec: Recorder): ReadonlyArray<string> {
  const store = new Map<string, Version[]>();
  let counter = 0;
  return input.ops.map((o) => {
    const versions = store.get(o.key) ?? [];
    store.set(o.key, versions);
    let out: string;
    if (o.op === 'put') { counter++; versions.push({ id: `v${String(counter)}`, value: o.value }); out = `v${String(counter)}`; }
    else if (o.op === 'list') out = [...versions].reverse().map((v) => (v.value === null ? `${v.id}(del)` : v.id)).join(',');
    else if (o.op === 'get') {
      const v = o.version === undefined ? versions[versions.length - 1] : versions.find((x) => x.id === o.version);
      if (v === undefined) out = o.version === undefined ? 'NoSuchKey' : 'NoSuchVersion';
      else if (v.value === null) out = o.version === undefined ? 'NoSuchKey' : 'MethodNotAllowed';
      else out = `${v.value}@${v.id}`;
    } else if (o.op === 'delete') {
      if (o.version === undefined) { counter++; versions.push({ id: `v${String(counter)}`, value: null }); out = `v${String(counter)}`; }
      else {
        const i = versions.findIndex((x) => x.id === o.version);
        if (i < 0) out = 'NoSuchVersion';
        else { versions.splice(i, 1); out = `removed ${o.version}`; }
      }
    } else throw new Error(`Unknown operation ${String((o as { op: unknown }).op)}`);
    rec.step(`${o.op} ${o.key} → ${out}`, { versions: versions.map((v) => v.id) });
    return out;
  });
}

const ops: VersionOp[] = [
  { op: 'put', key: 'a', value: 'x' },
  { op: 'put', key: 'a', value: 'y' },
  { op: 'get', key: 'a' },
  { op: 'delete', key: 'a' },
  { op: 'get', key: 'a' },
  { op: 'get', key: 'a', version: 'v1' },
  { op: 'list', key: 'a' },
  { op: 'delete', key: 'a', version: 'v3' },
  { op: 'get', key: 'a' },
];

export const p076: BankProblem<VersionInput, ReadonlyArray<string>> = {
  id: 'sd-076',
  source: { number: 76, title: 'Implement Object Versioning', section: 'Storage Systems', topics: ['Object Storage', 'Versioning', 'State Design'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(76, 'Implement Object Versioning', 'Storage Systems'),
  statement:
    'Simulate a versioned bucket. put adds a new version (ids v1, v2, … from one counter for the whole bucket). get without a version returns "value@id" of the newest version, or "NoSuchKey" if there is none or the newest is a delete marker; get with a version returns that version, "MethodNotAllowed" if it is a delete marker, or "NoSuchVersion". ' +
    'delete without a version adds a delete marker (a new version id, returned); delete with a version permanently removes that version ("removed id" or "NoSuchVersion"). list returns version ids newest first, markers suffixed "(del)".',
  scenario: 'Someone deletes the quarterly report from a shared bucket. With versioning on, the delete only hid it; removing the delete marker brings the report back.',
  requirements: ['Never overwrite; always append.', 'Delete markers are versions.', 'Permanent deletes need a version id.'],
  constraints: ['One counter for all keys.'],
  input: '{ ops }',
  output: 'string[]',
  concepts: ['object versioning', 'delete markers', 'soft vs permanent delete', 'state design'],
  prerequisites: ['Problem 75'],
  intuition: 'Each key is a stack of versions. A normal delete just puts a “deleted” card on top; removing that card reveals what was underneath.',
  algorithm: ['put/delete: push a version or marker.', 'get: look at the top (or a named version).', 'versioned delete: remove that entry.'],
  pseudocode: ['put: stack.push(v)', 'delete(no id): stack.push(marker)', 'get: top is marker → NoSuchKey'],
  solve,
  code: [
    { src: "if (o.op === 'put') { counter++; versions.push({ id: `v${String(counter)}`, value: o.value }); out = `v${String(counter)}`; }", what: 'Appends a version.', why: 'Old versions stay recoverable.', how: 'Fresh id from the bucket counter.' },
    { src: "else if (v.value === null) out = o.version === undefined ? 'NoSuchKey' : 'MethodNotAllowed';", what: 'Delete markers hide data.', why: 'The object looks deleted while its history remains.', how: 'Marker on top → NoSuchKey.' },
    { src: 'if (o.version === undefined) { counter++; versions.push({ id: `v${String(counter)}`, value: null }); out = `v${String(counter)}`; }', what: 'Soft delete.', why: 'Protects against accidental deletes.', how: 'Pushes a marker version.' },
    { src: 'else { versions.splice(i, 1); out = `removed ${o.version}`; }', what: 'Permanent delete.', why: 'The only way to free storage or undo a marker.', how: 'Removes that exact version.', alternative: 'Lifecycle rules expire non-current versions after N days automatically.' },
  ],
  sample: { ops },
  cases: [
    { name: 'delete and restore', kind: 'example', input: { ops }, expected: ['v1', 'v2', 'y@v2', 'v3', 'NoSuchKey', 'x@v1', 'v3(del),v2,v1', 'removed v3', 'y@v2'], why: 'Removing the marker restores v2.' },
    { name: 'missing key', kind: 'edge', input: { ops: [{ op: 'get', key: 'q' }, { op: 'list', key: 'q' }] }, expected: ['NoSuchKey', ''], why: 'No versions.' },
    { name: 'delete does not free space', kind: 'failure', input: { ops: [{ op: 'put', key: 'big', value: 'data' }, { op: 'delete', key: 'big' }, { op: 'list', key: 'big' }] }, expected: ['v1', 'v2', 'v2(del),v1'], why: 'The data is still stored and billed; teams are surprised when “deleted” buckets keep growing.' },
  ],
  invalid: [{ name: 'unknown operation', input: { ops: [{ op: 'copy', key: 'a' } as unknown as VersionOp] }, error: 'Unknown operation', why: 'Only put, get, delete, list.' }],
  failureScenarios: ['Soft deletes keep paying for storage (the failure case).', 'Permanently deleting the wrong version id loses data for good.'],
  alternatives: [
    { name: 'No versioning', tradeoff: 'Cheaper; deletes and overwrites are final.' },
    { name: 'Object lock (WORM)', tradeoff: 'Prevents deletion entirely for a period; less flexible.' },
  ],
  complexity: { time: 'O(versions) per versioned op', space: 'O(all versions)', note: '' },
  mistakes: ['Overwriting on put.', 'Treating a delete marker as absence of history.', 'Reusing version ids.'],
  hints: ['What is on top of the stack?', 'Is it a marker?', 'What does removing it reveal?'],
  practice: ['Add “restore version vN” as a new put.', 'Add a lifecycle rule keeping only 3 non-current versions.'],
  assessment: [
    { competency: 'predictive', prompt: 'put, put, delete, delete(v2). get?', options: ['NoSuchKey', 'value@v1'], answer: 0, why: 'The marker v3 is still on top.' },
    { competency: 'conceptual', prompt: 'How do you undo an accidental delete in a versioned bucket?', answer: 'Permanently delete the delete marker version so the previous version becomes current again.', why: 'Markers are versions.' },
  ],
};
