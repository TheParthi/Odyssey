/**
 * Cross-checking the checklist's source references against an independent index.
 *
 * LeetCode refuses automated requests (HTTP 403 to its public problem list, 2026-12-07) and
 * TakeUForward's SQL problems are not publicly indexed, so no source page has been OPENED. What
 * can be checked is the checklist's LeetCode number against a published index of LeetCode's own
 * problem list: `kaysss/leetcode-problem-set` on Hugging Face (MIT licence), whose README gives
 * the link rule `https://leetcode.com/problems/{titleSlug}/`. The rows used are copied into
 * `source/leetcode-index.extract.csv` with their provenance, so this check runs offline.
 *
 * A match means: the number exists, it is a Database problem in that index, and the index's
 * difficulty agrees with the one the checklist prints. It is evidence that the number was
 * transcribed correctly and which problem it names — not a person reading the page, which stays
 * pending. A LeetCode link appears in Odyssey only for a match, and is labelled as coming from
 * the index.
 */
import type { SqlCatalogueEntry } from './catalogue-source.js';

export interface IndexRow {
  readonly number: number;
  readonly title: string;
  readonly slug: string;
  readonly difficulty: string;
  readonly paidOnly: boolean;
  readonly tags: ReadonlyArray<string>;
}

export type RefStatus =
  /** Found in the index, and its difficulty agrees (or the checklist prints none). */
  | 'index-match'
  /** Found in the index but the difficulty differs: needs a person. */
  | 'index-conflict'
  /** The number is newer than the index (or absent from it). */
  | 'not-in-index'
  /** TakeUForward: no public index exists to check against. */
  | 'no-public-index';

export interface SourceRef {
  readonly platform: 'TakeUForward' | 'LeetCode';
  readonly number: number;
  /** As the checklist prints it; null when it prints none. */
  readonly printedDifficulty: string | null;
  readonly status: RefStatus;
  /** Present for an index match or conflict. */
  readonly indexTitle?: string;
  readonly url?: string;
  readonly indexDifficulty?: string;
  readonly paidOnly?: boolean;
  /** True when the checklist's own title is worded differently from the index's. */
  readonly titleDiffers?: boolean;
}

export interface SourceCheck {
  readonly id: string;
  readonly refs: ReadonlyArray<SourceRef>;
}

export const INDEX_NAME = 'kaysss/leetcode-problem-set (Hugging Face, MIT), data.csv retrieved 2026-12-07';

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let f = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      out.push(f);
      f = '';
    } else f += c;
  }
  out.push(f);
  return out;
}

/** Read the extract: `#` lines are provenance, then a header, then one row per problem. */
export function parseIndex(text: string): IndexRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0 && !l.startsWith('#'));
  const header = parseCsvLine(lines[0] ?? '');
  const at = (name: string) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`index has no column ${name}`);
    return i;
  };
  const [n, t, s, d, p, g] = ['frontendQuestionId', 'title', 'titleSlug', 'difficulty', 'paidOnly', 'topicTags'].map(at) as [number, number, number, number, number, number];
  return lines.slice(1).map((l) => {
    const r = parseCsvLine(l);
    return {
      number: Number(r[n]),
      title: r[t] ?? '',
      slug: r[s] ?? '',
      difficulty: r[d] ?? '',
      paidOnly: r[p] === 'True',
      tags: [...(r[g] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1] ?? ''),
    };
  });
}

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function crossCheck(catalogue: ReadonlyArray<SqlCatalogueEntry>, index: ReadonlyArray<IndexRow>): SourceCheck[] {
  const byNumber = new Map(index.map((r) => [r.number, r]));
  return catalogue.map((e) => ({
    id: e.id,
    refs: e.sources.map((src): SourceRef => {
      const base = { platform: src.platform, number: src.number, printedDifficulty: src.difficulty } as const;
      if (src.platform === 'TakeUForward') return { ...base, status: 'no-public-index' };
      const r = byNumber.get(src.number);
      if (r === undefined) return { ...base, status: 'not-in-index' };
      return {
        ...base,
        status: src.difficulty === null || r.difficulty === src.difficulty ? 'index-match' : 'index-conflict',
        indexTitle: r.title,
        url: `https://leetcode.com/problems/${r.slug}/`,
        indexDifficulty: r.difficulty,
        paidOnly: r.paidOnly,
        titleDiffers: norm(r.title) !== norm(e.title),
      };
    }),
  }));
}

/** The rows of the full index the checklist uses, for the committed extract. */
export function extractFor(catalogue: ReadonlyArray<SqlCatalogueEntry>, index: ReadonlyArray<IndexRow>): IndexRow[] {
  const wanted = new Set(catalogue.flatMap((e) => e.sources.filter((s) => s.platform === 'LeetCode').map((s) => s.number)));
  return index.filter((r) => wanted.has(r.number)).sort((a, b) => a.number - b.number);
}

const csvField = (v: string) => (/[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function renderExtract(rows: ReadonlyArray<IndexRow>): string {
  const head = [
    `# Rows of ${INDEX_NAME}`,
    '# https://huggingface.co/datasets/kaysss/leetcode-problem-set — only the LeetCode numbers the checklist cites.',
    '# Regenerate: node scripts/sql-bank/build-source-check.mjs --from <downloaded data.csv>',
    'frontendQuestionId,title,titleSlug,difficulty,paidOnly,topicTags',
  ];
  const body = rows.map((r) =>
    [String(r.number), csvField(r.title), r.slug, r.difficulty, r.paidOnly ? 'True' : 'False', csvField(`[${r.tags.map((t) => `'${t}'`).join(', ')}]`)].join(','),
  );
  return [...head, ...body].join('\n') + '\n';
}

export function renderGenerated(checks: ReadonlyArray<SourceCheck>): string {
  return [
    '// GENERATED by scripts/sql-bank/build-source-check.mjs from source/leetcode-index.extract.csv. Do not edit.',
    '// source-check.test.ts fails if this file differs from what the script would write.',
    "import type { SourceCheck } from './source-check.js';",
    '',
    `export const SOURCE_CHECKS: ReadonlyArray<SourceCheck> = JSON.parse(${JSON.stringify(JSON.stringify(checks))});`,
    '',
  ].join('\n');
}
