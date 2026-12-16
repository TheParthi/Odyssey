import { accept, readLocal, reject, writeLocal } from '@odyssey/persistence';

/**
 * The program a learner wrote in a lesson, kept between visits.
 *
 * SQL Studio has saved the learner's query per lesson since the first release. The Programming
 * Studio did not: typing a program, going to the dashboard and coming back replaced it with
 * the lesson's starter. The learner is not told that will happen and has no reason to expect
 * it, since the studio next door behaves the other way — the integration suite found it by
 * walking both in one session, which is the only place that difference is visible.
 *
 * Its own key prefix, not SQL Studio's. Sharing `odyssey:workspace:` would have been one line
 * shorter and would have put Ody programs inside the `.sql` file the SQL studio's export
 * writes, which is a file with `;` after every entry. Two kinds of work, two prefixes, one
 * export that names both.
 */

const PREFIX = 'odyssey:program:';
const MAX_CHARS = 20_000;

const decodeProgram = (raw: unknown) =>
  typeof raw !== 'string'
    ? reject('The stored program is not text.')
    : raw.length > MAX_CHARS
      ? reject(`The stored program is ${String(raw.length)} characters, over the ${String(MAX_CHARS)} this build keeps.`)
      : accept(raw);

/** The learner's program for a lesson, or null when there is none to restore. */
export function readProgram(lessonId: string): string | null {
  const d = readLocal(`${PREFIX}${lessonId}`, decodeProgram);
  return d.kind === 'ok' ? d.value : null;
}

export function saveProgram(lessonId: string, source: string): 'written' | 'refused' {
  return writeLocal(`${PREFIX}${lessonId}`, source);
}

export const PROGRAM_PREFIX = PREFIX;
