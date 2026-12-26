import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo } from 'react';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';
import { localDate, parseRevision, type useBank } from '../../dsa/bank/bankStore.js';
import { CompaniesAsked } from '../../../app/CompaniesAsked.js';
import { SourcesLine } from '../../../app/SourcesLine.js';
import { creditIdOf, sourceUrlOf } from './SourceLine.js';
import { tufFact } from '../../../content/sql-bank/tuf-facts.js';
import { difficultyFromWord } from '../../../app/lists/difficulty.js';
import { ProblemBar } from '../../../problem/index.js';
import { ProblemNotes } from './ProblemNotes.js';
import { Workspace } from './Workspace.js';
import { inTopicOrder } from './SqlBankView.js';
import { EXTRAS, PROBLEM_FOR_ENTRY, statusOf } from './status.js';
import { sqlTopicOf } from './topics.js';

/**
 * The one credit line's optional extra: the source page itself, so a learner can still open the
 * original. No site name in the label — the sites are named once, on the Credits page.
 */
function sourceExtra(e: SqlCatalogueEntry): { extra?: { url: string; label: string; note: string } } {
  const url = sourceUrlOf(e);
  return url === undefined ? {} : { extra: { url, label: 'the source page for this problem', note: 'Also:' } };
}

/**
 * One catalogue entry. With a problem definition behind it, a full workspace; without one, the
 * plain statement that nothing has been built — never an empty section dressed up as content.
 */
export function SqlProblemPage({
  entry,
  catalogue,
  bank,
  onOpen,
  onBack,
}: {
  entry: SqlCatalogueEntry;
  catalogue: ReadonlyArray<SqlCatalogueEntry>;
  bank: ReturnType<typeof useBank>;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const p = PROBLEM_FOR_ENTRY.get(entry.id);
  const status = statusOf(entry);
  const { opened } = bank;
  useEffect(() => {
    opened(entry.id);
  }, [entry.id, opened]);

  const topic = sqlTopicOf(entry);
  const group = useMemo(() => inTopicOrder(catalogue).filter((x) => x.topic === topic).map((x) => x.e), [catalogue, topic]);
  const pos = group.findIndex((e) => e.id === entry.id);
  const prev = pos > 0 ? group[pos - 1] : undefined;
  const next = group[pos + 1];
  const builtNeighbours = useMemo(
    () => catalogue.filter((e) => e.id !== entry.id && PROBLEM_FOR_ENTRY.has(e.id)).slice(0, 8),
    [catalogue, entry.id],
  );
  const revision = parseRevision(bank.state.revision[entry.id]);
  const today = localDate();

  const intro = (
      <div className="bprob__intro">
        <p className="bprob__meta">
          {topic}
        </p>
        <ul className="bprob__sources">
          <li>
            List row {entry.row}, titled “{entry.title}”
            {entry.acceptance === null ? '' : `, acceptance ${entry.acceptance} as printed`}.
          </li>
          {EXTRAS.filter((x) => x.extra.row === entry.id).map((x) => (
            <li key={x.id}>
              {x.extra.kind === 'source-version'
                ? 'Another source poses a different task for this row; it has its own workspace:'
                : 'Odyssey extra practice on the same topic (not a list row):'}{' '}
              <button type="button" className="bprob__link" onClick={() => onOpen(`extra-${x.id}`)}>
                {x.title}
              </button>
            </li>
          ))}
          {p?.interpreted === true && (
            <li>
              The statement, tables and data below are Odyssey’s own, written for this title. They are not the source’s wording
              or data.{' '}
              {entry.sources.some((s) => s.platform !== 'LeetCode' && tufFact(s.number)?.workspace !== undefined)
                ? 'They were written before the source page was opened; the status ladder below says how they compare with it.'
                : 'Nobody has yet checked them against the original.'}
            </li>
          )}
        </ul>
        <SourcesLine creditId={creditIdOf(entry)} {...sourceExtra(entry)} />
        {bank.state.passed[entry.id] !== undefined && (
          <p className="bprob__evidence">
            Your query matched the expected output on every test on {localDate(new Date(bank.state.passed[entry.id] ?? ''))}.
          </p>
        )}
            <section className="bprob__status" aria-labelledby="bprob-status">
        <h3 className="bprob__h" id="bprob-status">
          Where this problem stands
        </h3>
        <ol className="bprob__ladder">
          {status.map((s) => (
            <li key={s.id} data-holds={s.holds}>
              <span className="bprob__state">
                {s.holds ? 'Yes' : 'No'} — {s.label}
              </span>
              <span className="bprob__basis">{s.basis}</span>
            </li>
          ))}
        </ol>
      </section>
      </div>
  );

  if (p !== undefined) {
    return (
      <Workspace
        key={p.id}
        p={p}
        entryId={entry.id}
        bank={bank}
        intro={intro}
        bar={(actions) => (
          <ProblemBar
            title={p.title}
            difficulty={difficultyOf(entry)}
            back={{ onClick: onBack, label: 'All problems' }}
            {...(prev !== undefined ? { prev: { onClick: () => onOpen(prev.id), title: PROBLEM_FOR_ENTRY.get(prev.id)?.title ?? prev.title } } : {})}
            {...(next !== undefined ? { next: { onClick: () => onOpen(next.id), title: PROBLEM_FOR_ENTRY.get(next.id)?.title ?? next.title } } : {})}
            star={{ on: bank.state.bookmarked.includes(entry.id), toggle: () => bank.toggleBookmark(entry.id) }}
            done={{ on: bank.state.done.includes(entry.id), toggle: () => bank.toggleDone(entry.id) }}
            actions={actions}
          />
        )}
        notes={<ProblemNotes bank={bank} id={entry.id} />}
      />
    );
  }

  return (
    <article className="bprob" aria-labelledby="bprob-title">
      <nav className="bprob__crumbs" aria-label="Problem bank">
        <Button variant="quiet" onClick={onBack}>
          All problems
        </Button>
        {prev !== undefined && (
          <Button variant="quiet" onClick={() => onOpen(prev.id)}>
            Previous in this topic
          </Button>
        )}
        {next !== undefined && (
          <Button variant="quiet" onClick={() => onOpen(next.id)}>
            Next in this topic
          </Button>
        )}
      </nav>

      <header className="bprob__head">
        <h2 className="bprob__title" id="bprob-title">
          {entry.title}
        </h2>
        <p className="bprob__meta">
          {topic}
        </p>
        <CompaniesAsked bank="sql" ids={[entry.id]} />
        <ul className="bprob__sources">
          <li>
            List row {entry.row}, titled “{entry.title}”
            {entry.acceptance === null ? '' : `, acceptance ${entry.acceptance} as printed`}.
          </li>
          {EXTRAS.filter((x) => x.extra.row === entry.id).map((x) => (
            <li key={x.id}>
              {x.extra.kind === 'source-version'
                ? 'Another source poses a different task for this row; it has its own workspace:'
                : 'Odyssey extra practice on the same topic (not a list row):'}{' '}
              <button type="button" className="bprob__link" onClick={() => onOpen(`extra-${x.id}`)}>
                {x.title}
              </button>
            </li>
          ))}
        </ul>
        <SourcesLine creditId={creditIdOf(entry)} {...sourceExtra(entry)} />
        <div className="bprob__marks">
          <Button onClick={() => bank.toggleDone(entry.id)} aria-pressed={bank.state.done.includes(entry.id)}>
            {bank.state.done.includes(entry.id) ? 'Marked done' : 'Mark done'}
          </Button>
          <Button variant="quiet" onClick={() => bank.toggleBookmark(entry.id)} aria-pressed={bank.state.bookmarked.includes(entry.id)}>
            {bank.state.bookmarked.includes(entry.id) ? 'Bookmarked' : 'Bookmark'}
          </Button>
          <Button variant="quiet" onClick={() => bank.scheduleRevision(entry.id, today)}>
            {revision === null ? 'Add to revision queue' : 'Reviewed — schedule the next one'}
          </Button>
          {revision !== null && (
            <span className="bprob__due">
              Next revision {revision.due} (review {revision.reviews + 1}){' '}
              <button type="button" className="bprob__link" onClick={() => bank.clearRevision(entry.id)}>
                remove
              </button>
            </span>
          )}
        </div>
        {bank.state.passed[entry.id] !== undefined && (
          <p className="bprob__evidence">
            Your query matched the expected output on every test on {localDate(new Date(bank.state.passed[entry.id] ?? ''))}.
          </p>
        )}
      </header>

      {p === undefined ? (
        <section className="bprob__none" aria-label="Workspace">
          <StateMessage
            kind="empty"
            heading="This problem is catalogued, and has no workspace yet."
            next={builtNeighbours.length > 0 ? 'Try one of the problems that has a workspace.' : 'Choose another problem from the bank.'}
          >
            <p>
              Nothing is shown here that has not been built: no statement, no tables, no expected output and no solution exist
              for it yet.{' '}
              {entry.scope === 'future'
                ? 'Its section is outside the approved first-release curriculum, so it waits for that scope to be approved.'
                : 'It is part of the remaining work, counted in the coverage report.'}
            </p>
          </StateMessage>
          {builtNeighbours.length > 0 && (
            <ul className="bprob__related">
              {builtNeighbours.map((e) => (
                <li key={e.id}>
                  <button type="button" className="bprob__link" onClick={() => onOpen(e.id)}>
                    {PROBLEM_FOR_ENTRY.get(e.id)?.title ?? e.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <section className="bprob__status" aria-labelledby="bprob-status">
        <h3 className="bprob__h" id="bprob-status">
          Where this problem stands
        </h3>
        <ol className="bprob__ladder">
          {status.map((s) => (
            <li key={s.id} data-holds={s.holds}>
              <span className="bprob__state">
                {s.holds ? 'Yes' : 'No'} — {s.label}
              </span>
              <span className="bprob__basis">{s.basis}</span>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

const TIER: Readonly<Record<string, 1 | 2 | 3>> = { Basic: 1, Easy: 1, Core: 2, Medium: 2, Pro: 3, Hard: 3 };

/**
 * One scale on every page: the source's own word (Basic/Core/Pro or Easy/Medium/Hard) decides the
 * tier, and the tier's plain word is what the problem shows. The source word stays in the record.
 */
function difficultyOf(e: SqlCatalogueEntry): { tier: 1 | 2 | 3 | null; label: string | null } {
  const s = e.sources.find((x) => x.difficulty !== null);
  return difficultyFromWord(s?.difficulty ?? null);
}
