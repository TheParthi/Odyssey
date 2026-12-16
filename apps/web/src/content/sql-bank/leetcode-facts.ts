/**
 * What was recorded from each LeetCode page of the SQL checklist when it was opened in the
 * owner's logged-in browser (Chrome, 7 December 2026), one page at a time.
 *
 * Facts only: the exact title, the link, the difficulty, whether the page is for subscribers
 * only, the topic tags, and — for a page whose statement was readable — a short note written in
 * Odyssey's own words. No statement, example or editorial text is stored.
 *
 * - `source-verified`: the page was opened and its statement read; `note` summarizes the rules.
 * - `locked`: the page was opened but the statement is for subscribers only, so nothing about
 *   the problem's rules is known from LeetCode. Such a problem is never built from its title.
 */
import { LEETCODE_FACTS } from './leetcode-facts.generated.js';

export type FactStatus = 'source-verified' | 'locked';

export interface LeetCodeFact {
  readonly lc: number;
  readonly title: string;
  readonly url: string;
  /** As the page gives it; null when the page did not show it (some locked pages). */
  readonly difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  readonly premium: boolean;
  readonly tags: ReadonlyArray<string>;
  /** Odyssey's own summary of the rules; null for a locked page. */
  readonly note: string | null;
  readonly status: FactStatus;
  /** ISO date the page was opened. */
  readonly checked: string;
  /** How it was checked, in words. */
  readonly how: string;
}

const BY_NUMBER: ReadonlyMap<number, LeetCodeFact> = new Map(LEETCODE_FACTS.map((f) => [f.lc, f]));

export const leetCodeFact = (n: number): LeetCodeFact | undefined => BY_NUMBER.get(n);

export { LEETCODE_FACTS };
