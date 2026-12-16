// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CaseResults, firstToShow, type CaseResult } from './CaseResults.js';

const base = { input: [{ label: 'Numbers', value: '6, 13, 3, 8' }, { label: 'Target', value: '9' }], message: null, printed: '', stderr: '' } as const;
const CASES: CaseResult[] = [
  { ...base, name: 'Case 1', title: 'Pair in the middle', status: 'pass', got: '[0, 2]', expected: '[0, 2]', ms: 3 },
  { ...base, name: 'Case 2', title: 'Same value twice', status: 'wrong', got: '[0, 0]', expected: '[0, 1]', printed: 'looking at 2 numbers', input: [{ label: 'Numbers', value: '5, 5' }, { label: 'Target', value: '10' }] },
  { ...base, name: 'Your input', status: 'error', got: null, expected: '[]', message: 'IndexError: list index out of range', stderr: 'Traceback: line 5' },
  { name: 'Hidden 7', status: 'limit', input: null, got: null, expected: '[1, 4]', message: 'Stopped after 2000 ms.', printed: null, stderr: '' },
];

describe('CaseResults', () => {
  afterEach(cleanup);

  it('lists every test with its result in words, and opens on the first one that failed', () => {
    render(<CaseResults cases={CASES} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Case 1, Passed', 'Case 2, Wrong answer', 'Your input, Error', 'Hidden 7, Too slow']);
    expect(firstToShow(CASES)).toBe(1);
    expect(screen.getByRole('tab', { selected: true })).toHaveAccessibleName('Case 2, Wrong answer');
    const panel = within(screen.getByRole('tabpanel'));
    // The failing test in full: its own input, both outputs, and what the code printed.
    expect(panel.getByText('Same value twice')).toBeInTheDocument();
    expect(panel.getByText('5, 5')).toBeInTheDocument();
    expect(panel.getByText('10')).toBeInTheDocument();
    expect(panel.getByText('Your output').nextElementSibling).toHaveTextContent('[0, 0]');
    expect(panel.getByText('Expected output').nextElementSibling).toHaveTextContent('[0, 1]');
    expect(panel.getByText('What your code printed').nextElementSibling).toHaveTextContent('looking at 2 numbers');
  });

  it('opens on the first test when all passed, and says when nothing was printed', () => {
    render(<CaseResults cases={[CASES[0]!]} />);
    expect(screen.getByRole('tab', { selected: true })).toHaveAccessibleName('Case 1, Passed');
    expect(screen.getByText(/^Nothing\./)).toBeInTheDocument();
  });

  it('shows the error and the error output of a test that stopped, and no output it never gave', () => {
    render(<CaseResults cases={CASES} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Your input, Error' }));
    const panel = within(screen.getByRole('tabpanel'));
    expect(panel.getByText('The error').nextElementSibling).toHaveTextContent('IndexError: list index out of range');
    expect(panel.getByText('Error output').nextElementSibling).toHaveTextContent('Traceback: line 5');
    expect(panel.getByText('Your output').nextElementSibling).toHaveTextContent('No output: the code did not finish.');
    expect(panel.getByText('Expected output').nextElementSibling).toHaveTextContent('[]');
  });

  it('leaves out the printed part where prints were not recorded, and the input where there is none', () => {
    render(<CaseResults cases={CASES} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Hidden 7, Too slow' }));
    const panel = within(screen.getByRole('tabpanel'));
    expect(panel.queryByText('What your code printed')).not.toBeInTheDocument();
    expect(panel.queryByText('Input')).not.toBeInTheDocument();
    expect(panel.getByText('What happened').nextElementSibling).toHaveTextContent('Stopped after 2000 ms.');
  });

  it('moves between tests with the arrow keys, wrapping at the ends', () => {
    render(<CaseResults cases={CASES} />);
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { selected: true })).toHaveAccessibleName('Your input, Error');
    expect(screen.getByRole('tab', { selected: true })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'End' });
    fireEvent.keyDown(screen.getByRole('tab', { selected: true }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { selected: true })).toHaveAccessibleName('Case 1, Passed');
    expect(screen.getAllByRole('tab').filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });
});
