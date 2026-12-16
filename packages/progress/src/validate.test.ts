// @vitest-environment jsdom
// These tests are about localStorage, which only the jsdom environment has.
import { beforeEach, describe, expect, it } from 'vitest';
import { ProgressStore } from './store.js';
import { EMPTY_PROGRESS, PROGRESS_VERSION, type Progress } from './types.js';
import { decodeProgress, migrate } from './validate.js';

/**
 * The shapes of damage a stored record can actually arrive in.
 *
 * Each case below was reachable before `decodeProgress` existed, and each would have been
 * returned as `restored` — handing the dashboard a value its types said was safe. Three of
 * them crash on first touch.
 */

const sound: Progress = {
  version: PROGRESS_VERSION,
  lessons: {
    'sql-01': {
      lessonId: 'sql-01',
      firstOpenedAt: '2026-12-06T00:00:00.000Z',
      lastOpenedAt: '2026-12-06T00:01:00.000Z',
      firstExecutedAt: null,
      exercises: {
        e1: {
          exerciseId: 'e1',
          attempts: [{ at: '2026-12-06T00:00:30.000Z', result: 'correct' }],
          prediction: null,
          hintsRevealed: 0,
          settled: true,
        },
      },
    },
  },
};

describe('a sound record', () => {
  it('is accepted unchanged', () => {
    const r = decodeProgress(JSON.parse(JSON.stringify(sound)));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(sound);
  });
});

describe('damage is reported, never repaired', () => {
  const cases: ReadonlyArray<readonly [string, unknown, RegExp]> = [
    ['not an object at all', 'progress', /not an object/],
    ['an array', [], /not an object/],
    ['no version', { lessons: {} }, /no version number/],
    ['a version this build does not read', { version: 99, lessons: {} }, /version 99/],
    ['lessons is a string', { version: 1, lessons: 'none' }, /no lessons object/],
    [
      'a lesson that is not an object',
      { version: 1, lessons: { a: 7 } },
      /lessons\["a"\] is not an object/,
    ],
    [
      'attempts is not a list',
      {
        version: 1,
        lessons: {
          a: {
            lessonId: 'a',
            firstOpenedAt: 't',
            lastOpenedAt: 't',
            firstExecutedAt: null,
            exercises: { e: { exerciseId: 'e', attempts: 'lots', prediction: null, hintsRevealed: 0, settled: false } },
          },
        },
      },
      /attempts is not a list/,
    ],
    [
      'an attempt result that is not one of the four',
      {
        version: 1,
        lessons: {
          a: {
            lessonId: 'a',
            firstOpenedAt: 't',
            lastOpenedAt: 't',
            firstExecutedAt: null,
            exercises: {
              e: {
                exerciseId: 'e',
                attempts: [{ at: 't', result: 'nearly' }],
                prediction: null,
                hintsRevealed: 0,
                settled: false,
              },
            },
          },
        },
      },
      /not one of the four recorded outcomes/,
    ],
    [
      'a prediction with no afterExecution flag',
      {
        version: 1,
        lessons: {
          a: {
            lessonId: 'a',
            firstOpenedAt: 't',
            lastOpenedAt: 't',
            firstExecutedAt: null,
            exercises: {
              e: {
                exerciseId: 'e',
                attempts: [],
                prediction: { value: 3, at: 't' },
                hintsRevealed: 0,
                settled: false,
              },
            },
          },
        },
      },
      /afterExecution is missing/,
    ],
    [
      'a negative hint count',
      {
        version: 1,
        lessons: {
          a: {
            lessonId: 'a',
            firstOpenedAt: 't',
            lastOpenedAt: 't',
            firstExecutedAt: null,
            exercises: {
              e: { exerciseId: 'e', attempts: [], prediction: null, hintsRevealed: -2, settled: false },
            },
          },
        },
      },
      /hintsRevealed is not a count/,
    ],
  ];

  for (const [name, value, why] of cases) {
    it(`refuses ${name}, and says why`, () => {
      const r = decodeProgress(value);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.why).toMatch(why);
    });
  }
});

describe('the store, against a damaged key', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reports unreadable rather than throwing, and leaves the record in place', () => {
    localStorage.setItem('odyssey:progress', '{"version":1,"lessons":{"a":7}}');
    const load = new ProgressStore().load();
    expect(load.kind).toBe('unreadable');
    expect(load.progress).toEqual(EMPTY_PROGRESS);
    expect(localStorage.getItem('odyssey:progress')).toBe('{"version":1,"lessons":{"a":7}}');
  });

  it('reports unreadable for text that is not JSON at all', () => {
    localStorage.setItem('odyssey:progress', 'not json');
    const load = new ProgressStore().load();
    expect(load.kind).toBe('unreadable');
    if (load.kind === 'unreadable') expect(load.detail).toMatch(/not valid JSON/);
  });

  it('still tells a first visit from work the browser removed', () => {
    expect(new ProgressStore().load().kind).toBe('first-visit');
    localStorage.setItem('odyssey:progress-seen', '2026-12-01T00:00:00.000Z');
    const load = new ProgressStore().load();
    expect(load.kind).toBe('lost');
    if (load.kind === 'lost') expect(load.lastSeenAt).toBe('2026-12-01T00:00:00.000Z');
  });

  it('round-trips a sound record, and says the write happened', () => {
    const store = new ProgressStore();
    expect(store.save(sound, '2026-12-06T00:02:00.000Z')).toBe('written');
    const load = store.load();
    expect(load.kind).toBe('restored');
    expect(load.progress).toEqual(sound);
  });

  it('clearing removes the crumb too, so the next visit is not reported as a loss', () => {
    const store = new ProgressStore();
    store.save(sound, '2026-12-06T00:02:00.000Z');
    store.clear();
    expect(store.load().kind).toBe('first-visit');
  });
});

describe('migration', () => {
  it('has no migration for any version yet, and says so instead of guessing', () => {
    expect(migrate(0)).toBeNull();
    expect(migrate(99)).toBeNull();
  });
});
