// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { sdBank } from '@odyssey/engine-sysdesign';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimedLockContext } from '../../../practice/index.js';
import { SD_CATALOGUE, SD_ENTRIES, SdBank } from './SdBank.js';
import { decodeInput, encodeInput } from './inputJson.js';
import { NotBuiltPage, PART_TITLES } from './SdProblemPage.js';

const noop = () => undefined;
/** Rows under the "Implementation problems" group and under "Interview prompts". */
const groupRows = (container: HTMLElement, name: string) => {
  const group = [...container.querySelectorAll('.lgroup')].find((g) => g.querySelector('h3')?.textContent?.startsWith(name) === true);
  return group === undefined ? [] : [...group.querySelectorAll('.lrow--item')];
};
const search = (value: string) => {
  const box = screen.getByLabelText('Search titles');
  fireEvent.change(box, { target: { value } });
  fireEvent.keyDown(box, { key: 'Enter' });
};
const built = (id: string) => {
  const p = sdBank.BANK.find((x) => x.id === id);
  if (p === undefined) throw new Error(`${id} missing from the bank`);
  return p;
};

/**
 * Since 2026-12-12 (defect H7) the page's Run button runs the learner's own `solve`; the reference
 * run these tests check moved into the Solution tab, behind the same gate as DSA's solution.
 */
const openReference = () => {
  fireEvent.click(screen.getByRole('tab', { name: 'Solution' }));
  const gate = screen.queryByRole('button', { name: 'Show the solution now' });
  if (gate !== null) fireEvent.click(gate);
};
const runReference = () => {
  openReference();
  fireEvent.click(screen.getByRole('button', { name: 'Run the reference' }));
};

describe('the System Design problem bank', () => {
  afterEach(() => {
    cleanup();
    // The lists keep open groups per session; each test starts from the default.
    sessionStorage.clear();
    // Open sections and scroll are stored per list in localStorage now (mandate §14: a reload
    // must restore them), so each test starts from the list default.
    localStorage.removeItem('odyssey:ui:list:v1');
  });

  it('lists all 150 implementation rows and the 18 interview prompts in their own group', () => {
    const { container } = render(<SdBank route="bank" onNavigate={noop} />);
    expect(screen.getByText('168 problems')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(groupRows(container, 'Implementation problems')).toHaveLength(150);
    const prompts = groupRows(container, 'Interview prompts');
    expect(prompts).toHaveLength(18);
    expect(prompts.some((r) => r.textContent?.includes('Design URL Shortener') === true)).toBe(true);
  });

  it('opens an interview prompt on its own page', () => {
    const nav = vi.fn();
    render(<SdBank route="bank" onNavigate={nav} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    fireEvent.click(screen.getByRole('button', { name: /^Design URL Shortener/ }));
    expect(nav).toHaveBeenCalledWith('interview-sdi-01');
  });

  it('every catalogue row is built (the bank holds all 150), so no row shows the not-built state', () => {
    expect(SD_ENTRIES).toHaveLength(150);
    expect(SD_ENTRIES.filter((e) => e.problem === undefined)).toEqual([]);
    expect(sdBank.BANK).toHaveLength(150);
  });

  it('narrows by search and filters, and shows the empty state when nothing matches', () => {
    const { container } = render(<SdBank route="bank" onNavigate={noop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    const networking = [...container.querySelectorAll('.lsection')].find((x) => x.querySelector('h4')?.textContent?.startsWith('Networking') === true);
    expect(networking?.querySelectorAll('.lrow--item')).toHaveLength(SD_CATALOGUE.implementation.filter((r) => r.section === 'Networking').length);

    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hard' }));
    expect(groupRows(container, 'Implementation problems')).toHaveLength(27);
    expect(screen.getByText('27 of 168 problems match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hard' }));

    fireEvent.click(screen.getByRole('checkbox', { name: 'Premium-marked' }));
    expect(groupRows(container, 'Implementation problems')).toHaveLength(61);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Premium-marked' }));

    search('little');
    const rows = groupRows(container, 'Implementation problems');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Solve Little's Law");

    search('zzz no such problem');
    expect(container.querySelectorAll('.lrow--item')).toHaveLength(0);
    expect(screen.getByText('No problem matches these filters.')).toBeInTheDocument();
    // Renders every row of the list in jsdom (several seconds on a loaded machine), past vitest's
    // 5 s default; the budget is longer, the assertions are unchanged.
  }, 30_000);

  it('credits its source, keeps every source link, and shows all 19 part headings on a built problem page', () => {
    const p = built('sd-002');
    render(<SdBank route="problem-sd-002" onNavigate={noop} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(p.source.title);
    // The credit paragraph and its labelled links were replaced by one neutral line (owner,
    // 2026-12-11): the checklist and the site are named on the Credits page, which
    // `app/Credits.test.tsx` asserts. Every URL this problem carried is still reachable here, and
    // still opens safely — the labels are numbers now, because a label named the site.
    expect(screen.getByRole('link', { name: 'Sources and credits' })).toHaveAttribute('href', '#/credits/sd-checklist');
    expect(p.credit.links.length).toBeGreaterThan(0);
    for (const [i, l] of p.credit.links.entries()) {
      const link = screen.getByRole('link', { name: new RegExp(`reading ${String(i + 1)}, opens in a new tab`) });
      expect(link).toHaveAttribute('href', l.url);
      expect(link).toHaveAttribute('rel', 'noreferrer noopener');
      expect(link).toHaveAttribute('target', '_blank');
    }
    // The 19 parts are now grouped under the left tabs (Problem, Plan, Solution, Cases, Check),
    // and the solution opens behind an explicit reveal. Every part must still be reachable.
    const seen = new Set<string>();
    for (const tab of ['Problem', 'Plan', 'Solution', 'Cases', 'Check']) {
      fireEvent.click(screen.getByRole('tab', { name: tab }));
      const reveal = screen.queryByRole('button', { name: 'Show the solution now' });
      if (reveal !== null) fireEvent.click(reveal);
      for (const h of screen.getAllByRole('heading', { level: 3 })) seen.add(h.textContent ?? '');
    }
    // The bench on the right holds "Run the reference solution" and "Step-by-step trace".
    expect([...PART_TITLES].filter((t) => !seen.has(t))).toEqual([]);
    fireEvent.click(screen.getByRole('tab', { name: 'Problem' }));
    expect(PART_TITLES).toHaveLength(19);
    expect(screen.getByText(p.statement)).toBeInTheDocument();
  });

  it('runs the sample and steps through the trace with Next, Previous and Reset', () => {
    const p = built('sd-002');
    const { steps, output } = sdBank.run(p, p.sample);
    expect(steps.length).toBeGreaterThan(1);
    const { container } = render(<SdBank route="problem-sd-002" onNavigate={noop} />);
    runReference();
    expect(container.querySelector('.sprob__out')?.textContent).toBe(encodeInput(output));
    const n = steps.length;
    expect(screen.getByText(`Step 1 of ${String(n)}`)).toBeInTheDocument();
    expect(screen.getByText(steps[0]?.note ?? '')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText(`Step 2 of ${String(n)}`)).toBeInTheDocument();
    expect(screen.getByText(steps[1]?.note ?? '')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText(`Step 1 of ${String(n)}`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    // The editor has its own Reset (to the starter): the player's is the one in the step controls.
    fireEvent.click(within(screen.getByRole('group', { name: 'Step controls' })).getByRole('button', { name: 'Reset' }));
    expect(screen.getByText(`Step 1 of ${String(n)}`)).toBeInTheDocument();
  });

  it('shows an alert for invalid JSON and for an input the solution refuses', () => {
    const p = built('sd-002');
    render(<SdBank route="problem-sd-002" onNavigate={noop} />);
    openReference();
    const field = screen.getByLabelText('Input (JSON)');
    fireEvent.change(field, { target: { value: '{ not json' } });
    runReference();
    expect(screen.getByRole('alert')).toHaveTextContent('not valid JSON');

    const bad = p.invalid[0];
    if (bad === undefined) throw new Error('sd-002 has no invalid inputs');
    // The cases and refused inputs live in the Cases tab; loading one fills the bench's input.
    fireEvent.click(screen.getByRole('tab', { name: 'Cases' }));
    fireEvent.click(screen.getByRole('button', { name: `Load refused input: ${bad.name}` }));
    runReference();
    expect(screen.getByRole('alert')).toHaveTextContent(bad.error);
    expect(screen.getByRole('alert')).toHaveTextContent('This is the expected refusal');
  });

  it('says a loaded case equals its expected output', () => {
    const p = built('sd-002');
    const c = p.cases[0];
    if (c === undefined) throw new Error('sd-002 has no cases');
    render(<SdBank route="problem-sd-002" onNavigate={noop} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Cases' }));
    fireEvent.click(screen.getByRole('button', { name: `Load case: ${c.name}` }));
    runReference();
    expect(screen.getByText(`This equals the expected output for "${c.name}".`)).toBeInTheDocument();
  });

  it('renders the honest not-built state for a row the bank does not hold', () => {
    // Every real row is built today, so the not-built page is rendered directly with a real
    // catalogue row marked not built, as the router would for a row missing from the bank.
    const row = SD_CATALOGUE.implementation.find((r) => r.access === 'premium');
    if (row === undefined) throw new Error('no Premium-marked row');
    const entry = { row, problem: undefined, status: { reached: ['catalogued' as const], blockedBy: 'Premium-marked: queued.' } };
    render(<NotBuiltPage entry={entry} prev={undefined} next={undefined} onOpen={noop} onBack={noop} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(row.title);
    expect(screen.getByText('This problem is catalogued and not built yet.')).toBeInTheDocument();
    expect(screen.getByText(/never a version of the original/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Run' })).not.toBeInTheDocument();
  });

  it('renders every built problem page and runs its sample through the editor without an alert', () => {
    for (const p of sdBank.BANK) {
      const { container, unmount } = render(<SdBank route={`problem-${p.id}`} onNavigate={noop} />);
      runReference();
      expect(screen.queryByRole('alert'), p.id).not.toBeInTheDocument();
      expect(container.querySelector('.sprob__out'), p.id).not.toBeNull();
      expect(screen.getByText(/^Step 1 of \d+$/), p.id).toBeInTheDocument();
      unmount();
    }
    // 150 full page renders in one test: ~4 s alone, over vitest's 5 s default when the whole web
    // suite runs in parallel. Only the time budget is raised; every assertion is unchanged.
  }, 60_000);

  it('the editor text round-trips every sample, case and refused input in the bank', () => {
    expect(decodeInput('{ "a": Infinity, "b": [-Infinity, NaN], "c": "Infinity" }')).toEqual({ a: Infinity, b: [-Infinity, NaN], c: 'Infinity' });
    for (const p of sdBank.BANK) {
      const inputs: unknown[] = [p.sample, ...p.cases.map((c) => c.input), ...p.invalid.map((v) => v.input)];
      for (const x of inputs) expect(decodeInput(encodeInput(x)), p.id).toEqual(x);
    }
  });

  it('shows a lost state for an unknown problem', () => {
    const nav = vi.fn();
    render(<SdBank route="problem-sd-999" onNavigate={nav} />);
    expect(screen.getByRole('alert')).toHaveTextContent('There is no problem "sd-999"');
    fireEvent.click(screen.getByRole('button', { name: 'Open the bank' }));
    expect(nav).toHaveBeenCalledWith('bank');
  });

  it('a timed session hides the hints and the solution', () => {
    render(
      <TimedLockContext.Provider value={{ locked: true, mode: 'timed' }}>
        <SdBank route="problem-sd-002" onNavigate={noop} />
      </TimedLockContext.Provider>,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Solution' }));
    expect(screen.getByText(/The solution is hidden while a timed session runs/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show the solution now' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Plan' }));
    expect(screen.getByText('Hints are hidden while a timed session runs.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Show hint/ })).not.toBeInTheDocument();
  });
});
