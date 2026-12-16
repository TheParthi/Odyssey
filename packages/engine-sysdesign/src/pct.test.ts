import { describe, expect, it } from 'vitest';
import { pct } from './check.js';

/** check() prints whole percentages; trimming must never eat the zero of 80 or 100. */
describe('percent wording', () => {
  it.each([[0.8, 0, '80%'], [1, 0, '100%'], [0.4, 0, '40%'], [0.999, 3, '99.9%'], [0.9999, 3, '99.99%'], [1, 3, '100%'], [0, 0, '0%']])('%s at %s places is %s', (x, places, text) => {
    expect(pct(x, places)).toBe(text);
  });
});
