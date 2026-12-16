import type { LineNote, SourceCredit, SourceLink } from '../../types.js';
import { TUF_SITE } from '../sources.js';

/** Shared helpers for builder C's problems (the owner's list outside the Odyssey Sheet). */

export { N } from '../maths/kit.js';
export { doocs, gfg, leetcode, tufPage } from '../sources.js';
export { arrayViz, gridViz } from '../../viz.js';
export { err, intList, intValue, randInt } from '../../inputs.js';
export { problem, type Pic, type Say, type Vars } from './engine.js';

/** Any other free page believed to pose the same problem (or a related one, said in the label). */
export function page(label: string, url: string, relation: SourceLink['relation'] = 'same-problem'): SourceLink {
  return { label, url, relation };
}

/**
 * Credit for a row of the owner's TakeUForward list that is not on the Odyssey Sheet. `tufRow` is
 * null for the rows the TUF completeness check added (x002–x073): those come from TakeUForward
 * articles rather than the list itself.
 */
export function restCredit(tufRow: number | null, title: string, links: ReadonlyArray<SourceLink>): SourceCredit {
  const where = tufRow === null ? 'a TakeUForward article (added to the list by the completeness check)' : `TakeUForward problem list, row ${String(tufRow)}`;
  return {
    credit: `"${title}" — ${where}. Problem by TakeUForward (Striver); Odyssey's statement, data and code are its own.`,
    // The "own page not yet located" placeholder only when no TakeUForward page is linked already.
    links: links.some((l) => l.url.startsWith('https://takeuforward.org/') && l.url !== TUF_SITE.url) ? links : [TUF_SITE, ...links],
    opened: false,
  };
}

/**
 * Credit for a problem that came from another list of the owner's (e.g. the SQL checklist), not
 * from TakeUForward: says where it came from and says plainly that it is not a TakeUForward problem.
 */
export function listCredit(title: string, origin: string, links: ReadonlyArray<SourceLink>): SourceCredit {
  return {
    credit: `"${title}" — ${origin}. Not a TakeUForward (Striver) list problem; Odyssey's statement, data and code are its own.`,
    links: [...links],
    opened: false,
  };
}

/** The note every listing's first line needs. */
export function solveNote(does: string, takes: string, choice: string, when: string): LineNote {
  return {
    line: 1,
    what: `Declares solve, which ${does}.`,
    why: 'The playground and the tests call solve with the parsed input object.',
    how: `The input object is destructured into ${takes}; the input is not changed.`,
    choice,
    when,
  };
}

/** Value of a watched variable as a number (undefined → fallback). */
export const num = (v: unknown, fallback = -1): number => (typeof v === 'number' ? v : fallback);
/** Value of a watched variable as a number array. */
export const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
export const S = String;
