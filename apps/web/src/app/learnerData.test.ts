// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { collectLearnerData, deleteLearnerData } from './learnerData.js';

/**
 * The two claims the data controls make: that the export is everything, and that the delete is
 * everything. Both were false before this module, and both are checked here against keys
 * written by every part of the product that writes one.
 */
describe('the learner data controls', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('odyssey:progress', '{"version":1,"lessons":{}}');
    localStorage.setItem('odyssey:progress-seen', '2026-12-06T00:00:00.000Z');
    localStorage.setItem('odyssey:project-journal', '{"proj-01-tracker/d1":"A"}');
    localStorage.setItem('odyssey:project-work', '{"proj-03-api/build:m1":"def handle(r):"}');
    localStorage.setItem('odyssey:workspace:sql-01', '{"lessonId":"sql-01","sql":"select 1","savedAt":"t"}');
    localStorage.setItem('odyssey:program:prog-01-values', 'print(1 + 1)');
    localStorage.setItem('odyssey:engine-optin', 'granted');
    localStorage.setItem('unrelated-app', 'keep me');
  });

  it('exports the project work and journal, not progress alone', () => {
    const data = collectLearnerData('{"version":1,"lessons":{}}', () => 'now');
    expect(data.projectWork).toEqual({
      work: { 'proj-03-api/build:m1': 'def handle(r):' },
      journal: { 'proj-01-tracker/d1': 'A' },
    });
  });

  it('exports the SQL saved in each lesson', () => {
    const data = collectLearnerData('{}', () => 'now');
    expect(data.savedSql['sql-01']).toEqual({
      lessonId: 'sql-01',
      sql: 'select 1',
      savedAt: 't',
    });
  });

  it('exports the programs saved in each lesson, under their own name', () => {
    const data = collectLearnerData('{}', () => 'now');
    expect(data.savedPrograms['prog-01-values']).toBe('print(1 + 1)');
  });

  it('carries the remaining keys rather than dropping them', () => {
    const data = collectLearnerData('{}', () => 'now');
    expect(data.otherKeys['odyssey:engine-optin']).toBe('granted');
    expect(data.otherKeys['odyssey:progress-seen']).toBe('2026-12-06T00:00:00.000Z');
  });

  it('exports a damaged value as its raw text instead of losing it', () => {
    localStorage.setItem('odyssey:workspace:sql-02', '{broken');
    const data = collectLearnerData('{}', () => 'now');
    expect(data.otherKeys['odyssey:workspace:sql-02']).toBe('{broken');
  });

  it('deletes every odyssey key, including the ones the first version forgot', () => {
    const report = deleteLearnerData();
    expect(report.failed).toEqual([]);
    expect([...report.removed].sort()).toEqual([
      'odyssey:engine-optin',
      'odyssey:program:prog-01-values',
      'odyssey:progress',
      'odyssey:progress-seen',
      'odyssey:project-journal',
      'odyssey:project-work',
      'odyssey:workspace:sql-01',
    ]);
    expect(Object.keys(localStorage).filter((k) => k.startsWith('odyssey:'))).toEqual([]);
  });

  it('leaves another application’s data on the origin alone', () => {
    deleteLearnerData();
    expect(localStorage.getItem('unrelated-app')).toBe('keep me');
  });
});
