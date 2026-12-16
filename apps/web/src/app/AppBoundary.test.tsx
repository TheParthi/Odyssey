// @vitest-environment jsdom
// Imported here as well as in `vitest.setup.ts`: the setup file makes the matchers exist at
// runtime, and this import is what makes TypeScript know they do.
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppBoundary } from './AppBoundary.js';

function Exploding(): never {
  throw new Error('a component that throws while rendering');
}

/**
 * What the root boundary must do, and what it must not.
 *
 * The "must not" matters as much: a crash screen that offers to clear storage is a crash screen
 * that loses someone's work on the day the product is least trustworthy.
 */
describe('the root error boundary', () => {
  beforeEach(() => {
    // React logs a caught render error itself, and `componentDidCatch` logs a second line on
    // purpose. Silenced so the suite output stays readable; the assertion below checks it ran.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    // Explicit, because Testing Library's automatic cleanup only registers when Vitest runs
    // with globals enabled, and this project does not. Without it each render stacks on the
    // last and every `getByText` finds two of everything.
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders its children when nothing is wrong', () => {
    render(
      <AppBoundary>
        <p>the application</p>
      </AppBoundary>,
    );
    expect(screen.getByText('the application')).toBeInTheDocument();
    expect(screen.queryByText(/stopped unexpectedly/)).not.toBeInTheDocument();
  });

  it('replaces a crashed tree with a message, not a blank page', () => {
    render(
      <AppBoundary>
        <Exploding />
      </AppBoundary>,
    );
    expect(screen.getByText('Odyssey stopped unexpectedly.')).toBeInTheDocument();
  });

  it('says the saved work is intact, because it is', () => {
    render(
      <AppBoundary>
        <Exploding />
      </AppBoundary>,
    );
    expect(screen.getByText(/a crash does not touch it/)).toBeInTheDocument();
  });

  it('offers exactly one action, and it is not a destructive one', () => {
    render(
      <AppBoundary>
        <Exploding />
      </AppBoundary>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName('Reload Odyssey');
    expect(screen.queryByText(/delete|clear|reset/i)).not.toBeInTheDocument();
  });

  it('leaves the error in the console for whoever is debugging', () => {
    render(
      <AppBoundary>
        <Exploding />
      </AppBoundary>,
    );
    const calls = vi.mocked(console.error).mock.calls;
    expect(calls.some((c) => String(c[0]).includes('Odyssey stopped while rendering'))).toBe(true);
  });
});
