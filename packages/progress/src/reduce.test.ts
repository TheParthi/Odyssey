import { describe, expect, it } from 'vitest';
import { EMPTY_PROGRESS } from './types.js';
import { history, lessonCompletion, lessonStatus, reduce, studioCompletion } from './reduce.js';

const T = (n: number) => `2026-12-05T10:0${String(n)}:00.000Z`;
const ids = ['x1', 'x2'];

describe('progress is a pure reduction over events', () => {
  it('starts with nothing', () => {
    expect(lessonStatus(EMPTY_PROGRESS, 'l1', ids)).toBe('not-started');
  });

  it('opening a lesson records it and moves it to in-progress', () => {
    const p = reduce(EMPTY_PROGRESS, { type: 'lesson-opened', lessonId: 'l1', at: T(1) });
    expect(lessonStatus(p, 'l1', ids)).toBe('in-progress');
    expect(p.lessons['l1']?.firstOpenedAt).toBe(T(1));
  });

  it('keeps the first-opened time and advances the last-opened time', () => {
    let p = reduce(EMPTY_PROGRESS, { type: 'lesson-opened', lessonId: 'l1', at: T(1) });
    p = reduce(p, { type: 'lesson-opened', lessonId: 'l1', at: T(5) });
    expect(p.lessons['l1']?.firstOpenedAt).toBe(T(1));
    expect(p.lessons['l1']?.lastOpenedAt).toBe(T(5));
  });

  it('a wrong attempt is recorded and does NOT settle the exercise', () => {
    const p = reduce(EMPTY_PROGRESS, {
      type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'incorrect', at: T(2),
    });
    expect(p.lessons['l1']?.exercises['x1']?.attempts).toHaveLength(1);
    expect(p.lessons['l1']?.exercises['x1']?.settled).toBe(false);
  });

  it('a correct attempt settles it — the negative pair for the test above', () => {
    const p = reduce(EMPTY_PROGRESS, {
      type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'correct', at: T(2),
    });
    expect(p.lessons['l1']?.exercises['x1']?.settled).toBe(true);
  });

  it('needs-engine never settles an exercise, however many times it is attempted', () => {
    let p = EMPTY_PROGRESS;
    for (let i = 0; i < 3; i++) {
      p = reduce(p, {
        type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'needs-engine', at: T(i),
      });
    }
    expect(p.lessons['l1']?.exercises['x1']?.attempts).toHaveLength(3);
    expect(p.lessons['l1']?.exercises['x1']?.settled).toBe(false);
  });

  it('self-marking settles, but is counted separately from what Odyssey verified', () => {
    let p = reduce(EMPTY_PROGRESS, {
      type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'correct', at: T(1),
    });
    p = reduce(p, { type: 'self-marked', lessonId: 'l1', exerciseId: 'x2', at: T(2) });

    const c = lessonCompletion(p, 'l1', ids);
    expect(c).toEqual({ settled: 2, total: 2, verified: 1 });
    expect(lessonStatus(p, 'l1', ids)).toBe('complete');
  });

  it('revealed hints survive, so returning does not lose them', () => {
    let p = reduce(EMPTY_PROGRESS, { type: 'hint-revealed', lessonId: 'l1', exerciseId: 'x1', at: T(1) });
    p = reduce(p, { type: 'hint-revealed', lessonId: 'l1', exerciseId: 'x1', at: T(2) });
    expect(p.lessons['l1']?.exercises['x1']?.hintsRevealed).toBe(2);
  });

  it('aggregates across lessons', () => {
    let p = reduce(EMPTY_PROGRESS, {
      type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'correct', at: T(1),
    });
    p = reduce(p, { type: 'attempt', lessonId: 'l2', exerciseId: 'y1', result: 'correct', at: T(2) });
    expect(
      studioCompletion(p, [
        { id: 'l1', exerciseIds: ids },
        { id: 'l2', exerciseIds: ['y1'] },
      ]),
    ).toEqual({ settled: 2, total: 3, verified: 2 });
  });

  it('history is newest first and keeps the wrong answers', () => {
    let p = reduce(EMPTY_PROGRESS, {
      type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'incorrect', at: T(1),
    });
    p = reduce(p, { type: 'attempt', lessonId: 'l1', exerciseId: 'x1', result: 'correct', at: T(3) });
    const h = history(p);
    expect(h.map((e) => e.result)).toEqual(['correct', 'incorrect']);
  });

  it('never mutates the progress it was given', () => {
    const before = JSON.stringify(EMPTY_PROGRESS);
    reduce(EMPTY_PROGRESS, { type: 'lesson-opened', lessonId: 'l1', at: T(1) });
    expect(JSON.stringify(EMPTY_PROGRESS)).toBe(before);
  });
});

describe('Q-G3 — locking a prediction', () => {
  it('records the prediction with the time it was locked', () => {
    const p = reduce(EMPTY_PROGRESS, {
      type: 'prediction-locked',
      lessonId: 'l1',
      exerciseId: 'x1',
      value: 1200,
      afterExecution: false,
      at: T(1),
    });
    expect(p.lessons.l1?.exercises.x1?.prediction).toEqual({
      value: 1200,
      at: T(1),
      afterExecution: false,
    });
  });

  it('IS IRREVERSIBLE — a second lock changes nothing', () => {
    let p = reduce(EMPTY_PROGRESS, {
      type: 'prediction-locked',
      lessonId: 'l1',
      exerciseId: 'x1',
      value: 1200,
      afterExecution: false,
      at: T(1),
    });
    p = reduce(p, {
      type: 'prediction-locked',
      lessonId: 'l1',
      exerciseId: 'x1',
      value: 9999,
      afterExecution: false,
      at: T(2),
    });
    expect(p.lessons.l1?.exercises.x1?.prediction?.value).toBe(1200);
    expect(p.lessons.l1?.exercises.x1?.prediction?.at).toBe(T(1));
  });

  it('a lesson remembers when the engine FIRST ran, so a later lock cannot pose as a prediction', () => {
    let p = reduce(EMPTY_PROGRESS, { type: 'lesson-opened', lessonId: 'l1', at: T(1) });
    expect(p.lessons.l1?.firstExecutedAt).toBeNull();
    p = reduce(p, { type: 'query-executed', lessonId: 'l1', at: T(2) });
    p = reduce(p, { type: 'query-executed', lessonId: 'l1', at: T(5) });
    expect(p.lessons.l1?.firstExecutedAt).toBe(T(2));
  });

  it('a prediction locked after execution is kept, and kept marked', () => {
    const p = reduce(EMPTY_PROGRESS, {
      type: 'prediction-locked',
      lessonId: 'l1',
      exerciseId: 'x1',
      value: 1200,
      afterExecution: true,
      at: T(3),
    });
    // Not discarded: the learner's answer is still theirs. Just not evidence of prediction.
    expect(p.lessons.l1?.exercises.x1?.prediction?.afterExecution).toBe(true);
  });

  it('an exercise with no prediction reports null rather than being absent', () => {
    const p = reduce(EMPTY_PROGRESS, {
      type: 'attempt',
      lessonId: 'l1',
      exerciseId: 'x1',
      result: 'incorrect',
      at: T(1),
    });
    expect(p.lessons.l1?.exercises.x1?.prediction).toBeNull();
  });
});
