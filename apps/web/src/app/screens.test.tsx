// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RevisionPage } from '../practice/RevisionPage.js';
import { ATTEMPTS_KEY, ATTEMPTS_VERSION } from '../practice/model/attempts.js';
import { BANK_KEYS } from './bankKeys.js';
import { Dashboard } from './Dashboard.js';
import { Settings } from './Settings.js';
import { useThemeChoice } from './theme.js';

/** Progress, Revision and Settings: honest empty states and one theme (correction item 8). */
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const dashboard = () => render(<Dashboard onOpenStudio={() => undefined} onOpenProjects={() => undefined} />);

describe('Progress when there are no lesson exercises', () => {
  it('says nothing is recorded only when nothing is', () => {
    dashboard();
    expect(screen.getByText('Nothing recorded yet.')).toBeInTheDocument();
  });

  it('does not say it to someone with problem-bank attempts and ticks', () => {
    localStorage.setItem(
      ATTEMPTS_KEY,
      JSON.stringify({
        version: ATTEMPTS_VERSION,
        attempts: [{ studio: 'dsa', problemId: 't0002', language: 'java', at: '2026-12-10T10:00:00.000Z', timeMs: 1000, hintsUsed: 0, verdict: 'passed', mode: 'untimed' }],
      }),
    );
    localStorage.setItem(BANK_KEYS.dsa, JSON.stringify({ done: ['t0002'], bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null }));
    dashboard();
    expect(screen.queryByText('Nothing recorded yet.')).not.toBeInTheDocument();
    expect(screen.getByText('No lesson exercises recorded yet.')).toBeInTheDocument();
    expect(screen.getByText(/1 judged attempt is listed under Practice record, and 1 problem is marked done by you/)).toBeInTheDocument();
  });
});

describe('Revision with nothing scheduled', () => {
  it('offers the way to the DSA problem bank', () => {
    const onOpen = vi.fn();
    render(<RevisionPage onOpen={onOpen} />);
    expect(screen.getByText('Nothing to revise yet.')).toBeInTheDocument();
    expect(screen.getByText('again in 7 days, then 21')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open the DSA problem bank' }));
    expect(onOpen).toHaveBeenCalledWith('dsa', 'bank');
  });
});

describe('the theme', () => {
  it('is one choice for every picker', () => {
    const sidebar = renderHook(() => useThemeChoice());
    const settings = renderHook(() => useThemeChoice());
    act(() => settings.result.current[1]('dark'));
    expect(sidebar.result.current[0]).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    act(() => sidebar.result.current[1]('light'));
    expect(settings.result.current[0]).toBe('light');
  });

  it('Settings says its export is the SQL queries, and links to the full one', () => {
    render(<Settings />);
    expect(screen.getByRole('button', { name: 'Export my queries' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Export all my data on the Progress page' })).toHaveAttribute('href', '#/progress');
  });
});
