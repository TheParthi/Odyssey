// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHEET, SheetView, builtTarget, groupSheet } from './SheetView.js';
import { EMPTY_BANK, type useBank } from './bankStore.js';

function fakeBank(done: string[] = [], toggleDone = vi.fn()): ReturnType<typeof useBank> {
  return { state: { ...EMPTY_BANK, done }, loaded: { kind: 'ok', value: EMPTY_BANK }, saveFailed: false, toggleDone, toggleBookmark: vi.fn(), clearDone: vi.fn() } as unknown as ReturnType<typeof useBank>;
}

/** Search is debounced as you type; Enter applies it at once. */
function search(value: string) {
  const box = screen.getByLabelText('Search titles');
  fireEvent.change(box, { target: { value } });
  fireEvent.keyDown(box, { key: 'Enter' });
}

describe('the Odyssey Sheet screen', () => {
  afterEach(() => {
    cleanup();
    // The lists keep open groups per session; each test starts from the default.
    sessionStorage.clear();
    // Open sections and scroll are stored per list in localStorage now (mandate §14: a reload
    // must restore them), so each test starts from the list default.
    localStorage.removeItem('odyssey:ui:list:v1');
  });

  it('groups all 495 positions into 20 steps in sheet order', () => {
    const steps = groupSheet(SHEET.items);
    expect(steps).toHaveLength(SHEET.counts.steps);
    const positions = steps.flatMap((s) => s.sections.flatMap((sec) => sec.items.map((i) => i.position)));
    expect(positions).toEqual(SHEET.items.map((i) => i.position));
    expect(positions).toHaveLength(495);
    // A step's name never comes back later: each step is one contiguous run of the sheet.
    expect(new Set(steps.map((s) => s.name)).size).toBe(steps.length);
  });

  it('every position has an Odyssey page to open (the sheet is complete)', () => {
    const missing = SHEET.items.filter((i) => builtTarget(i) === null).map((i) => `${String(i.position)} ${i.title}`);
    expect(missing).toEqual([]);
  });

  /**
   * The credit used to be printed here in full, brand name and all. The owner moved it to one
   * Credits page (2026-12-11), so the same claim is made in two halves, and both are asserted:
   * the screen says the sequence is taken from a published sheet and opens the credit, and
   * `app/Credits.test.tsx` holds the full credit text and the live-sheet link it opens to.
   */
  it('says the sequence is taken from a source and opens the credit for it, naming no brand', () => {
    render(<SheetView bank={fakeBank()} onOpen={() => undefined} onBank={() => undefined} />);
    const credit = document.querySelector('.bsheet__credit');
    expect(credit).not.toBeNull();
    expect(credit?.textContent ?? '').toContain('taken from a published sheet');
    expect(credit?.textContent ?? '').toContain(SHEET.source.read);
    expect(screen.getByRole('link', { name: 'Sources and credits' })).toHaveAttribute('href', '#/credits/a2z-sheet');
    for (const brand of ['TakeUForward', 'takeUforward', 'Striver', 'A2Z']) {
      expect(document.body.textContent ?? '', brand).not.toContain(brand);
    }
    // The link out to the source sheet is still offered, without naming it: it lives in the
    // More menu, whose label must also be brand-free.
    expect(SHEET.source.url).toMatch(/^https:\/\//);
  });

  it('lists every position once expanded, and opens its Odyssey page by catalogue id', () => {
    const onOpen = vi.fn();
    const first = SHEET.items[0];
    if (first === undefined) throw new Error('empty sheet');
    const { container } = render(<SheetView bank={fakeBank()} onOpen={onOpen} onBank={() => undefined} />);
    // Closed groups are not rendered (art direction §1.6); Expand all renders every row.
    expect(container.querySelectorAll('.lrow--item').length).toBeLessThan(495);
    expect(screen.getAllByRole('button', { expanded: false }).filter((b) => b.classList.contains('lrow--group')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(495);
    expect(container.querySelectorAll('h3 .lrow--group')).toHaveLength(SHEET.counts.steps);
    const row = container.querySelector('.lrow--item');
    if (row === null) throw new Error('no row');
    fireEvent.click(within(row as HTMLElement).getByRole('button', { name: new RegExp(`^${String(first.position)}\. `) }));
    expect(onOpen).toHaveBeenCalledWith(first.catalogueIds[0]);
    // Renders every row of the list in jsdom (several seconds on a loaded machine), past vitest's
    // 5 s default; the budget is longer, the assertions are unchanged.
  }, 30_000);

  it('search narrows the list and says how many match; no match is stated, not blank', () => {
    const { container } = render(<SheetView bank={fakeBank()} onOpen={() => undefined} onBank={() => undefined} />);
    search('pattern 1');
    const rows = container.querySelectorAll('.lrow--item');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(495);
    expect(screen.getByText(new RegExp(`^${String(rows.length)} of 495 positions match`))).toBeInTheDocument();
    search('zzz-no-such-title');
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(0);
    expect(screen.getByText(/No position matches/)).toBeInTheDocument();
  });

  it('ticking a row writes the learner’s own mark for its catalogue id', () => {
    const toggle = vi.fn();
    const first = SHEET.items[0];
    if (first === undefined) throw new Error('empty sheet');
    render(<SheetView bank={fakeBank([], toggle)} onOpen={() => undefined} onBank={() => undefined} />);
    fireEvent.click(screen.getByRole('checkbox', { name: `Mark ${first.title} done` }));
    expect(toggle).toHaveBeenCalledWith(first.catalogueIds[0]);
  });

  it('counts what the learner marked done, per step and overall', () => {
    const first = SHEET.items[0];
    if (first === undefined) throw new Error('empty sheet');
    render(<SheetView bank={fakeBank([...first.catalogueIds])} onOpen={() => undefined} onBank={() => undefined} />);
    expect(screen.getByRole('progressbar', { name: 'Marked done' })).toHaveAttribute('aria-valuetext', '1 of 495 marked done');
    const step1 = SHEET.items.filter((i) => i.step === first.step).length;
    expect(screen.getByRole('progressbar', { name: `Step 1: ${first.step} marked done` })).toHaveAttribute('aria-valuetext', `1 of ${String(step1)} marked done`);
    expect(screen.getByRole('checkbox', { name: `Mark ${first.title} done` })).toBeChecked();
  });
});
