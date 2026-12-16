import { Button, StateMessage } from '@odyssey/ui';
import { localDate } from '../studios/dsa/bank/bankStore.js';
import { isPracticeStudio, problemRoute, PRACTICE_STUDIOS, STUDIO_NAME, type PracticeStudio } from './catalogues.js';
import { revisionSchedule, splitByDue } from './model/schedule.js';
import { RevisionQueue, ScheduleRule } from './RevisionQueue.js';
import { useAttemptTitles } from './titles.js';
import { useAttempts } from './useAttempts.js';
import '../app/page.css';
import './practice.css';

/** `#/revision`: what is due across every studio, one queue per studio that has anything scheduled. */
export function RevisionPage({ onOpen }: { onOpen: (studio: PracticeStudio, lessonRoute: string) => void }) {
  const { load, attempts, startOver } = useAttempts();
  const titleOf = useAttemptTitles(attempts);
  const today = localDate();
  const studios = PRACTICE_STUDIOS.filter((s) => attempts.some((a) => a.studio === s));

  const readable = load.kind !== 'unreadable';
  const queues = studios.map((s) => ({ studio: s, items: revisionSchedule(attempts, s) }));
  const scheduled = queues.reduce((n, q) => n + q.items.length, 0);
  const dueNow = queues.reduce((n, q) => n + splitByDue(q.items, today).due.length, 0);
  // The page's one action in the signal colour: the first review that is due, in the first queue that has one.
  const firstDue = queues.find((q) => splitByDue(q.items, today).due.length > 0)?.studio;

  return (
    <div className="page-practice pg">
     <div className="pg__inner">
      <header className="pp-head pg__head pg__head--figure">
        <p className="pg__mark">
          <span>Revision</span>
          {readable && <span>{scheduled} scheduled</span>}
          <span>From your judged attempts</span>
        </p>
        <h1 className="pp-title pg__title">Revision</h1>
        <p className="pp-lede pg__lede">Problems come back here after each judged attempt. Review the ones due now; the rest wait.</p>
        {readable && (
          <p className="pg__figure" data-zero={dueNow === 0}>
            <span className="pg__figure-n">{dueNow}</span>
            <span className="pg__figure-of">due now</span>
          </p>
        )}
      </header>
      {studios.length > 0 && load.kind !== 'unreadable' && <ScheduleRule />}
      {load.kind === 'unreadable' ? (
        <RevisionQueue studio="dsa" items={[]} today={today} titleFor={() => ''} onReview={() => undefined} state={{ kind: 'unreadable', detail: load.detail }} onStartOver={startOver} />
      ) : studios.length === 0 ? (
        // One empty state, with the way out of it first and the rule it will follow after. It was
        // a card titled "Revision" under the page title "Revision", ending in the news.
        <>
          <StateMessage
            kind="empty"
            heading="Nothing to revise yet."
            next="Submit a problem in any problem bank and it is scheduled here."
            action={
              <Button variant="primary" onClick={() => onOpen('dsa', 'bank')}>
                Open the DSA problem bank
              </Button>
            }
          />
          <ScheduleRule />
        </>
      ) : (
        queues.map(({ studio: s, items }) => (
          <RevisionQueue
              key={s}
              title={STUDIO_NAME[s]}
              hideRule
              primaryFirst={s === firstDue}
              studio={s}
              items={items}
              today={today}
              titleFor={(i) => titleOf(i.studio, i.problemId)}
              onReview={(i) => isPracticeStudio(i.studio) && onOpen(i.studio, problemRoute(i.studio, i.problemId))}
            />
        ))
      )}
     </div>
    </div>
  );
}
