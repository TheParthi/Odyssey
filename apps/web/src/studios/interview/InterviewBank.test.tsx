// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InterviewBank, PROMPTS, isInterviewRoute } from './InterviewBank.js';
import { SECTION_TITLES, changesFrom } from './PromptPage.js';

const first = PROMPTS[0];
if (first === undefined) throw new Error('no interview prompts');

/** The prompt page files its sections under six step tabs; open one by its name. */
/** Six tabs do not all fit; the later ones fold under "More", as a learner would find them. */
const openTab = (name: string) => {
  const tab = screen.queryByRole('tab', { name });
  if (tab !== null) {
    fireEvent.click(tab);
    return;
  }
  fireEvent.click(screen.getByRole('button', { name: /^More/ }));
  fireEvent.click(screen.getByRole('menuitem', { name }));
};
const STEP_TABS = ['Requirements', 'Estimate', 'Design', 'Check targets', 'Break it', 'Rubric review'];
/** Every level-3 heading across all six tabs, plus the canvas bench on the right. */
function allH3(): string[] {
  const seen: string[] = [];
  for (const t of STEP_TABS) {
    openTab(t);
    for (const h of screen.getAllByRole('heading', { level: 3 })) if (!seen.includes(h.textContent ?? '')) seen.push(h.textContent ?? '');
  }
  return seen;
}

describe('the System Design interview prompts', () => {
  afterEach(() => cleanup());

  it('recognises its own routes only', () => {
    expect(isInterviewRoute('interview')).toBe(true);
    expect(isInterviewRoute('interview-sdi-01')).toBe(true);
    expect(isInterviewRoute('interview-nope')).toBe(true);
    expect(isInterviewRoute('')).toBe(false);
    expect(isInterviewRoute(null)).toBe(false);
    expect(isInterviewRoute('caching')).toBe(false);
  });

  it('lists all 18 prompts in order and opens one by its id', () => {
    const onNavigate = vi.fn();
    const { container } = render(<InterviewBank route="interview" onNavigate={onNavigate} />);
    expect(screen.getByRole('heading', { level: 2, name: 'System Design interview prompts' })).toBeInTheDocument();
    const rows = container.querySelectorAll('.ilist__row');
    expect(rows).toHaveLength(18);
    expect(PROMPTS).toHaveLength(18);
    rows.forEach((row, i) => expect(row).toHaveTextContent(PROMPTS[i]?.source.title ?? '?'));
    fireEvent.click(within(rows[0] as HTMLElement).getByRole('button'));
    expect(onNavigate).toHaveBeenCalledWith(`interview-${first.id}`);
    fireEvent.click(screen.getByRole('button', { name: 'Back to the lessons' }));
    expect(onNavigate).toHaveBeenCalledWith('');
  });

  it('search narrows the list and says how many match; no match is an empty state', () => {
    const { container } = render(<InterviewBank route="interview" onNavigate={() => undefined} />);
    const search = screen.getByLabelText('Search titles');
    fireEvent.change(search, { target: { value: 'url' } });
    const expected = PROMPTS.filter((p) => p.source.title.toLowerCase().includes('url')).length;
    expect(expected).toBeGreaterThan(0);
    expect(container.querySelectorAll('.ilist__row')).toHaveLength(expected);
    expect(screen.getByText(`${String(expected)} of 18 prompts match`)).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'zzz-no-such-title' } });
    expect(container.querySelectorAll('.ilist__row')).toHaveLength(0);
    expect(screen.getByText('No prompt title matches that search.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear the search' }));
    expect(container.querySelectorAll('.ilist__row')).toHaveLength(18);
  });

  it('a prompt page credits its source, keeps every credit link, and shows all 18 sections and both experiments', () => {
    render(<InterviewBank route={`interview-${first.id}`} onNavigate={() => undefined} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(first.source.title);
    // The credit block became one neutral line (owner, 2026-12-11). The sites are named once, on
    // the Credits page (`app/Credits.test.tsx` asserts that); every URL is still here, numbered.
    expect(screen.getByRole('link', { name: 'Sources and credits' })).toHaveAttribute('href', '#/credits/sd-interview');
    expect(first.credit.links.length).toBeGreaterThan(0);
    for (const [i, l] of first.credit.links.entries()) {
      const a = screen.getByRole('link', { name: new RegExp(`reading ${String(i + 1)}, opens in a new tab`) });
      expect(a).toHaveAttribute('href', l.url);
      expect(a).toHaveAttribute('target', '_blank');
      expect(a).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
    const h3 = allH3();
    expect(SECTION_TITLES).toHaveLength(18);
    SECTION_TITLES.forEach((t, i) => expect(h3).toContain(`${String(i + 1)}. ${t}`));
    expect(first.experiments).toHaveLength(2);
    openTab('Break it');
    for (const ex of first.experiments) expect(screen.getByRole('heading', { level: 4, name: ex.name })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Run this experiment' })).toHaveLength(2);
  });

  it('every prompt page renders its sections and experiments without throwing', () => {
    for (const p of PROMPTS) {
      render(<InterviewBank route={`interview-${p.id}`} onNavigate={() => undefined} />);
      // 18 sections + Experiments + Exercises, across the six step tabs (+ the canvas heading
      // on the right, "Build your own design", where the prompt has targets).
      const h3 = allH3().filter((t) => t !== 'Build your own design');
      expect(h3.length).toBe(18 + 2);
      openTab('Break it');
      expect(screen.getAllByRole('button', { name: 'Run this experiment' })).toHaveLength(p.experiments.length);
      cleanup();
    }
    // Measured 2026-12-08, not guessed: the engine is not the cost (check + validate + analyse
    // for all 18 prompts take ~17 ms together). Each prompt page is ~1,300 DOM elements in jsdom
    // (the design canvas alone is over half: 110 <option>s, 49 SVGs, the tables), which renders
    // in ~360 ms steady-state; 18 pages are ~7.4 s of rendering plus ~1.4 s of role queries.
    // That exceeds vitest's 5 s default on any machine, so the budget is raised; the assertions
    // are unchanged and every page is still rendered.
  }, 30_000);

  it('running an experiment shows the modelled result next to the expected one, and they match', () => {
    const ex = first.experiments[0];
    if (ex === undefined) throw new Error('no experiment');
    render(<InterviewBank route={`interview-${first.id}`} onNavigate={() => undefined} />);
    openTab('Break it');
    const card = screen.getByRole('heading', { level: 4, name: ex.name }).parentElement as HTMLElement;
    expect(within(card).queryByText('Matches the expected result.')).not.toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Run this experiment' }));
    expect(within(card).getByText('Matches the expected result.')).toBeInTheDocument();
    expect(within(card).getByText('Bottleneck the model found')).toBeInTheDocument();
    expect(within(card).getByText(ex.lesson, { exact: false })).toBeInTheDocument();
  });

  it('describes what each experiment changes from the starter design', () => {
    for (const p of PROMPTS) for (const ex of p.experiments) expect(changesFrom(p.architecture, ex.design).length, `${p.id} ${ex.name}`).toBeGreaterThan(0);
  });

  it('reveals an exercise hint, then its check, one at a time', () => {
    const x = first.exercises[0];
    if (x === undefined) throw new Error('no exercise');
    render(<InterviewBank route={`interview-${first.id}`} onNavigate={() => undefined} />);
    openTab('Rubric review');
    expect(screen.queryByText(x.hint, { exact: false })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Show the hint' })[0] as HTMLElement);
    expect(screen.getByText(x.hint, { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(x.check, { exact: false })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show the check' }));
    expect(screen.getByText(x.check, { exact: false })).toBeInTheDocument();
  });

  it('previous / next move between prompts; an unknown id is the lost state with a way back', () => {
    const onNavigate = vi.fn();
    render(<InterviewBank route={`interview-${first.id}`} onNavigate={onNavigate} />);
    expect(screen.queryByRole('button', { name: /^Previous/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: `Next: ${PROMPTS[1]?.source.label ?? '?'}. ${PROMPTS[1]?.source.title ?? '?'}` }));
    expect(onNavigate).toHaveBeenCalledWith(`interview-${PROMPTS[1]?.id ?? '?'}`);
    cleanup();

    render(<InterviewBank route="interview-nope" onNavigate={onNavigate} />);
    expect(screen.getByRole('alert')).toHaveTextContent('There is no interview prompt "nope".');
    fireEvent.click(screen.getByRole('button', { name: 'Open the list of prompts' }));
    expect(onNavigate).toHaveBeenCalledWith('interview');
  });
});
