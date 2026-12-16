/**
 * The alternate source for LeetCode SQL problems whose statement is for subscribers only.
 *
 * Owner's rule (7 December 2026): Odyssey is free for every learner and pays for nothing. For a
 * locked LeetCode problem, the free doocs/leetcode page (CC BY-SA 4.0) is opened instead, its
 * title is checked against LeetCode's, and only facts are taken from it. Odyssey writes its own
 * statement, data and explanation, and credits both the LeetCode link and doocs.
 *
 * `doocs-facts.jsonl` holds one record per locked LeetCode id: 218 records, each opened in the
 * owner's browser on the date given.
 */
import raw from './source/doocs-facts.jsonl?raw';

export interface DoocsFact {
  readonly lc: number;
  readonly title: string;
  readonly url: string;
  readonly difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  readonly titleMatches: boolean;
  /** Odyssey's own note on the facts the page gives; never text copied from it. */
  readonly note: string | null;
  readonly status: 'verified-alternate' | 'unverified';
  readonly source: 'doocs/leetcode';
  readonly license: 'CC BY-SA 4.0';
  /** ISO date the page was opened. */
  readonly checked: string;
  readonly how: string;
}

export const DOOCS_FACTS: ReadonlyArray<DoocsFact> = raw
  .split('\n')
  .filter((l) => l.trim() !== '')
  .map((l) => JSON.parse(l) as DoocsFact);

const BY_NUMBER: ReadonlyMap<number, DoocsFact> = new Map(DOOCS_FACTS.map((d) => [d.lc, d]));

export const doocsFact = (n: number): DoocsFact | undefined => BY_NUMBER.get(n);

/** True when the doocs page was opened, its title matches LeetCode's and its facts were recorded. */
export const doocsVerified = (n: number): boolean => {
  const d = BY_NUMBER.get(n);
  return d !== undefined && d.titleMatches && d.status === 'verified-alternate';
};

export const DOOCS_CREDIT = 'problem details via doocs/leetcode (CC BY-SA 4.0)';
export const DOOCS_LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
