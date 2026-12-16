import { describe, expect, it } from 'vitest';
import { seeded } from '../../inputs.js';
import { ALGORITHMS, ALGORITHM_BY_ID } from '../../registry.js';
import { compileListing } from '../../index.js';
import type { AlgorithmDef } from '../../types.js';
import { RESULT_MARKER, cppStarter, decodeInput, encodeInput, javaStarter, splitOutput } from './harness.js';
import { NOT_COUNTED, foreignSupport, judgeForeign, type ForeignFile, type ProgramRunner } from './judge-foreign.js';
import { signatureOf, type Signature } from './signature.js';

/**
 * The C++/Java judge without a compiler: what can be proven in plain JavaScript.
 * - The input text is lossless: a reader with the same grammar as the C++ and Java harnesses
 *   (In.java, odyssey_io) gets back exactly the parsed input, for every typed problem.
 * - The whole pipeline (tests → input text → program → marker + JSON → format → verdict → shrink)
 *   passes every typed problem's reference listing, run by a stand-in runner that reads the input
 *   text the way the harness does and prints the answer the way the harness does.
 * Real compilers (clang/WASI and javac) were checked separately; see STATUS.md.
 */

type Def = AlgorithmDef<unknown, unknown>;

const decode = (sig: Signature, text: string): Record<string, unknown> => decodeInput(sig, text);

/** JSON that survives cycles (linked nodes with random/parent pointers): a back-edge prints as the path depth it closes on. */
function canon(v: unknown, path: unknown[] = []): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'undefined';
  const back = path.indexOf(v);
  if (back >= 0) return `^${String(path.length - back)}`;
  const next = [...path, v];
  if (Array.isArray(v)) return `[${v.map((x) => canon(x, next)).join(',')}]`;
  return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}:${canon(x, next)}`).join(',')}}`;
}

const typed = ALGORITHMS.map((a) => a as unknown as Def).filter((d) => signatureOf(d).ok);
/** Every problem some non-JavaScript language is offered for (typed ones, plus Python-only JSON ones). */
const offered = ALGORITHMS.map((a) => a as unknown as Def).filter((d) => foreignSupport(d).ok);

describe('signatures', () => {
  it('types most of the bank and gives a reason for every problem it does not', () => {
    const untyped = ALGORITHMS.map((a) => [a.id, signatureOf(a as unknown as Def)] as const).filter(([, s]) => !s.ok);
    console.log(`typed ${String(typed.length)} of ${String(ALGORITHMS.length)}`);
    expect(typed.length).toBeGreaterThanOrEqual(1300);
    for (const [id, s] of untyped) expect(!s.ok && s.reason.length > 0, id).toBe(true);
  }, 60_000);
  it('writes starter code in both languages, renaming keywords', () => {
    const sig: Signature = { params: [{ field: 'new', name: 'new_', type: { kind: 'list', of: { kind: 'scalar', of: 'int' } } }, { field: 'k', name: 'k', type: { kind: 'scalar', of: 'long' } }], returns: { kind: 'list', of: { kind: 'list', of: { kind: 'scalar', of: 'string' } } } };
    expect(cppStarter(sig)).toMatch(/^vector<vector<string>> solve\(vector<int>& new_, long long k\) \{/);
    expect(javaStarter(sig)).toContain('public String[][] solve(int[] new_, long k) {');
    expect(javaStarter(sig)).toContain('return new String[0][];');
  });
  it('keeps what the learner prints apart from the answer', () => {
    expect(splitOutput(`debug 1\r\n\n${RESULT_MARKER}\n[1,2]\n`)).toEqual({ printed: 'debug 1', answer: '[1,2]' });
    expect(splitOutput('crashed')).toEqual({ printed: 'crashed', answer: null });
  });
});

describe('input text', () => {
  it('reads back exactly the parsed input, for every typed problem', () => {
    const bad: string[] = [];
    for (const d of offered) {
      const s = foreignSupport(d);
      if (!s.ok) continue;
      const rand = seeded(0xe11c + d.id.length);
      const inputs = [...d.examples.map((e) => d.parse(e.raw)), ...Array.from({ length: 5 }, () => d.parse(d.generate(rand)))];
      for (const p of inputs) {
        if (!p.ok) continue;
        const back = decode(s.signature, encodeInput(s.signature, p.input as Record<string, unknown>));
        // The program receives only the fields the reference solve reads (the parameters, and the op script in design mode); those must come back exactly.
        const want = Object.fromEntries([...s.signature.params.map((q) => q.field), ...(s.signature.design === undefined ? [] : [s.signature.design.field])].map((f) => [f, (p.input as Record<string, unknown>)[f]]));
        if (canon(back) !== canon(want)) {
          bad.push(`${d.id}: ${canon(want).slice(0, 80)} → ${canon(back).slice(0, 80)}`);
          break;
        }
      }
    }
    expect(bad).toEqual([]);
  });
});

/** JSON as the harnesses print it: infinities as 1e999 / -1e999 (wr_d in C++, Double.isInfinite in Java). */
const asHarness = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) => (x === Infinity ? '@inf@' : x === -Infinity ? '@-inf@' : x)).replace(/"@inf@"/g, '1e999').replace(/"@-inf@"/g, '-1e999');

/** A stand-in for a compiled program: reads the input text as the harness does, runs the reference listing, prints as the harness does. */
function referenceRunner(def: Def, sig: Signature, listing: string): ProgramRunner {
  const solve = compileListing(listing) as (input: unknown) => unknown;
  return {
    run: (_files: ReadonlyArray<ForeignFile>, inputs: ReadonlyArray<string>) =>
      Promise.resolve({
        kind: 'ran' as const,
        messages: [],
        compileMs: 0,
        runs: inputs.map((text) => {
          const value = solve(decode(sig, text));
          return { stdout: `\n${RESULT_MARKER}\n${asHarness(value)}\n`, stderr: '', exitCode: 0, ms: 0, timedOut: false, fault: null };
        }),
      }),
  };
}

describe('the C++/Java judge pipeline, every typed problem', () => {
  it('passes each reference listing run as a stand-in program', async () => {
    const bad: string[] = [];
    for (const d of offered) {
      const s = foreignSupport(d);
      if (!s.ok) continue;
      let r;
      try {
        r = await judgeForeign(d, s.languages.includes('cpp') ? 'cpp' : 'python', '', referenceRunner(d, s.signature, d.listing), { hidden: 6 });
      } catch (e) {
        bad.push(`${d.id}: threw ${(e as Error).message}`);
        continue;
      }
      if (r.kind !== 'judged' || r.failure !== null) bad.push(`${d.id}: ${r.kind === 'judged' ? `${r.failure?.first.status ?? ''} ${r.failure?.first.message ?? ''} expected ${r.failure?.first.expected ?? ''} got ${r.failure?.first.got ?? ''}` : r.kind}`);
    }
    expect(bad).toEqual([]);
  }, 120_000);
  it('the report does not say growth or tracing are missing: both are offered beside it', async () => {
    const d = ALGORITHM_BY_ID.get('kadane') as unknown as Def;
    const s = foreignSupport(d);
    if (!s.ok) throw new Error(s.reason);
    const r = await judgeForeign(d, 'java', '', referenceRunner(d, s.signature, d.listing), { hidden: 0 });
    if (r.kind !== 'judged') throw new Error(r.kind);
    expect(r.notCounted).toBe(NOT_COUNTED);
    expect(r.notCounted).not.toMatch(/JavaScript only/);
    expect(r.notCounted).toMatch(/Measure growth.*Simulate/);
  });
  it('fails a wrong stand-in and shrinks it to a valid, no-larger input', async () => {
    const d = ALGORITHM_BY_ID.get('kadane') as unknown as Def;
    const s = foreignSupport(d);
    if (!s.ok) throw new Error(s.reason);
    const wrong = 'function solve({ nums }) { let best = -Infinity, cur = 0; for (let i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); } return best; }';
    const r = await judgeForeign(d, 'java', '', referenceRunner(d, s.signature, wrong));
    if (r.kind !== 'judged' || r.failure === null) throw new Error('expected a failure');
    expect(r.failure.shrunk.status).not.toBe('pass');
    expect(d.parse(r.failure.shrunk.raw).ok).toBe(true);
    expect(r.failure.shrinkRounds).toBeGreaterThan(0);
  });
  it('a problem the shape reader cannot type is still offered, through the JSON fallback', () => {
    // The 8 arbitrary-JSON problems (json-deep-equal, deep-merge-of-two-objects …) have no fixed
    // shape, so signatureOf refuses them; foreignSupport then types every field as JSON, which C++
    // (struct Json) and Java (Object) both have. Nothing is JavaScript-only any more.
    const untyped = ALGORITHMS.map((a) => a as unknown as Def).filter((x) => !signatureOf(x).ok);
    expect(untyped.length).toBeGreaterThan(0);
    for (const d of untyped) {
      const s = foreignSupport(d);
      expect(s.ok, d.id).toBe(true);
      if (s.ok) expect([...s.languages].sort(), d.id).toEqual(['cpp', 'java', 'python']);
    }
  });

  it('refuses before running when a problem really cannot be typed', async () => {
    const base = ALGORITHM_BY_ID.get('two-sum') as unknown as Def;
    // A field holding a function has no type in any of the three languages.
    const hopeless = { ...base, id: 'hopeless-for-this-test', parse: () => ({ ok: true, input: { f: () => 1 } }) } as unknown as Def;
    const r = await judgeForeign(hopeless, 'cpp', '', { run: () => Promise.reject(new Error('must not run')) });
    expect(r.kind).toBe('not-supported');
  });
});
