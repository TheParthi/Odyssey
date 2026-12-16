// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { bankRouteFor, entryRoute, forgetPlaces, readLastVisit, readPlace, rememberPlace, rememberVisit, resolveEntry } from './studioEntry.js';

/**
 * Studio entry (the learning mandate §14): a studio opens at its problem bank, and the bank's
 * Continue card points where the learner was, or at the next thing to learn. Nothing is invented.
 */

describe('which route a studio opens at', () => {
  it('opens the bank for every studio that has one, and nothing for the rest', () => {
    expect(['dsa', 'sql', 'lld', 'system-design'].map(bankRouteFor)).toEqual(['bank', 'bank', 'bank', 'bank']);
    expect(bankRouteFor('programming')).toBe('compiler');
    expect(bankRouteFor('engineering')).toBe('git');
    expect(bankRouteFor('projects')).toBeNull();
  });
});

describe('the lesson route a studio address shows', () => {
  afterEach(() => localStorage.clear());

  it('shows the bank for a bare studio address every time, not the lesson the learner was on', () => {
    rememberVisit('sql', 'sql-03-null');
    expect(entryRoute('sql', null)).toBe('bank');
    expect(entryRoute('dsa', null)).toBe('bank');
  });

  it('reopens the last lesson of a studio that has no bank, and starts a new learner at the first', () => {
    expect(entryRoute('projects', null)).toBeNull();
    rememberVisit('projects', 'proj-03');
    expect(entryRoute('projects', null)).toBe('proj-03');
  });

  it('opens Programming on its compiler every time, and its lessons where the learner left them', () => {
    rememberVisit('programming', 'prog-03-loops');
    rememberVisit('programming', 'compiler');
    expect(entryRoute('programming', null)).toBe('compiler');
    expect(entryRoute('programming', 'lessons')).toBe('prog-03-loops');
    expect(readPlace('programming')).toBe('prog-03-loops');
  });

  it('opens Git and Tools on its Git page every time, and its lessons where the learner left them', () => {
    rememberVisit('engineering', 'eng-03-conflicts');
    rememberVisit('engineering', 'git');
    expect(entryRoute('engineering', null)).toBe('git');
    expect(entryRoute('engineering', 'lessons')).toBe('eng-03-conflicts');
  });

  it('takes "Back to the lessons" to the lesson last read, even after a problem', () => {
    expect(entryRoute('dsa', 'lessons')).toBe('lessons');
    rememberVisit('dsa', 'dsa-02-stack');
    rememberVisit('dsa', 'problem-t0002');
    expect(entryRoute('dsa', 'lessons')).toBe('dsa-02-stack');
    expect(readPlace('dsa')).toBe('problem-t0002');
  });

  it('does not store a list as the place to continue from', () => {
    rememberVisit('dsa', 'problem-t0002');
    for (const list of ['bank', 'sheet', 'interview', 'lessons']) rememberVisit('dsa', list);
    expect(readPlace('dsa')).toBe('problem-t0002');
  });

  it('leaves every other address as written', () => {
    expect(entryRoute('dsa', 'problem-t0002')).toBe('problem-t0002');
    expect(entryRoute('sql', 'bank')).toBe('bank');
  });
});

/** What Continue learning points at. */
describe('studio entry', () => {
  afterEach(() => localStorage.clear());

  it('reopens the place the learner left', async () => {
    rememberPlace('dsa', 'problem-t0002');
    await expect(resolveEntry('dsa')).resolves.toEqual({ lessonId: 'problem-t0002', reason: 'continue' });
  });

  it('a first visit to a studio with a catalogue starts at its first problem', async () => {
    const e = await resolveEntry('lld');
    expect(e.reason).toBe('next');
    expect(e.lessonId).toBe('problem-lld-01');
  });

  it('names a System Design prompt with that bank’s own route shape', async () => {
    const e = await resolveEntry('system-design');
    expect(e.lessonId?.startsWith('interview-')).toBe(true);
  });

  it('a studio with no problem catalogue opens at its first lesson', async () => {
    await expect(resolveEntry('programming')).resolves.toEqual({ lessonId: null, reason: 'first-lesson' });
  });

  it('ignores a stored place it cannot read, and does not overwrite it blindly', async () => {
    localStorage.setItem('odyssey:place:v1', '{not json');
    const e = await resolveEntry('lld');
    expect(e.reason).toBe('next');
    forgetPlaces();
    expect(localStorage.getItem('odyssey:place:v1')).toBe('{}');
  });

  it('remembers only a real lesson, and the newest one', () => {
    rememberPlace('sql', null);
    expect(localStorage.getItem('odyssey:place:v1')).toBeNull();
    rememberPlace('sql', 'sql-02-where');
    rememberPlace('sql', 'problem-lc182');
    expect(JSON.parse(localStorage.getItem('odyssey:place:v1') ?? '{}')).toEqual({ sql: 'problem-lc182' });
  });
});

describe('the last place across every studio', () => {
  afterEach(() => localStorage.clear());

  it('is the most recent lesson or problem visited, whichever studio it was in', () => {
    expect(readLastVisit()).toBeNull();
    rememberVisit('dsa', 'problem-t0002');
    rememberVisit('programming', 'prog-03-loops');
    rememberVisit('dsa', 'problem-t0002');
    expect(readLastVisit()).toEqual({ studioId: 'dsa', lessonId: 'problem-t0002' });
  });

  it('is not moved by a list, and is forgotten with the other bookmarks', () => {
    rememberVisit('sql', 'sql-03-null');
    rememberVisit('dsa', 'bank');
    expect(readLastVisit()).toEqual({ studioId: 'sql', lessonId: 'sql-03-null' });
    forgetPlaces();
    expect(readLastVisit()).toBeNull();
  });
});
