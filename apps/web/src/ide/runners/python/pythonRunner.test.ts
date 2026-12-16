import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PythonRequest, PythonResponse } from './python.worker.js';
import { PYTHON_LIMITS, createPythonRunner } from './pythonRunner.js';
import type { RunOutcome, RunnerProgress } from '../types.js';

/**
 * The page-side protocol, against a scripted stand-in for the worker (the real interpreter is
 * exercised in python.node.test.ts, the real worker in a browser). What matters most here is the
 * time limit: a hung run is reported as timed out, the worker is replaced, and the remaining inputs
 * still run.
 */

type Script = (req: PythonRequest, reply: (m: PythonResponse) => void, self: FakeWorker) => void;

class FakeWorker {
  onmessage: ((e: MessageEvent<PythonResponse>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  terminated = false;
  readonly received: PythonRequest[] = [];
  constructor(private readonly script: Script) {}
  postMessage(req: PythonRequest) {
    this.received.push(req);
    queueMicrotask(() =>
      this.script(req, (m) => {
        if (!this.terminated) this.onmessage?.({ data: m } as MessageEvent<PythonResponse>);
      }, this),
    );
  }
  terminate() {
    this.terminated = true;
  }
}

const ok = (stdout: string): RunOutcome => ({ stdout, stderr: '', exitCode: 0, ms: 1, timedOut: false, fault: null });
const MAIN = [{ name: 'main.py', content: 'print(input())' }];

let savedWorker: unknown;
beforeEach(() => {
  savedWorker = (globalThis as Record<string, unknown>).Worker;
  (globalThis as Record<string, unknown>).Worker = function NotUsed() {};
});
afterEach(() => {
  (globalThis as Record<string, unknown>).Worker = savedWorker;
});

describe('createPythonRunner', () => {
  it('is the python runner and states its limits', () => {
    const r = createPythonRunner({ createWorker: () => new FakeWorker(() => undefined) as unknown as Worker });
    expect(r.language).toBe('python');
    expect(createPythonRunner({ createWorker: () => new FakeWorker(() => undefined) as unknown as Worker }).language).toBe('python');
    const all = PYTHON_LIMITS.join(' ');
    expect(all).toMatch(/13\.5 MB/);
    expect(all).toMatch(/no pip/);
    expect(all).toMatch(/recursion limit.*1000/);
    expect(all).toMatch(/time limit/);
  });

  it('collects compile output, progress and every run', async () => {
    const script: Script = (req, reply) => {
      if (req.op !== 'run') return;
      reply({ id: req.id, type: 'progress', progress: { phase: 'compiling' } });
      reply({ id: req.id, type: 'compiled', ok: true, messages: [], compileMs: 3 });
      req.inputs.forEach((input, i) => {
        reply({ id: req.id, type: 'run-start', index: i });
        reply({ id: req.id, type: 'run-done', index: i, outcome: ok(`got ${input}`) });
      });
      reply({ id: req.id, type: 'done' });
    };
    const workers: FakeWorker[] = [];
    const runner = createPythonRunner({ createWorker: () => { const w = new FakeWorker(script); workers.push(w); return w as unknown as Worker; } });
    const seen: RunnerProgress[] = [];
    const res = await runner.run(MAIN, ['a', 'b'], { timeoutMs: 1000, onProgress: (p) => seen.push(p) });
    expect(res).toEqual({ kind: 'ran', messages: [], compileMs: 3, runs: [ok('got a'), ok('got b')] });
    expect(seen).toContainEqual({ phase: 'compiling' });
    expect(workers[0]?.received[0]).toEqual({ id: 1, op: 'run', files: MAIN, inputs: ['a', 'b'] });
    // The loaded interpreter is kept for the next run.
    await runner.run(MAIN, ['c'], { timeoutMs: 1000 });
    expect(workers).toHaveLength(1);
  });

  it('passes a SyntaxError straight through as a compile error', async () => {
    const msg = { file: 'main.py', line: 2, column: 15, severity: 'error' as const, message: 'SyntaxError: invalid syntax' };
    const runner = createPythonRunner({
      createWorker: () => new FakeWorker((req, reply) => reply({ id: req.id, type: 'compiled', ok: false, messages: [msg], compileMs: 2 })) as unknown as Worker,
    });
    expect(await runner.run(MAIN, [''], { timeoutMs: 1000 })).toEqual({ kind: 'compile-error', messages: [msg], compileMs: 2 });
  });

  it('stops a hung run at the time limit, replaces the worker, and runs the rest of the inputs in a fresh one', async () => {
    const workers: FakeWorker[] = [];
    const script: Script = (req, reply) => {
      if (req.op === 'run') {
        reply({ id: req.id, type: 'compiled', ok: true, messages: [], compileMs: 1 });
        reply({ id: req.id, type: 'run-start', index: 0 });
        reply({ id: req.id, type: 'run-done', index: 0, outcome: ok('first') });
        reply({ id: req.id, type: 'run-start', index: 1 });
        return; // input 1 "never ends"
      }
      expect(req.start).toBe(2);
      expect(req.files).toEqual(MAIN);
      reply({ id: req.id, type: 'run-start', index: 2 });
      reply({ id: req.id, type: 'run-done', index: 2, outcome: ok('third') });
      reply({ id: req.id, type: 'done' });
    };
    const runner = createPythonRunner({ createWorker: () => { const w = new FakeWorker(script); workers.push(w); return w as unknown as Worker; } });
    const res = await runner.run(MAIN, ['1', 'loop', '3'], { timeoutMs: 30 });
    expect(res.kind).toBe('ran');
    if (res.kind !== 'ran') return;
    expect(res.runs[0]).toEqual(ok('first'));
    expect(res.runs[1]).toMatchObject({ timedOut: true, exitCode: null, fault: null, stdout: '' });
    expect(res.runs[1]?.ms).toBeGreaterThanOrEqual(25);
    expect(res.runs[2]).toEqual(ok('third'));
    expect(workers).toHaveLength(2);
    expect(workers[0]?.terminated).toBe(true);
    expect(workers[1]?.received[0]).toMatchObject({ op: 'exec', start: 2 });
  });

  it('after a timed-out last input, the next run starts a fresh worker and succeeds', async () => {
    const workers: FakeWorker[] = [];
    const runner = createPythonRunner({
      createWorker: () => {
        const n = workers.length;
        const w = new FakeWorker((req, reply) => {
          reply({ id: req.id, type: 'compiled', ok: true, messages: [], compileMs: 1 });
          reply({ id: req.id, type: 'run-start', index: 0 });
          if (n === 0) return; // the first worker hangs
          reply({ id: req.id, type: 'run-done', index: 0, outcome: ok('fine') });
          reply({ id: req.id, type: 'done' });
        });
        workers.push(w);
        return w as unknown as Worker;
      },
    });
    const hung = await runner.run(MAIN, ['x'], { timeoutMs: 20 });
    expect(hung).toMatchObject({ kind: 'ran', runs: [{ timedOut: true }] });
    expect(workers[0]?.terminated).toBe(true);
    expect(await runner.run(MAIN, ['x'], { timeoutMs: 1000 })).toMatchObject({ kind: 'ran', runs: [ok('fine')] });
    expect(workers).toHaveLength(2);
  });

  it('cancel() ends the worker and resolves the run as stopped; a newer run replaces an older one', async () => {
    const workers: FakeWorker[] = [];
    const runner = createPythonRunner({ createWorker: () => { const w = new FakeWorker(() => undefined); workers.push(w); return w as unknown as Worker; } });
    const first = runner.run(MAIN, [''], { timeoutMs: 1000 });
    const second = runner.run(MAIN, [''], { timeoutMs: 1000 });
    expect(await first).toEqual({ kind: 'unavailable', reason: 'Stopped: a newer run replaced this one.' });
    runner.cancel();
    expect(await second).toEqual({ kind: 'unavailable', reason: 'Stopped.' });
    expect(workers.every((w) => w.terminated)).toBe(true);
  });

  it('reports a runtime that cannot load, or a worker that fails, as unavailable', async () => {
    const offline = createPythonRunner({
      createWorker: () => new FakeWorker((req, reply) => reply({ id: req.id, type: 'unavailable', reason: 'offline' })) as unknown as Worker,
    });
    expect(await offline.run(MAIN, [''], { timeoutMs: 1000 })).toEqual({ kind: 'unavailable', reason: 'offline' });
    const crashing = createPythonRunner({
      createWorker: () => new FakeWorker((_req, _reply, self) => self.onerror?.({ message: 'boom' } as ErrorEvent)) as unknown as Worker,
    });
    expect(await crashing.run(MAIN, [''], { timeoutMs: 1000 })).toEqual({ kind: 'unavailable', reason: 'The Python worker failed to start: boom.' });
  });
});
