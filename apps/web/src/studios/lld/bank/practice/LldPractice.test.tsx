// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { lldBank } from '@odyssey/engine-lld';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { draftKey } from '../../../../ide/drafts.js';
import reference from '../../../../../../../packages/engine-lld/src/bank/js/l01-vending-machine.js?raw';
import { LANGUAGE_KEY } from '../../../../ide/languagePreference.js';
const javaReference = import.meta.glob('../../../../../../../packages/engine-lld/src/bank/java/l01-vending-machine/ref/*.java', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
import pythonReference from '../../../../../../../packages/engine-lld/src/bank/python/l01-vending-machine/ref/simulation.py?raw';
import cppReference from '../../../../../../../packages/engine-lld/src/bank/cpp/l01-vending-machine/ref/simulation.cpp?raw';
import { runJs } from './jsRun.js';
import { LldPractice } from './LldPractice.js';
import type { LldJsRequest, LldJsResponse } from './lld.worker.js';

/**
 * The practice screen against the real runner and judge: this fake Worker answers by calling
 * `runJs` in-process, exactly as lld.worker.ts does. Only the thread is fake.
 */
class InProcessWorker {
  onmessage: ((e: MessageEvent<LldJsResponse>) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  postMessage(req: LldJsRequest): void {
    const res: LldJsResponse = { id: req.id, job: runJs(req.source, req.scripts) };
    queueMicrotask(() => this.onmessage?.({ data: res } as MessageEvent<LldJsResponse>));
  }
  terminate(): void {}
}

const problem = lldBank.LLD_BANK.find((p) => p.id === 'lld-01') as lldBank.LldProblem<never, never>;
const withDraft = (content: string) => localStorage.setItem(draftKey('lld', 'lld-01', 'javascript'), JSON.stringify([{ name: 'simulation.js', content }]));

async function submit() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  });
}

describe('LLD practice: write your own design', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', InProcessWorker);
    // These tests are about the JavaScript path; Java is the default for a new learner (tested below).
    localStorage.setItem(LANGUAGE_KEY, 'javascript');
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows the contract: operations, output and refusal', () => {
    render(<LldPractice problem={problem} />);
    const ops = screen.getByRole('region', { name: 'Operations a script can contain' });
    for (const op of ['stock', 'insert', 'select', 'cancel']) expect(within(ops).getByText(op)).toBeInTheDocument();
    expect(screen.getByText('A hint you may ignore')).toBeInTheDocument();
  });

  it('passes the reference JavaScript design on every scenario', async () => {
    withDraft(reference);
    render(<LldPractice problem={problem} />);
    await submit();
    const total = problem.cases.length + problem.invalid.length;
    expect(await screen.findByText(`Passed all ${String(total)} scenarios.`)).toBeInTheDocument();
    expect(screen.getByText(/your program ran once per scenario in this browser/)).toBeInTheDocument();
  });

  it('shows the first differing step for a wrong design', async () => {
    withDraft(reference.replace('return `balance ${m.balance}`;', 'return `balance ${m.balance + 1}`;'));
    render(<LldPractice problem={problem} />);
    await submit();
    expect(await screen.findByText(/^Passed \d+ of \d+ scenarios\.$/)).toBeInTheDocument();
    expect(screen.getAllByText(/The first differing step is/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Expected').length).toBeGreaterThan(0);
  });

  it('draws the learner’s own classes, with run-time edges after a run', async () => {
    withDraft(reference);
    render(<LldPractice problem={problem} />);
    const table = await screen.findByRole('region', { name: 'Your classes as a table' });
    for (const c of ['VendingMachine', 'Inventory', 'Slot', 'IdleState', 'HasMoneyState']) expect(within(table).getByText(c)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Class diagram of your code: 5 classes/ })).toBeInTheDocument();
    await submit();
    await screen.findByText(/^Passed all/);
    const rels = screen.getByRole('region', { name: 'Relations between your classes as a table' });
    expect(within(rels).getAllByText(/seen at run time/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/shape present|shape not present|not checked/).length).toBeGreaterThan(0);
  });

  it('reports a syntax error with its line instead of a verdict', async () => {
    withDraft('function simulate(script) {\n  return (;\n}\n');
    render(<LldPractice problem={problem} />);
    await submit();
    expect(await screen.findByText('Your program did not start.')).toBeInTheDocument();
    expect(screen.getAllByText(/simulation\.js:2/).length).toBeGreaterThan(0);
  });

  it('C++: draws the classes of a C++ reference from your files, every edge declared, with pattern shapes', async () => {
    localStorage.setItem(draftKey('lld', 'lld-01', 'cpp'), JSON.stringify([{ name: 'simulation.cpp', content: cppReference }]));
    render(<LldPractice problem={problem} />);
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'cpp' } });
    const table = await screen.findByRole('region', { name: 'Your classes as a table' });
    for (const c of ['VendingMachine', 'Inventory', 'MachineState', 'IdleState', 'HasMoneyState']) expect(within(table).getByText(new RegExp(`^${c}`))).toBeInTheDocument();
    expect(within(table).getAllByText(/^simulation\.cpp:\d+$/).length).toBeGreaterThan(0);
    const rels = screen.getByRole('region', { name: 'Relations between your classes as a table' });
    expect(within(rels).getAllByText(/^declared \(simulation\.cpp:\d+\)/).length).toBeGreaterThan(0);
    expect(within(rels).queryByText(/seen at run time/)).toBeNull();
    expect(screen.queryByText('Not checked for C++.')).toBeNull();
    // lld-01's reference names the State pattern; the C++ reference has its shape.
    expect(screen.getAllByText('shape present').length).toBeGreaterThan(0);
  });

  it('opens in Java for a new learner, with the Java starter and harness notes, and remembers a change', () => {
    localStorage.clear();
    render(<LldPractice problem={problem} />);
    expect(screen.getByLabelText('Language')).toHaveValue('java');
    expect(screen.getByText('What Java can and cannot do here')).toBeInTheDocument();
    expect(screen.getByText(/A hidden Main\.java receives the script \(as args\[0\]/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'cpp' } });
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('cpp');
  });

  it('Java: draws the classes of the Java reference from your files, every edge declared', async () => {
    localStorage.setItem(LANGUAGE_KEY, 'java');
    localStorage.setItem(draftKey('lld', 'lld-01', 'java'), JSON.stringify(Object.entries(javaReference).map(([path, content]) => ({ name: path.split('/').pop() ?? path, content }))));
    render(<LldPractice problem={problem} />);
    const table = await screen.findByRole('region', { name: 'Your classes as a table' });
    for (const c of ['VendingMachine', 'Inventory', 'MachineState', 'IdleState', 'HasMoneyState']) expect(within(table).getAllByText(new RegExp(`^${c}`)).length).toBeGreaterThan(0);
    expect(within(table).getAllByText(/^[A-Za-z]+\.java:\d+$/).length).toBeGreaterThan(0);
    const rels = screen.getByRole('region', { name: 'Relations between your classes as a table' });
    expect(within(rels).getAllByText(/^declared \([A-Za-z]+\.java:\d+\)/).length).toBeGreaterThan(0);
    expect(within(rels).queryByText(/seen at run time/)).toBeNull();
    expect(screen.getAllByText('shape present').length).toBeGreaterThan(0);
  });

  it('Python: opens with the Python starter and harness notes', () => {
    localStorage.setItem(LANGUAGE_KEY, 'python');
    render(<LldPractice problem={problem} />);
    expect(screen.getByLabelText('Language')).toHaveValue('python');
    expect(screen.getByRole('textbox', { name: 'Your design' })).toHaveTextContent(/def simulate\(script\)/);
    expect(screen.getByText('What Python can and cannot do here')).toBeInTheDocument();
    expect(screen.getByText(/A hidden main file passes the script to your simulate \(as sys\.argv\[1\]\)/)).toBeInTheDocument();
  });

  it('Python: draws the classes of the Python reference, every edge declared, with pattern shapes', async () => {
    localStorage.setItem(LANGUAGE_KEY, 'python');
    localStorage.setItem(draftKey('lld', 'lld-01', 'python'), JSON.stringify([{ name: 'simulation.py', content: pythonReference }]));
    render(<LldPractice problem={problem} />);
    const table = await screen.findByRole('region', { name: 'Your classes as a table' });
    for (const c of ['VendingMachine', 'Inventory', 'MachineState', 'IdleState', 'HasMoneyState']) expect(within(table).getAllByText(new RegExp(`^${c}`)).length).toBeGreaterThan(0);
    expect(within(table).getAllByText(/^simulation\.py:\d+$/).length).toBeGreaterThan(0);
    const rels = screen.getByRole('region', { name: 'Relations between your classes as a table' });
    expect(within(rels).getAllByText(/^declared \(simulation\.py:\d+\)/).length).toBeGreaterThan(0);
    expect(within(rels).queryByText(/seen at run time/)).toBeNull();
    // lld-01's reference names the State pattern; the Python reference has its shape.
    expect(screen.getAllByText('shape present').length).toBeGreaterThan(0);
  });
});
