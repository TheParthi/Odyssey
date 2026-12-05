import type { WriteQueryExercise } from '@odyssey/contracts';
import type { SqlEngine, SqlRelation } from './program.js';
import { SqlFault } from './pglite-engine.js';

/**
 * Verifying a query-writing exercise, honestly.
 *
 * ADR-0014 said an exercise whose answer can only be known by running a real engine must say
 * so, and must not be graded by a lookup table pretending to be a result. With the engine
 * decided, that promise is now kept the only way it can be: **both** the learner's query and
 * a reference query are executed against the same real PostgreSQL over the same deterministic
 * dataset, and their actual result sets are compared.
 *
 * What this is NOT: string comparison against a model answer. A learner who reaches the right
 * rows by a different route passes, and should.
 */
export type WriteQueryVerdict =
  | {
      readonly status: 'pass';
      readonly rowCount: number;
      readonly columns: ReadonlyArray<string>;
      /** Present when the manifest's documented count disagrees with what the engine counted. */
      readonly countDisagreement: string | null;
    }
  | {
      readonly status: 'fail';
      /** What is wrong, in one line, specific enough to act on. */
      readonly reason: string;
      /** The teaching detail, where there is more to say. */
      readonly detail: string | null;
    }
  | { readonly status: 'fault'; readonly message: string; readonly remedy: string | null };

function normaliseCell(v: string | number | boolean | null): string {
  if (v === null) return '\u0000null';
  if (typeof v === 'number') return `n:${String(v)}`;
  if (typeof v === 'boolean') return `b:${String(v)}`;
  return `s:${v}`;
}

const rowKey = (row: ReadonlyArray<string | number | boolean | null>): string =>
  row.map(normaliseCell).join('\u0001');

/** Order-insensitive multiset comparison, unless the exercise asks for an order. */
function sameRows(a: SqlRelation, b: SqlRelation, ordered: boolean): boolean {
  if (a.rows.length !== b.rows.length) return false;
  const left = a.rows.map(rowKey);
  const right = b.rows.map(rowKey);
  if (ordered) return left.every((k, i) => k === right[i]);
  return [...left].sort().join('\u0002') === [...right].sort().join('\u0002');
}

export interface VerifyOptions {
  /** The query whose results define "right". Run against the same engine, never trusted blind. */
  readonly referenceSql: string;
  /** True when the exercise is about ORDER BY and row order is part of the answer. */
  readonly ordered?: boolean;
}

export async function verifyWriteQuery(
  engine: SqlEngine,
  exercise: WriteQueryExercise,
  learnerSql: string,
  options: VerifyOptions,
): Promise<WriteQueryVerdict> {
  const datasetId = 'staffing-v2';

  // The reference runs first. If OUR reference is broken that is our defect, and the learner
  // must not be told their correct query is wrong because our answer key does not run.
  let reference: SqlRelation;
  try {
    const r = await engine.execute({ sql: options.referenceSql, datasetId });
    reference = r.output.value;
  } catch (err) {
    return {
      status: 'fault',
      message:
        'Odyssey could not run its own reference query for this exercise, so it will not ' +
        'judge yours. This is a defect in the lesson, not in your SQL.',
      remedy: err instanceof Error ? err.message : String(err),
    };
  }

  let learner: SqlRelation;
  try {
    const r = await engine.execute({ sql: learnerSql, datasetId });
    learner = r.output.value;
  } catch (err) {
    const fault = err instanceof SqlFault ? err : null;
    return {
      status: 'fault',
      message: fault?.message ?? (err instanceof Error ? err.message : String(err)),
      remedy: fault?.remedy ?? null,
    };
  }

  const wanted = exercise.expectedColumns;
  if (wanted.length > 0) {
    const missing = wanted.filter((c) => !learner.columns.includes(c));
    if (missing.length > 0) {
      return {
        status: 'fail',
        reason: `The result is missing ${missing.map((c) => `\`${c}\``).join(', ')}.`,
        detail: `It came back with ${learner.columns.map((c) => `\`${c}\``).join(', ')}. The exercise asks for ${wanted.map((c) => `\`${c}\``).join(', ')}.`,
      };
    }
  }

  if (learner.rows.length !== reference.rows.length) {
    return {
      status: 'fail',
      reason: `That returned ${learner.rows.length.toLocaleString()} rows; the answer has ${reference.rows.length.toLocaleString()}.`,
      detail:
        learner.rows.length > reference.rows.length
          ? 'Something is letting through rows that should be filtered out, or a join is matching more than once.'
          : 'Something is filtering out rows that belong in the answer. A condition on a nullable column is a common cause.',
    };
  }

  // Compare only the columns the exercise asked for, so an extra helper column is not a fail.
  const project = (r: SqlRelation): SqlRelation => {
    if (wanted.length === 0) return r;
    const idx = wanted.map((c) => r.columns.indexOf(c));
    return { columns: wanted, rows: r.rows.map((row) => idx.map((i) => row[i] ?? null)) };
  };

  if (!sameRows(project(learner), project(reference), options.ordered === true)) {
    return {
      status: 'fail',
      reason:
        options.ordered === true
          ? 'The right rows came back, but not in the right order.'
          : 'The row count is right, but the values are not.',
      detail:
        options.ordered === true
          ? 'Check the ORDER BY: the column, and whether it should be ascending or descending.'
          : 'The same number of rows can still be the wrong rows. Compare a few against what the exercise describes.',
    };
  }

  // S22/A1 discipline: the manifest's documented count and the engine's count are different
  // claims. When they disagree, say so rather than quietly preferring one.
  const documented = exercise.expectedRowCount;
  const countDisagreement =
    documented.value === learner.rows.length
      ? null
      : `The lesson's notes say ${documented.value.toLocaleString()} rows; the engine counted ` +
        `${learner.rows.length.toLocaleString()}. Your query matches the engine, which is what ` +
        `counts here — the note is out of date and has been flagged.`;

  return {
    status: 'pass',
    rowCount: learner.rows.length,
    columns: learner.columns,
    countDisagreement,
  };
}
