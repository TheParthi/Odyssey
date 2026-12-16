import type { Curriculum, Exercise, Lesson, Tagged, WriteOperationsExercise } from '@odyssey/contracts';
import { lessonOrder } from '@odyssey/contracts';
import { answerIsEmpty, check, isAutoCheckable, type AnyExercise } from '@odyssey/curriculum';
import { describe, expect, it } from 'vitest';
import { DSA_CURRICULUM } from '../content/dsa-curriculum.js';
import { ENG_CURRICULUM } from '../content/eng-curriculum.js';
import { LLD_CURRICULUM } from '../content/lld-curriculum.js';
import { PROG_CURRICULUM } from '../content/prog-curriculum.js';
import { SYS_CURRICULUM } from '../content/sysdesign-curriculum.js';
import { SQL_CURRICULUM } from '../content/sql-curriculum.js';

/**
 * The cross-studio conformance suite.
 *
 * `ADR-0006` lets a studio own its pedagogy, its layout and its engine. It does **not** let a
 * studio own the rules that make Odyssey's claims trustworthy, and with two studios in the
 * product those rules now have two implementations to drift between. This file is the thing
 * that notices.
 *
 * It is deliberately a *lightweight* suite over the shared contracts rather than a second full
 * studio test run: the question it answers is "do both curricula and both marking paths obey
 * the platform's rules", not "does each studio work", which each studio's own tests cover.
 *
 * Every rule below is one a reviewer could otherwise only check by reading two codebases.
 */

type AnyCurriculum = Curriculum<AnyExercise>;

/**
 * Every studio with a curriculum, and the prefix its ids use.
 *
 * The prefix is declared rather than derived from the studio id, because they legitimately
 * differ: the registry routes on `programming` while its lessons read `prog-01-values`, and
 * forcing one to match the other would make every id longer for no benefit. What matters is
 * that the prefixes are distinct, which is asserted below.
 */
const STUDIOS: ReadonlyArray<readonly [string, AnyCurriculum, string]> = [
  ['sql', SQL_CURRICULUM as AnyCurriculum, 'sql-'],
  ['dsa', DSA_CURRICULUM as AnyCurriculum, 'dsa-'],
  ['programming', PROG_CURRICULUM as AnyCurriculum, 'prog-'],
  ['engineering', ENG_CURRICULUM as AnyCurriculum, 'eng-'],
  ['system-design', SYS_CURRICULUM as AnyCurriculum, 'sys-'],
  ['lld', LLD_CURRICULUM as AnyCurriculum, 'lld-'],
];

const allLessons = (c: AnyCurriculum): ReadonlyArray<Lesson<AnyExercise>> =>
  lessonOrder(c).map(({ lesson }) => lesson);

const allExercises = (c: AnyCurriculum): ReadonlyArray<AnyExercise> =>
  allLessons(c).flatMap((l) => l.exercises);

describe.each(STUDIOS)('%s conforms to the platform rules', (studioId, curriculum, prefix) => {
  it('declares the studio id its registry entry uses', () => {
    expect(curriculum.studioId).toBe(studioId);
  });

  it('has at least one unit, and no empty unit or lesson', () => {
    expect(curriculum.units.length).toBeGreaterThan(0);
    for (const unit of curriculum.units) {
      expect(unit.lessons.length, unit.id).toBeGreaterThan(0);
      for (const lesson of unit.lessons) {
        expect(lesson.blocks.length, lesson.id).toBeGreaterThan(0);
        expect(lesson.exercises.length, lesson.id).toBeGreaterThan(0);
      }
    }
  });

  /**
   * `G-E` is a release gate and it is enforced by data, not by prose. A lesson may not claim a
   * reviewer it does not have, and the only way to be sure of that across studios is to assert
   * it across studios.
   */
  it('marks every lesson curated and unreviewed until a human reviews it', () => {
    for (const lesson of allLessons(curriculum)) {
      expect(lesson.provenance.provenance, lesson.id).toBe('curated');
      expect(lesson.provenance.reviewedBy, lesson.id).toBeNull();
      expect(lesson.provenance.source.length, lesson.id).toBeGreaterThan(0);
    }
  });

  it('uses globally unique lesson and exercise ids', () => {
    const ids = allLessons(curriculum).flatMap((l) => [l.id, ...l.exercises.map((e) => e.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('prefixes every id consistently, so two curricula cannot collide', () => {
    for (const lesson of allLessons(curriculum)) {
      expect(lesson.id.startsWith(prefix), lesson.id).toBe(true);
      for (const e of lesson.exercises) {
        expect(e.id.startsWith(prefix), e.id).toBe(true);
      }
    }
  });

  it('gives every exercise a prompt, a hint and an explanation', () => {
    for (const e of allExercises(curriculum)) {
      expect(e.prompt.trim().length, e.id).toBeGreaterThan(10);
      expect(e.hints.length, e.id).toBeGreaterThan(0);
      expect(
        e.hints.every((h) => h.trim().length > 0),
        e.id,
      ).toBe(true);
      expect(e.explanation.trim().length, e.id).toBeGreaterThan(20);
    }
  });

  /**
   * `AC-MVP-06`. The rule is not "the studio runs something"; it is that the product must not
   * *claim to have marked* an answer it can only guess at. Both write-kinds therefore have to
   * come back `needs-engine` from the shared checker, whichever studio authored them.
   */
  it('refuses to mark an execution-only exercise without executing it', () => {
    for (const e of allExercises(curriculum)) {
      if (e.kind !== 'write-query' && e.kind !== 'write-operations') continue;
      const answer =
        e.kind === 'write-query'
          ? ({ kind: 'write-query', sql: 'select 1' } as const)
          : ({ kind: 'write-operations', source: 'append 1' } as const);
      expect(check(e, answer).status, e.id).toBe('needs-engine');
      expect(isAutoCheckable(e), e.id).toBe(false);
    }
  });

  it('never claims an empty answer is wrong', () => {
    for (const e of allExercises(curriculum)) {
      const empty = emptyAnswerFor(e);
      if (empty === null) continue;
      expect(answerIsEmpty(empty), e.id).toBe(true);
      expect(check(e, empty).status, e.id).toBe('empty');
    }
  });

  /** A prediction with no provenance is a number the product cannot defend. */
  it('tags every predicted figure, and never as real', () => {
    for (const e of allExercises(curriculum)) {
      if (e.kind !== 'predict') continue;
      const tagged: Tagged<number> = e.expected;
      expect(['curated', 'derived', 'modelled'], e.id).toContain(tagged.provenance);
      expect(tagged.provenance, e.id).not.toBe('real');
      if (tagged.provenance === 'curated') {
        expect(tagged.source.length, e.id).toBeGreaterThan(0);
      }
    }
  });

  it('gives every wrong choice its own reason, not a single generic one', () => {
    for (const e of allExercises(curriculum)) {
      if (e.kind !== 'choice') continue;
      const wrong = e.options.filter((o) => o.id !== e.correctId);
      expect(wrong.length, e.id).toBeGreaterThan(0);
      for (const o of wrong) {
        const why = e.wrongFeedback[o.id];
        expect(why, `${e.id} option ${o.id}`).toBeDefined();
        expect((why ?? '').trim().length, `${e.id} option ${o.id}`).toBeGreaterThan(20);
      }
      expect(e.options.some((o) => o.id === e.correctId), e.id).toBe(true);
      // Distinct reasons: one message pasted across every wrong option teaches nothing.
      const reasons = wrong.map((o) => e.wrongFeedback[o.id]);
      expect(new Set(reasons).size, e.id).toBe(reasons.length);
    }
  });

  it('gives every explain exercise a model answer and key points to self-mark against', () => {
    for (const e of allExercises(curriculum)) {
      if (e.kind !== 'explain') continue;
      expect(e.modelAnswer.trim().length, e.id).toBeGreaterThan(50);
      expect(e.keyPoints.length, e.id).toBeGreaterThan(1);
    }
  });

  it('names a trap in at least one lesson per unit, via a caution block', () => {
    for (const unit of curriculum.units) {
      const cautions = unit.lessons.flatMap((l) => l.blocks.filter((b) => b.kind === 'caution'));
      expect(cautions.length, unit.id).toBeGreaterThan(0);
    }
  });
});

describe('the studios are genuinely different products, not one reskinned', () => {
  const pairs = STUDIOS.flatMap((a, i) => STUDIOS.slice(i + 1).map((b) => [a, b] as const));

  it('use distinct id prefixes', () => {
    const prefixes = STUDIOS.map(([, , p]) => p);
    expect(new Set(prefixes).size).toBe(prefixes.length);
  });

  it.each(pairs)('%s and %s share no lesson id', (a, b) => {
    const ids = new Set(allLessons(a[1]).map((l) => l.id));
    expect(allLessons(b[1]).some((l) => ids.has(l.id))).toBe(false);
  });

  /** A reskin would reuse prose. Nothing in any two curricula may be the same paragraph. */
  it.each(pairs)('%s and %s share no lesson prose', (a, b) => {
    const body = (c: AnyCurriculum) =>
      new Set(allLessons(c).flatMap((l) => l.blocks.map((x) => x.body.trim())));
    const first = body(a[1]);
    for (const text of body(b[1])) {
      expect(first.has(text), text.slice(0, 40)).toBe(false);
    }
  });

  it('give each studio the exercise kinds its domain needs, and not the others', () => {
    const kinds = (c: AnyCurriculum) => new Set(allExercises(c).map((e) => e.kind));
    const sql = kinds(SQL_CURRICULUM as AnyCurriculum);
    const dsa = kinds(DSA_CURRICULUM as AnyCurriculum);
    const prog = kinds(PROG_CURRICULUM as AnyCurriculum);
    expect(sql.has('write-query')).toBe(true);
    expect(dsa.has('write-operations')).toBe(true);
    expect(prog.has('write-program')).toBe(true);
    // And no studio carries another's execution kind.
    expect(sql.has('write-operations') || sql.has('write-program')).toBe(false);
    expect(dsa.has('write-query') || dsa.has('write-program')).toBe(false);
    expect(prog.has('write-query') || prog.has('write-operations')).toBe(false);
  });
});

function emptyAnswerFor(e: AnyExercise) {
  switch (e.kind) {
    case 'choice':
      return { kind: 'choice', optionId: '' } as const;
    case 'predict':
      return { kind: 'predict', value: null } as const;
    case 'write-query':
      return { kind: 'write-query', sql: '   ' } as const;
    case 'write-operations':
      return { kind: 'write-operations', source: '   ' } as const;
    case 'explain':
      return { kind: 'explain', text: '  ' } as const;
    default:
      return null;
  }
}

/** Compile-time guard: both exercise unions are assignable to the shared one. */
const _sqlIsAny: AnyExercise = { kind: 'explain' } as unknown as Exercise;
const _dsaIsAny: AnyExercise = { kind: 'write-operations' } as unknown as WriteOperationsExercise;
void _sqlIsAny;
void _dsaIsAny;
