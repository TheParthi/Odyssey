// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { ALGORITHM_BY_ID, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SimOpenContext, type SimOpen } from '../../../sim/SimWorkspace.js';
import { SolutionPanel } from './SolutionPanel.js';

afterEach(cleanup);

type Def = AlgorithmDef<never, never>;
const defOf = (id: string) => {
  const def = ALGORITHM_BY_ID.get(id);
  if (def === undefined) throw new Error(`no algorithm ${id}`);
  return def as unknown as Def;
};

function open(def: Def) {
  const openSim = vi.fn<(o: SimOpen) => void>();
  render(
    <SimOpenContext.Provider value={openSim}>
      <SolutionPanel def={def} />
    </SimOpenContext.Provider>,
  );
  return openSim;
}

/** Plain text of a field that may carry `code` marks. */
const plain = (s: string) => s.replace(/\*\*|`|\*/g, '');

describe('the Solution tab (DSA)', () => {
  const twoSum = defOf('two-sum');
  const brute = twoSum.approaches?.[0];

  it('opens on the optimal approach: its name, idea, cost and code, and one action that simulates it', () => {
    const openSim = open(twoSum);
    expect(screen.getByRole('radio', { name: 'Optimal' })).toBeChecked();
    const chosen = screen.getByRole('region', { name: 'Optimal approach' });
    expect(within(chosen).getByRole('heading', { name: twoSum.optimalName ?? '' })).toBeInTheDocument();
    expect(chosen).toHaveTextContent(plain(twoSum.teaching.optimal));
    const cost = within(chosen).getByLabelText('Cost');
    expect(cost).toHaveTextContent(`Time${twoSum.complexity.time}`);
    expect(cost).toHaveTextContent(`Extra space${twoSum.complexity.space}`);
    expect(cost).toHaveTextContent(plain(twoSum.complexity.reason));

    // One way into the simulation, not a row of them.
    const simulate = screen.getAllByRole('button', { name: /^Simulate/ });
    expect(simulate).toHaveLength(1);
    fireEvent.click(simulate[0] as HTMLElement);
    expect(openSim).toHaveBeenCalledExactlyOnceWith({ kind: 'solution', approach: -1 });

    // The whole listing, with the first explained line's note already open.
    const lines = twoSum.listing.split('\n');
    expect(document.querySelectorAll('.bcode__line')).toHaveLength(lines.length);
    const first = [...twoSum.notes].sort((a, b) => a.line - b.line)[0];
    expect(first).toBeDefined();
    const note = screen.getByRole('region', { name: 'Explanation of the selected line' });
    expect(note).toHaveTextContent(`Line ${String(first?.line)}`);
    expect(note).toHaveTextContent(plain(first?.what ?? ''));
  });

  it('choosing brute force swaps the name, idea, cost and code, and the action simulates that approach', () => {
    expect(brute).toBeDefined();
    if (brute === undefined) return;
    const openSim = open(twoSum);
    fireEvent.click(screen.getByRole('radio', { name: 'Brute force' }));
    const chosen = screen.getByRole('region', { name: 'Brute force approach' });
    expect(within(chosen).getByRole('heading', { name: brute.name })).toBeInTheDocument();
    expect(chosen).toHaveTextContent(plain(brute.idea));
    expect(within(chosen).getByLabelText('Cost')).toHaveTextContent(`Time${brute.complexity.time}`);
    expect(chosen).not.toHaveTextContent(plain(twoSum.teaching.optimal));
    expect(document.querySelectorAll('.bcode__line')).toHaveLength(brute.listing.split('\n').length);

    fireEvent.click(screen.getByRole('button', { name: 'Simulate brute force' }));
    expect(openSim).toHaveBeenCalledExactlyOnceWith({ kind: 'solution', approach: 0 });
    expect(screen.queryByRole('button', { name: 'Simulate optimal' })).toBeNull();
  });

  it('choosing a line opens that line’s five-part note', () => {
    open(twoSum);
    const second = [...twoSum.notes].sort((a, b) => a.line - b.line)[1];
    expect(second).toBeDefined();
    if (second === undefined) return;
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Line ${String(second.line)}:`) }));
    const note = screen.getByRole('region', { name: 'Explanation of the selected line' });
    expect(note).toHaveTextContent(`Line ${String(second.line)}`);
    for (const part of [second.what, second.why, second.how, second.choice, second.when]) expect(note).toHaveTextContent(plain(part));
    expect(document.querySelectorAll('.bcode__line[data-active]')).toHaveLength(1);
  });

  it('keeps the thinking in full, each sentence once, and the cost once', () => {
    open(twoSum);
    const page = document.body.textContent ?? '';
    const count = (s: string) => page.split(plain(s)).length - 1;
    const t = twoSum.teaching;
    for (const s of [t.intuition, t.bruteForce, t.optimal, t.interview, twoSum.complexity.reason]) expect(count(s), s).toBe(1);
    for (const h of ['The key idea', 'Brute force', 'In an interview']) expect(screen.getByRole('heading', { name: h })).toBeInTheDocument();
    // The flat inline player is gone: no input form, no step controls, no second set of tabs.
    expect(screen.queryByRole('button', { name: 'Run on this input' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next step' })).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('a problem with three approaches offers all three, in teaching order', () => {
    const openSim = open(defOf('climbing-stairs'));
    expect(screen.getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual(['Brute force', 'Better', 'Optimal']);
    fireEvent.click(screen.getByRole('radio', { name: 'Better' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate better' }));
    expect(openSim).toHaveBeenCalledExactlyOnceWith({ kind: 'solution', approach: 1 });
  });

  it('a problem with only the optimal solution offers no choice, and still one action', () => {
    const single = [...ALGORITHM_BY_ID.values()].find((d) => (d.approaches ?? []).length === 0);
    if (single === undefined) return; // every problem has approaches
    const openSim = open(single as unknown as Def);
    expect(screen.queryByRole('radio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Simulate optimal' }));
    expect(openSim).toHaveBeenCalledExactlyOnceWith({ kind: 'solution', approach: -1 });
  });

  it('outside a page that can open the simulation it offers no dead button', () => {
    render(<SolutionPanel def={twoSum} />);
    expect(screen.queryByRole('button', { name: /^Simulate/ })).toBeNull();
    expect(screen.getByRole('region', { name: 'Optimal approach' })).toBeInTheDocument();
  });
});

describe('the language of the listing', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('names the language, opens in the one the learner writes in, and shows that solution', async () => {
    const def = defOf('two-sum');
    const java = 'class Solution {\n    public int[] solve(int[] nums, int target) {\n        return new int[0];\n    }\n}';
    // Every bucket file answers with this problem's set, so the test does not depend on the bucket number.
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ [def.id]: { java: { optimal: java } } }) })));
    render(<SolutionPanel def={def} preferred="java" />);
    const pick = screen.getByLabelText('Language');
    expect(pick).toHaveValue('java');
    expect(within(pick).getAllByRole('option').map((o) => o.textContent)).toEqual(['Java', 'C++', 'Python', 'JavaScript']);
    const listing = await screen.findByRole('list', { name: 'Solution listing, Java' });
    expect(listing).toHaveTextContent('public int[] solve(int[] nums, int target)');

    // A language with no stored version of this approach says so, and shows no other language's code in its place.
    fireEvent.change(pick, { target: { value: 'python' } });
    expect(await screen.findByText(/There is no Python version of this approach yet/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: /^Solution listing/ })).toBeNull();

    fireEvent.change(pick, { target: { value: 'javascript' } });
    expect(screen.getByRole('list', { name: 'Solution listing, JavaScript' })).toBeInTheDocument();
  });
});

