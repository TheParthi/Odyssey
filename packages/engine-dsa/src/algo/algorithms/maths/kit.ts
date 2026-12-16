import type { LineNote, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { tufCredit, tufPage } from '../sources.js';

/** Small helpers shared by the Basic Maths problems (A2Z sheet, positions 44–56). */

export function N(line: number, what: string, why: string, how: string, choice: string, when: string): LineNote {
  return { line, what, why, how, choice, when };
}

/** The decimal digits of n, most significant first (0 → [0]). */
export function digitsOf(n: number): number[] {
  return String(n).split('').map(Number);
}

/**
 * The number drawn as its digits. `peeled` digits have been taken off the right end so far;
 * they are shown as settled and the most recent one is highlighted.
 */
export function digitViz(n: number, peeled: number, marks: Record<string, number> = {}): Viz {
  const ds = digitsOf(n);
  const len = ds.length;
  const settled = Array.from({ length: Math.min(peeled, len) }, (_, k) => len - 1 - k);
  const last = peeled > 0 && peeled <= len ? [len - peeled] : [];
  return arrayViz(ds, { settled, highlight: last, marks });
}

/** A short list of values (divisors found, a pair of numbers) as an array picture. */
export function listViz(values: ReadonlyArray<number>, highlight: ReadonlyArray<number> = [], marks: Record<string, number> = {}): Viz {
  return arrayViz(values, { highlight: [...highlight], marks });
}

export function credit(tufRow: number, title: string, sheetPos: number, slug: string) {
  return tufCredit(tufRow, title, sheetPos, [tufPage(slug, title)]);
}

/** Line notes that recur: the function header for a one-number input. */
export const fnNote = (does: string): LineNote =>
  N(1, `Declares solve, which ${does}.`, 'The playground and the tests call solve with the parsed input object.', 'The input object is destructured so the number can be used by name.', 'A plain function keeps the idea visible; a class would add nothing here.', 'Any small pure computation on a number.');

export const peelNote = (line: number, value: string): LineNote =>
  N(
    line,
    `Drops the last digit of ${value} by dividing by 10 and rounding down.`,
    'Once the last digit has been used, the rest of the number is what is left to look at.',
    'Math.floor(x / 10) removes the units digit: 4528 becomes 452.',
    'Turning the number into text and slicing it works too, but costs memory for the text.',
    'Walking the digits of a number from right to left.',
  );

export const whileNote = (line: number, value: string): LineNote =>
  N(
    line,
    `Keeps going while ${value} still has digits left (is above 0).`,
    'Each pass uses up one digit; when the number reaches 0 every digit has been seen.',
    'The condition is checked before every pass, so an input of 0 skips the loop entirely.',
    'A for loop over the digit count works too, but needs the count first.',
    'Processing digits one at a time when their number is not known in advance.',
  );
