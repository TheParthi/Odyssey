// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimedSession, type SessionSummary } from './TimedSession.js';

const PHASES = [
  { id: 'req', label: 'Requirements', minutes: 5 },
  { id: 'cap', label: 'Capacity', minutes: 5 },
  { id: 'design', label: 'Design', minutes: 15 },
  { id: 'deep', label: 'Deep dive', minutes: 20 },
];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-08T10:00:00Z') });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function setup(onEnd = vi.fn<(s: SessionSummary) => void>()) {
  render(
    <TimedSession studio="system-design" problemTitle="Design a URL shortener" durations={[30, 45]} phases={PHASES} attempts={2} verdict={null} onEnd={onEnd}>
      {(v) => <p data-testid="work">{v.locked ? 'hints locked' : 'hints open'}</p>}
    </TimedSession>,
  );
  return onEnd;
}

describe('TimedSession', () => {
  it('starts with the picked duration, scales phases to it, and locks hints while running', () => {
    setup();
    fireEvent.click(screen.getByRole('radio', { name: /30/ }));
    expect(screen.getByText('Phase times are scaled to your 30 minutes.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start the 30-minute timer/ }));
    expect(screen.getByRole('timer')).toHaveTextContent('30:00');
    expect(screen.getByTestId('work')).toHaveTextContent('hints locked');
    advance(61_000);
    expect(screen.getByRole('timer')).toHaveTextContent('28:59');
  });

  it('does not count paused time', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Start the 30-minute timer/ }));
    advance(10_000);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('Paused')).toBeInTheDocument();
    advance(5 * 60_000);
    expect(screen.getByRole('timer')).toHaveTextContent('29:50');
    expect(screen.getByTestId('work')).toHaveTextContent('hints locked');
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    advance(10_000);
    expect(screen.getByRole('timer')).toHaveTextContent('29:40');
  });

  it('ends by itself when time is up, unlocks hints, and reports once with per-phase use', () => {
    const onEnd = setup();
    fireEvent.click(screen.getByRole('button', { name: /Start the 30-minute timer/ }));
    advance(4 * 60_000);
    fireEvent.click(screen.getByRole('button', { name: /Next phase: Capacity/ }));
    advance(27 * 60_000);
    expect(screen.getByRole('heading', { name: 'Time is up' })).toBeInTheDocument();
    expect(screen.getByTestId('work')).toHaveTextContent('hints open');
    expect(screen.getByText('Nothing was submitted to the judge')).toBeInTheDocument();
    expect(onEnd).toHaveBeenCalledTimes(1);
    const s = onEnd.mock.calls[0]?.[0];
    expect(s?.endReason).toBe('time-up');
    expect(s?.timeMs).toBe(30 * 60_000);
    expect(s?.phases.map((p) => p.usedMs)).toEqual([4 * 60_000, 26 * 60_000, 0, 0]);
    advance(60_000);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('marks a phase that ran over in words, not colour alone', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Start the 30-minute timer/ }));
    advance(4 * 60_000 + 30_000);
    expect(screen.getByText(/over by 0:30/)).toBeInTheDocument();
  });

  it('shows the caller’s verdict and attempt count in the summary', () => {
    const { rerender } = render(
      <TimedSession studio="dsa" problemTitle="Two sum" attempts={0} verdict={null}>
        {(v) => (
          <button type="button" onClick={v.finish}>
            submit
          </button>
        )}
      </TimedSession>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Start/ }));
    advance(90_000);
    fireEvent.click(screen.getByRole('button', { name: 'submit' }));
    rerender(
      <TimedSession studio="dsa" problemTitle="Two sum" attempts={3} verdict={{ verdict: 'passed', detail: '40 of 40 hidden cases passed' }}>
        {() => null}
      </TimedSession>,
    );
    expect(screen.getByRole('heading', { name: 'You finished' })).toBeInTheDocument();
    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText('40 of 40 hidden cases passed')).toBeInTheDocument();
    expect(screen.getByText('1:30')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
