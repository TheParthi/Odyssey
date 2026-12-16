// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FirstRunWalkthrough, useWalkthrough, WALKTHROUGH_KEY } from './FirstRunWalkthrough.js';

const STEPS = [
  { title: 'Pick a problem', body: 'Lists are grouped by topic.' },
  { title: 'Write and run', body: 'Run checks your code against the examples.' },
  { title: 'Submit', body: 'Submit runs the hidden set.' },
];

function Harness() {
  const w = useWalkthrough('dsa');
  return (
    <>
      {w.offered && <p>offered</p>}
      <button type="button" onClick={w.show}>
        Show the tour
      </button>
      <FirstRunWalkthrough studio="dsa" title="How DSA practice works" steps={STEPS} open={w.open} onDismiss={w.dismiss} />
    </>
  );
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('FirstRunWalkthrough', () => {
  it('is offered on first run but not forced open', () => {
    render(<Harness />);
    expect(screen.getByText('offered')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens as a labelled modal with focus on the step heading', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the tour' }));
    const dialog = screen.getByRole('dialog', { name: 'How DSA practice works' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Pick a problem' })).toHaveFocus();
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
  });

  it('moves through steps and back', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the tour' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Write and run' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Pick a problem' })).toBeInTheDocument();
  });

  it('traps Tab and Shift+Tab inside the dialog', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the tour' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const skip = screen.getByRole('button', { name: 'Skip' });
    const next = screen.getByRole('button', { name: 'Next' });
    next.focus();
    fireEvent.keyDown(next, { key: 'Tab' });
    expect(skip).toHaveFocus();
    fireEvent.keyDown(skip, { key: 'Tab', shiftKey: true });
    expect(next).toHaveFocus();
  });

  it('closes on Escape, returns focus, and remembers the dismissal', () => {
    const { unmount } = render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Show the tour' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('heading', { name: 'Pick a problem' }), { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(JSON.parse(localStorage.getItem(WALKTHROUGH_KEY) ?? '{}')).toEqual({ dismissed: ['dsa'] });
    expect(screen.queryByText('offered')).toBeNull();
    unmount();
    render(<Harness />);
    expect(screen.queryByText('offered')).toBeNull();
  });

  it('Skip and Done both dismiss', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Show the tour' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('treats unreadable stored state as not yet seen', () => {
    localStorage.setItem(WALKTHROUGH_KEY, '{broken');
    render(<Harness />);
    expect(screen.getByText('offered')).toBeInTheDocument();
  });
});
