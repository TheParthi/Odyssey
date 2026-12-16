// @vitest-environment jsdom
/**
 * The learner's own workspace on a System Design problem (defect H7, with M4 and M5). The worker
 * is stood in for by the same `runSdJs` / `traceSdJs` it calls, in this thread, so every verdict
 * below comes from really running the code shown.
 */
import '@testing-library/jest-dom/vitest';
import { sdBank } from '@odyssey/engine-sysdesign';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { draftKey, writeDraft } from '../../../ide/drafts.js';
import { LANGUAGE_KEY } from '../../../ide/languagePreference.js';
import type { LanguageRunner } from '../../../ide/runners/types.js';
import type { SimRequest, SimResponse } from '../../../sim/sim.worker.js';
import { runTraced } from '@odyssey/learner-js';
import { problemRoute } from '../../../practice/catalogues.js';
import { SdBank } from './SdBank.js';
import { harnessFiles, runSdCompiled, runSdJs, traceSdJs, type SdWorkerRequest, type SdWorkerResponse } from './sdRun.js';

class InThreadWorker {
  static hang = false;
  onmessage: ((e: { data: SdWorkerResponse }) => void) | null = null;
  onerror: unknown = null;
  private ended = false;
  postMessage(message: SdWorkerRequest | SimRequest) {
    if (InThreadWorker.hang) return;
    queueMicrotask(() => {
      if (this.ended) return;
      if (message.op === 'solve') {
        (this.onmessage as ((e: { data: SimResponse }) => void) | null)?.({ data: { op: 'solve', run: runTraced(message.source, 'solve', [message.input]) } });
        return;
      }
      if (message.op === 'objects') return;
      const req = message;
      this.onmessage?.({ data: req.op === 'run' ? { id: req.id, op: 'run', batch: runSdJs(req.source, req.inputs) } : { id: req.id, op: 'trace', run: traceSdJs(req.source, req.input) } });
    });
  }
  terminate() {
    this.ended = true;
  }
}

const problem = sdBank.BANK.find((p) => p.id === 'sd-001')!;
const TOTAL = problem.cases.length + problem.invalid.length;

/** A correct answer for sd-001, written as a learner might, not copied from the reference. */
const CORRECT = `function solve(block) {
  if (block.kind === 'component') {
    const a = block.availability;
    if (!(a >= 0 && a <= 1)) throw new Error(block.name + ': availability must be between 0 and 1');
    return a;
  }
  if (block.parts.length === 0) throw new Error(block.name + ': a group needs at least one part');
  console.log('group ' + block.name);
  let up = 1;
  let down = 1;
  for (const part of block.parts) {
    const a = solve(part);
    up *= a;
    down *= 1 - a;
  }
  return block.kind === 'series' ? up : 1 - down;
}
`;
/** Uses the series rule for redundant copies too, and refuses nothing. */
const WRONG = `function solve(block) {
  if (block.kind === 'component') return block.availability;
  return block.parts.reduce((up, p) => up * solve(p), 1);
}
`;

const open = (code?: string) => {
  if (code !== undefined) writeDraft(draftKey('sd', 'sd-001', 'javascript'), [{ name: 'solution.js', content: code }]);
  return render(<SdBank route="problem-sd-001" onNavigate={() => undefined} />);
};
const press = async (name: 'Run' | 'Submit' | 'Simulate') => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
    await Promise.resolve();
  });
};
const marks = () => JSON.parse(localStorage.getItem(BANK_KEYS.sd) ?? '{}') as { submissions?: Record<string, Array<{ verdict: string; passed: number; total: number; code: string }>>; passed?: Record<string, string> };

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(LANGUAGE_KEY, 'javascript');
  InThreadWorker.hang = false;
  vi.stubGlobal('Worker', InThreadWorker);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a System Design problem gives the learner a workspace of their own', () => {
  it('opens with an editor on the starter, Run, Simulate and Submit, and the question before anything about its status', () => {
    const { container } = open();
    expect(screen.getByRole('textbox', { name: 'Your solution' }).textContent).toContain('return null;');
    for (const name of ['Run', 'Simulate', 'Submit']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    const left = container.querySelector('.sprob__tab')!.textContent ?? '';
    expect(left.indexOf(problem.statement.slice(0, 30))).toBeGreaterThanOrEqual(0);
    expect(left.indexOf(problem.statement.slice(0, 30))).toBeLessThan(left.indexOf('Where this problem comes from'));
    expect(left).not.toMatch(/Trace implemented|not yet shown|source-verified/);
  });

  it('gives an untouched starter no score, and records nothing', async () => {
    open();
    await press('Submit');
    expect(screen.getAllByText("You haven't changed the starter yet").length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Passed/)).not.toBeInTheDocument();
    expect(marks().submissions?.['sd-001']).toBeUndefined();
    await press('Run');
    expect(await screen.findByText('This is what the unchanged starter does.')).toBeInTheDocument();
    expect(screen.queryByText(/^Passed (all )?\d/)).not.toBeInTheDocument();
  });

  it('passes a correct solution on every case and refused input, and records it', async () => {
    open(CORRECT);
    await press('Submit');
    expect(await screen.findByText(`Passed all ${String(TOTAL)}.`)).toBeInTheDocument();
    expect(marks().submissions?.['sd-001']?.[0]).toMatchObject({ verdict: 'accepted', passed: TOTAL, total: TOTAL, code: CORRECT });
    expect(marks().passed?.['sd-001']).toBeDefined();
    const attempts = JSON.parse(localStorage.getItem('odyssey:attempts') ?? '{}') as { attempts: Array<{ studio: string; problemId: string; verdict: string }> };
    expect(attempts.attempts[0]).toMatchObject({ studio: 'system-design', problemId: 'sd-001', verdict: 'passed' });
  });

  it('says what a wrong solution got and what was expected', async () => {
    const { container } = open(WRONG);
    await press('Submit');
    await waitFor(() => expect(container.querySelector('.sprob__verdicts')).not.toBeNull());
    expect(screen.queryByText(`Passed all ${String(TOTAL)}.`)).not.toBeInTheDocument();
    expect(screen.getAllByText('Wrong answer').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Not refused').length).toBe(problem.invalid.length);
    expect(screen.getAllByText('First difference').length).toBeGreaterThan(0);
    expect(marks().passed?.['sd-001']).toBeUndefined();
  });

  it('runs on the learner’s chosen input, showing their output beside the reference’s', async () => {
    const { container } = open(WRONG);
    await press('Run');
    await waitFor(() => expect(container.querySelector('.sprob__verdicts')).not.toBeNull());
    const first = container.querySelector('.bplay__case')!;
    expect(first.textContent).toContain('Your test input');
    expect(first.textContent).toContain(String(sdBank.run(problem, structuredClone(problem.sample)).output));
  });

  it('reports no result when the test input is rejected and nothing ran (M5)', async () => {
    open(CORRECT);
    await press('Run');
    await screen.findByText(/^Passed all/);
    cleanup();
    localStorage.setItem('odyssey:draft:v1:sd-input:sd-001', JSON.stringify('{ not json'));
    open(CORRECT);
    await press('Run');
    expect(await screen.findByText(/not valid JSON, so nothing was run/)).toBeInTheDocument();
    expect(screen.queryByText(/^Passed/)).not.toBeInTheDocument();
  });

  it('keeps the draft across a reload', async () => {
    const first = open(CORRECT);
    first.unmount();
    render(<SdBank route="problem-sd-001" onNavigate={() => undefined} />);
    expect(screen.getByRole('textbox', { name: 'Your solution' }).textContent).toContain("a group needs at least one part");
  });

  it('traces the learner’s own JavaScript step by step', async () => {
    const host = document.body.appendChild(document.createElement('main'));
    host.id = 'workspace';
    open(CORRECT);
    await press('Simulate');
    const sim = await screen.findByRole('region', { name: /^Simulation of/ });
    expect(within(sim).getByText('Your JavaScript code')).toBeInTheDocument();
    // Stepping lights the learner's own lines, one at a time.
    const lit = () => sim.querySelector('[aria-current="step"]')?.textContent;
    await waitFor(() => expect(lit()).toBeTruthy());
    const first = lit();
    fireEvent.click(within(sim).getByRole('button', { name: 'Next step' }));
    expect(lit()).toBeTruthy();
    expect(lit()).not.toBe(first);
    fireEvent.click(within(sim).getByRole('button', { name: /Back to the problem/ }));
    expect(screen.queryByRole('region', { name: /^Simulation of/ })).not.toBeInTheDocument();
    host.remove();
  });

  it('ends a run that does not finish and shows no verdict', async () => {
    open(CORRECT);
    InThreadWorker.hang = true;
    vi.useFakeTimers();
    await press('Run');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(screen.getByText(/Stopped after 3 seconds/)).toBeInTheDocument();
    expect(screen.getByText('Did not finish')).toBeInTheDocument();
    expect(screen.queryByText(/^Passed/)).not.toBeInTheDocument();
  });

  it('keeps the solution closed until the learner has attempted', () => {
    open();
    fireEvent.click(screen.getByRole('tab', { name: 'Solution' }));
    expect(screen.queryByRole('button', { name: 'Run the reference' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show the solution now' })).toBeInTheDocument();
  });

  it('routes a recorded bank attempt back to its problem, and a prompt to its prompt', () => {
    expect(problemRoute('system-design', 'sd-001')).toBe('problem-sd-001');
    expect(problemRoute('system-design', 'sdi-01')).toBe('interview-sdi-01');
  });
});

describe('compiled languages run through the engine’s own harness', () => {
  it('sends the learner’s file with the harness, and main.py as the Python entry', () => {
    expect(harnessFiles('python', 'x').map((f) => f.name)).toEqual(['solution.py', 'odyssey.py', 'main.py']);
    expect(harnessFiles('java', 'x').map((f) => f.name)).toEqual(['Solution.java', 'Json.java', 'SdMain.java']);
    expect(harnessFiles('cpp', 'x').map((f) => f.name)).toEqual(['solution.cpp', 'odyssey.hpp', 'main.cpp']);
  });

  it('claims an output only from a run that printed one, and reports a compile error as one', async () => {
    const runner = (result: Awaited<ReturnType<LanguageRunner['run']>>) => ({ language: 'java', limits: [], cancel: () => undefined, run: () => Promise.resolve(result) }) as LanguageRunner;
    const run = (stdout: string) => ({ stdout, stderr: '', exitCode: 0, ms: 1, timedOut: false, fault: null });
    const ok = await runSdCompiled(runner({ kind: 'ran', messages: [], compileMs: 1, runs: [run('mine\n@@odyssey:out 2\n@@odyssey:end\n'), run('')] }), 'java', 'x', [1, 2], () => undefined);
    expect(ok.kind === 'ran' && ok.runs[0]).toMatchObject({ ok: true, output: 2, printed: ['mine'] });
    expect(ok.kind === 'ran' && ok.runs[1]?.ok).toBe(false);
    const bad = await runSdCompiled(runner({ kind: 'compile-error', compileMs: 1, messages: [{ file: 'Solution.java', line: 3, column: 1, severity: 'error', message: "';' expected" }] }), 'java', 'x', [1], () => undefined);
    expect(bad).toMatchObject({ kind: 'compile-error', message: "Solution.java, line 3: ';' expected" });
  });
});
