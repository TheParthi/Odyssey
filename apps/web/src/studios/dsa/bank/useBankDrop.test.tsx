// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MAX_CODE, MAX_SUBMISSIONS_EACH, useBank } from './bankStore.js';

describe('useBank counts what the caps drop', () => {
  afterEach(() => localStorage.clear());
  it('adds one per submission past the per-problem cap, and remembers hints', () => {
    const { result } = renderHook(() => useBank('odyssey:test:bank'));
    for (let i = 0; i < MAX_SUBMISSIONS_EACH + 2; i += 1)
      act(() => result.current.addSubmission('a', { at: `2026-12-09T00:00:${String(i).padStart(2, '0')}Z`, lang: 'javascript', verdict: 'accepted', passed: 1, total: 1, code: 'x' }));
    expect(result.current.state.submissionsDropped).toBe(2);
    act(() => result.current.revealHint('a', 2));
    act(() => result.current.revealHint('a', 1));
    expect(result.current.state.hints['a']).toBe(2);
  });
});

describe('per-problem drops and over-long code (2026-12-09)', () => {
  afterEach(() => localStorage.clear());
  it('counts drops against the problem that lost them', () => {
    const { result } = renderHook(() => useBank('odyssey:test:bank2'));
    for (let i = 0; i < MAX_SUBMISSIONS_EACH + 1; i += 1)
      act(() => {
        result.current.addSubmission('a', { at: `2026-12-09T00:00:${String(i).padStart(2, '0')}Z`, lang: 'javascript', verdict: 'accepted', passed: 1, total: 1, code: 'x' });
      });
    act(() => {
      result.current.addSubmission('b', { at: '2026-12-09T01:00:00Z', lang: 'javascript', verdict: 'accepted', passed: 1, total: 1, code: 'x' });
    });
    expect(result.current.state.submissionsDroppedBy).toEqual({ a: 1 });
  });
  it('refuses code longer than the cap instead of cutting it, and stores nothing', () => {
    const { result } = renderHook(() => useBank('odyssey:test:bank3'));
    let kept = true;
    act(() => {
      kept = result.current.addSubmission('a', { at: '2026-12-09T00:00:00Z', lang: 'javascript', verdict: 'accepted', passed: 1, total: 1, code: 'x'.repeat(MAX_CODE + 1) });
    });
    expect(kept).toBe(false);
    expect(result.current.state.submissions['a']).toBeUndefined();
  });
});
