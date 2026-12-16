/**
 * The front page's program, really run: find the biggest number in a list. Every step is recorded as
 * the loop goes, so what is drawn is what the code did with these numbers, whatever they are.
 */
export const CODE: ReadonlyArray<string> = [
  'let biggest = numbers[0];',
  'for (const n of numbers) {',
  '  if (n > biggest) {',
  '    biggest = n;',
  '  }',
  '}',
  'console.log(biggest);',
];

export interface Step {
  /** Index into CODE. */
  readonly line: number;
  /** The number being looked at, by position; null before and after the loop. */
  readonly at: number | null;
  /** Where the biggest so far stands. */
  readonly best: number;
  readonly say: string;
}

export function trace(numbers: ReadonlyArray<number>): ReadonlyArray<Step> {
  const out: Step[] = [];
  let best = 0;
  const v = (i: number) => numbers[i] ?? 0;
  out.push({ line: 0, at: null, best, say: `Start with the first number. So far the biggest is ${String(v(0))}.` });
  for (let i = 0; i < numbers.length; i++) {
    out.push({ line: 1, at: i, best, say: i === 0 ? `Take the first number, ${String(v(i))}.` : `Take the next number, ${String(v(i))}.` });
    const more = v(i) > v(best);
    out.push({ line: 2, at: i, best, say: `Is ${String(v(i))} bigger than ${String(v(best))}? ${more ? 'Yes.' : 'No, so leave it.'}` });
    if (more) {
      best = i;
      out.push({ line: 3, at: i, best, say: `Remember it. The biggest is now ${String(v(i))}.` });
    }
  }
  out.push({ line: 6, at: null, best, say: `No numbers left. Print ${String(v(best))}.` });
  return out;
}

export const MAX_NUMBERS = 8;
export const TOP = 99;

/** "4, 9 2" as whole numbers from 1 to 99, at most eight; null when there is nothing usable. */
export function readNumbers(text: string): ReadonlyArray<number> | null {
  const parts = text.split(/[\s,]+/).filter((x) => x !== '');
  if (parts.length < 2 || parts.length > MAX_NUMBERS) return null;
  const ns = parts.map(Number);
  return ns.every((n) => Number.isInteger(n) && n >= 1 && n <= TOP) ? ns : null;
}
