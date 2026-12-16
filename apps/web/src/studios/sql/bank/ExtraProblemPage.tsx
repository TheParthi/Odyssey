import type { SqlProblemDef } from '@odyssey/engine-sql';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';
import type { useBank } from '../../dsa/bank/bankStore.js';
import { ProblemBar } from '../../../problem/index.js';
import { ProblemNotes } from './ProblemNotes.js';
import { Workspace } from './Workspace.js';

/**
 * A workspace that implements no checklist row (`p.extra`): an Odyssey extra-practice problem, or
 * one source's version of a row that the checklist pairs with a different problem. Its page says
 * which, before anything else, and leads back to the row it belongs with.
 */
export function ExtraProblemPage({
  p,
  row,
  bank,
  onOpen,
  onBack,
}: {
  p: SqlProblemDef & { readonly extra: NonNullable<SqlProblemDef['extra']> };
  row: SqlCatalogueEntry | undefined;
  bank: ReturnType<typeof useBank>;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const { extra } = p;
  const id = `extra-${p.id}`;
  const intro = (
    <div className="bprob__intro">
      <p className="bprob__meta">{extra.kind === 'extra-practice' ? 'Odyssey extra practice: not a checklist row' : 'A source\u2019s own version of a checklist row'}</p>
      <ul className="bprob__sources">
        <li>{extra.note}</li>
        {row !== undefined && (
          <li>
            Related checklist row {row.row}, titled “{row.title}”.{' '}
            <button type="button" className="bprob__link" onClick={() => onOpen(row.id)}>
              Back to checklist row {row.row}
            </button>
          </li>
        )}
        {extra.link !== undefined && (
          <li>
            Source: {extra.link.label}.{' '}
            <a className="bprob__link" href={extra.link.url} target="_blank" rel="noreferrer noopener">
              Open the source page
            </a>
          </li>
        )}
      </ul>
    </div>
  );
  return (
    <Workspace
      key={p.id}
      p={p}
      entryId={id}
      bank={bank}
      intro={intro}
      bar={(actions) => (
        <ProblemBar
          title={p.title}
          difficulty={{ tier: null, label: extra.kind === 'extra-practice' ? 'Extra practice' : 'Source version' }}
          back={{ onClick: onBack, label: 'All problems' }}
          star={{ on: bank.state.bookmarked.includes(id), toggle: () => bank.toggleBookmark(id) }}
          done={{ on: bank.state.done.includes(id), toggle: () => bank.toggleDone(id) }}
          actions={actions}
        />
      )}
      notes={<ProblemNotes bank={bank} id={id} />}
    />
  );
}
