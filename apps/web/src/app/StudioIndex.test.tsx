// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ATTEMPTS_KEY, ATTEMPTS_VERSION } from '../practice/model/attempts.js';
import { BANK_KEYS } from './bankKeys.js';
import { lessonsOf } from './curricula.js';
import { Shell } from './Shell.js';
import { readLastVisit, rememberVisit } from './studioEntry.js';
import { StudioIndex } from './StudioIndex.js';

/**
 * The home page (rebuilt 2026-12-14): one thing to do, then the studios. The catalogues are
 * replaced by two short lists here, because the real ones are large downloads that belong to the
 * banks' own tests; everything the page does with a catalogue is still exercised.
 */
vi.mock('../practice/catalogues.js', async (original) => {
  const real = await original<typeof import('../practice/catalogues.js')>();
  const lists: Record<string, ReadonlyArray<{ id: string; title: string }>> = {
    lld: [
      { id: 'lld-01', title: 'Vending Machine' },
      { id: 'lld-02', title: 'Parking Lot' },
    ],
  };
  return { ...real, catalogue: (s: string) => Promise.resolve(lists[s] ?? []), extraTitles: () => Promise.resolve([]) };
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const attempt = (p: Record<string, unknown>) => ({
  studio: 'lld', problemId: 'lld-01', language: 'java', at: new Date(Date.now() - 3_600_000).toISOString(), timeMs: 60_000, hintsUsed: 0, verdict: 'failed', mode: 'untimed', ...p,
});
const seedAttempts = (list: unknown[]) => localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ version: ATTEMPTS_VERSION, attempts: list }));

function home() {
  const onOpen = vi.fn();
  const onNavigate = vi.fn();
  const view = render(<StudioIndex onOpen={onOpen} onNavigate={onNavigate} />);
  return { onOpen, onNavigate, ...view };
}

describe('the home page for a new learner', () => {
  it('offers one first step, and no figures that would have to be invented', () => {
    const { container } = home();
    // The page's title says what the place is; the first step is the one green button under it.
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Practise software engineering. Watch every line run.' })).toBeInTheDocument();
    // Beside it, one quiet way down to the studios; it is not a second primary action.
    expect(screen.getByRole('button', { name: 'Browse the studios' })).not.toHaveClass('btn--primary');
    expect(screen.getByRole('button', { name: 'Start the first problem' })).toBeInTheDocument();
    expect(container.querySelectorAll('.btn--primary')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /^Continue/ })).not.toBeInTheDocument();
    expect(container.querySelector('.index__figures')).toBeNull();
    expect(container.querySelector('.act')).toBeNull();
    expect(screen.getByText('Your work stays on this device.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Progress page' })).toHaveAttribute('href', '#/progress');
  });

  it('says what Odyssey is for, in a section of its own with four answers', () => {
    home();
    // The hero says in plain words what the place is.
    expect(screen.getByText(/Odyssey is a free place to learn and practise software engineering/)).toBeInTheDocument();
    const section = screen.getByRole('heading', { level: 2, name: 'What Odyssey is for' }).closest('section')!;
    const answer = (q: string) => within(section).getByRole('heading', { level: 3, name: q }).nextElementSibling;
    expect(answer('What it is')).toHaveTextContent(/free place to learn and practise software engineering in one site: programming, data structures and algorithms, SQL, system design, low-level design and engineering practice/);
    expect(answer('Why it exists')).toHaveTextContent(/Your real code runs in this browser\..*the input, your output and the expected output, and the actual error when the code is wrong\..*step by step, one line at a time, as a 3D simulation/);
    expect(answer('Who it is for')).toHaveTextContent(/a beginner writing a first program to someone preparing for interviews\..*a newcomer can follow them/);
    expect(answer('What it promises')).toHaveTextContent(/free\. There is no account and nothing to install\. Your work stays on your device, and nothing tracks you\./);
    expect(within(section).getByRole('link', { name: 'Credits page' })).toHaveAttribute('href', '#/credits');
    expect(within(section).getAllByRole('listitem')).toHaveLength(4);
  });

  it('lists all six studios, each one button for the whole tile', () => {
    const { onOpen, container } = home();
    const tiles = screen.getAllByRole('button', { name: /^Open the .+ studio$/ });
    expect(tiles).toHaveLength(6);
    expect(container.querySelectorAll('.tile .btn')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Open the SQL studio' }));
    expect(onOpen).toHaveBeenCalledWith('sql');
  });

  it('states how many lessons a studio really has', async () => {
    home();
    const n = lessonsOf('sql').length;
    const sql = screen.getByRole('button', { name: 'Open the SQL studio' }).closest('li')!;
    expect((await within(sql).findByText('lessons')).nextElementSibling).toHaveTextContent(new RegExp(`^${String(n)}$`));
  });
});

describe('the home page for a returning learner', () => {
  it('continues the lesson they were last on, by its real title', async () => {
    rememberVisit('dsa', 'problem-t0002');
    rememberVisit('sql', 'sql-01-select');
    expect(readLastVisit()).toEqual({ studioId: 'sql', lessonId: 'sql-01-select' });
    const { onNavigate, container } = home();
    const title = lessonsOf('sql').find((l) => l.id === 'sql-01-select')!.title;
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(container.querySelectorAll('.btn--primary')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: `Continue ${title}` }));
    expect(onNavigate).toHaveBeenCalledWith({ view: 'studio', studioId: 'sql', lessonId: 'sql-01-select' });
    expect(screen.queryByRole('button', { name: 'Start the first problem' })).not.toBeInTheDocument();
  });

  it('falls back to the last judged attempt when no visit was remembered, and says how it went', async () => {
    seedAttempts([attempt({})]);
    const { onNavigate } = home();
    expect(await screen.findByRole('heading', { level: 1, name: 'Vending Machine' })).toBeInTheDocument();
    expect(screen.getByText(/Last attempt .+, did not pass/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue Vending Machine' }));
    expect(onNavigate).toHaveBeenCalledWith({ view: 'studio', studioId: 'lld', lessonId: 'problem-lld-01' });
  });

  it('shows their own counts, the activity in words, and what came before', async () => {
    // Both on today's date whatever the hour the test runs at.
    const noon = new Date();
    noon.setHours(12, 0, 0, 0);
    const later = new Date(noon.getTime() + 300_000);
    seedAttempts([attempt({ problemId: 'lld-02', verdict: 'passed', at: noon.toISOString() }), attempt({ at: later.toISOString() })]);
    localStorage.setItem(BANK_KEYS.lld, JSON.stringify({ done: ['lld-02'], bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null }));
    const { container } = home();
    const figures = container.querySelector('.index__figures') as HTMLElement;
    expect(within(figures).getByText('problem passed').nextElementSibling).toHaveTextContent('1');
    expect(within(figures).getByText('marked done by you').nextElementSibling).toHaveTextContent('1');
    expect(screen.getByText(/^2 attempts on 1 day in the last 12 weeks$/)).toBeInTheDocument();
    const lld = screen.getByRole('button', { name: 'Open the Low-Level Design studio' }).closest('li')!;
    const mine = await within(lld).findByText('problems passed');
    expect(mine.nextElementSibling).toHaveTextContent(/^1 of 2$/);
    expect(mine.parentElement).toHaveAttribute('data-mine');
    // With work on the page, the page's one title is the thing to go back to.
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Practise software engineering. Watch every line run.' })).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Parking Lot.*passed/ })).toHaveAttribute('href', '#/lld/problem-lld-02');
  });
});

describe('the sidebar', () => {
  const shell = (route: Parameters<typeof Shell>[0]['route']) =>
    render(
      <Shell studio={null} route={route} onNavigate={() => undefined}>
        <p>page</p>
      </Shell>,
    );

  it('marks Home as the current page, and has one entry for each place', () => {
    shell({ view: 'index' });
    const nav = screen.getByRole('navigation', { name: 'Odyssey' });
    expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    for (const name of ['Progress', 'Revision', 'Odyssey Sheet', 'Problem banks', 'Interview prompts', 'Project Lab', 'Settings', 'Credits', 'How we know'])
      expect(within(nav).getAllByRole('button', { name })).toHaveLength(1);
    // The studios keep their own list, first, six long.
    expect(nav.querySelectorAll('.rail__list')[0]!.querySelectorAll('li')).toHaveLength(6);
  });

  it('draws no count at zero, and the real count once something is marked done', () => {
    const first = shell({ view: 'index' });
    expect(first.container.querySelector('.rail__tally')).toBeNull();
    first.unmount();
    localStorage.setItem(BANK_KEYS.dsa, JSON.stringify({ done: ['t0002', 't0003'], bookmarked: [], revision: {}, passed: {}, code: {}, lastOpened: null }));
    shell({ view: 'index' });
    expect(screen.getByRole('button', { name: /^Progress/ })).toHaveAccessibleName(/^Progress\s*, 2 problems marked done across the lists$/);
  });

  it('says so when a list of marks cannot be read', () => {
    localStorage.setItem(BANK_KEYS.sql, '{not json');
    shell({ view: 'index' });
    expect(screen.getByRole('button', { name: 'Your SQL problems marks could not be read' })).toBeInTheDocument();
  });
});
