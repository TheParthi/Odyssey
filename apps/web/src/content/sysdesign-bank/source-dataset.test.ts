import { describe, expect, it } from 'vitest';
// `?raw` (Vite and Vitest) rather than JSON imports or node:fs, so the test typechecks with the browser's types.
import checklistRaw from './source/system-design-checklist.transcribed.txt?raw';
import sdRaw from './source-dataset/sd-rows.json?raw';
import interviewRaw from './source-dataset/interview-rows.json?raw';
import lldRaw from '../lld-bank/source-dataset/lld-rows.json?raw';
import { parseSysChecklist } from './catalogue.js';

/**
 * The free-source dataset (owner request 2026-12-07): for every System Design row, interview
 * prompt and LLD problem, where a free version of the same problem can be read. These tests check
 * shape and honesty only — that every row is accounted for, every link is https, and a row
 * marked "verified" really names an exact free match. They do not re-fetch any page.
 */
interface Resource { site: string; url: string; kind: string; match: string; free: boolean; license: string | null }
interface Row { id: string; title: string; status: string; resources: Resource[]; number?: number; section?: string }
interface Dataset { checked: string; method: string; blocked: unknown[]; rows: Row[] }

const parse = (raw: string): Dataset => JSON.parse(raw) as Dataset;
const cat = parseSysChecklist(checklistRaw);
// 'pending' = queued for collection (LLD owner rows added 2026-12-07); the collection is complete only when none is left.
const STATUSES = ['verified', 'partial', 'not-found', 'pending'];

function checkShape(name: string, d: Dataset): void {
  describe(`${name} — shape`, () => {
    it('records when and how it was checked', () => {
      expect(d.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.method.length).toBeGreaterThan(10);
      expect(Array.isArray(d.blocked)).toBe(true);
    });
    it('gives every row a known status and well-formed resources', () => {
      expect(new Set(d.rows.map((r) => r.id)).size).toBe(d.rows.length);
      for (const r of d.rows) {
        expect(STATUSES, r.id).toContain(r.status);
        for (const x of r.resources) {
          expect(x.url, r.id).toMatch(/^https:\/\//);
          expect(['exact', 'related'], r.id).toContain(x.match);
          expect(typeof x.free, r.id).toBe('boolean');
          expect(x.site.length, r.id).toBeGreaterThan(0);
        }
      }
    });
    it('marks a row verified only with an exact, free match, and not-found only with none', () => {
      for (const r of d.rows) {
        const exactFree = r.resources.some((x) => x.match === 'exact' && x.free);
        if (r.status === 'verified') expect(exactFree, r.id).toBe(true);
        if (r.status === 'not-found') expect(r.resources.filter((x) => x.match === 'exact'), r.id).toEqual([]);
      }
    });
  });
}

const sd = parse(sdRaw);
const interview = parse(interviewRaw);
const lld = parse(lldRaw);
checkShape('SD rows', sd);
checkShape('Interview prompts', interview);
checkShape('LLD problems', lld);

describe('every catalogue row has a source row', () => {
  it('SD: one row per checklist problem, same number and title', () => {
    expect(sd.rows.map((r) => `${r.id}|${String(r.number)}|${r.title}`).sort()).toEqual(
      cat.implementation.map((r) => `${r.id}|${String(r.number)}|${r.title}`).sort(),
    );
  });
  it('Interview: one row per prompt, same title', () => {
    expect(interview.rows.map((r) => `${r.id}|${r.title}`)).toEqual(cat.interview.map((r) => `${r.id}|${r.title}`));
  });
  it('LLD: the owner’s 34 first, then the public-list extras, numbered without gaps', () => {
    const rows = lld.rows as Array<Row & { origin?: string }>;
    expect(rows.map((r) => r.id)).toEqual(rows.map((_, i) => `lld-${String(i + 1).padStart(2, '0')}`));
    expect(rows).toHaveLength(47);
    expect(rows.slice(0, 34).every((r) => r.origin === 'owner-brief')).toBe(true);
    expect(rows.slice(34).every((r) => r.origin === 'added-from-public-list')).toBe(true);
    expect(rows.slice(0, 3).map((r) => r.title)).toEqual(['Vending Machine', 'Parking Ticket', 'Library Book Management']);
  });
});
