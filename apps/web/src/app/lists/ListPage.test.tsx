// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_BANK, type useBank } from '../../studios/dsa/bank/bankStore.js';
import { ListPage } from './ListPage.js';
import type { ListItem, ListSource } from './types.js';

const item = (id: string, group: string, section: string, printed: string): ListItem => ({
  id,
  markIds: [id],
  title: `Problem ${id}`,
  groupPath: [group, section],
  difficulty: { tier: 1, label: 'Easy' },
  topics: [],
  open: { kind: 'odyssey', route: id },
  workspace: 'built',
  languages: ['js'],
  tags: { printed: [printed] },
});

const SOURCE: ListSource = {
  key: 'test:list',
  title: 'Fixture list',
  description: 'A fixture.',
  about: 'About it.',
  numbered: false,
  items: [item('a', 'G1', 'S1', 'Basic'), item('b', 'G1', 'S1', 'Hard'), item('c', 'G2', 'S2', 'Basic')],
  tierLabels: ['Easy', 'Medium', 'Hard'],
  filters: { topic: false, language: false },
  tagFilters: [{ key: 'printed', legend: 'Difficulty as printed' }],
  coverageLegend: () => 'All built.',
  passedCount: null,
  noun: 'problems',
};

function bank() {
  return { state: { ...EMPTY_BANK }, loaded: { kind: 'ok', value: EMPTY_BANK }, saveFailed: false, toggleDone: vi.fn(), toggleBookmark: vi.fn(), clearDone: vi.fn() } as unknown as ReturnType<typeof useBank> & {
    toggleDone: ReturnType<typeof vi.fn>;
    toggleBookmark: ReturnType<typeof vi.fn>;
  };
}

describe('the list keyboard and filters', () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    // Open sections and scroll are stored per list in localStorage now (mandate §14: a reload
    // must restore them), so each test starts from the list default.
    localStorage.removeItem('odyssey:ui:list:v1');
    localStorage.removeItem('odyssey:place:v1');
    localStorage.removeItem('odyssey:attempts');
  });

  it('Space ticks the focused row, s stars it, and ← goes to its section header', () => {
    const b = bank();
    render(<ListPage source={SOURCE} bank={b} onOpen={() => undefined} />);
    const title = screen.getByRole('button', { name: 'Problem a' });
    title.focus();
    fireEvent.keyDown(title, { key: ' ' });
    expect(b.toggleDone).toHaveBeenCalledWith('a');
    fireEvent.keyDown(title, { key: 's' });
    expect(b.toggleBookmark).toHaveBeenCalledWith('a');
    fireEvent.keyDown(title, { key: 'ArrowLeft' });
    expect(screen.getByRole('button', { name: /^S1/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect(title).toHaveFocus();
  });

  it('→ opens a closed group and ← closes it again', () => {
    render(<ListPage source={SOURCE} bank={bank()} onOpen={() => undefined} />);
    const g2 = screen.getByRole('button', { name: /^G2/ });
    expect(g2).toHaveAttribute('aria-expanded', 'false');
    g2.focus();
    fireEvent.keyDown(g2, { key: 'ArrowRight' });
    expect(g2).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(g2, { key: 'ArrowLeft' });
    expect(g2).toHaveAttribute('aria-expanded', 'false');
  });

  it('a tag filter keeps only rows whose source printed that word', () => {
    const { container } = render(<ListPage source={SOURCE} bank={bank()} onOpen={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Difficulty as printed' })).getByRole('checkbox', { name: 'Hard' }));
    expect(screen.getByText('1 of 3 problems match')).toBeInTheDocument();
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Remove the filter Hard' })).toBeInTheDocument();
  });

  it('a studio bank shows Start learning on a first visit, with the first row that has a workspace', () => {
    const onOpen = vi.fn();
    render(<ListPage source={SOURCE} bank={bank()} studio="dsa" onOpen={onOpen} />);
    const card = screen.getByRole('region', { name: 'Continue learning' });
    expect(within(card).getByText('Start learning', { selector: 'p' })).toBeInTheDocument();
    expect(within(card).getByText('Problem a')).toBeInTheDocument();
    expect(within(card).getByText('G1 · S1')).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: /Start learning/ }));
    expect(onOpen).toHaveBeenCalledWith('a');
  });

  it('a remembered place becomes Continue, and opens that topic with the rest collapsed', () => {
    localStorage.setItem('odyssey:place:v1', JSON.stringify({ dsa: 'problem-c' }));
    render(<ListPage source={SOURCE} bank={bank()} studio="dsa" onOpen={() => undefined} />);
    const card = screen.getByRole('region', { name: 'Continue learning' });
    expect(within(card).getByText('Continue learning')).toBeInTheDocument();
    expect(within(card).getByText('Problem c')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^G2/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /^G1/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('restores the sections a learner had open, so going back to the bank is where they left it', () => {
    localStorage.setItem('odyssey:ui:list:v1', JSON.stringify({ 'test:listFixture list': { open: ['g:G2', 'g:G2/s:S2'], scroll: 0 } }));
    render(<ListPage source={SOURCE} bank={bank()} onOpen={() => undefined} />);
    expect(screen.getByRole('button', { name: /^G2/ })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /^G1/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('ignores a corrupt stored view instead of failing to open', () => {
    localStorage.setItem('odyssey:ui:list:v1', '{ not json');
    render(<ListPage source={SOURCE} bank={bank()} onOpen={() => undefined} />);
    expect(screen.getByRole('button', { name: /^G1/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('every accordion header states its own solved count and its difficulty breakdown', () => {
    render(<ListPage source={SOURCE} bank={bank()} onOpen={() => undefined} />);
    const g1 = screen.getByRole('button', { name: /^G1/ });
    expect(g1).toHaveTextContent('0 / 2');
    expect(within(g1).getByTitle('Easy: 0 of 2 marked done')).toBeInTheDocument();
  });

  it('a long filter has a search box, and choosing a value keeps only its rows', () => {
    render(<ListPage source={{ ...SOURCE, tagFilters: [{ key: 'printed', legend: 'Company', find: 'Find a company' }] }} bank={bank()} onOpen={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    const box = screen.getByRole('searchbox', { name: 'Find a company' });
    fireEvent.change(box, { target: { value: 'har' } });
    // The list's own difficulty filter also has a "Hard", so look inside this filter only.
    const company = within(screen.getByRole('group', { name: 'Company' }));
    expect(company.queryByRole('checkbox', { name: 'Basic' })).toBeNull();
    fireEvent.click(company.getByRole('checkbox', { name: 'Hard' }));
    expect(screen.getByRole('button', { name: 'Problem b' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Problem a' })).toBeNull();
    fireEvent.change(box, { target: { value: 'zzz' } });
    expect(screen.getByText('Nothing on record by that name.')).toBeInTheDocument();
  });
});
