// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { ALGORITHM_BY_ID, judge, measureGrowth, traceLearnerAnyStyle, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { runTraced } from '@odyssey/learner-js';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JudgePanel } from './JudgePanel.js';
import type { JudgeRequest, JudgeResponse } from './judge.worker.js';

/**
 * The panel against the real engine: this fake Worker answers each request by calling the DSA
 * engine's own judge, measureGrowth and traceLearnerAnyStyle in-process, exactly as judge.worker.ts does.
 * Only the thread is fake; every verdict on screen comes from really running the code.
 */
class InProcessWorker {
  onmessage: ((e: MessageEvent<JudgeResponse>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  terminated = false;
  postMessage(req: JudgeRequest): void {
    const def = ALGORITHM_BY_ID.get(req.problem) as unknown as AlgorithmDef<unknown, unknown>;
    const res: JudgeResponse =
      req.op === 'judge'
        ? { id: req.id, op: 'judge', report: judge(def, req.source) }
        : req.op === 'growth'
          ? { id: req.id, op: 'growth', report: measureGrowth(def, req.source) }
          : { id: req.id, op: 'trace', trace: traceLearnerAnyStyle(def, req.source, req.raw, runTraced) };
    queueMicrotask(() => this.onmessage?.({ data: res } as MessageEvent<JudgeResponse>));
  }
  terminate(): void {
    this.terminated = true;
  }
}

const def = ALGORITHM_BY_ID.get('two-sum') ?? [...ALGORITHM_BY_ID.values()][0];

describe('JudgePanel (the learner’s own code, judged)', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', InProcessWorker);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('passes the reference listing on every example and hidden test', async () => {
    if (def === undefined) throw new Error('no DSA problem');
    const onJudged = vi.fn();
    render(<JudgePanel def={def} code={def.listing} onSave={() => undefined} onJudged={onJudged} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    expect(await screen.findByText(/^Passed all \d+ tests\.$/)).toBeInTheDocument();
    expect(onJudged).toHaveBeenCalledWith(true);
  });

  it('shows the smallest failing input, with expected and got, for wrong code', async () => {
    if (def === undefined) throw new Error('no DSA problem');
    const wrong = `${def.listing.split('\n')[0] ?? 'function solve(input) {'}\n  return null;\n}\n`;
    const onJudged = vi.fn();
    render(<JudgePanel def={def} code={wrong} onSave={() => undefined} onJudged={onJudged} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    // Every test is listed; the view opens on the first one that failed, with its input and both outputs.
    const smallest = await screen.findByRole('tab', { name: /^Smallest failing, / });
    expect(screen.getByRole('tab', { selected: true })).not.toHaveAccessibleName(/Passed$/);
    expect(screen.getByText('Input')).toBeInTheDocument();
    expect(screen.getByText('Your output')).toBeInTheDocument();
    expect(screen.getByText('Expected output')).toBeInTheDocument();
    fireEvent.click(smallest);
    expect(screen.getByText('Smallest failing input found')).toBeInTheDocument();
    expect(screen.getByText('Expected output')).toBeInTheDocument();
    expect(screen.getByText(/^Passed \d+ of the \d+ tests that ran/)).toBeInTheDocument();
    expect(onJudged).toHaveBeenCalledWith(false);
    // The trace button now offers the failing input.
    expect(screen.getByRole('button', { name: 'Trace my code on the failing input' })).toBeEnabled();
  });

  it('reports a syntax error with its line instead of a verdict', async () => {
    if (def === undefined) throw new Error('no DSA problem');
    render(<JudgePanel def={def} code={'function solve(input) {\n  return (;\n}'} onSave={() => undefined} onJudged={() => undefined} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    });
    expect(await screen.findByText('Your code did not start.')).toBeInTheDocument();
  });

  it('draws growth with a table of the same numbers, or says why it gives none', async () => {
    if (def === undefined) throw new Error('no DSA problem');
    render(<JudgePanel def={def} code={def.listing} onSave={() => undefined} onJudged={() => undefined} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Measure growth' }));
    });
    const measured = await screen.findAllByText(/The measured points|No growth rate is given/);
    expect(measured.length).toBeGreaterThan(0);
  });

  it('traces the learner’s code in the step player', async () => {
    if (def === undefined) throw new Error('no DSA problem');
    render(<JudgePanel def={def} code={def.listing} onSave={() => undefined} onJudged={() => undefined} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Trace my code on the first example' }));
    });
    expect(await screen.findByText(/Your answer:|Your code was not traced\./)).toBeInTheDocument();
  });
});
