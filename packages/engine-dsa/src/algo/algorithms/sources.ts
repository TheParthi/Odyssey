import type { SourceCredit, SourceLink } from '../types.js';

/**
 * Source credits for the problem bank. Every problem the bank builds is credited to the
 * checklist row it came from and to that checklist's publisher, TakeUForward (Striver), and
 * links to where the problem is published.
 *
 * None of these links has been opened by a person yet (`opened: false`); they are written from
 * the publishers' public URL patterns, and a link marked `same-problem` is a belief that the page
 * poses the same problem, not a checked fact. Odyssey's statements, data, code and explanations
 * are its own and are not copied from any of these pages.
 */

export const A2Z_SHEET: SourceLink = {
  label: "Striver's A2Z DSA sheet on TakeUForward (the list this problem is in)",
  url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/',
  relation: 'list',
};

/** For a problem only in the TakeUForward list: its exact page has not been located yet. */
export const TUF_SITE: SourceLink = {
  label: "TakeUForward, publisher of the problem list (this problem's own page not yet located)",
  url: 'https://takeuforward.org/',
  relation: 'list',
};

export function leetcode(slug: string, number: number, title: string, relation: 'same-problem' | 'related' = 'same-problem', difference = ''): SourceLink {
  return {
    label: relation === 'same-problem' ? `LeetCode ${String(number)}. ${title}` : `LeetCode ${String(number)}. ${title} — related, not the same: ${difference}`,
    url: `https://leetcode.com/problems/${slug}/`,
    relation,
  };
}

/** Credit for a problem in the TakeUForward checklist, and in the A2Z checklist when `a2z` is given. */
export function tufCredit(tufRow: number, title: string, a2z: number | null, more: ReadonlyArray<SourceLink> = []): SourceCredit {
  const where = a2z === null ? `TakeUForward problem list, row ${String(tufRow)}` : `TakeUForward problem list, row ${String(tufRow)}, and Striver's A2Z sheet, entry ${String(a2z)}`;
  return {
    credit: `"${title}" — ${where}. Problem by TakeUForward (Striver).`,
    links: a2z === null ? [TUF_SITE, ...more] : [A2Z_SHEET, ...more],
    opened: false,
  };
}

/** The problem's own TakeUForward practice page (title checked by script on 2026-12-07; see the DSA source dataset). */
export function tufPage(slug: string, title: string): SourceLink {
  return { label: `TakeUForward practice page: "${title}"`, url: `https://takeuforward.org/practice/dsa/${slug}`, relation: 'same-problem' };
}

/** The free doocs mirror of a LeetCode problem (CC BY-SA 4.0), used for Premium-locked problems. */
export function doocs(number: number, title: string): SourceLink {
  return { label: `doocs LeetCode wiki ${String(number)}. ${title} (free mirror, CC BY-SA 4.0)`, url: `https://leetcode.doocs.org/en/lc/${String(number)}/`, relation: 'same-problem' };
}

/** A GeeksforGeeks Practice page. */
export function gfg(slug: string, title: string, relation: 'same-problem' | 'related' = 'same-problem'): SourceLink {
  return { label: `GeeksforGeeks Practice: "${title}"`, url: `https://www.geeksforgeeks.org/problems/${slug}/1`, relation };
}
