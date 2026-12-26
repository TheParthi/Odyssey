import { askedBy, COMPANIES_CHECKED, type Bank, type CompanyKind } from '../content/companies/companies.js';
import { companyLogo } from '../content/companies/logos.js';
import { creditsRoute } from './creditSources.js';
import { CompanyLogo } from './CompanyLogo.js';
import './CompaniesAsked.css';

/** Companies on the closed line, as logos where there is one; the rest are a count, and all are inside. */
const SHOWN = 4;

const KIND_LABEL: Readonly<Record<CompanyKind, string>> = { product: 'Product-based', finance: 'Finance', service: 'Service-based', other: 'Other industry' };

/**
 * Which companies asked this problem, one line that opens to the proof: each company with the
 * public pages that say so. No site is named here (owner, 2026-12-11); each link goes to the page
 * and the sites are credited on `#/credits`.
 */
export function CompaniesAsked({ bank, ids }: { bank: Bank; ids: ReadonlyArray<string> }) {
  const rows = askedBy(bank, ids);
  if (rows.length === 0) return <p className="pasked pasked--none">No public record found of a company asking this.</p>;
  const shown = rows.slice(0, SHOWN).map((r) => r.company.name);
  const product = rows.filter((r) => r.company.kind === 'product').length;
  const more = rows.length - shown.length;
  return (
    <details className="pasked">
      <summary className="pasked__sum">
        <span className="pasked__label">Asked at</span>
        {shown.map((n, i) => {
          const last = i === shown.length - 1;
          return (
            <span key={n} className="pasked__co">
              {' '}
              <CompanyLogo name={n} titled />
              <span className={companyLogo(n) === undefined ? undefined : 'u-visually-hidden'}>
                {n}
                {!last && ','}
              </span>
            </span>
          );
        })}
        {more > 0 && ` and ${String(more)} more`}
      </summary>
      {product > 0 && (
        <p className="pasked__note">
          {product === rows.length ? (product === 1 ? 'It is a product-based company.' : `All ${String(product)} are product-based companies.`) : `${String(product)} of these ${String(rows.length)} ${product === 1 ? 'is a product-based company' : 'are product-based companies'}.`}
        </p>
      )}
      <ul className="pasked__list">
        {rows.map((r) => (
          <li key={r.company.id} className="pasked__row">
            <span className="pasked__logo">
              <CompanyLogo name={r.company.name} />
            </span>
            <span className="pasked__name">
              {r.company.name}
              <span className="pasked__kind">{KIND_LABEL[r.company.kind]}</span>
            </span>
            <span className="pasked__proof">
              {[...r.reports.map((url) => ({ url, what: 'Interview report' })), ...r.lists.map((url) => ({ url, what: 'Question list' }))].map((l, i, all) => {
                const same = all.filter((x) => x.what === l.what);
                const n = same.length > 1 ? ` ${String(same.indexOf(l) + 1)}` : '';
                return (
                  <a key={`${l.what}${l.url}`} className="pasked__link" href={l.url} target="_blank" rel="noreferrer noopener">
                    {l.what}
                    {n}
                    <span className="u-visually-hidden"> for {r.company.name}, opens in a new tab</span>
                  </a>
                );
              })}
            </span>
          </li>
        ))}
      </ul>
      <p className="pasked__note u-measure">
        An interview report is a candidate's own account; a question list is a public collection that names the company, and may be second-hand. Both were read on {COMPANIES_CHECKED}. Companies change their questions, so treat this as a guide.{' '}
        <a className="pasked__link" href={creditsRoute('company-reports')}>
          Where the company names come from
        </a>
      </p>
    </details>
  );
}
