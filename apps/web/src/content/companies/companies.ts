/**
 * Which companies asked a problem, and where that is on record.
 *
 * Two kinds of evidence, and nothing else (`source/*.json`, built by scripts/companies/build.mjs):
 *   - `report`: a candidate's own public account that names the company and the problem.
 *   - `list`: a public question list that prints the company beside the problem.
 * Every entry links the exact place that says so. A problem with neither has no entry: "no record"
 * is not "never asked", and the screen says so. Company tags that a site sells, or that its terms
 * do not let a program collect, are not used, whoever re-published them.
 */
import { ASKED_DATA } from './companies.generated.js';

/** What the company mainly does. `product` is what learners call a product-based company. */
export type CompanyKind = 'product' | 'finance' | 'service' | 'other';

export interface Company {
  readonly id: string;
  readonly name: string;
  readonly kind: CompanyKind;
}

export interface AskedBy {
  readonly company: Company;
  /** Candidates' own accounts that name this company and this problem. */
  readonly reports: ReadonlyArray<string>;
  /** Public question lists that print this company beside this problem. */
  readonly lists: ReadonlyArray<string>;
}

export interface AskedData {
  readonly checked: string;
  readonly companies: ReadonlyArray<Company>;
  readonly sources: ReadonlyArray<{ readonly kind: 'report' | 'list'; readonly base: string }>;
  /** Problem key (`dsa:t0002`) to company index and its links: source index, place in that source. */
  readonly asked: Readonly<Record<string, ReadonlyArray<readonly [number, ReadonlyArray<readonly [number, string]>]>>>;
}

export type Bank = 'dsa' | 'sql' | 'sd' | 'lld';

/** The day the public sources were read. */
export const COMPANIES_CHECKED = ASKED_DATA.checked;

const KIND_RANK: Readonly<Record<CompanyKind, number>> = { product: 0, finance: 1, service: 2, other: 3 };
const NONE: ReadonlyArray<AskedBy> = [];
const cache = new Map<string, ReadonlyArray<AskedBy>>();

function read(key: string): ReadonlyArray<AskedBy> {
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const rows = (ASKED_DATA.asked[key] ?? []).flatMap(([i, links]): AskedBy[] => {
    const company = ASKED_DATA.companies[i];
    const of = (kind: 'report' | 'list') => links.flatMap(([s, at]) => (ASKED_DATA.sources[s]?.kind === kind ? [ASKED_DATA.sources[s].base + at] : []));
    return company === undefined ? [] : [{ company, reports: of('report'), lists: of('list') }];
  });
  cache.set(key, rows.length === 0 ? NONE : order(rows));
  return cache.get(key) ?? NONE;
}

/** Product-based companies first, then the ones with most reports, then by name. */
function order(rows: ReadonlyArray<AskedBy>): ReadonlyArray<AskedBy> {
  return [...rows].sort(
    (a, b) => KIND_RANK[a.company.kind] - KIND_RANK[b.company.kind] || b.reports.length - a.reports.length || b.lists.length - a.lists.length || a.company.name.localeCompare(b.company.name),
  );
}

/** Every company on record for the problem ids a row stands for; one entry per company. */
export function askedBy(bank: Bank, ids: ReadonlyArray<string>): ReadonlyArray<AskedBy> {
  if (ids.length === 1) return read(`${bank}:${ids[0] ?? ''}`);
  const merged = new Map<string, AskedBy>();
  for (const id of ids) {
    for (const a of read(`${bank}:${id}`)) {
      const had = merged.get(a.company.id);
      merged.set(a.company.id, had === undefined ? a : { company: a.company, reports: [...new Set([...had.reports, ...a.reports])], lists: [...new Set([...had.lists, ...a.lists])] });
    }
  }
  return order([...merged.values()]);
}

/** The filter's first option: every company of the `product` kind at once. */
export const ANY_PRODUCT = 'Any product-based company';

/** A list row's company names, and the values its Company filter matches. */
export function companyFields(bank: Bank, ids: ReadonlyArray<string>): { companies?: ReadonlyArray<string>; tags?: { company: ReadonlyArray<string> } } {
  const rows = askedBy(bank, ids);
  if (rows.length === 0) return {};
  const names = rows.map((r) => r.company.name);
  return { companies: names, tags: { company: rows.some((r) => r.company.kind === 'product') ? [ANY_PRODUCT, ...names] : names } };
}

/** The Company filter's options: any product-based company, then the companies with most problems. */
export function companyFilter(items: ReadonlyArray<{ readonly companies?: ReadonlyArray<string> }>) {
  const n = new Map<string, number>();
  for (const i of items) for (const c of i.companies ?? []) n.set(c, (n.get(c) ?? 0) + 1);
  const names = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
  return { key: 'company', legend: 'Asked at', find: 'Find a company', order: [ANY_PRODUCT, ...names] };
}
