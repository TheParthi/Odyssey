import { describe, expect, it } from 'vitest';
import { formatRoute, parseRoute } from './route.js';

describe('route parsing', () => {
  it('reads the index from an empty, bare or slashed hash', () => {
    for (const h of ['', '#', '#/', '#//']) {
      expect(parseRoute(h)).toEqual({ view: 'index' });
    }
  });

  it('reads a studio with no lesson', () => {
    expect(parseRoute('#/sql')).toEqual({ view: 'studio', studioId: 'sql', lessonId: null });
  });

  it('reads a studio and a lesson', () => {
    expect(parseRoute('#/sql/sql-02-where')).toEqual({
      view: 'studio',
      studioId: 'sql',
      lessonId: 'sql-02-where',
    });
  });

  it('round-trips every shape', () => {
    const routes = [
      { view: 'index' } as const,
      { view: 'studio', studioId: 'sql', lessonId: null } as const,
      { view: 'studio', studioId: 'sql', lessonId: 'sql-05-plan' } as const,
    ];
    for (const r of routes) expect(parseRoute(formatRoute(r))).toEqual(r);
  });

  it('ignores trailing junk rather than throwing', () => {
    expect(parseRoute('#/sql/sql-01-select/extra/bits')).toEqual({
      view: 'studio',
      studioId: 'sql',
      lessonId: 'sql-01-select',
    });
  });
});
