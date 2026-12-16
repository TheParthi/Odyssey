// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { SqlFault } from '@odyssey/engine-sql';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBank } from '../../dsa/bank/bankStore.js';
import { PROBLEM_FOR_ENTRY } from './status.js';
import { Workspace } from './Workspace.js';

const p = [...PROBLEM_FOR_ENTRY.values()].find((x) => x.change === undefined)!;
let fail = false;
/** When set, what every query "returns". */
let answer: { columns: ReadonlyArray<string>; rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null>> } | null = null;
// The engine is a stand-in that returns the expected rows, or PostgreSQL's refusal.
const engine = {
  execute: async ({ datasetId }: { datasetId: string }) => {
    if (fail) throw new SqlFault('syntax error at or near "selec"');
    const relation = answer ?? p.expected[p.cases.find((c) => datasetId.endsWith(c.id))?.id ?? p.cases[0]!.id]!;
    return { output: { value: relation }, envelope: { executedAt: '', engineTag: '', planDigest: '', datasetHash: '' }, metrics: { queryMs: 1, affectedRows: 0 }, refusals: [] };
  },
  trace: async () => ({ kind: 'refused', reason: 'stand-in' }),
};
vi.mock('../useEngine.js', () => ({ useEngine: () => ({ needsConsent: false, state: { kind: 'idle' }, request: async () => ({ kind: 'ready', engine }) }) }));
vi.mock('../SqlEditor.js', () => ({
  SqlEditor: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <textarea aria-label="query" value={value} onChange={(e) => onChange(e.target.value)} />,
}));
vi.mock('../ResultsPanel.js', () => ({ ResultsPanel: ({ run }: { run: { kind: string } }) => <p>run is {run.kind}</p> }));

function Page() {
  return <Workspace p={p} entryId="e" bank={useBank('odyssey:sql-bank:v1')} intro={null} notes={null} bar={(actions) => <div>{actions}</div>} />;
}

describe('SQL problem workspace', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    fail = false;
  });

  it('keeps the query as it is typed, without Run', () => {
    const first = render(<Page />);
    fireEvent.change(screen.getByLabelText('query'), { target: { value: 'select 42' } });
    first.unmount();
    render(<Page />);
    expect(screen.getByLabelText('query')).toHaveValue('select 42');
  });

  it('clears the Submit verdicts when a later run fails', async () => {
    render(<Page />);
    fireEvent.change(screen.getByLabelText('query'), { target: { value: 'select 1' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Submit' })));
    const verdicts = () => screen.queryAllByText(new RegExp(`${p.cases[0]!.name}.*matches|^matches$`, 'i'));
    expect(document.body.textContent).toMatch(/: matches/);
    fail = true;
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Run' })));
    expect(screen.getByText('run is fault')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/: matches/);
    expect(verdicts()).toHaveLength(0);
  });
});

describe('the problem tab and what follows a wrong answer', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    fail = false;
    answer = null;
  });

  it('states the columns to return and whether order is checked, with no internal wording', () => {
    render(<Page />);
    const text = document.body.textContent ?? '';
    for (const column of p.expected[p.cases[0]!.id]!.columns) expect(screen.getByLabelText('What to return')).toHaveTextContent(column);
    expect(text).toContain(p.orderMatters ? 'Checked. Sort the rows' : 'Not checked: any order is accepted.');
    expect(text).not.toMatch(/reference query returned|test suite/);
  });

  it('shows which rows differ after a wrong answer', async () => {
    answer = { columns: p.expected[p.cases[0]!.id]!.columns, rows: [] };
    render(<Page />);
    fireEvent.change(screen.getByLabelText('query'), { target: { value: 'select 1' } });
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Run' })));
    expect(screen.getByRole('group', { name: 'Missing rows' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Steps for this problem' })).not.toBeInTheDocument();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Submit' })));
    expect(document.body.textContent).toContain(`Submit: ${String(p.cases.filter((c) => p.expected[c.id]!.rows.length === 0).length)} of ${String(p.cases.length)} tests match.`);
    expect(screen.queryByText(/run is idle/)).not.toBeInTheDocument();
  });
});
