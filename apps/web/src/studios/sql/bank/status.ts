import { SQL_PROBLEMS, type SqlProblemDef } from '@odyssey/engine-sql';
import { checkOf, openedOn } from './SourceLine.js';
import { leetCodeFact } from '../../../content/sql-bank/leetcode-facts.js';
import { tufFact } from '../../../content/sql-bank/tuf-facts.js';
import { doocsFact, doocsVerified } from '../../../content/sql-bank/doocs-facts.js';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';

/**
 * The implementation states of the SQL brief §13, worked out for one catalogue entry.
 *
 * Nothing is set by hand per problem. A state holds because a problem definition exists and is
 * therefore enrolled in `problems.integration.test.ts` — which runs every claim on a real
 * PostgreSQL and fails the build if one is false — or because a browser spec drives it, which
 * `status.test.ts` checks against `e2e/sql-bank.spec.ts`.
 */

export type StateId =
  | 'catalogued'
  | 'source-verified'
  | 'schema'
  | 'sample-data'
  | 'explanation'
  | 'query'
  | 'tests'
  | 'visualization'
  | 'visualization-verified'
  | 'alternatives'
  | 'review-pending'
  | 'released';

export interface StateLine {
  readonly id: StateId;
  readonly label: string;
  readonly holds: boolean;
  readonly basis: string;
}

/**
 * Problems a browser test drives end to end with hand-worked answers (`e2e/sql-bank.spec.ts`).
 * `status.test.ts` keeps this equal to that spec's `problem:` blocks.
 */
export const BROWSER_VERIFIED: ReadonlySet<string> = new Set<string>(['low-bonus', 'large-classes', 'top-travellers']);

/**
 * Problems the workspace sweep (`e2e/sql-workspaces.spec.ts`) opens in a browser: it loops over
 * the whole registry, runs each reference, checks every dataset and steps the trace (or reads
 * the change view). `status.test.ts` checks that the spec still loops over `SQL_PROBLEMS`.
 */
export const BROWSER_SWEPT: ReadonlySet<string> = new Set<string>(SQL_PROBLEMS.map((p) => p.id));

function browserBasis(id: string): string {
  if (BROWSER_VERIFIED.has(id))
    return 'An automated browser test runs a query, steps the trace both ways and checks the comparison with expected values worked out by hand. That proves it renders the real run; whether it teaches well is for the educational review.';
  if (BROWSER_SWEPT.has(id))
    return 'An automated browser check runs the reference in the page, checks the match on every dataset and steps the trace both ways, or reads the change view’s affected-row count. The expected values it compares with are the measured ones from the definition, not hand-worked; whether it teaches well is for the educational review.';
  return 'Not yet driven by a browser test.';
}

/** Workspaces that implement no checklist row: extra practice, or a source's own version of a row. */
export const EXTRAS: ReadonlyArray<SqlProblemDef & { readonly extra: NonNullable<SqlProblemDef['extra']> }> = SQL_PROBLEMS.filter(
  (p): p is SqlProblemDef & { readonly extra: NonNullable<SqlProblemDef['extra']> } => p.extra !== undefined,
);

/** The id the bank's route uses to open a workspace: its first checklist row, or `extra-<id>`. */
export const routeIdOf = (p: SqlProblemDef): string => p.catalogueIds[0] ?? `extra-${p.id}`;

/** Catalogue id → problem definition, for every problem with a workspace. */
export const PROBLEM_FOR_ENTRY: ReadonlyMap<string, SqlProblemDef> = new Map(
  SQL_PROBLEMS.flatMap((p) => p.catalogueIds.map((id) => [id, p] as const)),
);

/**
 * The recorded comparison notes name the sites they were read from. Source names are shown only
 * under Sources and credits (owner), so a note is shown with the reference number instead.
 */
export function neutral(detail: string): string {
  return detail
    .replace(/\b(LeetCode|TakeUForward)(’s)? (row )?(\d+)/g, (_, __, s: string | undefined, ___, n: string) => `source reference ${n}${s ?? ''}`)
    .replace(/\b(LeetCode|TakeUForward)’s\b/g, 'the source’s')
    .replace(/\bas (LeetCode|TakeUForward) does\b/g, 'as that source does')
    .replace(/\b(LeetCode|TakeUForward)\b/g, 'the source')
    .replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}

/**
 * Source verification for one catalogue entry. It holds only when EVERY source the checklist
 * names for the entry has had its page opened and its rules recorded (`leetcode-facts.jsonl`,
 * `tuf-facts.ts`), or — for a page whose statement is for subscribers only — a free page with the
 * same title was read instead (`doocs-facts.jsonl`, "verified via an alternate source"). Pages
 * that have not been opened yet do not hold.
 *
 * The basis says what was checked and when, and it no longer names the site: every source, what
 * was taken from it and its licence are on `#/credits` (owner, 2026-12-11). A reference is
 * identified by its number, which is what the checklist gives.
 */
function sourceCheck(entry: SqlCatalogueEntry): { holds: boolean; basis: string } {
  const parts: string[] = [];
  let all = entry.sources.length > 0;
  for (const s of entry.sources) {
    const name = `Source reference ${String(s.number)}`;
    if (s.platform !== 'LeetCode') {
      const t = tufFact(s.number);
      if (t === undefined) {
        all = false;
        parts.push(`${name}: the page has not been opened yet.`);
      } else {
        parts.push(
          `${name}: the page was opened on ${openedOn(t.checked)}; title and difficulty recorded and the rules summarized in Odyssey’s own words.${
            t.workspace === undefined ? '' : t.workspace.match === 'differs' ? ` The workspace poses a different task: ${neutral(t.workspace.detail)}` : ` Compared with the workspace: ${neutral(t.workspace.detail)}`
          }`,
        );
      }
      continue;
    }
    const f = leetCodeFact(s.number);
    if (f === undefined) {
      all = false;
      parts.push(`${name}: there is no record of the page being opened.`);
    } else if (f.status === 'locked') {
      const d = doocsFact(s.number);
      if (doocsVerified(s.number) && d !== undefined) {
        parts.push(
          `${name}: the page was opened on ${openedOn(f.checked)}; its statement is for subscribers only, so it was verified via an alternate source — a free page with the same title, opened on ${openedOn(d.checked)}, credited with its licence under Sources and credits. Facts only were recorded, in Odyssey’s own words.`,
        );
      } else {
        all = false;
        parts.push(`${name}: the page was opened on ${openedOn(f.checked)}, but its statement is for subscribers only, so its rules are unknown.`);
      }
    } else {
      parts.push(`${name}: the page was opened on ${openedOn(f.checked)}; title, difficulty and tags recorded and the rules summarized in Odyssey’s own words.`);
    }
  }
  const refs = checkOf(entry.id);
  const found = refs.filter((r) => r.status === 'index-match').length;
  if (found > 0) parts.push(`${String(found)} of ${String(refs.length)} references were also found in a published index with the same difficulty.`);
  return { holds: all, basis: parts.join(' ') };
}

export function statusOf(entry: SqlCatalogueEntry): ReadonlyArray<StateLine> {
  const p = PROBLEM_FOR_ENTRY.get(entry.id);
  const built = p !== undefined;
  const tested = 'checked on a real PostgreSQL by Odyssey’s automated tests';
  const none = 'No workspace exists for this problem yet.';
  const source = sourceCheck(entry);
  return [
    { id: 'catalogued', label: 'Catalogued', holds: true, basis: `Row ${String(entry.row)} of the combined SQL practice list. The lists it combines are credited under Sources and credits.` },
    { id: 'source-verified', label: 'Source verified', holds: source.holds, basis: source.basis },
    { id: 'schema', label: 'Schema complete', holds: built, basis: built ? `Tables, column types and keys defined; the DDL is generated from them and ${tested}.` : none },
    { id: 'sample-data', label: 'Sample data verified', holds: built, basis: built ? `${String(p.cases.length)} datasets, each loaded and row-counted by the engine — ${tested}.` : none },
    { id: 'explanation', label: 'Explanation complete', holds: built, basis: built ? 'Every meaningful line of the reference query explained in six parts; an automated test fails on a missing line or a token note. Written by Odyssey, not yet reviewed.' : none },
    { id: 'query', label: 'Query verified', holds: built, basis: built ? `The reference returns the written-down expected output on every dataset — ${tested}.` : none },
    { id: 'tests', label: 'Tests passing', holds: built, basis: built ? 'Alternatives, debugging queries and experiments behave as the page says — all run by the same automated tests.' : none },
    {
      id: 'visualization',
      label: 'Visualization implemented',
      holds: built && p.traceRefused === undefined,
      basis: !built
        ? none
        : p.traceRefused === undefined
          ? 'The logical trace of the reference ends in the engine’s own result on every dataset — checked by the same automated tests.'
          : `No. The logical trace refuses this reference — “${p.traceRefused}” — and the page says so instead of drawing a picture. The same tests check that it refuses for exactly this reason.`,
    },
    {
      id: 'visualization-verified',
      label: 'Visualization verified in a browser',
      holds: built && p.traceRefused === undefined && (BROWSER_VERIFIED.has(p.id) || BROWSER_SWEPT.has(p.id)),
      basis: !built ? none : p.traceRefused === undefined ? browserBasis(p.id) : 'There is no picture to verify. An automated browser check confirms that the page shows the refusal with its reason.',
    },
    { id: 'alternatives', label: 'Alternative approaches explained', holds: built && p.alternatives.length > 0, basis: built ? `${String(p.alternatives.length)} alternatives, each run on every dataset and checked to agree or differ exactly as stated.` : none },
    { id: 'review-pending', label: 'Educational review pending', holds: true, basis: 'No person has reviewed this content. That review is required before anything is marked reviewed or released.' },
    { id: 'released', label: 'Released', holds: false, basis: source.holds ? 'Needs the educational review first.' : 'Needs source verification and educational review first.' },
  ];
}
