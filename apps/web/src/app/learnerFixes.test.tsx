// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { ALGORITHM_BY_ID } from '@odyssey/engine-dsa/algo';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeftTabs } from '../problem/LeftTabs.js';
import { startingOrder, type AttemptRecord } from '../practice/model/attempts.js';
import { TRACE_TIMEOUT_MS, useJudge } from '../studios/dsa/bank/JudgePanel.js';
import { Shell } from './Shell.js';
import { DRAFT_DELAY_MS, TEXT_DRAFT_PREFIX, useSavedText } from './useSavedDraft.js';

/** Regressions for defects a learner hit on 2026-12-12 (skip link, lost drafts, traces, tabs). */
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('skip to the workspace', () => {
  it('moves focus into the workspace without changing the route', () => {
    location.hash = '#/dsa/problem-t0002';
    render(
      <Shell studio={null} route={{ view: 'index' }} onNavigate={() => undefined}>
        <p>page</p>
      </Shell>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Skip to the workspace' }));
    expect(location.hash).toBe('#/dsa/problem-t0002');
    expect(document.getElementById('workspace')).toHaveFocus();
  });

  it('lands on the problem row when the header carries one, so Run is still ahead', () => {
    render(
      <Shell studio={null} route={{ view: 'index' }} onNavigate={() => undefined}>
        <p>page</p>
      </Shell>,
    );
    const bar = document.createElement('div');
    bar.className = 'plyt__bar';
    bar.tabIndex = -1;
    document.getElementById('shell-bar-slot')!.append(bar);
    fireEvent.click(screen.getByRole('link', { name: 'Skip to the workspace' }));
    expect(bar).toHaveFocus();
  });
});

describe('typed text is kept', () => {
  it('saves after a pause, restores on the next visit, and forgets an untouched value', () => {
    vi.useFakeTimers();
    const first = renderHook(() => useSavedText('t', 'start'));
    act(() => first.result.current[1]('my work'));
    act(() => void vi.advanceTimersByTime(DRAFT_DELAY_MS));
    first.unmount();
    const again = renderHook(() => useSavedText('t', 'start'));
    expect(again.result.current[0]).toBe('my work');
    act(() => again.result.current[1]('start'));
    act(() => void vi.advanceTimersByTime(DRAFT_DELAY_MS));
    expect(localStorage.getItem(`${TEXT_DRAFT_PREFIX}t`)).toBeNull();
  });

  it('is written at once when the page is hidden, before the pause is over', () => {
    const { result } = renderHook(() => useSavedText('t', ''));
    act(() => result.current[1]('typed just before reload'));
    act(() => void dispatchEvent(new Event('pagehide')));
    expect(localStorage.getItem(`${TEXT_DRAFT_PREFIX}t`)).toContain('typed just before reload');
  });
});

describe('the first recommendation', () => {
  const items = [{ id: 'hard', easy: false }, { id: 'easy', easy: true }];
  const order = (attempts: AttemptRecord[]) => startingOrder(attempts, 'dsa', items, (i) => i.easy).map((i) => i.id);
  it('offers Easy first until something has passed, then keeps the list order', () => {
    expect(order([])).toEqual(['easy', 'hard']);
    expect(order([{ studio: 'dsa', problemId: 'easy', verdict: 'passed' } as AttemptRecord])).toEqual(['hard', 'easy']);
  });
});

describe('problem tabs', () => {
  it('puts the tabs that do not fit under More instead of drawing over it', () => {
    // jsdom has no layout: each tab is 100px wide and the row has room for three.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.children.length * 100;
    });
    const tabs = ['Problem', 'Solution', 'Alternatives', 'Experiments', 'Debugging'].map((label) => ({ id: label, label, render: () => null }));
    render(<LeftTabs tabs={tabs} value="Problem" onChange={() => undefined} fold={5} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Problem', 'Solution', 'Alternatives']);
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('menuitem', { name: 'Debugging' })).toBeInTheDocument();
  });
});

/** A worker whose run never answers, as with `while (true) {}`. */
class HangingWorker {
  static last: HangingWorker | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror = null;
  terminated = false;
  constructor() {
    HangingWorker.last = this;
  }
  postMessage(req: { id: number }): void {
    this.onmessage?.({ data: { id: req.id, op: 'started' } } as MessageEvent);
  }
  terminate(): void {
    this.terminated = true;
  }
}

describe('tracing the learner’s code', () => {
  const def = [...ALGORITHM_BY_ID.values()][0]!;
  const hook = () => renderHook(() => useJudge({ def, code: 'x', onSave: () => undefined, onJudged: () => undefined }));
  const trace = { op: 'trace', problem: def.id, source: 'x', raw: {} } as const;
  beforeEach(() => void vi.stubGlobal('Worker', HangingWorker));

  it('ends a run that never finishes after the trace limit, says why, and frees the buttons', () => {
    vi.useFakeTimers();
    const { result } = hook();
    act(() => result.current.send(trace));
    expect(result.current.busy).toBe('trace');
    act(() => void vi.advanceTimersByTime(TRACE_TIMEOUT_MS));
    expect(result.current.busy).toBeNull();
    expect(result.current.faultOp).toBe('trace');
    expect(result.current.fault).toMatch(/Stopped after 3 seconds/);
    expect(HangingWorker.last?.terminated).toBe(true);
  });

  it('can be cancelled', () => {
    const { result } = hook();
    act(() => result.current.send(trace));
    act(() => result.current.cancel());
    expect(result.current.busy).toBeNull();
    expect(HangingWorker.last?.terminated).toBe(true);
  });

  it('shows why an unreadable test case was not traced, and no earlier trace', () => {
    const { result } = hook();
    act(() => result.current.send(trace));
    act(() => result.current.reject([{ field: 'nums', message: 'Not a list.' }]));
    expect(result.current.trace).toEqual({ ok: false, errors: [{ field: 'nums', message: 'Not a list.' }] });
    expect(result.current.steps).toEqual([]);
    expect(result.current.busy).toBeNull();
  });
});
