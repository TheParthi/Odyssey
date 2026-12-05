import type { Exercise } from '@odyssey/contracts';
import { label } from '@odyssey/provenance';

/** What the learner submitted. One shape per exercise kind. */
export type Answer =
  | { readonly kind: 'choice'; readonly optionId: string }
  | { readonly kind: 'predict'; readonly value: number | null }
  | { readonly kind: 'write-query'; readonly sql: string }
  | { readonly kind: 'explain'; readonly text: string };

/**
 * `needs-engine` is a first-class outcome, not an error. It is what the product says when the
 * only honest way to grade an answer is to run it. Since ADR-0007 there IS an engine, so this
 * outcome now means "press Run and I will check it properly" rather than "I cannot" — the
 * check itself still lives behind the engine boundary, in `verifyWriteQuery`, because this
 * package must not know what a database is.
 *
 * `self-check` is the other honest outcome: Odyssey does not grade free text, so it shows the
 * model answer and the points that matter and lets the learner judge.
 */
export type CheckOutcome =
  | { readonly status: 'correct'; readonly message: string; readonly explanation: string }
  | {
      readonly status: 'incorrect';
      readonly message: string;
      readonly explanation: string | null;
    }
  | { readonly status: 'needs-engine'; readonly message: string }
  | {
      readonly status: 'self-check';
      readonly message: string;
      readonly modelAnswer: string;
      readonly keyPoints: ReadonlyArray<string>;
    }
  | { readonly status: 'empty'; readonly message: string };

/** True when Odyssey can decide this exercise by itself, with no engine and no human. */
export function isAutoCheckable(e: Exercise): boolean {
  return e.kind === 'choice' || e.kind === 'predict';
}

export function answerIsEmpty(a: Answer): boolean {
  switch (a.kind) {
    case 'choice':
      return a.optionId.length === 0;
    case 'predict':
      return a.value === null || Number.isNaN(a.value);
    case 'write-query':
      return a.sql.trim().length === 0;
    case 'explain':
      return a.text.trim().length === 0;
  }
}

export function check(exercise: Exercise, answer: Answer): CheckOutcome {
  if (exercise.kind !== answer.kind) {
    throw new Error(`check: a ${answer.kind} answer cannot settle a ${exercise.kind} exercise`);
  }
  if (answerIsEmpty(answer)) {
    return { status: 'empty', message: 'Put an answer in first, then check it.' };
  }

  switch (exercise.kind) {
    case 'choice': {
      if (answer.kind !== 'choice') throw new Error('unreachable');
      if (answer.optionId === exercise.correctId) {
        return { status: 'correct', message: 'That is right.', explanation: exercise.explanation };
      }
      const why = exercise.wrongFeedback[answer.optionId];
      return {
        status: 'incorrect',
        message: why ?? 'Not that one.',
        explanation: null,
      };
    }

    case 'predict': {
      if (answer.kind !== 'predict' || answer.value === null) throw new Error('unreachable');
      const expected = label(exercise.expected);
      const off = Math.abs(answer.value - expected.value);
      if (off <= exercise.tolerance) {
        return {
          status: 'correct',
          message: `${expected.value.toLocaleString()} ${exercise.unit} — ${expected.attribution}.`,
          explanation: exercise.explanation,
        };
      }
      const direction = answer.value > expected.value ? 'high' : 'low';
      return {
        status: 'incorrect',
        message: `Not yet — your estimate is ${direction}. You are out by ${off.toLocaleString()} ${exercise.unit}.`,
        explanation: null,
      };
    }

    case 'write-query':
      return {
        status: 'needs-engine',
        message:
          'Odyssey will not mark this by comparing your text to an answer key. The only honest ' +
          'way to know whether a query is right is to run it, so press Run: your query and the ' +
          'reference query both go to the real database and the rows that come back are ' +
          'compared.',
      };

    case 'explain':
      return {
        status: 'self-check',
        message: 'Odyssey does not grade writing. Compare yours with this and mark it yourself.',
        modelAnswer: exercise.modelAnswer,
        keyPoints: exercise.keyPoints,
      };
  }
}
