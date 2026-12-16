import type { LogicalTrace, RowId, TraceCell, TraceStage, TraceTable } from '@odyssey/engine-sql';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Player } from '../../dsa/bank/Player.js';

/**
 * The logical-processing trace, one clause per step.
 *
 * Everything drawn is a value PostgreSQL returned to one of the trace's questions — see
 * `logical-trace.ts`. This component only lays those values out: it evaluates no predicate,
 * forms no group and compares no NULL. The sentences under each step are counts of what the
 * engine returned, and say so.
 */

interface Step {
  readonly title: string;
  readonly clause: string | null;
  readonly summary: string;
  readonly body: ReactNode;
}

const show = (c: TraceCell): string => (c === null ? 'NULL' : String(c));

function Cells({ cells }: { cells: ReadonlyArray<TraceCell> }) {
  return (
    <>
      {cells.map((c, i) => (
        <td key={i} data-null={c === null || undefined}>
          {show(c)}
        </td>
      ))}
    </>
  );
}

export function Grid({
  label,
  columns,
  rows,
  marks,
  lead,
}: {
  label: string;
  columns: ReadonlyArray<string>;
  rows: ReadonlyArray<ReadonlyArray<TraceCell>>;
  marks?: ReadonlyArray<string | undefined>;
  lead?: { title: string; cells: ReadonlyArray<string> };
}) {
  return (
    <div className="strace__grid" role="group" aria-label={label} tabIndex={0}>
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            {lead !== undefined && <th scope="col">{lead.title}</th>}
            {columns.map((c, i) => (
              <th scope="col" key={`${c}-${String(i)}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length + (lead === undefined ? 0 : 1)} className="strace__empty">
                no rows
              </td>
            </tr>
          )}
          {rows.map((r, i) => (
            <tr key={i} data-mark={marks?.[i]}>
              {lead !== undefined && <th scope="row">{lead.cells[i]}</th>}
              <Cells cells={r} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MATRIX_MAX = 12;

/**
 * The ON condition's value for every pair, as a grid: rows so far down the side, the new table's
 * rows across the top. Each cell is PostgreSQL's answer for that pair.
 */
function Matrix({
  tables,
  right,
  candidates,
}: {
  tables: ReadonlyArray<TraceTable>;
  right: TraceTable;
  candidates: NonNullable<Extract<TraceStage, { kind: 'join' }>['candidates']>;
}) {
  const lefts: RowId[] = [];
  for (const c of candidates) if (!lefts.some((l) => JSON.stringify(l) === JSON.stringify(c.left))) lefts.push(c.left);
  const at = (l: RowId, r: number) => candidates.find((c) => c.right === r && JSON.stringify(c.left) === JSON.stringify(l));
  return (
    <div className="strace__grid" role="group" aria-label="ON condition for every candidate pair" tabIndex={0}>
      <table className="strace__matrix">
        <caption>The ON condition for every candidate pair — true pairs are kept</caption>
        <thead>
          <tr>
            <th scope="col">rows so far</th>
            {right.rows.map((_, i) => (
              <th scope="col" key={i}>
                {right.alias}
                {i + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lefts.map((l) => (
            <tr key={JSON.stringify(l)}>
              <th scope="row">{label(tables, l)}</th>
              {right.rows.map((_, i) => {
                const v = at(l, i + 1)?.verdict;
                return (
                  <td key={i} data-verdict={v === true ? 'true' : v === false ? 'false' : 'unknown'}>
                    {v === true ? 'true' : v === false ? 'false' : 'unknown'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const VERDICT_TEXT = (v: boolean | null): string => (v === true ? 'true — kept' : v === false ? 'false — removed' : 'unknown (NULL) — removed');
const VERDICT_MARK = (v: boolean | null): string => (v === true ? 'kept' : v === false ? 'removed' : 'unknown');

function label(tables: ReadonlyArray<TraceTable>, id: RowId): string {
  return id.map((n, i) => (n === null ? `no ${tables[i]?.alias ?? '?'}` : `${tables[i]?.alias ?? '?'}${String(n)}`)).join(' + ');
}

function values(tables: ReadonlyArray<TraceTable>, id: RowId): TraceCell[] {
  return id.flatMap((n, i) => {
    const t = tables[i];
    if (t === undefined) return [];
    return n === null ? t.columns.map(() => null) : [...(t.rows[n - 1] ?? [])];
  });
}

function columnsOf(tables: ReadonlyArray<TraceTable>, upto: number): string[] {
  return tables.slice(0, upto + 1).flatMap((t) => t.columns.map((c) => `${t.alias}.${c}`));
}

function stepsOf(trace: Extract<LogicalTrace, { ok: true }>): Step[] {
  const { tables, stages } = trace;
  const steps: Step[] = [
    {
      title: 'FROM — the input tables',
      clause: tables.map((t) => (t.alias === t.name ? t.name : `${t.name} ${t.alias}`)).join(', '),
      summary: tables.map((t) => `${t.name}${t.alias === t.name ? '' : ` (as ${t.alias})`}: ${String(t.rows.length)} rows`).join('; ') + '. Each row is numbered so later steps can point at it.',
      body: (
        <div className="strace__tables">
          {tables.map((t) => (
            <Grid
              key={t.alias}
              label={t.alias === t.name ? t.name : `${t.name} as ${t.alias}`}
              columns={t.columns}
              rows={t.rows}
              lead={{ title: 'row', cells: t.rows.map((_, i) => `${t.alias}${String(i + 1)}`) }}
            />
          ))}
        </div>
      ),
    },
  ];
  for (const s of stages) steps.push(stepFor(tables, s));
  return steps;
}

function stepFor(tables: ReadonlyArray<TraceTable>, s: TraceStage): Step {
  switch (s.kind) {
    case 'join': {
      const t = tables[s.table];
      const matched = s.candidates?.filter((c) => c.verdict === true).length ?? null;
      const unknown = s.candidates?.filter((c) => c.verdict === null).length ?? 0;
      const padded = s.rows.filter((r) => r.some((n) => n === null)).length;
      const kind = s.joinKind === 'cross' ? 'CROSS JOIN' : `${s.joinKind.toUpperCase()} JOIN`;
      return {
        title: `${kind} ${t?.name ?? ''}${t !== undefined && t.alias !== t.name ? ` ${t.alias}` : ''}`,
        clause: s.on === null ? null : `on ${s.on}`,
        summary:
          (s.candidates === null
            ? ''
            : `PostgreSQL evaluated the ON condition on ${String(s.candidates.length)} candidate pairs: ${String(matched)} true${unknown > 0 ? `, ${String(unknown)} unknown because of NULL` : ''}. `) +
          `The join produced ${String(s.rows.length)} rows${padded > 0 ? `, ${String(padded)} of them padded with NULL where the ${s.joinKind} join kept a row that had no partner` : ''}.`,
        body: (
          <>
            {s.candidates !== null && t !== undefined && t.rows.length <= MATRIX_MAX && (
              <Matrix tables={tables} right={t} candidates={s.candidates} />
            )}
            {s.candidates !== null && t !== undefined && t.rows.length > MATRIX_MAX && (
              <Grid
                label="Every candidate pair, and what the ON condition said"
                columns={['pair', 'ON condition']}
                rows={s.candidates.map((c) => [`${label(tables, c.left)} with ${t.alias}${String(c.right)}`, VERDICT_TEXT(c.verdict)])}
                marks={s.candidates.map((c) => VERDICT_MARK(c.verdict))}
              />
            )}
            <Grid
              label="Rows the join produced"
              columns={columnsOf(tables, s.table)}
              rows={s.rows.map((r) => values(tables, r))}
              lead={{ title: 'from', cells: s.rows.map((r) => label(tables, r)) }}
              marks={s.rows.map((r) => (r.some((n) => n === null) ? 'padded' : undefined))}
            />
          </>
        ),
      };
    }
    case 'where': {
      const kept = s.rows.filter((r) => r.verdict === true).length;
      const unknown = s.rows.filter((r) => r.verdict === null).length;
      const last = tables.length - 1;
      return {
        title: 'WHERE — filter rows',
        clause: s.predicate,
        summary: `PostgreSQL evaluated the predicate on ${String(s.rows.length)} rows: ${String(kept)} true and kept, ${String(s.rows.length - kept - unknown)} false${unknown > 0 ? `, ${String(unknown)} unknown because a NULL took part — WHERE keeps only true, so unknown rows are removed too` : ''}.`,
        body: (
          <Grid
            label="Each row and the predicate’s value"
            columns={[...columnsOf(tables, last), 'predicate']}
            rows={s.rows.map((r) => [...values(tables, r.id), VERDICT_TEXT(r.verdict)])}
            lead={{ title: 'row', cells: s.rows.map((r) => label(tables, r.id)) }}
            marks={s.rows.map((r) => VERDICT_MARK(r.verdict))}
          />
        ),
      };
    }
    case 'group': {
      const kept = s.groups.filter((g) => g.kept === true).length;
      return {
        title: s.keys.length === 0 ? 'Aggregate — the whole input is one group' : s.having === null ? 'GROUP BY — form groups' : 'GROUP BY and HAVING',
        clause: s.keys.length === 0 ? null : `group by ${s.keys.join(', ')}${s.having === null ? '' : ` having ${s.having}`}`,
        summary:
          `${String(s.groups.length)} group${s.groups.length === 1 ? '' : 's'}` +
          (s.keys.length === 0 ? '' : ', one per distinct value of the grouping key (all NULLs form one group)') +
          (s.having === null ? '.' : `; HAVING kept ${String(kept)} of them.`) +
          ' The values are what PostgreSQL computed for the SELECT list in each group.',
        body: (
          <Grid
            label="Groups, their members and their values"
            columns={[...(s.keys.length === 0 ? [] : ['key']), 'members', ...s.selectLabels, ...(s.having === null ? [] : ['HAVING'])]}
            rows={s.groups.map((g) => [
              ...(s.keys.length === 0 ? [] : [g.key.map(show).join(', ')]),
              g.members.length === 0 ? 'none' : `${String(g.members.length)}: ${g.members.map((m) => label(tables, m)).join(', ')}`,
              ...g.values,
              ...(s.having === null ? [] : [VERDICT_TEXT(g.kept)]),
            ])}
            marks={s.groups.map((g) => (s.having === null ? undefined : VERDICT_MARK(g.kept)))}
          />
        ),
      };
    }
    case 'select':
      return {
        title: 'SELECT — compute the output columns',
        clause: s.labels.join(', '),
        summary: `${String(s.rows.length)} rows, each computed from one input row.`,
        body: (
          <Grid
            label="Output rows and the row each came from"
            columns={s.labels}
            rows={s.rows.map((r) => r.values)}
            lead={{ title: 'from', cells: s.rows.map((r) => (r.from === null ? '' : label(tables, r.from))) }}
          />
        ),
      };
    case 'distinct':
    case 'order':
    case 'limit':
    case 'result': {
      const dupes = duplicateMarks(s.rows);
      const titles = { distinct: 'DISTINCT — remove duplicate rows', order: 'ORDER BY — sort', limit: 'LIMIT — keep the first rows', result: 'Result' } as const;
      const summary =
        s.kind === 'distinct'
          ? `${String(s.input?.length ?? 0)} rows in, ${String(s.rows.length)} out: identical rows (NULLs counting as equal) were reduced to one.`
          : s.kind === 'order'
            ? `Same ${String(s.rows.length)} rows, now in the order the ORDER BY asks for. Before this step the order was whatever the engine produced.`
            : s.kind === 'limit'
              ? `${String(s.input?.length ?? 0)} rows in, the first ${String(s.rows.length)} kept.`
              : `${String(s.rows.length)} rows — the engine’s own result for the query${dupes.some(Boolean) ? '; highlighted rows are identical to another row' : ''}.`;
      return {
        title: titles[s.kind],
        clause: s.clause,
        summary,
        body: (
          <div className="strace__tables">
            {s.input !== null && <Grid label="Rows in" columns={s.columns} rows={s.input} />}
            <Grid label={s.kind === 'result' ? 'Result' : 'Rows out'} columns={s.columns} rows={s.rows} marks={dupes} />
          </div>
        ),
      };
    }
  }
}

/** Rows identical to another row of the same relation — the display of duplicates the engine returned. */
function duplicateMarks(rows: ReadonlyArray<ReadonlyArray<TraceCell>>): Array<string | undefined> {
  const keys = rows.map((r) => JSON.stringify(r));
  return keys.map((k) => (keys.filter((x) => x === k).length > 1 ? 'duplicate' : undefined));
}

export function TraceView({ trace }: { trace: LogicalTrace }) {
  const steps = useMemo(() => (trace.ok ? stepsOf(trace) : []), [trace]);
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [trace]);

  if (!trace.ok) {
    return (
      <p className="strace__refused" data-trace="refused">
        No logical trace for this query. {trace.reason} The rows and the plan above are still the engine’s own. Press Simulate to watch it part by part instead.
      </p>
    );
  }
  const step = steps[Math.min(index, steps.length - 1)];
  if (step === undefined) return null;
  return (
    <div className="strace" data-trace="ok">
      <p className="strace__note">
        The logical order SQL defines — FROM, JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. It explains what the
        query means; the plan shows what the engine physically did, which can differ.
      </p>
      <Player count={steps.length} index={index} onSeek={setIndex} />
      <ol className="strace__steps" aria-label="The steps, in order">
        {steps.map((st, i) => (
          <li key={i}>
            <button
              type="button"
              className="strace__chip"
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Go to step ${String(i + 1)}: ${st.title}`}
              onClick={() => setIndex(i)}
            >
              <span className="strace__chip-n">{i + 1}</span>
              {st.title.split(' — ')[0]}
            </button>
          </li>
        ))}
      </ol>
      <section className="strace__step" aria-live="polite" aria-label={`Step ${String(index + 1)} of ${String(steps.length)}`}>
        <h4 className="strace__h">{step.title}</h4>
        {step.clause !== null && <p className="strace__clause u-mono">{step.clause}</p>}
        <p className="strace__summary">{step.summary}</p>
        {step.body}
      </section>
    </div>
  );
}
