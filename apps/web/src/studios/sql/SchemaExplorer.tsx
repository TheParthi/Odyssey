import type { DatasetDescriptor } from '@odyssey/contracts';
import type { DatasetIntegrity } from '@odyssey/engine-sql';
import { TaggedValue } from '@odyssey/ui';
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
}: {
  dataset: DatasetDescriptor;
  /** What the engine counted after seeding. Empty until an engine has run. */
  integrity: ReadonlyArray<DatasetIntegrity>;
}) {
  return (
    <div className="schema">
      {dataset.tables.map((t) => (
        <section className="schema__table" key={t.name}>
          <header className="schema__thead">
            <h3 className="schema__tname u-mono">{t.name}</h3>
            <TaggedValue tagged={t.rowCount} compact format={(v) => `${v.toLocaleString()} rows`} />
          </header>
          <EngineCount counted={integrity.find((i) => i.table === t.name)} />
          <ul className="schema__cols">
            {t.columns.map((c) => (
              <li className="schema__col" key={c.name}>
                <span className="schema__cname u-mono">{c.name}</span>
                <span className="schema__ctype u-mono">{c.type}</span>
                {!c.nullable && <span className="schema__cflag">not null</span>}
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
