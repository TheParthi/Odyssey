import { sdBank, stringifyInput } from '@odyssey/engine-sysdesign';
import { beforeAll, describe, expect, it } from 'vitest';
import { JavaCompiler, runJava, type TeaVMRuntime } from '../ide/runners/java/javaCore.js';
import type { ProgramResult } from '../ide/runners/types.js';
import { mapSystem } from './systemMap.js';
import { brokeOnRecording, readRun, recordedFiles, returnedBy } from './solveTrace.js';

/** Learners' own System Design Java, recorded through the real in-browser Java compiler. */
const SLOW = 150_000;
const DIR_URL = new URL('../../public/toolchains/teavm-javac/', import.meta.url);
const nodeModule = (name: string) => import(/* @vite-ignore */ name) as Promise<Record<string, (...a: never[]) => unknown>>;
const refs = import.meta.glob('../../../../packages/engine-sysdesign/src/bank/java/*/ref/Solution.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
let runtime: TeaVMRuntime;
let compiler: JavaCompiler;

beforeAll(async () => {
  const v8 = (await nodeModule('node:v8')) as unknown as { setFlagsFromString(f: string): void };
  v8.setFlagsFromString('--no-liftoff');
  const fs = (await nodeModule('node:fs')) as unknown as { readFileSync(u: URL): Uint8Array };
  runtime = (await import(/* @vite-ignore */ new URL('compiler.wasm-runtime.js', DIR_URL).href)) as TeaVMRuntime;
  const read = (n: string) => new Uint8Array(fs.readFileSync(new URL(n, DIR_URL)));
  compiler = await JavaCompiler.create(runtime, { compilerWasm: read('compiler.wasm'), compileClasslib: read('compile-classlib-teavm.bin'), runtimeClasslib: read('runtime-classlib-teavm.bin') });
}, SLOW);

/** Builds the recording program once, the way `recordSolve` does, and runs it on each input. */
async function build(source: string) {
  const program = async (split: boolean) => {
    const c = await compiler.compile(recordedFiles('java', source, split));
    return async (input: unknown): Promise<ProgramResult> => (c.ok ? { kind: 'ran', messages: [], compileMs: 0, runs: [await runJava(runtime, c.wasm, stringifyInput(input))] } : { kind: 'compile-error', messages: c.messages, compileMs: 0 });
  };
  const first = await program(false);
  let second: typeof first | null = null;
  return async (input: unknown) => {
    let res = await first(input);
    if (brokeOnRecording(res)) res = await (second ??= await program(true))(input);
    if (res.kind !== 'ran') throw new Error(JSON.stringify(res).slice(0, 500));
    const t = readRun(source, res.runs[0]!);
    if (!t.ok) throw new Error(`${t.heading} ${t.message}`);
    return t;
  };
}
const record = async (source: string, input: unknown) => (await build(source))(input);

describe('a learner’s own Java for a System Design problem', () => {
  it('walks the system block by block, with the number each call gave back', async () => {
    const source = refs[Object.keys(refs).find((k) => k.includes('/sd-001/'))!]!;
    const input = sdBank.BANK.find((p) => p.id === 'sd-001')!.sample;
    const t = await record(source, input);
    expect(t.run.kind).toBe('ok');
    const answer = t.run.kind === 'ok' ? t.run.value : null;
    const map = mapSystem(input, source, t.run.steps, { finished: true, answer, gave: t.gave });
    expect(map).not.toBeNull();
    const last = map!.steps.at(-1)!;
    expect([...last.values.values()].every((v) => v !== null)).toBe(true);
    expect(Number(last.values.get('r'))).toBe(answer);
  }, SLOW);

  it('says what an invalid input was refused for, with the steps before it', async () => {
    const t = await record(refs[Object.keys(refs).find((k) => k.includes('/sd-001/'))!]!, { kind: 'series', name: 'g', parts: [] });
    expect(t.run).toMatchObject({ kind: 'error', message: 'g: a group needs at least one part' });
    expect(t.run.steps.length).toBeGreaterThan(0);
  }, SLOW);

  it('records every worked Java solution in the bank and recording changes no answer', async () => {
    const wrong: string[] = [];
    const long: string[] = [];
    for (const [file, source] of Object.entries(refs)) {
      const id = /sd-\d{3}/.exec(file)![0];
      const p = sdBank.BANK.find((x) => x.id === id);
      if (p === undefined) continue;
      try {
        const run = await build(source);
        const report = await sdBank.judgeSolve(p, async (input) => {
          const t = await run(input);
          if (t.run.kind === 'ok') return { ok: true, output: t.run.value };
          if (t.run.kind === 'budget') long.push(id);
          return { ok: false, error: t.run.message, ...(t.run.kind === 'budget' ? { budget: true } : {}) };
        });
        for (const r of report.results) if (r.status !== 'pass' && r.status !== 'limit' && !long.includes(id)) wrong.push(`${id} ${r.name}: ${r.status} ${r.error ?? ''}`);
        if ((await run(p.sample)).run.steps.length === 0) wrong.push(`${id}: no steps`);
      } catch (e) {
        wrong.push(`${id}: ${String(e).slice(0, 250)}`);
      }
    }
    console.log('recorded', Object.keys(refs).length, 'cut short:', [...new Set(long)].join(' ') || 'none');
    expect(wrong).toEqual([]);
  }, 900_000);
});

describe('the number a return gives back', () => {
  const p = (text: string) => ({ kind: 'primitive', text }) as const;
  it('is worked out only from what was recorded', () => {
    const vars = [['up', p('0.9')], ['down', p('0.25')], ['series', p('false')]] as const;
    expect(returnedBy('    return 1 - down;', vars)).toBe('0.75');
    expect(returnedBy('    return series ? up : 1 - down;', vars)).toBe('0.75');
    expect(returnedBy('  return 1.0 - (down * 2);', vars)).toBe('0.5');
    expect(returnedBy('  return solve(down);', vars)).toBeNull();
    expect(returnedBy('  return down / 2;', vars)).toBeNull();
    expect(returnedBy('  return other;', vars)).toBeNull();
  });
});
