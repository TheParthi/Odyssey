// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import type { RunResult, Step } from '@odyssey/engine-prog';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Debugger } from './Debugger.js';

const SOURCE = 'x = 1\nprint(x)\n';

const step = (index: number, line: number, label: string, vars: ReadonlyArray<readonly [string, { text: string }]>, outputLines: number): Step =>
  ({ index, line, label, outputLines, stack: [{ fn: '<program>', line, vars }] }) as unknown as Step;

const result = (over: Partial<RunResult> = {}): RunResult =>
  ({
    output: ['1'],
    steps: [
      step(0, 1, 'set x', [], 0),
      step(1, 2, 'call print', [['x', { text: '1' }]], 1),
    ],
    fault: null,
    syntaxFault: null,
    stepsTaken: 2,
    budget: 200_000,
    exhausted: false,
    globals: [],
    ...over,
  }) as unknown as RunResult;

describe('the Programming debugger', () => {
  afterEach(() => { cleanup(); });

  it('offers reset, back, forward and play, and disables the ones that would do nothing', () => {
    render(<Debugger result={result()} source={SOURCE} index={0} onSeek={vi.fn()} onNudge={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Forward' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
  });

  it('plays by asking for the next step, and stops when asked to pause', async () => {
    vi.useFakeTimers();
    const onNudge = vi.fn();
    render(<Debugger result={result()} source={SOURCE} index={0} onSeek={vi.fn()} onNudge={onNudge} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(onNudge).toHaveBeenCalledWith(1);
    const calls = onNudge.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(onNudge.mock.calls.length).toBe(calls);
    vi.useRealTimers();
  });

  it('shows only the output printed up to the step being looked at', () => {
    const { rerender } = render(<Debugger result={result()} source={SOURCE} index={0} onSeek={vi.fn()} onNudge={vi.fn()} />);
    expect(screen.getByText('Nothing has been printed yet at this point.')).toBeInTheDocument();
    rerender(<Debugger result={result()} source={SOURCE} index={1} onSeek={vi.fn()} onNudge={vi.fn()} />);
    expect(screen.queryByText('Nothing has been printed yet at this point.')).not.toBeInTheDocument();
    const printed = screen.getByRole('heading', { name: 'Printed so far' }).parentElement;
    expect(printed?.textContent).toContain('1');
  });

  it('says where a failed run stopped, and why, once it is at the end', () => {
    const fault = { message: 'There is no variable called missing.', at: 0, line: 2, remedy: 'Give it a value first.', stack: [] };
    render(<Debugger result={result({ fault } as Partial<RunResult>)} source={SOURCE} index={1} onSeek={vi.fn()} onNudge={vi.fn()} />);
    expect(screen.getByText(/stopped at line 2/)).toHaveTextContent('There is no variable called missing.');
  });

  it('says plainly when a program produced nothing to walk', () => {
    render(<Debugger result={result({ steps: [] })} source={SOURCE} index={0} onSeek={vi.fn()} onNudge={vi.fn()} />);
    expect(screen.getByText(/no steps to walk/)).toBeInTheDocument();
  });
});
