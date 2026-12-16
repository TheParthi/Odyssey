import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type UploadOp =
  | { readonly op: 'init'; readonly upload: string }
  | { readonly op: 'part'; readonly upload: string; readonly part: number; readonly etag: string; readonly size: number }
  | { readonly op: 'complete'; readonly upload: string; readonly parts: ReadonlyArray<readonly [number, string]> }
  | { readonly op: 'abort'; readonly upload: string };

export interface UploadInput { readonly minPart: number; readonly ops: ReadonlyArray<UploadOp> }

export function solve(input: UploadInput, rec: Recorder): ReadonlyArray<string> {
  if (!(input.minPart >= 1)) throw new Error('Minimum part size must be at least 1');
  const open = new Map<string, Map<number, { etag: string; size: number }>>();
  const done = new Map<string, { key: string; result: string }>();
  return input.ops.map((o) => {
    let out: string;
    const parts = open.get(o.upload);
    if (o.op === 'init') { open.set(o.upload, new Map()); out = 'ok'; }
    else if (o.op === 'abort') { out = open.delete(o.upload) ? 'aborted' : 'NoSuchUpload'; }
    else if (o.op === 'part') {
      if (parts === undefined) out = 'NoSuchUpload';
      else { parts.set(o.part, { etag: o.etag, size: o.size }); out = 'ok'; }
    } else {
      const key = o.parts.map(([n, e]) => `${String(n)}:${e}`).join(',');
      const prior = done.get(o.upload);
      if (parts === undefined) out = prior !== undefined && prior.key === key ? prior.result : 'NoSuchUpload';
      else if (o.parts.some(([n], i) => i > 0 && n <= (o.parts[i - 1]?.[0] ?? 0))) out = 'InvalidPartOrder';
      else {
        const bad = o.parts.find(([n, e]) => parts.get(n)?.etag !== e);
        const small = o.parts.find(([n], i) => i < o.parts.length - 1 && (parts.get(n)?.size ?? 0) < input.minPart);
        if (bad !== undefined) out = `InvalidPart ${String(bad[0])}`;
        else if (small !== undefined) out = `EntityTooSmall ${String(small[0])}`;
        else {
          out = `done ${o.parts.map(([, e]) => e).join('+')}`;
          open.delete(o.upload);
          done.set(o.upload, { key, result: out });
        }
      }
    }
    rec.step(`${o.op} ${o.upload} → ${out}`, { out });
    return out;
  });
}

const ops: UploadOp[] = [
  { op: 'init', upload: 'u1' },
  { op: 'part', upload: 'u1', part: 1, etag: 'e1', size: 5 },
  { op: 'part', upload: 'u1', part: 2, etag: 'e2', size: 5 },
  { op: 'part', upload: 'u1', part: 2, etag: 'e2b', size: 6 },
  { op: 'part', upload: 'u1', part: 3, etag: 'e3', size: 1 },
  { op: 'complete', upload: 'u1', parts: [[1, 'e1'], [2, 'e2']] },
  { op: 'complete', upload: 'u1', parts: [[1, 'e1'], [2, 'e2b'], [3, 'e3']] },
  { op: 'complete', upload: 'u1', parts: [[1, 'e1'], [2, 'e2b'], [3, 'e3']] },
];

export const p075: BankProblem<UploadInput, ReadonlyArray<string>> = {
  id: 'sd-075',
  source: { number: 75, title: 'Coordinate a Multipart Upload', section: 'Storage Systems', topics: ['Object Storage', 'Multipart Upload', 'Idempotency'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(75, 'Coordinate a Multipart Upload', 'Storage Systems'),
  statement:
    'Simulate an object store’s multipart upload. init opens an upload; part stores (or replaces) a numbered part with an etag and size; abort discards the upload. complete lists [partNumber, etag] pairs: numbers must strictly increase ("InvalidPartOrder"), each etag must match the latest upload of that part ("InvalidPart n"), and every part but the last must be at least minPart ("EntityTooSmall n"). ' +
    'On success return "done e1+e2+…" and close the upload. Repeating an identical complete afterwards returns the same result (an idempotent retry); anything else on a closed or unknown upload returns "NoSuchUpload".',
  scenario: 'A phone uploads a 4 GB video over flaky Wi-Fi in 8 MB pieces, retrying pieces that fail. The server must assemble exactly the pieces the client meant, and a retried “finish” must not fail just because the first one already succeeded.',
  requirements: ['Re-uploading a part replaces it.', 'Validation order: order, etag, size.', 'Idempotent complete.'],
  constraints: ['Sizes in arbitrary units.'],
  input: '{ minPart, ops }',
  output: 'string[] — one result per operation',
  concepts: ['multipart upload', 'part etags', 'idempotent completion', 'orphaned parts'],
  prerequisites: ['Problem 73 (block recovery)'],
  intuition: 'Parts are drafts the server keeps until the client says “glue these exact versions together”. The etags prove the client and server mean the same bytes.',
  algorithm: ['Keep per-upload part maps.', 'Validate the complete list.', 'Remember completed results for retries.'],
  pseudocode: ['part: parts[n] = (etag, size)', 'complete: check order, etags, sizes; result = join(etags)', 'retry of same list → same result'],
  solve,
  code: [
    { src: 'else { parts.set(o.part, { etag: o.etag, size: o.size }); out = \'ok\'; }', what: 'Stores or replaces a part.', why: 'A retried part upload must not create a duplicate.', how: 'Keyed by part number.' },
    { src: 'if (parts === undefined) out = prior !== undefined && prior.key === key ? prior.result : \'NoSuchUpload\';', what: 'Idempotent completion.', why: 'The client may not have seen the first success response.', how: 'Same part list → same answer.' },
    { src: 'const bad = o.parts.find(([n, e]) => parts.get(n)?.etag !== e);', what: 'Etag check.', why: 'Prevents assembling a stale or missing part.', how: 'Must match the latest upload.' },
    { src: 'const small = o.parts.find(([n], i) => i < o.parts.length - 1 && (parts.get(n)?.size ?? 0) < input.minPart);', what: 'Minimum part size.', why: 'Tiny parts make the assembled object slow to read and index.', how: 'All but the last part.', alternative: 'Some stores accept any size but charge per part.' },
  ],
  sample: { minPart: 5, ops },
  cases: [
    { name: 'replaced part and retried complete', kind: 'example', input: { minPart: 5, ops }, expected: ['ok', 'ok', 'ok', 'ok', 'ok', 'InvalidPart 2', 'done e1+e2b+e3', 'done e1+e2b+e3'], why: 'Part 2 was replaced; the last part may be small; the retry gets the same answer.' },
    { name: 'small middle part', kind: 'example', input: { minPart: 5, ops: [{ op: 'init', upload: 'u' }, { op: 'part', upload: 'u', part: 1, etag: 'x', size: 2 }, { op: 'part', upload: 'u', part: 2, etag: 'y', size: 9 }, { op: 'complete', upload: 'u', parts: [[1, 'x'], [2, 'y']] }] }, expected: ['ok', 'ok', 'ok', 'EntityTooSmall 1'], why: 'Only the last part may be small.' },
    { name: 'unknown upload', kind: 'edge', input: { minPart: 5, ops: [{ op: 'part', upload: 'zz', part: 1, etag: 'a', size: 9 }] }, expected: ['NoSuchUpload'], why: 'Never initiated.' },
    { name: 'complete after abort', kind: 'failure', input: { minPart: 5, ops: [{ op: 'init', upload: 'u' }, { op: 'part', upload: 'u', part: 1, etag: 'a', size: 9 }, { op: 'abort', upload: 'u' }, { op: 'complete', upload: 'u', parts: [[1, 'a']] }] }, expected: ['ok', 'ok', 'aborted', 'NoSuchUpload'], why: 'A cleanup job aborted the stalled upload; the client must start over.' },
  ],
  invalid: [{ name: 'zero minimum', input: { minPart: 0, ops: [] }, error: 'at least 1', why: 'Meaningless limit.' }],
  failureScenarios: ['Uploads never completed leave orphaned parts that cost storage until a lifecycle rule aborts them.', 'Completing with a stale etag would assemble the wrong bytes.'],
  alternatives: [
    { name: 'Single PUT', tradeoff: 'Simple; one failure restarts the whole file.' },
    { name: 'Resumable upload with offsets', tradeoff: 'Sequential only; no parallel parts.' },
  ],
  complexity: { time: 'O(parts) per complete', space: 'O(parts)', note: '' },
  mistakes: ['Keeping the first upload of a part instead of the latest.', 'Failing a retried complete.', 'Checking the last part’s size.'],
  hints: ['What happens when part 2 is sent twice?', 'Which etag does complete need?', 'What should a second identical complete return?'],
  practice: ['Add a list-parts operation.', 'Add an upload expiry time.'],
  assessment: [
    { competency: 'predictive', prompt: 'complete lists parts [2, 1]. Result?', options: ['InvalidPartOrder', 'done', 'InvalidPart 1'], answer: 0, why: 'Numbers must increase.' },
    { competency: 'conceptual', prompt: 'Why must complete be idempotent?', answer: 'The response may be lost, so the client retries; failing the retry would make a successful upload look failed.', why: 'Lost responses.' },
  ],
};
