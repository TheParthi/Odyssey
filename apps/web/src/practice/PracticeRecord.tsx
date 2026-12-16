import { Button, Icon, StateMessage } from '@odyssey/ui';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { PRACTICE_STUDIOS, STUDIO_NAME } from './catalogues.js';
import { countsByStudio, lastAttempted, streakDays } from './model/attempts.js';
import { spokenDuration } from './model/clock.js';
import { revisionSchedule, splitByDue } from './model/schedule.js';
import { agoPhrase } from './relative.js';
import { useAttemptTitles } from './titles.js';
import { useAttempts } from './useAttempts.js';
import './practice.css';

const VERDICT = { passed: 'Passed', failed: 'Did not pass', 'not-judged': 'Not judged' } as const;

/**
 * The attempt record on the Progress page (STUDIO-DEPTH-PLAN 3.5): per studio, what was
 * attempted, what passed, when, and what is due. Counts only; no score, no comparison.
 */
export function PracticeRecord({ onRevision }: { onRevision: () => void }) {
  const { load, attempts, startOver } = useAttempts();
  const titleOf = useAttemptTitles(attempts);
  const counts = countsByStudio(attempts);
  const today = localDate();
  const streak = streakDays(attempts);
  const recent = [...attempts].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8);
  const now = new Date();

  return (
    <section className="pr" aria-labelledby="pr-title">
      <header className="pr-head">
        <h3 id="pr-title" className="pr-title">
          Practice record
        </h3>
        {streak > 0 && (
          <p className="pr-streak">
            Solved a problem <span className="u-mono">{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
          </p>
        )}
      </header>
      <p className="pr-lede">
        One line per judged problem attempt, kept in this browser. Passed means the judge passed it; nothing here is
        self-reported.
      </p>

      {load.kind === 'unreadable' ? (
        <StateMessage
          kind="fault"
          heading="Your attempt history could not be read"
          next="It has been left exactly as it was. Discard it to start a new history; nothing else you have stored is affected."
          action={<Button onClick={startOver}>Discard it and start a new history</Button>}
        >
          {load.detail}
        </StateMessage>
      ) : attempts.length === 0 ? (
        <p className="pr-empty">No attempts yet. Submit a problem in any studio and it is recorded here.</p>
      ) : (
        <>
          <div className="pr-scroll">
            {/* The roles are written out because a phone lays each row out as a block of figures
                (practice.css), and a table that is not displayed as one loses its roles otherwise. */}
            <table className="pr-table" role="table">
              <caption className="u-visually-hidden">Attempts per studio</caption>
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">Studio</th>
                  <th role="columnheader" scope="col" className="pr-num">Attempts</th>
                  <th role="columnheader" scope="col" className="pr-num">Problems tried</th>
                  <th role="columnheader" scope="col" className="pr-num">Passed</th>
                  <th role="columnheader" scope="col" className="pr-num">Due</th>
                  <th role="columnheader" scope="col" className="pr-when">Last attempt</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {PRACTICE_STUDIOS.map((s) => {
                  const c = counts[s];
                  const last = lastAttempted(attempts, s);
                  const due = splitByDue(revisionSchedule(attempts, s), today).due.length;
                  return (
                    <tr key={s} role="row" data-studio={s} data-idle={c.attempts === 0}>
                      <th role="rowheader" scope="row">
                        <span className="pp-dot" aria-hidden="true" />
                        {STUDIO_NAME[s]}
                      </th>
                      <td role="cell" className="pr-num u-mono" data-label="Attempts" data-zero={c.attempts === 0}>{c.attempts}</td>
                      <td role="cell" className="pr-num u-mono" data-label="Tried" data-zero={c.problemsTried === 0}>{c.problemsTried}</td>
                      <td role="cell" className="pr-num u-mono" data-label="Passed" data-zero={c.problemsPassed === 0}>{c.problemsPassed}</td>
                      <td role="cell" className="pr-num u-mono" data-label="Due" data-zero={due === 0}>{due}</td>
                      <td role="cell" className="pr-when" data-label="Last attempt">{last === null ? 'never' : agoPhrase(last.at, now)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h4 className="pr-sub">Recent attempts</h4>
          <ul className="pr-recent">
            {recent.map((a, i) => (
              <li key={`${a.at}-${String(i)}`} className="pr-row">
                <span className="pr-row__what">
                  <span className="pr-row__studio">{STUDIO_NAME[a.studio as keyof typeof STUDIO_NAME] ?? a.studio}</span>
                  <span className="u-visually-hidden">: </span>
                  <span className="pr-row__title">{titleOf(a.studio, a.problemId)}</span>
                </span>
                {/* Passed is a tick, anything else a hollow ring; the words beside it say which. */}
                <span className="pr-row__verdict" data-verdict={a.verdict}>
                  <span className="pr-row__mark" aria-hidden="true">
                    {a.verdict === 'passed' && <Icon name="check" size={16} />}
                  </span>
                  {VERDICT[a.verdict]}
                </span>
                <span className="pr-row__meta">
                  {spokenDuration(a.timeMs)}
                  {a.hintsUsed > 0 ? `, ${String(a.hintsUsed)} ${a.hintsUsed === 1 ? 'hint' : 'hints'}` : ''}
                  {a.mode === 'timed' ? ', timed' : ''}, {agoPhrase(a.at, now)}
                </span>
              </li>
            ))}
          </ul>
          <p className="pr-foot">
            <Button onClick={onRevision}>Open revision</Button>
          </p>
        </>
      )}
    </section>
  );
}
