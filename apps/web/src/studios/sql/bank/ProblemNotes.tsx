import { Button } from '@odyssey/ui';
import { NotesPanel, useProblemNote } from '../../../problem/index.js';
import { localDate, parseRevision, type useBank } from '../../dsa/bank/bankStore.js';

/**
 * The Notes tab of a SQL bank problem: the learner's own note (kept with every other problem
 * note), the star, and the revision schedule from the bank marks — the same data the list rows
 * show.
 */
export function ProblemNotes({ bank, id }: { bank: ReturnType<typeof useBank>; id: string }) {
  const note = useProblemNote('sql', id);
  const revision = parseRevision(bank.state.revision[id]);
  const today = localDate();
  return (
    <NotesPanel
      text={note.note.text}
      onText={note.setText}
      save={note.save}
      notice={note.notice}
      star={{ on: bank.state.bookmarked.includes(id), toggle: () => bank.toggleBookmark(id) }}
      revision={
        <div className="bprob__marks">
          <Button variant="quiet" onClick={() => bank.scheduleRevision(id, today)}>
            {revision === null ? 'Add to revision queue' : 'Reviewed: schedule the next one'}
          </Button>
          {revision !== null && (
            <span className="bprob__due">
              Next revision {revision.due} (review {revision.reviews + 1}){' '}
              <button type="button" className="bprob__link" onClick={() => bank.clearRevision(id)}>
                remove
              </button>
            </span>
          )}
        </div>
      }
    />
  );
}
