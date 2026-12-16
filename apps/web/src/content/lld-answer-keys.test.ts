import { lessonOrder } from '@odyssey/contracts';
import { findCycles, review, toCode } from '@odyssey/engine-lld';
import { describe, expect, it } from 'vitest';
import { LESSON_MODEL, LLD_CURRICULUM, type LldExercise } from './lld-curriculum.js';

/** Every count the LLD curriculum prints, recomputed from the lesson's own model. */

const ALL = lessonOrder(LLD_CURRICULUM);
const LESSON = new Map(ALL.map(({ lesson }) => [lesson.id, lesson]));

function lesson(id: string) {
  const l = LESSON.get(id);
  if (l === undefined) throw new Error(`no lesson ${id}`);
  return l;
}

const prose = (id: string) =>
  lesson(id)
    .blocks.map((b) => b.body)
    .join('\n');

function exercise(lessonId: string, exerciseId: string): LldExercise {
  const e = lesson(lessonId).exercises.find((x) => x.id === exerciseId);
  if (e === undefined) throw new Error(`no exercise ${exerciseId}`);
  return e;
}

const predicted = (lessonId: string, exerciseId: string): number => {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'predict') throw new Error(`${exerciseId} is not a predict exercise`);
  return e.expected.value;
};

const model = (id: string) => {
  const m = LESSON_MODEL[id];
  if (m === undefined) throw new Error(`no model for ${id}`);
  return m;
};

describe('the curriculum is well formed', () => {
  it('has four lessons in two units, in order', () => {
    expect(ALL.map(({ lesson: l }) => l.id)).toEqual([
      'lld-01-responsibility',
      'lld-02-abstractions',
      'lld-03-substitution',
      'lld-04-coupling',
    ]);
  });

  it('declares every lesson unreviewed', () => {
    for (const { lesson: l } of ALL) expect(l.provenance.reviewedBy, l.id).toBeNull();
  });

  it('gives every lesson a model the checker can review', () => {
    for (const { lesson: l } of ALL) {
      expect(LESSON_MODEL[l.id], l.id).toBeDefined();
    }
  });

  it('never claims to score or grade a design', () => {
    const everything = ALL.map(({ lesson: l }) => prose(l.id)).join('\n').toLowerCase();
    for (const phrase of ['your score', 'rates this design', 'design quality score']) {
      expect(everything.includes(phrase), phrase).toBe(false);
    }
    expect(prose('lld-01-responsibility')).toContain('will not tell you a design is wrong');
  });
});

describe('lld-01: concerns are counted', () => {
  it('finds four concerns across five methods, as the exercise predicts', () => {
    const metrics = review(model('lld-01-responsibility')).metrics[0];
    expect(metrics?.methods).toBe(5);
    expect(metrics?.concerns).toBe(4);
    expect(predicted('lld-01-responsibility', 'lld-01-x1')).toBe(4);
    expect(prose('lld-01-responsibility')).toContain('**four different concerns**');
  });

  it('reports the single-responsibility finding and names the concerns', () => {
    const [f] = review(model('lld-01-responsibility')).findings;
    expect(f?.principle).toBe('single-responsibility');
    expect(f?.observed).toContain('pricing, persistence, notification, reporting');
  });
});

describe('lld-02: concrete dependencies', () => {
  it('counts one concrete dependency, as the exercise predicts', () => {
    const svc = review(model('lld-02-abstractions')).metrics.find((m) => m.typeId === 'svc');
    expect(svc?.dependsOn).toBe(1);
    expect(svc?.dependsOnConcrete).toBe(1);
    expect(predicted('lld-02-abstractions', 'lld-02-x1')).toBe(1);
  });

  it('loses the finding when the dependency becomes an interface, as the example claims', () => {
    const m = model('lld-02-abstractions');
    const asInterface = {
      types: m.types.map((t) => (t.id === 'pg' ? { ...t, kind: 'interface' as const } : t)),
    };
    expect(review(m).findings.some((f) => f.principle === 'dependency-inversion')).toBe(true);
    expect(review(asInterface).findings.some((f) => f.principle === 'dependency-inversion')).toBe(
      false,
    );
  });
});

describe('lld-03: a subtype that cannot keep the promise', () => {
  it('produces exactly one finding, as the exercise predicts', () => {
    const r = review(model('lld-03-substitution'));
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]?.principle).toBe('liskov');
    expect(predicted('lld-03-substitution', 'lld-03-x2')).toBe(1);
  });

  it('names the unsupported method rather than guessing from the class name', () => {
    expect(review(model('lld-03-substitution')).findings[0]?.observed).toContain(
      'declares fly unsupported',
    );
  });
});

describe('lld-04: the cycle', () => {
  it('finds exactly one cycle, as the exercise predicts', () => {
    expect(findCycles(model('lld-04-coupling'))).toHaveLength(1);
    expect(predicted('lld-04-coupling', 'lld-04-x1')).toBe(1);
  });

  it('shows it as the path the prose quotes', () => {
    const f = review(model('lld-04-coupling')).findings.find((x) => x.principle === 'structure');
    expect(f?.observed).toContain('Order → Customer → Order');
    expect(prose('lld-04-coupling')).toContain('`Order → Customer → Order`');
  });

  it('disappears when either field is removed, as the example claims', () => {
    const m = model('lld-04-coupling');
    const broken = {
      types: m.types.map((t) => (t.id === 'customer' ? { ...t, fields: [] } : t)),
    };
    expect(findCycles(broken)).toEqual([]);
  });
});

describe('the code view is generated from the diagram, so they cannot drift', () => {
  it('renders every lesson model without throwing, and names its types', () => {
    for (const { lesson: l } of ALL) {
      const m = LESSON_MODEL[l.id];
      if (m === undefined) continue;
      const code = toCode(m);
      for (const t of m.types) expect(code, `${l.id}/${t.name}`).toContain(t.name);
    }
  });

  it('marks the unsupported method in the substitution lesson', () => {
    expect(toCode(model('lld-03-substitution'))).toContain('// unsupported by this type');
  });
});
