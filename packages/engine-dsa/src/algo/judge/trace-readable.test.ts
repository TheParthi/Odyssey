import { describe, expect, it } from 'vitest';
import { readableValue, shownText, type ShownValue } from './trace-learner.js';

const p = (text: string): ShownValue => ({ kind: 'primitive', text });
const obj = (className: string | null, entries: Array<[string, ShownValue]>): ShownValue => ({ kind: 'object', className, entries, more: 0 });

/** What the learner reads in the variables table. */
describe('traced values are readable', () => {
  it('writes Infinity, Map and Set plainly, never as null or escaped JSON', () => {
    expect(readableValue(Infinity)).toBe('Infinity');
    expect(readableValue(new Map([[6, 0]]))).toBe('{6: 0}');
    expect(readableValue([new Set([1, 2]), -Infinity])).toBe('[{1, 2}, -Infinity]');
  });

  it('prints a map key that arrived as a shown value, not its internal form', () => {
    expect(shownText(obj(null, [[JSON.stringify(p('6')), p('0')]]))).toBe('{6: 0}');
    expect(shownText(obj('Set', [['0', p('5')], ['1', p('6')]]))).toBe('Set {5, 6}');
  });
});
