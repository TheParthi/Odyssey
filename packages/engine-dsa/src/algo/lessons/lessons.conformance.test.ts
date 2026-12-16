import { describe, expect, it } from 'vitest';
import { ALGORITHM_BY_ID } from '../registry.js';
import { LESSONS } from './index.js';

/** Every lesson meets the bar: credited, a real summary, three or more points, an example, pitfalls, valid links. */
describe('lessons', () => {
  it('have unique ids and sheet positions', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    expect(new Set(LESSONS.map((l) => l.sheetPosition)).size).toBe(LESSONS.length);
  });
  for (const l of LESSONS) {
    it(`${l.id} meets the lesson bar`, () => {
      expect(l.title.length).toBeGreaterThan(2);
      expect(l.catalogueIds.length).toBeGreaterThan(0);
      expect(l.source.links.length, 'links to the original').toBeGreaterThan(0);
      expect(l.summary.length, 'summary').toBeGreaterThan(80);
      expect(l.points.length, 'points').toBeGreaterThanOrEqual(3);
      for (const p of l.points) expect(p.length, `point: ${p}`).toBeGreaterThan(30);
      expect(l.example.title.length).toBeGreaterThan(5);
      expect(l.example.body.length, 'example body').toBeGreaterThan(60);
      expect(l.pitfalls.length, 'pitfalls').toBeGreaterThanOrEqual(2);
      for (const p of l.pitfalls) expect(p.length, `pitfall: ${p}`).toBeGreaterThan(20);
      for (const id of l.related) expect(ALGORITHM_BY_ID.has(id), `related ${id} is a bank problem`).toBe(true);
    });
  }
});
