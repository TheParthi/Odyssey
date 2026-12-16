import { SOURCE_CHECKS } from '../../../content/sql-bank/source-check.generated.js';
import type { SourceRef } from '../../../content/sql-bank/source-check.js';
import { leetCodeFact } from '../../../content/sql-bank/leetcode-facts.js';
import { tufFact } from '../../../content/sql-bank/tuf-facts.js';
import { doocsFact, doocsVerified } from '../../../content/sql-bank/doocs-facts.js';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';

const BY_ID: ReadonlyMap<string, ReadonlyArray<SourceRef>> = new Map(SOURCE_CHECKS.map((c) => [c.id, c.refs]));

export const checkOf = (id: string): ReadonlyArray<SourceRef> => BY_ID.get(id) ?? [];

/** A checked date in words, as the status ladder reports it. */
export const openedOn = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * This file used to render a paragraph per source on every SQL problem, each beginning with the
 * site's name ("TakeUForward 6: …", "LeetCode 185: …"). The owner asked for that off the problem
 * pages (2026-12-11): the sites, what was taken from each and the licences are now on `#/credits`,
 * and every date, title check and "verified via an alternate source" fact is still reported — in
 * the problem's status ladder, through `openedOn` above, which is where the evidence belongs.
 *
 * What a learner still needs on the problem itself is the page: one link, no brand name in it.
 * `sourceUrlOf` finds the best one Odyssey actually holds, in the order the evidence supports:
 * a page opened in the owner's browser, then the free alternate page read in its place, then a
 * link built from a published index (which nobody has opened — the ladder says so).
 */
export function sourceUrlOf(entry: SqlCatalogueEntry): string | undefined {
  for (const s of entry.sources) {
    if (s.platform === 'LeetCode') {
      const f = leetCodeFact(s.number);
      if (f !== undefined && f.status !== 'locked') return f.url;
      if (f !== undefined && doocsVerified(s.number)) {
        const d = doocsFact(s.number);
        if (d !== undefined) return d.url;
      }
      if (f !== undefined) return f.url;
      continue;
    }
    const t = tufFact(s.number);
    if (t !== undefined) return t.url;
  }
  for (const r of checkOf(entry.id)) if (r.url !== undefined) return r.url;
  return undefined;
}

/** Which Credits section this entry's sources belong to, for its one credit line. */
export function creditIdOf(entry: SqlCatalogueEntry): string {
  return entry.sources.every((s) => s.platform === 'LeetCode') ? 'leetcode' : 'sql-checklist';
}
