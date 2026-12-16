import type { DatasetDescriptor } from '@odyssey/contracts';
import type { DatasetIntegrity } from '@odyssey/engine-sql';
import { TaggedValue } from '@odyssey/ui';
import { useEffect, useId, useRef, useState } from 'react';
import './SchemaExplorer.css';

/**
 * The reference column. Row counts are tagged, so the learner can see that the number beside
 * `employees` is what the dataset manifest claims — not something an engine counted on this
 * machine just now. Once the engine is running its own count appears beside that figure,
 * marked `real`, and a disagreement between the two is shown rather than averaged away
 * (ADR-0012). Lesson 1 promises exactly this, so it has to actually happen.
 */
export function SchemaExplorer({
  dataset,
  integrity,
  schema = null,
  writable = false,
  focus = null,
}: {
  /** A table to scroll to and mark when the drawer opens from a "Tables" chip. */
  focus?: string | null;
  dataset: DatasetDescriptor;
  /** What the engine counted after seeding. Empty until an engine has run. */
  integrity: ReadonlyArray<DatasetIntegrity>;
  /** The PostgreSQL schema the tables live in, when it is not `public`. */
  schema?: string | null;
  /**
   * True for the workspace the learner changes. Every count here was taken when the workspace
   * was built, and after the learner's first INSERT that is no longer the present — so the
   * explorer says so rather than letting a seed-time count pass for a current one.
   */
  writable?: boolean;
}) {
  const qualified = (name: string): string => (schema === null ? name : `${schema}.${name}`);
  const [query, setQuery] = useState('');
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus === null) return;
    root.current?.querySelector(`[data-table="${CSS.escape(focus)}"]`)?.scrollIntoView({ block: 'start' });
  }, [focus]);
  const q = query.trim().toLowerCase();
  const tables = q === '' ? dataset.tables : dataset.tables.filter((t) => t.name.includes(q) || t.columns.some((c) => c.name.includes(q)));
  return (
    <div className="schema" ref={root}>
      <label className="u-visually-hidden" htmlFor={`${id}-q`}>
        Find a table or column
      </label>
      <input id={`${id}-q`} className="schema__find" type="search" placeholder="Find a table or column" value={query} onChange={(e) => setQuery(e.target.value)} />
      {tables.length === 0 && <p className="schema__none">No table or column matches.</p>}
      {writable && (
        <p className="schema__writable">
          This workspace is yours to change, and the counts below are from when it was built.
          After your own statements, <code>select count(*) from signups</code> is the count that
          describes it now. Checking an exercise rebuilds it from the starting rows.
        </p>
      )}
      {tables.map((t) => (
        <section className="schema__table" key={t.name} data-table={t.name} data-focus={focus === t.name || undefined}>
          <header className="schema__thead">
            <h4 className="schema__tname u-mono">{t.name}</h4>
            <TaggedValue tagged={t.rowCount} compact format={(v) => `${v.toLocaleString()} rows`} />
          </header>
          <EngineCount counted={integrity.find((i) => i.table === qualified(t.name))} />
          <ul className="schema__cols">
            {t.columns.map((c) => (
              <li className="schema__col" key={c.name}>
                <span className="schema__cname u-mono">{c.name}</span>
                <span className="schema__ctype u-mono">{c.type}</span>
                <span className="schema__cflag">{c.nullable ? 'can be null' : 'not null'}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * The engine's own count, once there is one.
 *
 * Absent before the engine runs — and absent is the honest state, not zero. When the two
 * counts disagree the component says so in words; it does not pick a winner.
 */
function EngineCount({ counted }: { counted: DatasetIntegrity | undefined }) {
  if (counted === undefined) return null;
  return (
    <p className="schema__counted" data-agrees={counted.agrees ? 'true' : 'false'}>
      <TaggedValue
        tagged={{
          provenance: 'real',
          value: counted.counted,
          engine: 'pglite@0.6.1',
          executedAt: '',
        }}
        compact
        format={(v) => `${v.toLocaleString()} rows`}
      />
      {counted.agrees ? (
        <span className="schema__counted-note">counted here; agrees with the manifest</span>
      ) : (
        <span className="schema__counted-note">
          counted here. The manifest says {counted.documented.toLocaleString()}. They disagree,
          and Odyssey is not choosing between them for you.
        </span>
      )}
    </p>
  );
}
