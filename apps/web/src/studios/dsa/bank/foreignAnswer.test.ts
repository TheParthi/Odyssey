import { ALGORITHM_BY_ID, ALGORITHM_FOR_PROBLEM } from '@odyssey/engine-dsa/algo';
import { describe, expect, it } from 'vitest';
import { foreignAnswer } from './ForeignPractice.js';

/** A traced Python, Java or C++ run prints JSON; the page compares it as Submit does. */
describe('foreignAnswer', () => {
  const def = ALGORITHM_BY_ID.get(ALGORITHM_FOR_PROBLEM.get('t0004') ?? '') as never as Parameters<typeof foreignAnswer>[0];
  const example = def.examples[0]!;
  const parsed = def.parse(example.raw);
  if (!parsed.ok) throw new Error('the example does not parse');
  const oracle = def.oracle(structuredClone(parsed.input));
  const expected = def.format(oracle);

  it('writes the printed JSON as the expected answer is written, and says they agree', () => {
    expect(foreignAnswer(def, JSON.stringify(oracle), expected)).toEqual({ got: expected, agrees: true });
  });

  it('says they differ for a wrong answer', () => {
    const line = foreignAnswer(def, '[]', expected);
    expect(line.agrees).toBe(false);
    expect(line.got).not.toBe(expected);
  });

  it('keeps text it cannot read, and claims nothing without an expected answer', () => {
    expect(foreignAnswer(def, 'oops', expected)).toEqual({ got: 'oops', agrees: false });
    expect(foreignAnswer(def, '[1]', null).agrees).toBeNull();
  });
});
