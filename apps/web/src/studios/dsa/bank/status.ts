import { ALGORITHM_FOR_PROBLEM } from '@odyssey/engine-dsa/algo';
import type { CatalogueEntry } from '../../../content/dsa-bank/catalogue-source.js';

/**
 * The implementation states of brief §9, worked out for one problem.
 *
 * Every state is a claim, so each says what makes it true. Nothing here is set by hand per
 * problem: a state is true because an algorithm is registered (and therefore enrolled in the
 * conformance test), or because a browser spec names it — and `status.test.ts` checks that the
 * browser-verified list is exactly what `e2e/dsa-bank.spec.ts` exercises.
 */

export type StateId =
  | 'catalogued'
  | 'source-verified'
  | 'statement'
  | 'explanation'
  | 'algorithm'
  | 'tests'
  | 'trace'
  | 'visualization-verified'
  | 'playground-verified'
  | 'review-pending'
  | 'released';

export interface StateLine {
  readonly id: StateId;
  readonly label: string;
  readonly holds: boolean;
  /** Why it holds, or what is missing. */
  readonly basis: string;
}

/**
 * Algorithms a browser test drives end to end — run with custom input, step forwards and
 * backwards, and run the playground. Kept beside the claim it supports; `status.test.ts`
 * fails if `e2e/dsa-bank.spec.ts` stops covering one of these.
 */
export const BROWSER_VERIFIED: ReadonlySet<string> = new Set([
  'two-sum',
  'binary-search',
  'kadane',
  'insertion-sort',
  'max-ones-k-flips',
  'reverse-list',
  'next-greater',
  'level-order',
  'min-heap',
  'dijkstra',
  'islands-8dir',
  'meetings',
  'climbing-stairs',
  'lcs',
  'single-number',
  'subsets',
  'trie',
  'dsu',
  'sieve',
  'kmp-lps',
  'hotel-queries',
]);

export function statusOf(entry: CatalogueEntry): ReadonlyArray<StateLine> {
  const algorithm = ALGORITHM_FOR_PROBLEM.get(entry.id) ?? null;
  const built = algorithm !== null;
  const inBrowser = built && BROWSER_VERIFIED.has(algorithm);
  return [
    // The lists are named once, on the Credits page, not on every problem (owner, 2026-12-11).
    { id: 'catalogued', label: 'Catalogued', holds: true, basis: entry.tuf !== null && entry.a2z.length > 0 ? 'In both of the practice lists the bank is built from.' : entry.tuf !== null || entry.a2z.length > 0 ? 'In one of the practice lists the bank is built from.' : 'In neither practice list; added so it can be practised.' },
    { id: 'source-verified', label: 'Source verified', holds: false, basis: 'No original source page has been checked for any problem in the bank. The source lists name problems; they do not link them. Both lists are credited under Sources and credits.' },
    { id: 'statement', label: 'Statement available', holds: built, basis: built ? "Odyssey's own statement of the problem the title names — written here, not copied, and not checked against the source's wording or constraints." : 'Not written yet.' },
    { id: 'explanation', label: 'Explanation complete', holds: built, basis: built ? 'Every meaningful line of the solution is explained in five parts — what, why, how, why this way, and when; an automated test checks none is missing.' : 'Not written yet.' },
    { id: 'algorithm', label: 'Algorithm implemented', holds: built, basis: built ? `Implemented as "${algorithm}".` : 'Not implemented yet.' },
    { id: 'tests', label: 'Tests passing', holds: built, basis: built ? 'An automated test checks that the traced run, the listing executed as written and a brute-force oracle agree on every example and 150 generated inputs. This page cannot re-run it here: it reflects the last time the project was checked.' : 'No tests — there is nothing to test.' },
    { id: 'trace', label: 'Trace implemented', holds: built, basis: built ? 'Every step shown is emitted by the running algorithm.' : 'No trace.' },
    { id: 'visualization-verified', label: 'Visualization verified', holds: inBrowser, basis: inBrowser ? 'Driven in a real browser by an automated test: run, stepped forwards and backwards, and checked against the brute-force answer. That proves it renders the real run; whether the picture teaches well is for the educational review.' : built ? 'Renders, but no browser test drives it yet.' : 'No visualization.' },
    { id: 'playground-verified', label: 'Playground verified', holds: inBrowser, basis: inBrowser ? 'A browser test runs code in its playground and reads the results.' : built ? 'Not yet driven by a browser test.' : 'No playground.' },
    { id: 'review-pending', label: 'Educational review pending', holds: built, basis: built ? 'Written and tested, and not yet reviewed by a person. Nothing in the bank has been.' : 'Nothing to review yet.' },
    { id: 'released', label: 'Released', holds: false, basis: 'Nothing is released before a human educational review.' },
  ];
}

export function isImplemented(entry: CatalogueEntry): boolean {
  return ALGORITHM_FOR_PROBLEM.has(entry.id);
}
