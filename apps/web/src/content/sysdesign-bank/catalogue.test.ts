import { describe, expect, it } from 'vitest';
import { sdBank } from '@odyssey/engine-sysdesign';
// `?raw` (Vite and Vitest) rather than node:fs, so the test typechecks with the browser's types.
import checklistRaw from './source/system-design-checklist.transcribed.txt?raw';
import { parseSysChecklist, STATES, statusOf } from './catalogue.js';
import { REFERENCES } from './references.js';

/**
 * Source integrity for the System Design checklist (brief §2 and §13): the figures expected
 * here are the ones the checklist prints about itself, so a parser that dropped, doubled or
 * altered a row fails instead of quietly changing the bank.
 */
const cat = parseSysChecklist(checklistRaw);
const rows = cat.implementation;

describe('System Design checklist — every row, as printed', () => {
  it('reads the totals the checklist prints about itself', () => {
    expect(cat.declared).toEqual({ implementation: 150, interview: 18, easy: 18, medium: 105, hard: 27, premium: 61 });
  });

  it('parses every line, and finds 150 implementation problems numbered 1..150 without gaps or repeats', () => {
    expect(cat.unparsed).toEqual([]);
    expect(rows).toHaveLength(150);
    expect(rows.map((r) => r.number).sort((a, b) => a - b)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
    expect(new Set(rows.map((r) => r.id)).size).toBe(150);
  });

  it('keeps the source order, which is not numeric (Caching holds 13–16, 26–34, 44–45)', () => {
    const caching = rows.filter((r) => r.section === 'Caching').map((r) => r.number);
    expect(caching).toEqual([13, 14, 15, 16, 26, 27, 28, 29, 30, 31, 32, 33, 34, 44, 45]);
  });

  it('holds in every section the number its heading declares', () => {
    for (const s of cat.sections) expect(s.rows, s.heading).toBe(s.declared);
    expect(cat.sections).toHaveLength(18);
  });

  it('matches the printed difficulty and Premium counts', () => {
    const by = (d: string) => rows.filter((r) => r.difficulty === d).length;
    expect([by('Easy'), by('Medium'), by('Hard')]).toEqual([18, 105, 27]);
    expect(rows.filter((r) => r.access === 'premium')).toHaveLength(61);
  });

  it('keeps the 18 interview prompts separate, numbered I1..I18', () => {
    expect(cat.interview.map((p) => p.label)).toEqual(Array.from({ length: 18 }, (_, i) => `I${String(i + 1)}`));
    expect(cat.interview[0]?.title).toBe('Design URL Shortener');
    expect(cat.interview[17]?.title).toBe('Design Netflix');
  });

  it('gives every row at least one topic, none empty', () => {
    for (const r of rows) {
      expect(r.topics.length, r.id).toBeGreaterThan(0);
      for (const t of r.topics) expect(t.length, r.id).toBeGreaterThan(0);
    }
  });
});

describe('the built bank agrees with the catalogue', () => {
  const byId = new Map(rows.map((r) => [r.id, r]));

  it('every built problem is a catalogue row with the same title, section, topics, difficulty and access', () => {
    for (const p of sdBank.BANK) {
      const row = byId.get(p.id);
      expect(row, p.id).toBeDefined();
      expect({ number: p.source.number, title: p.source.title, section: p.source.section, topics: p.source.topics, difficulty: p.source.difficulty, access: p.source.access })
        .toEqual({ number: row?.number, title: row?.title, section: row?.section, topics: row?.topics, difficulty: row?.difficulty, access: row?.access });
    }
  });

  it('reports status honestly: nothing source-verified, reviewed or released', () => {
    const built = new Set(sdBank.BANK.map((p) => p.id));
    for (const r of rows) {
      const s = statusOf(r, built.has(r.id));
      expect(s.reached).not.toContain('source-verified');
      expect(s.reached).not.toContain('released');
      expect(s.reached).not.toContain('educational-review-pending');
      for (const st of s.reached) expect(STATES).toContain(st);
      if (!built.has(r.id)) expect(s.reached).toEqual(['catalogued']);
    }
  });
});

describe('free references are facts about real catalogue items', () => {
  it('point only at catalogue ids, over https, with a check date', () => {
    const known = new Set([...rows.map((r) => r.id), ...cat.interview.map((p) => p.id)]);
    for (const ref of REFERENCES) {
      expect(ref.url).toMatch(/^https:\/\//);
      expect(ref.checked).toMatch(/^2026-\d\d-\d\d/);
      for (const id of ref.items) expect(known.has(id), `${ref.title}: ${id}`).toBe(true);
    }
  });
});
