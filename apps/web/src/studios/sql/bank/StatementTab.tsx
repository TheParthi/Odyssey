import type { SqlProblemDef } from '@odyssey/engine-sql';
import type { ReactNode } from 'react';
import { CompaniesAsked } from '../../../app/CompaniesAsked.js';
import { RichText } from '../../../learning/RichText.js';
import { ResultTable } from '../ResultTable.js';

/**
 * The Problem tab, in the order a learner needs it (the DSA page's order): the task, what to
 * return, the facts it may rely on, the tables, then one worked example. The other datasets and
 * the record of where the problem came from are there when asked for, not in the way.
 */
export function StatementTab({ p, about }: { p: SqlProblemDef; about: ReactNode }) {
  const t = p.teaching;
  const [sample, ...others] = p.cases;
  const columns = sample === undefined ? [] : (p.expected[sample.id]?.columns ?? []);
  const change = p.change !== undefined;
  const dataset = (c: SqlProblemDef['cases'][number]) => (
    <>
      <p className="u-measure">
        <RichText>{c.why}</RichText>
      </p>
      {p.tables.map((tb) => (
        <div key={tb.name} className="sbank-data">
          <p className="sbank-label u-mono">{tb.name}</p>
          <ResultTable relation={{ columns: tb.columns.map((x) => x.name), rows: c.rows[tb.name] ?? [] }} name={`${c.name}: ${tb.name}`} />
        </div>
      ))}
      <p className="sbank-label">{change ? 'Expected table after your statement' : 'Expected output'}</p>
      <ResultTable relation={p.expected[c.id] ?? { columns: [], rows: [] }} name={`${c.name}: expected output`} />
    </>
  );
  return (
    <article className="pprob sbank-problem">
      <header className="pprob__head">
        {/* The bar cuts a long title off at narrower widths; here it is always whole. */}
        <h3 className="pprob__title">{p.title}</h3>
        <ul className="sbank-chips" aria-label="Concepts">
          {p.concepts.map((c) => (
            <li key={c} className="pchip">
              {c}
            </li>
          ))}
        </ul>
        {p.catalogueIds.length > 0 && <CompaniesAsked bank="sql" ids={p.catalogueIds} />}
      </header>

      <div className="pprob__lead">
        <div className="pprob__statement u-measure">
          <p>
            <RichText>{t.scenario}</RichText>
          </p>
          <p>
            <RichText>{t.statement}</RichText>
          </p>
        </div>

        <dl className="pio sbank-io" aria-label="What to return">
          <div className="pio__row">
            <dt>{change ? 'Write' : 'Return'}</dt>
            <dd>
              {change ? 'One INSERT, UPDATE or DELETE statement. The table is judged afterwards, with these columns: ' : 'These columns, in this order: '}
              {columns.map((c, i) => (
                <span key={c}>
                  {i > 0 && ', '}
                  <code className="u-mono">{c}</code>
                </span>
              ))}
              .{change ? '' : ' Column names are not checked.'}
            </dd>
          </div>
          <div className="pio__row">
            <dt>Row order</dt>
            <dd>
              {change
                ? 'The number of rows PostgreSQL says it changed is checked too.'
                : p.orderMatters
                  ? 'Checked. Sort the rows as the task says.'
                  : 'Not checked: any order is accepted.'}
            </dd>
          </div>
        </dl>
      </div>

      {t.assumptions.length > 0 && (
        <section className="pprob__section">
          <h3 className="pprob__h">You may assume</h3>
          <ul className="pprob__list">
            {t.assumptions.map((a) => (
              <li key={a}>
                <RichText>{a}</RichText>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="pprob__section sbank-full" aria-label="Schema">
        <h3 className="pprob__h">{p.tables.length === 1 ? 'Table' : 'Tables'}</h3>
        {p.tables.map((tb) => (
          <div key={tb.name} className="sbank-table">
            <h4 className="sbank-h4 u-mono">{tb.name}</h4>
            <p className="u-measure">
              <RichText>{tb.meaning}</RichText>
            </p>
            <div className="sbank-scroll" tabIndex={0} role="group" aria-label={`Columns of ${tb.name}`}>
              <table className="sbank-cols">
                <thead>
                  <tr>
                    <th scope="col">Column</th>
                    <th scope="col">Type</th>
                    <th scope="col">Rules</th>
                    <th scope="col">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {tb.columns.map((c) => (
                    <tr key={c.name}>
                      <th scope="row" className="u-mono">
                        {c.name}
                      </th>
                      <td className="u-mono">{c.type}</td>
                      <td>
                        {[c.primaryKey === true ? 'primary key' : c.nullable === true ? 'may be NULL' : 'never NULL', c.references === undefined ? null : `refers to ${c.references}`]
                          .filter(Boolean)
                          .join('; ')}
                      </td>
                      <td>
                        <RichText>{c.meaning}</RichText>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      {sample !== undefined && (
        <section className="pprob__section sbank-full">
          <h3 className="pprob__h">Example: {sample.name.toLowerCase()} data</h3>
          {dataset(sample)}
        </section>
      )}

      {others.length > 0 && (
        <details className="sbank-more">
          <summary>
            {others.length} more {others.length === 1 ? 'test' : 'tests'} that Submit checks
          </summary>
          {others.map((c) => (
            <section key={c.id} className="sbank-case">
              <h4 className="sbank-h4">{c.name}</h4>
              {dataset(c)}
            </section>
          ))}
        </details>
      )}

      <p className="sbank-note u-measure">
        What this practises: <RichText>{t.objective}</RichText>
      </p>

      <details className="sbank-more">
        <summary>Where this problem comes from</summary>
        {about}
      </details>
    </article>
  );
}
