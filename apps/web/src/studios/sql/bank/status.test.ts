import { SQL_PROBLEMS } from '@odyssey/engine-sql';
import { describe, expect, it } from 'vitest';
// The browser spec, read as text: the claim "verified in a browser" must point at a real test.
import bankSpec from '../../../../../../e2e/sql-bank.spec.ts?raw';
import sweepSpec from '../../../../../../e2e/sql-workspaces.spec.ts?raw';
import { SQL_CATALOGUE } from '../../../content/sql-bank/catalogue.generated.js';
import { leetCodeFact } from '../../../content/sql-bank/leetcode-facts.js';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';
import { tufFact } from '../../../content/sql-bank/tuf-facts.js';
import { doocsVerified } from '../../../content/sql-bank/doocs-facts.js';
import { BROWSER_SWEPT, BROWSER_VERIFIED, PROBLEM_FOR_ENTRY, statusOf } from './status.js';

const byId = new Map(SQL_CATALOGUE.map((e) => [e.id, e]));

describe('SQL problem status (brief §13)', () => {
  const blocks = [...bankSpec.matchAll(/test\.describe\('problem: ([a-z0-9-]+)'/g)].map((m) => m[1] ?? '');

  it('the spec drives exactly the problems the interface calls browser-verified', () => {
    expect(new Set(blocks)).toEqual(new Set(BROWSER_VERIFIED));
  });

  it('the workspace sweep still loops over the whole registry, so every problem it is credited with is driven', () => {
    expect(sweepSpec).toContain("import { SQL_PROBLEMS } from '../packages/engine-sql/src/problems/registry.js';");
    expect(sweepSpec).toContain('for (const p of SQL_PROBLEMS) {');
    // The control was renamed to Submit (it ran every dataset under the old name too); the guard
    // follows the spec, and still insists the sweep presses the every-dataset control and reads
    // its per-dataset verdicts rather than trusting one run.
    expect(sweepSpec).toContain("getByRole('button', { name: 'Submit', exact: true })");
    expect(sweepSpec).toContain("getByRole('list', { name: 'Every test' })");
    expect(new Set(BROWSER_SWEPT)).toEqual(new Set(SQL_PROBLEMS.map((p) => p.id)));
  });

  it('the hand-worked and the swept basis say different things', () => {
    const basisOf = (problemId: string) => {
      const entry = [...PROBLEM_FOR_ENTRY].find(([, p]) => p.id === problemId);
      const e = entry === undefined ? undefined : byId.get(entry[0]);
      return e === undefined ? '' : (statusOf(e).find((x) => x.id === 'visualization-verified')?.basis ?? '');
    };
    expect(basisOf('low-bonus')).toContain('worked out by hand');
    // An extra opens no checklist row, so it has no status lines; pick a problem that does.
    const swept = SQL_PROBLEMS.find((p) => !BROWSER_VERIFIED.has(p.id) && p.extra === undefined && p.traceRefused === undefined);
    expect(swept).toBeDefined();
    expect(basisOf(swept?.id ?? '')).toContain('not hand-worked');
  });

  it('every browser-verified id is a real problem', () => {
    for (const id of BROWSER_VERIFIED) expect(SQL_PROBLEMS.some((p) => p.id === id), id).toBe(true);
  });

  it('every problem points at catalogue records that exist, and no record has two problems', () => {
    const seen = new Set<string>();
    for (const p of SQL_PROBLEMS) {
      // A workspace with no checklist row must say so: it is an extra (owner decision 2026-12-08),
      // labelled, and linked from an existing row. An unlabelled one with no row fails here.
      if (p.extra === undefined) expect(p.catalogueIds.length, p.id).toBeGreaterThan(0);
      else {
        expect(p.catalogueIds, p.id).toHaveLength(0);
        expect(byId.has(p.extra.row), `${p.id} → ${p.extra.row}`).toBe(true);
        expect(p.extra.note.length, p.id).toBeGreaterThan(60);
        if (p.extra.kind === 'extra-practice') expect(p.extra.note, p.id).toMatch(/^Odyssey extra practice/);
        if (p.extra.kind === 'source-version') expect(p.extra.link?.url, p.id).toMatch(/^https:\/\//);
      }
      for (const id of p.catalogueIds) {
        expect(byId.has(id), `${p.id} → ${id}`).toBe(true);
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
    }
  });

  it('every built problem is a checklist row (owner decision 2026-12-07: every row is in scope)', () => {
    for (const [id] of PROBLEM_FOR_ENTRY) expect(['first-release', 'future', 'unclassified'], id).toContain(byId.get(id)?.scope);
  });

  it('a problem outside the first release is built only from a source page whose rules were read (LeetCode directly or via doocs, or TakeUForward)', () => {
    // Every LeetCode source the row cites must have been read. A TakeUForward source on the same
    // row is allowed — the problem was built from the LeetCode page — but it keeps "Source
    // verified" false until that page is opened too (checked by the source-verified test below).
    // A row that cites only TakeUForward is built only when every one of its TakeUForward pages
    // was opened and its rules recorded (tuf-facts.ts).
    for (const [id] of PROBLEM_FOR_ENTRY) {
      const e = byId.get(id);
      if (e === undefined || e.scope === 'first-release') continue;
      const lc = e.sources.filter((s) => s.platform === 'LeetCode');
      if (lc.length === 0) {
        const tuf = e.sources.filter((s) => s.platform === 'TakeUForward');
        expect(tuf.length, id).toBeGreaterThan(0);
        for (const s of tuf) expect(tufFact(s.number)?.status, id).toBe('source-verified');
        continue;
      }
      for (const s of lc) {
        const f = leetCodeFact(s.number);
        expect(f?.status === 'source-verified' || (f?.status === 'locked' && doocsVerified(s.number)), id).toBe(true);
      }
    }
  });

  it('every problem is filed under one of the 14 curriculum areas', () => {
    for (const p of SQL_PROBLEMS) {
      expect(p.area, p.id).toBeGreaterThanOrEqual(1);
      expect(p.area, p.id).toBeLessThanOrEqual(14);
    }
  });

  it('source-verified holds exactly when every source page was opened and its rules recorded; nothing is released', () => {
    for (const e of SQL_CATALOGUE) {
      const s = statusOf(e);
      const every =
        e.sources.length > 0 &&
        e.sources.every((r) =>
          r.platform === 'LeetCode'
            ? leetCodeFact(r.number)?.status === 'source-verified' || (leetCodeFact(r.number)?.status === 'locked' && doocsVerified(r.number))
            : tufFact(r.number)?.status === 'source-verified',
        );
      expect(s.find((x) => x.id === 'source-verified')?.holds, e.id).toBe(every);
      expect(s.find((x) => x.id === 'released')?.holds).toBe(false);
      expect(s.find((x) => x.id === 'review-pending')?.holds).toBe(true);
    }
  });

  it('a catalogued-only problem claims nothing past "Catalogued" (and the pending review)', () => {
    // Since 2026-12-08 every database row of the checklist has a workspace, so the rule is checked
    // on a row that has no workspace and an unopened source, and on every catalogued-only row.
    const plain: SqlCatalogueEntry = { id: 'tuf9999', row: 9999, title: 'A row with no workspace', section: 'Filtering & Sorting', sources: [{ platform: 'TakeUForward', number: 9999, difficulty: 'Basic' }], acceptance: null, scope: 'future', flags: [] };
    expect(statusOf(plain).filter((s) => s.holds).map((s) => s.id)).toEqual(['catalogued', 'review-pending']);
    // lc2097 (not a database problem; built in the DSA bank) is the one catalogued-only row: its
    // LeetCode page was read, so it may also claim "Source verified", and nothing else.
    for (const e of SQL_CATALOGUE.filter((x) => !PROBLEM_FOR_ENTRY.has(x.id))) {
      for (const id of statusOf(e).filter((s) => s.holds).map((s) => s.id)) expect(['catalogued', 'source-verified', 'review-pending'], e.id).toContain(id);
    }
  });

  it('a built problem claims browser verification only through one of the two browser specs', () => {
    for (const [id, p] of PROBLEM_FOR_ENTRY) {
      const e = byId.get(id);
      expect(e, id).toBeDefined();
      if (e === undefined) continue;
      const s = statusOf(e);
      expect(s.find((x) => x.id === 'query')?.holds, id).toBe(true);
      expect(s.find((x) => x.id === 'visualization-verified')?.holds, id).toBe(p.traceRefused === undefined && (BROWSER_VERIFIED.has(p.id) || BROWSER_SWEPT.has(p.id)));
    }
  });

  it('the states come in the order the brief lists them', () => {
    const first = SQL_CATALOGUE[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(statusOf(first).map((s) => s.id)).toEqual([
      'catalogued',
      'source-verified',
      'schema',
      'sample-data',
      'explanation',
      'query',
      'tests',
      'visualization',
      'visualization-verified',
      'alternatives',
      'review-pending',
      'released',
    ]);
  });
});
