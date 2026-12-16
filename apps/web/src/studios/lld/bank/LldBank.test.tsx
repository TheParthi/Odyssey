// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LLD_PROBLEMS, LldBank } from './LldBank.js';

const noop = () => undefined;
const first = () => {
  const p = LLD_PROBLEMS.find((x) => x.id === 'lld-01');
  if (p === undefined) throw new Error('lld-01 missing from the bank');
  return p;
};


/**
 * The reference "Run the design" panel sits in the Solution tab, which opens on the learner's
 * first attempt or on an explicit "Show the solution now" (UI standard §13). These tests open it
 * deliberately, then use the panel's own Run (the problem bar has a Run for the learner's code).
 */
function openSolution() {
  fireEvent.click(screen.getByRole('tab', { name: 'Solution' }));
  fireEvent.click(screen.getByRole('button', { name: 'Show the solution now' }));
}
const runReference = () => fireEvent.click(within(screen.getByRole('region', { name: 'Run the design' })).getByRole('button', { name: 'Run' }));

describe('the LLD problem bank', () => {
  afterEach(() => {
    cleanup();
    // The lists keep open groups per session; each test starts from the default.
    sessionStorage.clear();
    // Open sections and scroll are stored per list in localStorage now (mandate §14: a reload
    // must restore them), so each test starts from the list default.
    localStorage.removeItem('odyssey:ui:list:v1');
  });

  it('lists all 47 problems', () => {
    const { container } = render(<LldBank route="bank" onNavigate={noop} />);
    expect(screen.getByText('47 problems')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(47);
  });

  it('narrows by search and shows the empty state when nothing matches', () => {
    const { container } = render(<LldBank route="bank" onNavigate={noop} />);
    const search = screen.getByLabelText('Search titles');
    fireEvent.change(search, { target: { value: 'vending' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    const rows = container.querySelectorAll('.lrow--item');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(47);
    expect(rows[0]).toHaveTextContent('Vending Machine');
    fireEvent.change(search, { target: { value: 'zzz no such problem' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(0);
    expect(screen.getByText('No problem matches these filters.')).toBeInTheDocument();
  });

  it('every row shows JavaScript and C++, and never Java while its runner is off', () => {
    const { container } = render(<LldBank route="bank" onNavigate={noop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    const rows = [...container.querySelectorAll('.lrow--item')];
    expect(rows.every((r) => r.querySelector('[data-lang="js"]') !== null && r.querySelector('[data-lang="cpp"]') !== null)).toBe(true);
    expect(container.querySelector('[data-lang="java"]')).toBeNull();
  });

  it('credits its source, keeps its source links, and shows the statement on the lld-01 page', () => {
    const p = first();
    render(<LldBank route="problem-lld-01" onNavigate={noop} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(p.source.title);
    expect(screen.getByText(p.statement)).toBeInTheDocument();
    // The credit paragraph and its labelled links became one neutral line (owner, 2026-12-11):
    // the problem list this came from is named on the Credits page, which `app/Credits.test.tsx`
    // asserts. The URLs stay here, numbered, because a label named the site.
    expect(screen.getByRole('link', { name: 'Sources and credits' })).toHaveAttribute('href', '#/credits/awesome-lld');
    expect(p.credit.links.length).toBeGreaterThan(0);
    for (const [i, l] of p.credit.links.entries()) {
      const link = screen.getByRole('link', { name: new RegExp(`reading ${String(i + 1)}, opens in a new tab`) });
      expect(link).toHaveAttribute('href', l.url);
      expect(link).toHaveAttribute('rel', 'noreferrer noopener');
      expect(link).toHaveAttribute('target', '_blank');
    }
  });

  it('runs the sample and shows exactly what simulate returns', () => {
    const p = first();
    const { container } = render(<LldBank route="problem-lld-01" onNavigate={noop} />);
    openSolution();
    runReference();
    const out = container.querySelector('.lprob__out');
    expect(out?.textContent).toBe(JSON.stringify(p.simulate(p.sample), null, 2));
  });

  it('says whether a loaded case matches its expected output', () => {
    const p = first();
    const c = p.cases[0];
    if (c === undefined) throw new Error('lld-01 has no cases');
    render(<LldBank route="problem-lld-01" onNavigate={noop} />);
    openSolution();
    fireEvent.click(screen.getByRole('button', { name: `${c.name} (${c.kind})` }));
    runReference();
    expect(screen.getByText(`This equals the expected output for "${c.name}".`)).toBeInTheDocument();
  });

  it('shows an alert for invalid JSON', () => {
    render(<LldBank route="problem-lld-01" onNavigate={noop} />);
    openSolution();
    fireEvent.change(screen.getByLabelText('Script (JSON)'), { target: { value: '[{ not json' } });
    runReference();
    expect(screen.getByRole('alert')).toHaveTextContent('not valid JSON');
  });

  it('gives the right verdict on a multiple-choice question', () => {
    const p = first();
    const q = p.assessment.find((x) => x.options !== undefined && typeof x.answer === 'number');
    if (q === undefined || q.options === undefined) throw new Error('lld-01 has no multiple-choice question');
    render(<LldBank route="problem-lld-01" onNavigate={noop} />);
    const group = screen.getByRole('group', { name: q.prompt });
    const wrong = q.options.findIndex((_, i) => i !== q.answer);
    fireEvent.click(within(group).getByRole('radio', { name: q.options[wrong] ?? '' }));
    fireEvent.click(within(group).getByRole('button', { name: 'Check' }));
    expect(within(group).getByText('Not quite.')).toBeInTheDocument();
    fireEvent.click(within(group).getByRole('radio', { name: q.options[q.answer as number] ?? '' }));
    fireEvent.click(within(group).getByRole('button', { name: 'Check' }));
    expect(within(group).getByText('Right.')).toBeInTheDocument();
    expect(within(group).getByText(q.why)).toBeInTheDocument();
  });

  it('renders every problem page and runs its sample without an alert', () => {
    for (const p of LLD_PROBLEMS) {
      const { container, unmount } = render(<LldBank route={`problem-${p.id}`} onNavigate={noop} />);
      openSolution();
      runReference();
      expect(screen.queryByRole('alert'), p.id).not.toBeInTheDocument();
      expect(container.querySelector('.lprob__out')?.textContent, p.id).toBe(JSON.stringify(p.simulate(p.sample), null, 2));
      unmount();
    }
    // It renders every LLD problem in turn (about 7 s on a loaded machine), past vitest's 5 s
    // default; the budget is longer, the assertions are unchanged.
  }, 30_000);

  it('shows a lost state for an unknown problem', () => {
    render(<LldBank route="problem-lld-99" onNavigate={noop} />);
    expect(screen.getByRole('alert')).toHaveTextContent('There is no problem "lld-99"');
  });
});
