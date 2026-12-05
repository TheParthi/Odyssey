import { describe, expect, it } from 'vitest';
import type { ChoiceExercise, ExplainExercise, PredictExercise, WriteQueryExercise } from '@odyssey/contracts';
import { curated, derived } from '@odyssey/provenance';
import { check, isAutoCheckable } from './check.js';

const choice: ChoiceExercise = {
  kind: 'choice',
  id: 'c1',
  prompt: 'What does the engine do first?',
  hints: ['Look at the plan, not the query text.'],
  explanation: 'The plan is read bottom-up.',
  options: [
    { id: 'a', label: 'Reads every row, then filters' },
    { id: 'b', label: 'Filters while reading' },
  ],
  correctId: 'b',
  wrongFeedback: { a: 'That is the mental model, not the plan. No node produced that many rows.' },
};

const predict: PredictExercise = {
  kind: 'predict',
  id: 'p1',
  prompt: 'How many rows come back?',
  hints: ['Most salaries are under the threshold.'],
  explanation: 'The filter removed about nine in ten rows.',
  unit: 'rows',
  expected: derived(2143, 'the result relation', 'Seq Scan on employees: 2143'),
  tolerance: 0,
};

const write: WriteQueryExercise = {
  kind: 'write-query',
  id: 'w1',
  prompt: 'Write it.',
  hints: ['Start from the starter query.'],
  explanation: 'There is more than one correct query.',
  goal: 'names and salaries above 50000',
  expectedColumns: ['name', 'salary'],
  expectedRowCount: curated(2143, 'staffing-v2 manifest'),
  referenceSql: 'select name, salary from employees where salary > 50000',
};

const explain: ExplainExercise = {
  kind: 'explain',
  id: 'e1',
  prompt: 'Why did Odyssey refuse to draw the WHERE stage?',
  hints: ['Think about what evidence would have been needed.'],
  explanation: 'Refusal is the product keeping its promise.',
  modelAnswer: 'No plan node produced that row count, so the stage never existed.',
  keyPoints: ['no matching plan node', 'the engine chose a different route'],
};

describe('what Odyssey can and cannot mark by itself', () => {
  it('can mark choice and predict', () => {
    expect(isAutoCheckable(choice)).toBe(true);
    expect(isAutoCheckable(predict)).toBe(true);
  });

  it('cannot mark write-query or explain — the negative pair', () => {
    expect(isAutoCheckable(write)).toBe(false);
    expect(isAutoCheckable(explain)).toBe(false);
  });

  it('refuses to grade a query by text, and says why', () => {
    const r = check(write, { kind: 'write-query', sql: 'select 1' });
    expect(r.status).toBe('needs-engine');
    if (r.status !== 'needs-engine') throw new Error('unreachable');
    expect(r.message).toMatch(/answer key/);
    expect(r.message).toMatch(/both go to the real database/);
  });

  it('does not grade free text; it hands back a model answer to compare', () => {
    const r = check(explain, { kind: 'explain', text: 'because there was no node' });
    expect(r.status).toBe('self-check');
    if (r.status !== 'self-check') throw new Error('unreachable');
    expect(r.keyPoints).toHaveLength(2);
  });
});

describe('choice', () => {
  it('accepts the right option and teaches afterwards', () => {
    const r = check(choice, { kind: 'choice', optionId: 'b' });
    expect(r.status).toBe('correct');
    if (r.status !== 'correct') throw new Error('unreachable');
    expect(r.explanation).toBe('The plan is read bottom-up.');
  });

  it('gives the reason THIS wrong answer is wrong, not a generic no', () => {
    const r = check(choice, { kind: 'choice', optionId: 'a' });
    expect(r.status).toBe('incorrect');
    if (r.status !== 'incorrect') throw new Error('unreachable');
    expect(r.message).toMatch(/No node produced that many rows/);
    expect(r.explanation).toBeNull();
  });
});

describe('predict', () => {
  it('accepts the expected value and repeats the evidence for it', () => {
    const r = check(predict, { kind: 'predict', value: 2143 });
    expect(r.status).toBe('correct');
    if (r.status !== 'correct') throw new Error('unreachable');
    expect(r.message).toMatch(/Seq Scan on employees: 2143/);
  });

  it('tells the learner which way they are wrong, and by how much', () => {
    const low = check(predict, { kind: 'predict', value: 100 });
    if (low.status !== 'incorrect') throw new Error('unreachable');
    expect(low.message).toMatch(/low/);
    expect(low.message).toMatch(/2,043/);

    const high = check(predict, { kind: 'predict', value: 9000 });
    if (high.status !== 'incorrect') throw new Error('unreachable');
    expect(high.message).toMatch(/high/);
  });

  it('honours tolerance', () => {
    const loose = { ...predict, tolerance: 100 };
    expect(check(loose, { kind: 'predict', value: 2100 }).status).toBe('correct');
    expect(check(loose, { kind: 'predict', value: 2000 }).status).toBe('incorrect');
  });
});

describe('guards', () => {
  it('reports an empty answer as empty, not as wrong', () => {
    expect(check(predict, { kind: 'predict', value: null }).status).toBe('empty');
    expect(check(choice, { kind: 'choice', optionId: '' }).status).toBe('empty');
    expect(check(explain, { kind: 'explain', text: '   ' }).status).toBe('empty');
  });

  it('refuses a mismatched answer shape', () => {
    expect(() => check(choice, { kind: 'predict', value: 1 })).toThrow(/cannot settle/);
  });
});
