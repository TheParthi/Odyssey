import { Button, Icon, StateMessage, Tooltip } from '@odyssey/ui';
import type { ReadNotice } from './storage.js';
import type { Submission, Verdict } from './types.js';
import { OVERALL_CAP, PER_PROBLEM_CAP } from './submissions.js';

export const VERDICT_WORD: Record<Verdict, string> = {
  accepted: 'Accepted',
  wrong: 'Wrong answer',
  error: 'Error',
  timeout: 'Time limit',
};

const LANG_WORD: Record<string, string> = { javascript: 'JavaScript', cpp: 'C++', java: 'Java', python: 'Python', sql: 'SQL' };

export function relativeTime(at: number, now: number): string {
  const s = Math.round((now - at) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${String(m)} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${String(h)} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${String(d)} days ago`;
}

/** The learner's submissions for this problem, newest first, kept only in this browser. */
export function SubmissionsList({
  list,
  onLoad,
  notice,
  saved,
  dropped,
  verdictWords = VERDICT_WORD,
  emptyNext = 'Submit runs every sample and the hidden tests, and the result appears here.',
  now = Date.now(),
}: {
  list: ReadonlyArray<Submission>;
  onLoad: (s: Submission) => void;
  notice: ReadNotice;
  saved: boolean;
  dropped: number;
  /** SQL says "Matches on every dataset" / "Different rows" / "Error". */
  verdictWords?: Record<Verdict, string>;
  emptyNext?: string;
  now?: number;
}) {
  return (
    <div className="psubs">
      {notice === 'corrupt' && (
        <p className="psubs__notice" role="note">
          Earlier submissions stored in this browser could not be read, so they are not shown. A copy was kept; new submissions save normally.
        </p>
      )}
      {(notice === 'blocked' || !saved) && (
        <StateMessage kind="blocked" heading="This browser didn't keep it" next="Submissions still run and show here until you leave the page. Allow site storage to keep them." />
      )}
      {dropped > 0 && (
        <p className="psubs__notice" role="note">
          Only the newest {PER_PROBLEM_CAP} per problem and {OVERALL_CAP} overall are kept, so the oldest {dropped === 1 ? 'one was' : `${String(dropped)} were`} removed.
        </p>
      )}
      {list.length === 0 ? (
        <StateMessage kind="empty" heading="No submissions yet" next={emptyNext} />
      ) : (
        <table className="psubs__table">
          <caption className="u-visually-hidden">Your submissions, newest first</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Language</th>
              <th scope="col">Verdict</th>
              <th scope="col" className="psubs__num">
                Tests
              </th>
              <th scope="col">
                <span className="u-visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.at}>
                <td>
                  <Tooltip label={new Date(s.at).toLocaleString()}>
                    <time dateTime={new Date(s.at).toISOString()} tabIndex={0}>
                      {relativeTime(s.at, now)}
                    </time>
                  </Tooltip>
                </td>
                <td>{LANG_WORD[s.lang] ?? s.lang}</td>
                <td className="psubs__verdict" data-verdict={s.verdict}>
                  {s.verdict === 'accepted' ? <Icon name="check" size={16} /> : <Icon name="close" size={16} />}
                  {verdictWords[s.verdict]}
                </td>
                <td className="psubs__num">
                  {s.passed} / {s.total}
                </td>
                <td>
                  <Button variant="quiet" onClick={() => onLoad(s)}>
                    Load this code
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
