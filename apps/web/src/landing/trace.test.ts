import { describe, expect, it } from 'vitest';
import { CODE, readNumbers, trace } from './trace.js';

describe('the front page’s program', () => {
  it('ends on the real biggest number, whatever the list', () => {
    for (const list of [[42, 17, 68, 25, 91, 53], [9, 8, 7], [5, 5], [1, 2, 3, 4, 5, 6, 7, 99]]) {
      const last = trace(list).at(-1);
      expect(list[last?.best ?? -1]).toBe(Math.max(...list));
      expect(last?.say).toBe(`No numbers left. Print ${String(Math.max(...list))}.`);
    }
  });
  it('visits the lines JavaScript would: compare always, remember only when bigger', () => {
    const lines = trace([2, 5, 3]).map((s) => s.line);
    expect(lines).toEqual([0, 1, 2, 1, 2, 3, 1, 2, 6]);
    expect(Math.max(...lines)).toBeLessThan(CODE.length);
  });
  it('is the program it shows', () => {
    const printed: number[] = [];
    // The very text on the page, run as JavaScript.
    new Function('numbers', 'console', CODE.join('\n'))([4, 31, 8], { log: (n: number) => printed.push(n) });
    expect(printed).toEqual([31]);
  });
  it('reads a typed list, and refuses what it cannot draw', () => {
    expect(readNumbers('4, 9 2')).toEqual([4, 9, 2]);
    for (const t of ['', '5', '0, 4', '1.5, 2', 'a, b', '100, 2', '1,2,3,4,5,6,7,8,9']) expect(readNumbers(t)).toBeNull();
  });
});
