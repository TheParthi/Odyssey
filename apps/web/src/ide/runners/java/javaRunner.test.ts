import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { JavaRequest, JavaResponse } from './java.worker.js';
import { JAVA_BROWSER_UNSUPPORTED, JAVA_LIMITS, browserSupportsJava, createJavaRunner, defaultToolchainBase } from './javaRunner.js';
import type { RunOutcome, RunnerProgress } from '../types.js';

/**
 * The page-side protocol, against a scripted stand-in for the worker (the real compiler is
 * exercised in java.node.test.ts, the real worker in a browser). What matters here is the time limit: a hung run is reported
 * as timed out, the worker is replaced, and the remaining inputs still run.
 */

type Script = (req: JavaRequest, reply: (m: JavaResponse) => void, self: FakeWorker) => void;

class FakeWorker {
  onmessage: ((e: MessageEvent<JavaResponse>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  terminated = false;
  readonly received: JavaRequest[] = [];
  constructor(private readonly script: Script) {}
  postMessage(req: JavaRequest) {
    this.received.push(req);
    queueMicrotask(() =>
      this.script(req, (m) => {
        if (!this.terminated) this.onmessage?.({ data: m } as MessageEvent<JavaResponse>);
      }, this),
    );
  }
  terminate() {
    this.terminated = true;
  }
}

const BASE = 'https://example.test/app/toolchains/teavm-javac/';
const ok = (stdout: string): RunOutcome => ({ stdout, stderr: '', exitCode: 0, ms: 1, timedOut: false, fault: null });

let savedWorker: unknown;
beforeEach(() => {
  savedWorker = (globalThis as Record<string, unknown>).Worker;
  (globalThis as Record<string, unknown>).Worker = function NotUsed() {};
});
afterEach(() => {
  (globalThis as Record<string, unknown>).Worker = savedWorker;
});

describe('createJavaRunner', () => {
  it('states its limits', () => {
    const r = createJavaRunner({ toolchainBase: BASE, supported: () => true, createWorker: () => new FakeWorker(() => undefined) as unknown as Worker });
    expect(r.language).toBe('java');
    const all = JAVA_LIMITS.join(' ');
    expect(all).toMatch(/7\.5 MB/);
    expect(all).toMatch(/Scanner/);
    expect(all).toMatch(/default package/);
    expect(all).toMatch(/Chrom/);
  });

  it('resolves the toolchain under the app base and sends it with every request', async () => {
    expect(defaultToolchainBase()).toMatch(/\/toolchains\/teavm-javac\/$/);
    const workers: FakeWorker[] = [];
    const runner = createJavaRunner({
      toolchainBase: BASE,
      createWorker: () => {
        const w = new FakeWorker((req, reply) => reply({ id: req.id, type: 'compiled', ok: false, messages: [], compileMs: 1 }));
        workers.push(w);
        return w as unknown as Worker;
      },
    });
    await runner.run([{ name: 'Main.java', content: '' }], ['x'], { timeoutMs: 1000 });
    expect(workers[0]?.received[0]).toMatchObject({ op: 'run', toolchainBase: BASE, inputs: ['x'] });
  });

  it('collects compile output, progress and every run', async () => {
    const script: Script = (req, reply) => {
      if (req.op !== 'run') return;
      reply({ id: req.id, type: 'progress', progress: { phase: 'compiling' } });
      reply({ id: req.id, type: 'compiled', ok: true, messages: [], compileMs: 4200, wasm: new Uint8Array([0, 97, 115, 109]) });
      req.inputs.forEach((input, i) => {
        reply({ id: req.id, type: 'run-start', index: i });
        reply({ id: req.id, type: 'run-done', index: i, outcome: ok(`got ${input}`) });
      });
      reply({ id: req.id, type: 'done' });
    };
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => true, createWorker: () => new FakeWorker(script) as unknown as Worker });
    const seen: RunnerProgress[] = [];
    const res = await runner.run([{ name: 'Main.java', content: 'int main(){}' }], ['a', 'b'], { timeoutMs: 1000, onProgress: (p) => seen.push(p) });
    expect(res).toEqual({ kind: 'ran', messages: [], compileMs: 4200, runs: [ok('got a'), ok('got b')] });
    expect(seen).toContainEqual({ phase: 'compiling' });
  });

  it('passes a compile error straight through', async () => {
    const msg = { file: 'Main.java', line: 1, column: 1, severity: 'error' as const, message: 'boom' };
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => true,
      createWorker: () =>
        new FakeWorker((req, reply) => reply({ id: req.id, type: 'compiled', ok: false, messages: [msg], compileMs: 50 })) as unknown as Worker,
    });
    expect(await runner.run([{ name: 'Main.java', content: 'x' }], [''], { timeoutMs: 1000 })).toEqual({ kind: 'compile-error', messages: [msg], compileMs: 50 });
  });

  it('stops a hung run at the time limit, replaces the worker, and runs the rest from the compiled program', async () => {
    const workers: FakeWorker[] = [];
    const script: Script = (req, reply) => {
      if (req.op === 'run') {
        reply({ id: req.id, type: 'compiled', ok: true, messages: [], compileMs: 10, wasm: new Uint8Array([1, 2, 3]) });
        reply({ id: req.id, type: 'run-start', index: 0 });
        reply({ id: req.id, type: 'run-done', index: 0, outcome: ok('first') });
        reply({ id: req.id, type: 'run-start', index: 1 });
        return; // input 1 "never ends"
      }
      // exec in the replacement worker
      expect(req.start).toBe(2);
      expect([...req.wasm]).toEqual([1, 2, 3]);
      reply({ id: req.id, type: 'run-start', index: 2 });
      reply({ id: req.id, type: 'run-done', index: 2, outcome: ok('third') });
      reply({ id: req.id, type: 'done' });
    };
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => true,
      createWorker: () => {
        const w = new FakeWorker(script);
        workers.push(w);
        return w as unknown as Worker;
      },
    });
    const res = await runner.run([{ name: 'Main.java', content: '' }], ['1', 'loop', '3'], { timeoutMs: 30 });
    expect(res.kind).toBe('ran');
    if (res.kind !== 'ran') return;
    expect(res.runs[0]).toEqual(ok('first'));
    expect(res.runs[1]).toMatchObject({ timedOut: true, exitCode: null, fault: null });
    expect(res.runs[1]?.ms).toBeGreaterThanOrEqual(25);
    expect(res.runs[2]).toEqual(ok('third'));
    expect(workers[1]?.received[0]).toMatchObject({ op: 'exec', toolchainBase: BASE });
    expect(workers).toHaveLength(2);
    expect(workers[0]?.terminated).toBe(true);
  });

  it('cancel() ends the worker and resolves the run as stopped', async () => {
    const workers: FakeWorker[] = [];
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => true,
      createWorker: () => {
        const w = new FakeWorker(() => undefined);
        workers.push(w);
        return w as unknown as Worker;
      },
    });
    const pending = runner.run([{ name: 'Main.java', content: '' }], [''], { timeoutMs: 1000 });
    runner.cancel();
    expect(await pending).toEqual({ kind: 'unavailable', reason: 'Stopped.' });
    expect(workers[0]?.terminated).toBe(true);
  });

  it('says plainly, without starting a worker, when the browser lacks WebAssembly GC', async () => {
    let made = 0;
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => false, createWorker: () => { made++; return new FakeWorker(() => undefined) as unknown as Worker; } });
    expect(await runner.run([{ name: 'Main.java', content: '' }], [''], { timeoutMs: 1000 })).toEqual({ kind: 'unavailable', reason: JAVA_BROWSER_UNSUPPORTED });
    expect(made).toBe(0);
    expect(JAVA_BROWSER_UNSUPPORTED).toMatch(/WebAssembly GC.*Chrome or Edge/);
    // Node 24's V8 has both features, so the real probe says yes here.
    expect(browserSupportsJava()).toBe(true);
  });

  it('reports a toolchain that cannot load as unavailable', async () => {
    const runner = createJavaRunner({ toolchainBase: BASE, supported: () => true,
      createWorker: () => new FakeWorker((req, reply) => reply({ id: req.id, type: 'unavailable', reason: 'offline' })) as unknown as Worker,
    });
    expect(await runner.run([{ name: 'Main.java', content: '' }], [''], { timeoutMs: 1000 })).toEqual({ kind: 'unavailable', reason: 'offline' });
  });
});
