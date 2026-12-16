// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeftTabs } from './LeftTabs.js';
import { ProblemLayout, SPLIT_KEY_PREFIX } from './ProblemLayout.js';
import { PredictQuiz } from './PredictQuiz.js';
import { ProblemTab } from './ProblemTab.js';
import { SolutionReveal } from './SolutionReveal.js';
import { SimulationFrame } from './SimulationFrame.js';
import { StepIndicator, STEP_PRESETS, completedCount } from './StepIndicator.js';
import { TestPanel, VerdictLine, Workbench } from './TestPanel.js';
import { isUntouchedStarter, UNCHANGED_MESSAGE } from './PracticeBench.js';
import { ExpectedGot, HiddenResults, SampleResults, TestCaseForm } from './TestContent.js';
import { IdeFooter, ProblemActions, useExclusive, useProblemShortcuts, SIMULATE_JS_ONLY } from './IdeToolbar.js';
import { SubmissionsList, relativeTime } from './SubmissionsList.js';
import { NotesPanel } from './NotesPanel.js';
import { addSubmission, OVERALL_CAP, PER_PROBLEM_CAP, readSubmissions, SUBMISSIONS_KEY, useSubmissions } from './submissions.js';
import { NOTES_KEY, NOTE_DEBOUNCE_MS, readNotes, useProblemNote } from './notes.js';
import type { Raw, SimResult, Submission } from './types.js';
import { followStep, NO_EVENTS, stepState } from './progress.js';

function setWidth(width: number) {
  window.matchMedia = ((q: string) => {
    const m = /max-width:\s*([\d.]+)px/.exec(q);
    const matches = m !== null && width <= Number(m[1]);
    return { matches, media: q, addEventListener: () => undefined, removeEventListener: () => undefined, onchange: null, addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false };
  }) as typeof window.matchMedia;
}

beforeEach(() => setWidth(1280));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const sub = (at: number, verdict: Submission['verdict'] = 'accepted'): Submission => ({ at, lang: 'javascript', verdict, passed: 3, total: 4, code: [{ name: 'a.js', content: String(at) }] });

describe('ProblemLayout', () => {
  const layout = (studio = 'dsa') => render(<ProblemLayout studio={studio} bar={<p>bar</p>} left={<p>left</p>} right={<p>right</p>} phoneDock={<p>dock</p>} />);

  it('splits at 42% with an operable separator', () => {
    layout();
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-valuenow', '42');
    expect(sep).toHaveAttribute('aria-valuemin', '28');
    expect(sep).toHaveAttribute('aria-valuemax', '65');
    expect(sep).toHaveAttribute('aria-orientation', 'vertical');
    expect(document.getElementById(sep.getAttribute('aria-controls') ?? '')).toHaveTextContent('left');
  });

  it('moves 2 with arrows, 10 with Shift, clamps at Home/End, resets on Enter and double-click, and remembers it', () => {
    layout();
    const sep = screen.getByRole('separator');
    fireEvent.keyDown(sep, { key: 'ArrowRight' });
    expect(sep).toHaveAttribute('aria-valuenow', '44');
    fireEvent.keyDown(sep, { key: 'ArrowLeft', shiftKey: true });
    expect(sep).toHaveAttribute('aria-valuenow', '34');
    fireEvent.keyDown(sep, { key: 'Home' });
    expect(sep).toHaveAttribute('aria-valuenow', '28');
    fireEvent.keyDown(sep, { key: 'ArrowLeft' });
    expect(sep).toHaveAttribute('aria-valuenow', '28');
    fireEvent.keyDown(sep, { key: 'End' });
    expect(sep).toHaveAttribute('aria-valuenow', '65');
    expect(localStorage.getItem(`${SPLIT_KEY_PREFIX}:dsa`)).toBe('65');
    fireEvent.keyDown(sep, { key: 'Enter' });
    expect(sep).toHaveAttribute('aria-valuenow', '42');
    fireEvent.keyDown(sep, { key: 'End' });
    fireEvent.doubleClick(sep);
    expect(sep).toHaveAttribute('aria-valuenow', '42');
  });

  it('restores a stored split per studio and ignores a stored value out of range', () => {
    localStorage.setItem(`${SPLIT_KEY_PREFIX}:sql`, '50');
    localStorage.setItem(`${SPLIT_KEY_PREFIX}:lld`, '99');
    layout('sql');
    expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '50');
    cleanup();
    layout('lld');
    expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '42');
  });

  it('caps the left pane at 40% on a tablet', () => {
    setWidth(800);
    layout();
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-valuemax', '40');
    expect(sep).toHaveAttribute('aria-valuenow', '40');
  });

  it('on a phone becomes a Problem | Code switch with arrow keys, and docks the actions', () => {
    setWidth(375);
    layout();
    expect(screen.queryByRole('separator')).toBeNull();
    const [p, c] = screen.getAllByRole('tab');
    expect(p).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('right').closest('section')).not.toBeVisible();
    fireEvent.keyDown(p as HTMLElement, { key: 'ArrowRight' });
    expect(c).toHaveAttribute('aria-selected', 'true');
    expect(c).toHaveFocus();
    expect(screen.getByText('left').closest('section')).not.toBeVisible();
    expect(screen.getByText('dock')).toBeInTheDocument();
  });

  it('brings the Code half forward when the result sheet opens from the Problem half', () => {
    setWidth(375);
    function Page() {
      const [open, setOpen] = useState(false);
      const panel = <TestPanel tabs={[{ id: 'a', label: 'A', render: () => 'result' }]} tab="a" onTab={() => undefined} summary={null} open={open} onOpenChange={setOpen} sheet />;
      return <ProblemLayout studio="dsa" bar={null} left={<p>left</p>} right={panel} phoneDock={<button type="button" onClick={() => setOpen(true)}>Submit</button>} />;
    }
    render(<Page />);
    expect(screen.getByRole('tab', { name: 'Problem' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('tab', { name: 'Code' })).toHaveAttribute('aria-selected', 'true');
  });

  it('fullscreen hides the left pane and Escape exits', () => {
    const exit = vi.fn();
    render(<ProblemLayout studio="dsa" bar={null} left={<p>left</p>} right={<p>right</p>} fullscreen onExitFullscreen={exit} />);
    expect(screen.getByText('left').closest('section')).not.toBeVisible();
    expect(screen.queryByRole('separator')).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(exit).toHaveBeenCalledOnce();
  });
});

describe('LeftTabs', () => {
  function Host() {
    const [v, setV] = useState('problem');
    return <LeftTabs value={v} onChange={setV} tabs={['problem', 'solution', 'submissions', 'notes'].map((id) => ({ id, label: id, render: () => <p>{`panel ${id}`}</p> }))} />;
  }
  it('mounts only the open tab and moves with arrows, Home and End', () => {
    render(<Host />);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('panel problem');
    expect(screen.queryByText('panel solution')).toBeNull();
    const first = screen.getByRole('tab', { name: 'problem' });
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(screen.getByRole('tab', { name: 'notes' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('panel notes');
    fireEvent.keyDown(screen.getByRole('tab', { name: 'notes' }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'problem' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(screen.getByRole('tab', { name: 'problem' }), { key: 'End' });
    expect(screen.getByRole('tab', { name: 'notes' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'problem' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tab', { name: 'problem' })).toHaveAttribute('aria-keyshortcuts', 'Alt+1');
  });
});

describe('StepIndicator', () => {
  it('marks the current step, says which are done, and takes the learner there', () => {
    const go = vi.fn();
    render(<StepIndicator steps={STEP_PRESETS.dsa} current="code" completed={new Set(['understand', 'plan'])} onSelect={go} />);
    const nav = screen.getByRole('navigation', { name: 'Steps for this problem' });
    expect(nav.querySelectorAll('li')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Step 3: Code' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: 'Step 1: Understand, done' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Step 5: Submit' })).not.toHaveAttribute('aria-current');
    fireEvent.click(screen.getByRole('button', { name: 'Step 6: Review' }));
    expect(go).toHaveBeenCalledWith('review');
  });
  it('has presets for every studio and completes steps in order', () => {
    expect(STEP_PRESETS.lld.map((s) => s.label)).toEqual(['Requirements', 'Model classes', 'Code', 'Run scenarios', 'Review design', 'Change request']);
    expect(STEP_PRESETS.sd).toHaveLength(6);
    expect(completedCount({ read: true, planned: true, edited: false, ran: true, submitted: false, accepted: false })).toBe(2);
    expect(completedCount({ read: true, planned: true, edited: true, ran: true, submitted: true, accepted: true })).toBe(6);
  });
});

describe('SolutionReveal', () => {
  it('stays closed until attempted, opens deliberately, and tells the studio', () => {
    const told = vi.fn();
    render(<SolutionReveal attempted={false} onReveal={told}>{() => <p>the answer</p>}</SolutionReveal>);
    expect(screen.queryByText('the answer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show the solution now' }));
    expect(screen.getByText('the answer')).toBeInTheDocument();
    expect(told).toHaveBeenCalledOnce();
    cleanup();
    render(<SolutionReveal attempted>{() => <p>the answer</p>}</SolutionReveal>);
    expect(screen.getByText('the answer')).toBeInTheDocument();
  });
});

describe('PredictQuiz', () => {
  const answer = vi.fn((r: Raw) => String(Number(r.a) + Number(r.b)));
  const spec = { inputs: [{ a: '2', b: '3' }, { a: '10', b: '1' }], answer, show: (r: Raw) => <>a={r.a} b={r.b}</> };

  it('computes the answer with the supplied function and compares after collapsing whitespace', () => {
    render(<PredictQuiz spec={spec} />);
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '  5 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Correct.')).toBeInTheDocument();
    expect(answer).toHaveBeenCalledWith({ a: '2', b: '3' });
    expect(screen.getByText(/Computed by running/)).toBeInTheDocument();
  });

  it('shows the computed answer when wrong, and offers another input', () => {
    render(<PredictQuiz spec={spec} />);
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '6' } });
    fireEvent.submit(screen.getByLabelText('Your answer').closest('form') as HTMLFormElement);
    expect(screen.getByText('Not quite.')).toBeInTheDocument();
    expect(screen.getByText('5', { selector: 'code' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try another' }));
    expect(screen.getByText(/a=10/)).toBeInTheDocument();
    expect(screen.queryByText('Not quite.')).toBeNull();
  });

  it('hides the quiz and explains when the answer function throws', () => {
    render(<PredictQuiz spec={{ ...spec, answer: () => { throw new Error('oracle broke'); } }} />);
    expect(screen.queryByLabelText('Your answer')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('oracle broke');
  });
});

describe('ProblemTab', () => {
  it('reveals hints one at a time and numbers them', () => {
    function Host() {
      const [n, setN] = useState(0);
      return <ProblemTab hintsShown={n} onRevealHint={() => setN(n + 1)} spec={{ statement: <p>Do it.</p>, examples: [{ input: [['x', '1']], output: '2' }], constraints: ['n ≤ 5'], hints: ['first', 'second'], quiz: null }} />;
    }
    render(<Host />);
    expect(screen.getByText('Input')).toBeInTheDocument();
    expect(screen.queryByText('first')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show hint 1 of 2' }));
    expect(screen.getByText('first')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show hint 2 of 2' }));
    expect(screen.getByText('All 2 hints are shown.')).toBeInTheDocument();
  });
});

describe('SimulationFrame', () => {
  const steps: SimResult = {
    kind: 'steps',
    truncated: false,
    steps: [
      { line: 1, explain: 'start', vars: [['i', '0']], picture: null },
      { line: 2, explain: 'moved', vars: [['i', '1']], picture: null },
    ],
  };
  const frame = (r: SimResult | Promise<SimResult>) =>
    render(<SimulationFrame listing={'a\nb'} notes={[]} inputs={[{ name: 'one', raw: {} }, { name: 'two', raw: { x: '1' } }]} simulate={() => r} renderPicture={(s) => <p>{`pic ${String(s.line)}`}</p>} />);

  it('shows loading, then the stage with the current line, variables and the player', async () => {
    let resolve: (r: SimResult) => void = () => undefined;
    frame(new Promise<SimResult>((r) => (resolve = r)));
    expect(screen.getByText('Running on this input…')).toBeInTheDocument();
    await act(async () => resolve(steps));
    expect(screen.getByText('pic 1')).toBeInTheDocument();
    expect(screen.getByText('start')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText('pic 2')).toBeInTheDocument();
    expect(screen.getByText('(changed)', { exact: false }).closest('tr')).toHaveAttribute('data-changed', 'true');
    fireEvent.keyDown(screen.getByRole('group', { name: 'Step controls' }), { key: 'ArrowLeft' });
    expect(screen.getByText('pic 1')).toBeInTheDocument();
  });

  it('shows truncated, refused, disagree and fault states', async () => {
    frame({ ...steps, truncated: true } as SimResult);
    expect(await screen.findByText(/Stopped after 20,000 steps/)).toBeInTheDocument();
    cleanup();
    frame({ kind: 'refused', message: 'too big' });
    expect(await screen.findByText('too big')).toBeInTheDocument();
    cleanup();
    frame({ kind: 'disagree', message: 'mismatch' });
    expect(await screen.findByRole('alert')).toHaveTextContent('mismatch');
    cleanup();
    frame(Promise.reject(new Error('worker died')));
    expect(await screen.findByRole('alert')).toHaveTextContent('worker died');
  });
});

describe('TestPanel', () => {
  const tabs = [
    { id: 'case', label: 'Test case', render: () => <p>case body</p> },
    { id: 'sample', label: 'Sample', render: () => <p>sample body</p> },
  ];
  it('collapses with aria-expanded and switches tabs by keyboard', () => {
    function Host() {
      const [open, setOpen] = useState(true);
      const [tab, setTab] = useState('case');
      return <TestPanel tabs={tabs} tab={tab} onTab={setTab} summary={{ verdict: 'wrong', passed: 38, total: 43, time: 12 }} open={open} onOpenChange={setOpen} />;
    }
    render(<Host />);
    expect(screen.getByText('38 of 43 tests passed, 12 ms')).toBeInTheDocument();
    expect(screen.getByText('Wrong answer')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Test case' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tabpanel')).toHaveTextContent('sample body');
    const toggle = screen.getByRole('button', { name: 'Tests' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('tabpanel')).toBeNull();
  });

  it('on a phone is a summary bar that opens a sheet with a Close button', () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return <TestPanel tabs={tabs} tab="case" onTab={() => undefined} summary={null} open={open} onOpenChange={setOpen} sheet />;
    }
    render(<Host />);
    const bar = screen.getByRole('button', { name: /Tests/ });
    expect(bar).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(bar);
    expect(bar).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('tabpanel', { hidden: true })).toHaveTextContent('case body');
    fireEvent.click(screen.getByRole('button', { name: 'Close', hidden: true }));
    expect(bar).toHaveAttribute('aria-expanded', 'false');
  });

  it('says "Not run yet" before any run', () => {
    render(<VerdictLine summary={null} />);
    expect(screen.getByText('Not run yet')).toBeInTheDocument();
  });

  /*
   * An untouched starter returns an empty answer, which really does pass every test whose
   * correct answer is also empty, so the judge reports a score the learner has not earned.
   * These guard the only thing standing between that score and the learner's eyes.
   */
  describe('an untouched starter is not a score', () => {
    const f = (name: string, content: string) => ({ name, content });

    it('recognises the starter when nothing has been typed', () => {
      const st = [f('Solution.java', 'class Solution {}')];
      expect(isUntouchedStarter([f('Solution.java', 'class Solution {}')], st)).toBe(true);
    });

    it('ignores a trailing newline or trimmed trailing space', () => {
      const st = [f('s.js', 'function f() {}')];
      expect(isUntouchedStarter([f('s.js', 'function f() {}\n')], st)).toBe(true);
      expect(isUntouchedStarter([f('s.js', 'function f() {}   ')], st)).toBe(true);
    });

    it('counts one typed character as a change', () => {
      const st = [f('s.js', 'function f() {}')];
      expect(isUntouchedStarter([f('s.js', 'function f() { }')], st)).toBe(false);
      expect(isUntouchedStarter([f('s.js', 'function f() {}// x')], st)).toBe(false);
    });

    it('counts an added or removed file as a change, and a rename too', () => {
      const st = [f('a.cpp', 'int main(){}')];
      expect(isUntouchedStarter([f('a.cpp', 'int main(){}'), f('b.hpp', '')], st)).toBe(false);
      expect(isUntouchedStarter([], st)).toBe(false);
      expect(isUntouchedStarter([f('renamed.cpp', 'int main(){}')], st)).toBe(false);
    });

    it('does not compare file order', () => {
      const st = [f('a.java', 'A'), f('b.java', 'B')];
      expect(isUntouchedStarter([f('b.java', 'B'), f('a.java', 'A')], st)).toBe(true);
    });

    it('says so in plain words instead of a count', () => {
      render(<VerdictLine summary={null} status={UNCHANGED_MESSAGE} />);
      expect(screen.getByText("You haven't changed the starter yet")).toBeInTheDocument();
      expect(screen.queryByText(/of \d+ tests passed/)).not.toBeInTheDocument();
    });

    it('an empty starter list never claims the code is unchanged', () => {
      expect(isUntouchedStarter([], [])).toBe(false);
    });
  });

  it('the workbench splitter resizes 20–70% by keyboard', () => {
    render(<Workbench editor={<p>ed</p>} panel={<p>panel</p>} panelOpen />);
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-valuenow', '35');
    expect(sep).toHaveAttribute('aria-orientation', 'horizontal');
    fireEvent.keyDown(sep, { key: 'ArrowUp' });
    expect(sep).toHaveAttribute('aria-valuenow', '37');
    fireEvent.keyDown(sep, { key: 'End' });
    expect(sep).toHaveAttribute('aria-valuenow', '70');
    cleanup();
    render(<Workbench editor={<p>ed</p>} panel={<p>panel</p>} panelOpen={false} />);
    expect(screen.queryByRole('separator')).toBeNull();
  });
});

describe('test content', () => {
  it('shows a per-field error under the field', () => {
    render(<TestCaseForm fields={[{ name: 'n', label: 'n', validate: (v) => (v === 'x' ? 'Use a number.' : null) }]} value={{ n: 'x' }} onChange={() => undefined} />);
    expect(screen.getByLabelText('n')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('n')).toHaveAccessibleDescription('Use a number.');
  });
  it('underlines differing tokens, not only colours them', () => {
    render(<ExpectedGot expected="[0, 1]" got="[0, 2]" />);
    expect(screen.getByText('2', { selector: 'mark' })).toBeInTheDocument();
    expect(screen.queryByText('0', { selector: 'mark' })).toBeNull();
  });
  it('samples say passed/failed in words; hidden results before submit say what to do', () => {
    render(<SampleResults samples={[{ name: 'S1', input: 'x', expected: '1', got: '1', pass: true }, { name: 'S2', input: 'y', expected: '1', got: '2', pass: false }]} />);
    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    cleanup();
    render(<HiddenResults result={null} hiddenCount={40} />);
    expect(screen.getByText(/40 hidden tests/)).toBeInTheDocument();
    cleanup();
    render(<HiddenResults result={{ passed: 38, total: 40, smallestFailing: { input: 'n=1', expected: '1', got: '0' } }} hiddenCount={40} />);
    expect(screen.getByText('Smallest failing input')).toBeInTheDocument();
  });
});

describe('actions and shortcuts', () => {
  it('busy actions are mutually exclusive and say what they are doing', () => {
    render(<ProblemActions busy="run" onRun={() => undefined} onSimulate={() => undefined} onSubmit={() => undefined} language="javascript" />);
    expect(screen.getByRole('button', { name: /Running/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: /Simulate/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Submit/ })).toBeDisabled();
  });
  it('does not render Simulate when the studio cannot trace, and explains the plain run for C++', () => {
    render(<ProblemActions busy={null} onRun={() => undefined} onSubmit={() => undefined} language="javascript" />);
    expect(screen.queryByRole('button', { name: /Simulate/ })).toBeNull();
    cleanup();
    render(<ProblemActions busy={null} onRun={() => undefined} onSimulate={() => undefined} onSubmit={() => undefined} language="cpp" />);
    expect(screen.getByRole('tooltip')).toHaveTextContent(SIMULATE_JS_ONLY);
  });
  it('useExclusive ignores a second start while busy', async () => {
    const { result } = renderHook(() => useExclusive());
    let release: () => void = () => undefined;
    const second = vi.fn(async () => undefined);
    let p: Promise<void> = Promise.resolve();
    act(() => {
      p = result.current.start('run', () => new Promise<void>((r) => (release = r)));
    });
    expect(result.current.busy).toBe('run');
    await act(async () => result.current.start('submit', second));
    expect(second).not.toHaveBeenCalled();
    await act(async () => {
      release();
      await p;
    });
    expect(result.current.busy).toBeNull();
  });
  it('Ctrl+Enter runs, Ctrl+\' submits, Ctrl+Shift+Enter simulates, Alt+2 picks a tab, and an editor-handled key is not repeated', () => {
    const h = { run: vi.fn(), submit: vi.fn(), simulate: vi.fn(), tab: vi.fn() };
    renderHook(() => useProblemShortcuts(h));
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    fireEvent.keyDown(window, { key: "'", ctrlKey: true });
    fireEvent.keyDown(window, { key: 'Enter', metaKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: '2', code: 'Digit2', altKey: true });
    expect(h.run).toHaveBeenCalledOnce();
    expect(h.submit).toHaveBeenCalledOnce();
    expect(h.simulate).toHaveBeenCalledOnce();
    expect(h.tab).toHaveBeenCalledWith(1);
    const e = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, cancelable: true });
    e.preventDefault();
    window.dispatchEvent(e);
    expect(h.run).toHaveBeenCalledOnce();
  });
});

describe('IdeFooter', () => {
  const files = [{ name: 'solution.js', content: 'x' }];
  it('confirms reset, copies with an announcement, and reports a blocked copy', async () => {
    const reset = vi.fn();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no'));
    Object.assign(navigator, { clipboard: { writeText } });
    render(<IdeFooter files={files} activeFile="solution.js" language="javascript" canFormat={false} onFormatted={() => undefined} onReset={reset} draftSaved />);
    expect(screen.queryByRole('button', { name: /Format/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Reset/ }));
    expect(reset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset to the starter' }));
    expect(reset).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(screen.getAllByText('Copied').length).toBeGreaterThan(0));
    expect(writeText).toHaveBeenCalledWith('x');
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(screen.getAllByText('Copy blocked by the browser').length).toBeGreaterThan(0));
    expect(screen.getByText('Draft kept in this browser')).toBeInTheDocument();
  });
  it('says plainly when the draft is not being kept', () => {
    render(<IdeFooter files={files} activeFile="solution.js" language="javascript" canFormat onFormatted={() => undefined} onReset={() => undefined} draftSaved={false} />);
    expect(screen.getByText(/Not kept: storage is blocked/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Format code' })).toBeInTheDocument();
  });
});

describe('submissions store', () => {
  it('keeps newest first, caps 20 per problem and 200 overall, and counts drops', () => {
    let book = {};
    let dropped = 0;
    for (let i = 0; i < PER_PROBLEM_CAP + 3; i++) ({ book, dropped } = addSubmission(book, 'dsa:a', sub(i)));
    const list = (book as Record<string, Submission[]>)['dsa:a'] ?? [];
    expect(list).toHaveLength(PER_PROBLEM_CAP);
    expect(list[0]?.at).toBe(PER_PROBLEM_CAP + 2);
    expect(dropped).toBe(1);
    let big: Record<string, Submission[]> = {};
    for (let p = 0; p < 10; p++) big[`dsa:p${String(p)}`] = Array.from({ length: 20 }, (_, i) => sub(p * 100 + i)).reverse();
    const r = addSubmission(big, 'dsa:new', sub(10_000));
    big = r.book;
    expect(Object.values(big).flat()).toHaveLength(OVERALL_CAP);
    expect(r.dropped).toBe(1);
    expect(big['dsa:p0']?.some((s) => s.at === 0)).toBe(false);
  });

  it('ignores corrupt or other-version data with a notice, and keeps a copy before overwriting', () => {
    localStorage.setItem(SUBMISSIONS_KEY, '{not json');
    expect(readSubmissions().notice).toBe('corrupt');
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify({ v: 99, data: {} }));
    expect(readSubmissions()).toEqual({ data: {}, notice: 'corrupt' });
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify({ v: 1, data: { 'dsa:a': [{ at: 'x' }] } }));
    const { result } = renderHook(() => useSubmissions('dsa', 'a'));
    expect(result.current.notice).toBe('corrupt');
    expect(result.current.list).toEqual([]);
    act(() => result.current.add(sub(5)));
    expect(result.current.list).toHaveLength(1);
    expect(result.current.notice).toBeNull();
    expect(localStorage.getItem(`${SUBMISSIONS_KEY}:unreadable`)).toContain('"at":"x"');
    expect(readSubmissions().data['dsa:a']).toHaveLength(1);
  });

  it('reports storage refusal', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { result } = renderHook(() => useSubmissions('dsa', 'a'));
    act(() => result.current.add(sub(1)));
    expect(result.current.saved).toBe(false);
    expect(result.current.list).toHaveLength(1);
    spy.mockRestore();
  });
});

describe('SubmissionsList', () => {
  it('lists verdicts in words with tests right-aligned, loads code, and shows notices', () => {
    const load = vi.fn();
    render(<SubmissionsList list={[sub(1000, 'wrong')]} onLoad={load} notice="corrupt" saved dropped={2} now={1000 + 5 * 60_000} />);
    expect(screen.getByText('Wrong answer')).toBeInTheDocument();
    expect(screen.getByText('3 / 4')).toHaveClass('psubs__num');
    expect(screen.getByText('5 min ago')).toBeInTheDocument();
    expect(screen.getByText(/could not be read/)).toBeInTheDocument();
    expect(screen.getByText(/oldest 2 were removed/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Load this code' }));
    expect(load).toHaveBeenCalledWith(expect.objectContaining({ at: 1000 }));
  });
  it('has empty and storage-refused states', () => {
    render(<SubmissionsList list={[]} onLoad={() => undefined} notice={null} saved={false} dropped={0} />);
    expect(screen.getByText('No submissions yet')).toBeInTheDocument();
    expect(screen.getByText("This browser didn't keep it")).toBeInTheDocument();
  });
  it('words time relatively', () => {
    expect(relativeTime(0, 10_000)).toBe('just now');
    expect(relativeTime(0, 3 * 3_600_000)).toBe('3 h ago');
    expect(relativeTime(0, 26 * 3_600_000)).toBe('yesterday');
  });
});

describe('notes store', () => {
  it('autosaves after 400 ms of quiet and remembers revealed hints', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useProblemNote('dsa', 'a'));
    act(() => result.current.setText('remember the map'));
    expect(result.current.save).toBe('pending');
    expect(readNotes().data['dsa:a']).toBeUndefined();
    act(() => vi.advanceTimersByTime(NOTE_DEBOUNCE_MS));
    expect(result.current.save).toBe('saved');
    expect(readNotes().data['dsa:a']?.text).toBe('remember the map');
    act(() => result.current.revealHint());
    expect(readNotes().data['dsa:a']).toMatchObject({ hints: 1, text: 'remember the map' });
  });
  it('ignores corrupt notes with a notice', () => {
    localStorage.setItem(NOTES_KEY, JSON.stringify({ v: 1, data: { 'dsa:a': { text: 5 } } }));
    const { result } = renderHook(() => useProblemNote('dsa', 'a'));
    expect(result.current.notice).toBe('corrupt');
    expect(result.current.note.text).toBe('');
  });
  it('NotesPanel shows save state and the star as a pressed toggle', () => {
    const toggle = vi.fn();
    render(<NotesPanel text="" onText={() => undefined} save="refused" notice={null} star={{ on: true, toggle }} />);
    expect(screen.getByText(/Not saved/)).toBeInTheDocument();
    const star = screen.getByRole('button', { name: /Starred for revision/ });
    expect(star).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(star);
    expect(toggle).toHaveBeenCalledOnce();
  });
});

describe('mounting additions (2026-12-08)', () => {
  it('a timed attempt hides the solution and its reveal, and the hints', async () => {
    const { TimedLockContext } = await import('../practice/timedLock.js');
    render(
      <TimedLockContext.Provider value={{ locked: true, mode: 'timed' }}>
        <SolutionReveal attempted>{() => <p>the answer</p>}</SolutionReveal>
        <ProblemTab hintsShown={0} onRevealHint={() => undefined} spec={{ statement: <p>Do it.</p>, examples: [], constraints: [], hints: ['first'], quiz: null }} />
      </TimedLockContext.Provider>,
    );
    expect(screen.queryByText('the answer')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show the solution now' })).toBeNull();
    expect(screen.getByText('The solution is hidden during a timed attempt')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show hint/ })).toBeNull();
  });

  it('folded tabs go under "More", a menu that opens, moves with arrows, picks, and closes on Escape', () => {
    function Host() {
      const [v, setV] = useState('problem');
      return <LeftTabs fold={2} value={v} onChange={setV} tabs={['problem', 'solution', 'submissions', 'notes'].map((id) => ({ id, label: id, render: () => <p>{`panel ${id}`}</p> }))} />;
    }
    render(<Host />);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    const more = screen.getByRole('button', { name: 'More' });
    fireEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    const items = screen.getAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['submissions', 'notes']);
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(more).toHaveFocus();
    fireEvent.click(more);
    fireEvent.click(screen.getByRole('menuitem', { name: 'notes' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('panel notes');
    // The open folded tab is shown as a tab while it is open.
    expect(screen.getByRole('tab', { name: 'notes' })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders only the actions a studio registered', () => {
    render(<ProblemActions busy={null} onRun={() => undefined} language="javascript" />);
    expect(screen.getByRole('button', { name: 'Run' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Submit/ })).toBeNull();
  });
});

describe('defects from SD mounting', () => {
  it('Done is a labelled checkbox whose hit area is the whole label', async () => {
    const { ProblemBar } = await import('./ProblemBar.js');
    const toggle = vi.fn();
    render(<ProblemBar title="T" difficulty={{ tier: 1, label: 'Basic' }} back={{ label: 'All', href: '#/x' }} done={{ on: false, toggle }} />);
    const box = screen.getByRole('checkbox', { name: 'Done' });
    expect(box).toHaveClass('pbar__done-input');
    fireEvent.click(box);
    expect(toggle).toHaveBeenCalledOnce();
  });
  it('the reveal gate takes a studio’s own words', () => {
    render(<SolutionReveal attempted={false} gate={{ heading: 'Design it first', body: 'Run the reference after you sketch.', button: 'Show the reference design' }}>{() => <p>x</p>}</SolutionReveal>);
    expect(screen.getByText('Design it first')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show the reference design' })).toBeInTheDocument();
  });
  it('hideList lets steps drive the section without a duplicate tab row', () => {
    render(<LeftTabs hideList value="b" onChange={() => undefined} tabs={[{ id: 'a', label: 'A', render: () => <p>pa</p> }, { id: 'b', label: 'Requirements', render: () => <p>pb</p> }]} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('region', { name: 'Requirements' })).toHaveTextContent('pb');
  });
});

describe('batch 2026-12-09', () => {
  it('phoneSingle shows only the left pane on a phone, with no Problem | Code switch', () => {
    setWidth(375);
    render(<ProblemLayout studio="dsa" phoneSingle bar={null} left={<p>left</p>} right={null} />);
    expect(screen.queryByRole('tablist', { name: 'Show' })).toBeNull();
    expect(screen.getByText('left').closest('section')).toBeVisible();
  });
  it('the footer keeps a short draft status for narrow panes, read in full by screen readers', () => {
    render(<IdeFooter files={[{ name: 'a.js', content: '' }]} activeFile="a.js" language="javascript" canFormat={false} onFormatted={() => undefined} onReset={() => undefined} draftSaved />);
    expect(screen.getByText('Draft kept in this browser')).toHaveClass('pfoot__long');
    expect(screen.getByText('Draft kept')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('TestPanel label and no-verdict state', () => {
  it('names the panel and shows no score when the studio says there is none', () => {
    render(<TestPanel tabs={[{ id: 'o', label: 'Output', render: () => <p>out</p> }]} tab="o" onTab={() => undefined} summary={null} open onOpenChange={() => undefined} label="Output" status="Ran" />);
    expect(screen.getByRole('button', { name: 'Output' })).toBeInTheDocument();
    expect(screen.getByText('Ran')).toBeInTheDocument();
    expect(screen.queryByText('Not run yet')).toBeNull();
    cleanup();
    render(<TestPanel tabs={[{ id: 'o', label: 'Output', render: () => <p>out</p> }]} tab="o" onTab={() => undefined} summary={null} open onOpenChange={() => undefined} label="Output" status="" />);
    expect(screen.queryByText('Not run yet')).toBeNull();
  });
});

describe('followStep: the step the question pane shows after progress', () => {
  it('keeps the learner on Plan when a hint or the prediction finishes it, so what was just shown stays on screen', () => {
    const before = stepState('problem', { ...NO_EVENTS, read: true }).current;
    expect(before).toBe('plan');
    const afterHint = stepState('problem', { ...NO_EVENTS, read: true, hints: true });
    expect(afterHint.done.has('plan')).toBe(true);
    expect(afterHint.current).toBe('code');
    expect(followStep('plan', before, afterHint.current)).toBe('plan');
    const afterQuiz = stepState('problem', { ...NO_EVENTS, read: true, quiz: true }).current;
    expect(followStep('plan', before, afterQuiz)).toBe('plan');
  });
  it('follows every other move of the current step', () => {
    expect(followStep('understand', 'understand', 'plan')).toBe('plan');
    // Editing the code while on Plan is real work on a later step: the view goes with it.
    expect(followStep('plan', 'plan', stepState('problem', { ...NO_EVENTS, read: true, edited: true }).current)).toBe('run');
    expect(followStep('plan', 'plan', 'run')).toBe('run');
    expect(followStep('code', 'code', 'run')).toBe('run');
    // The learner had gone back to read the statement: a hint opened there is not on that step.
    expect(followStep('understand', 'plan', 'code')).toBe('code');
  });
});
