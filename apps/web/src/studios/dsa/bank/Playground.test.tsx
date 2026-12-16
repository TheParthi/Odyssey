// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { ALGORITHMS, ALGORITHM_BY_ID, foreignSupport, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LANGUAGE_KEY } from '../../../ide/languagePreference.js';
import { Playground } from './Playground.js';

/**
 * Which language a DSA problem opens in: Java for a new learner, the remembered choice otherwise,
 * and JavaScript (with the reason) for a problem that cannot be offered in Java. Nothing is
 * compiled here: the runner is only created when the learner runs.
 */
type Def = AlgorithmDef<never, never>;
const twoSum = ALGORITHM_BY_ID.get('two-sum') as unknown as Def;
// B's coverage keeps growing toward every problem; when no problem is JavaScript-only any more, the
// fallback is still tested, on a problem whose support is reported missing with a stated reason.
const FORCED = 'kadane';
vi.mock('@odyssey/engine-dsa/algo', async (importOriginal) => {
  const real = await importOriginal<typeof import('@odyssey/engine-dsa/algo')>();
  const anyJsOnly = (real.ALGORITHMS as unknown as AlgorithmDef<unknown, unknown>[]).some((d) => !real.foreignSupport(d).ok);
  return {
    ...real,
    foreignSupport: (d: AlgorithmDef<unknown, unknown>) =>
      !anyJsOnly && d.id === FORCED ? { ok: false as const, reason: 'Only JavaScript for this problem: (test) its input shape has no typed form.' } : real.foreignSupport(d),
  };
});
const jsOnly = (ALGORITHMS as unknown as Def[]).find((d) => !foreignSupport(d as unknown as AlgorithmDef<unknown, unknown>).ok);

function show(def: Def) {
  render(<Playground def={def} saved={undefined} onSave={() => undefined} customRaw={{}} onAllPassed={() => undefined} />);
}

describe('DSA practice language', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('opens in Java for a new learner, with the Java starter and Java limits', () => {
    show(twoSum);
    expect(screen.getByLabelText('Language')).toHaveValue('java');
    expect(screen.getByText('What Java can and cannot do here')).toBeInTheDocument();
    expect(screen.getByText(/tested in Chromium/)).toBeInTheDocument();
    expect(screen.queryByText('What C++ can and cannot do here')).toBeNull();
  });

  it('a saved choice wins, and a change is remembered', () => {
    localStorage.setItem(LANGUAGE_KEY, 'cpp');
    show(twoSum);
    expect(screen.getByLabelText('Language')).toHaveValue('cpp');
    expect(screen.getByText('What C++ can and cannot do here')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'javascript' } });
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('javascript');
    expect(screen.getByLabelText('Language')).toHaveValue('javascript');
  });

  it('falls back to JavaScript, saying why, for a problem Java cannot be offered for', () => {
    if (jsOnly === undefined) throw new Error('expected at least one JavaScript-only problem in the bank');
    show(jsOnly);
    expect(screen.getByLabelText('Language')).toHaveValue('javascript');
    expect(screen.getByRole('note')).toHaveTextContent(/not offered in Java, so it opens in JavaScript\. Only JavaScript for this problem/);
    expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
  });

  it('a saved Python choice opens the Python practice page for a problem B supports in Python', () => {
    localStorage.setItem(LANGUAGE_KEY, 'python');
    show(twoSum);
    expect(screen.getByLabelText('Language')).toHaveValue('python');
    expect(screen.getByText('What Python can and cannot do here')).toBeInTheDocument();
    expect(screen.queryByRole('note')).toBeNull();
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('python');
  });
});
