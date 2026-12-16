import { describe, expect, it } from 'vitest';
import { changeText } from './ExecutionSpine.js';

/**
 * `J2` step 3 — what a stage did to the row count, said in words.
 *
 * The sentence is the accessible equivalent of the drawn inlet, so it is tested on its own:
 * everything the picture shows has to be in the text, and the text is what a screen reader
 * gets. The numbers below are the real ones from `sql-07-join-fix` — a `budgets` join that
 * fans 4,537 rows out to 13,611, and the repaired version that does not.
 */
describe('the stage-change sentence', () => {
  it('says nothing when a stage changed nothing', () => {
    expect(changeText(4537, 4537)).toBeNull();
  });

  it('reports a fan-out as a factor, the input, and the rows added', () => {
    const t = changeText(4537, 13611);
    expect(t).toContain('3.00x');
    expect(t).toContain('4,537 rows that reached it');
    expect(t).toContain('9,074 more came out than went in');
  });

  it('reports a filter as the rows that did not survive, not as a factor', () => {
    const t = changeText(22685, 4537);
    expect(t).toContain('18,148 of the 22,685 rows that reached it did not come out');
    expect(t).not.toContain('x ');
  });

  it('calls the comparison derived, because it is arithmetic and not a measurement', () => {
    expect(changeText(4537, 13611)).toContain('(derived)');
    expect(changeText(22685, 4537)).toContain('(derived)');
  });

  it('does not divide by zero when nothing reached the stage', () => {
    const t = changeText(0, 12);
    expect(t).not.toContain('Infinity');
    expect(t).toContain('12 more came out than went in');
  });

  it('drops the decimals on a large factor, where two of them are noise', () => {
    expect(changeText(10, 1000)).toContain('100x');
  });
});
