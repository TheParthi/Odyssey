/**
 * The DSA problem bank's catalogue, parsed from the two checklists the owner supplied.
 *
 * **What the inputs are.** Two PDFs uploaded on 2026-12-06, each a checklist the owner compiled
 * from their own TakeUForward page exports — the PDFs say so on their first page. Their text
 * was extracted with `pdftotext -raw -enc UTF-8` (xpdf 4.06) into `source/*.raw.txt`, line
 * endings normalised to LF and form feeds removed. Nothing else was changed. This module reads
 * those text files and nothing else; it has no network access and needs none.
 *
 * **What it refuses to do.** It does not fill in a missing title, guess a missing difficulty,
 * reassign a topic that looks wrong, or merge two entries because they look alike. Each of
 * those is recorded as a flag on the entry instead, so the coverage report can count them.
 *
 * One file with no imports at all, so the generator can run it under Node's own type
 * stripping and the test can run it under Vitest — the same code against the same bytes.
 */

export type Difficulty = 'Basic' | 'Core' | 'Pro';

export interface TufRow {
  /** The "No." column. Equal to `order` on every row of the supplied PDF; checked in the test. */
  readonly no: number;
  /** The "Source order" column. */
  readonly order: number;
  /** The title exactly as the row shows it, including any leading number. */
  readonly titleAsShown: string;
  readonly difficulty: Difficulty | 'Not shown in export';
  /** The topic heading the row sits under. */
  readonly topic: string;
}

export interface TufSection {
  readonly topic: string;
  /** The count printed in the heading — "Arrays (146 problems)". */
  readonly declared: number;
  readonly rows: ReadonlyArray<TufRow>;
}

export interface TufParse {
  /** From the header line: "Extracted entries 1476 Basic 299 Core 861 Pro 316". */
  readonly declared: { total: number; basic: number; core: number; pro: number };
  readonly sections: ReadonlyArray<TufSection>;
  /** Non-blank lines that were neither a row, a heading nor page furniture. Expected: none. */
  readonly unparsed: ReadonlyArray<string>;
}

const TUF_HEADER = /^Extracted entries (\d+) Basic (\d+) Core (\d+) Pro (\d+)$/;
const TUF_SECTION = /^(\S.*?) \((\d+) problems?\)$/;
const TUF_ROW = /^s (\d+) (.+?) (Basic|Core|Pro|Not shown in export) (\d+)$/;
const TUF_FURNITURE = [
  'TakeUForward',
  'Done No.',
  'Problem checklist',
  'Completed',
  'Difficulty labels',
  'guessed.',
];

export function parseTuf(text: string): TufParse {
  const sections: Array<{ topic: string; declared: number; rows: TufRow[] }> = [];
  const unparsed: string[] = [];
  let declared = { total: 0, basic: 0, core: 0, pro: 0 };
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const h = TUF_HEADER.exec(line);
    if (h !== null) {
      declared = { total: Number(h[1]), basic: Number(h[2]), core: Number(h[3]), pro: Number(h[4]) };
      continue;
    }
    const s = TUF_SECTION.exec(line);
    if (s !== null) {
      sections.push({ topic: s[1] ?? '', declared: Number(s[2]), rows: [] });
      continue;
    }
    const r = TUF_ROW.exec(line);
    const current = sections.at(-1);
    if (r !== null && current !== undefined) {
      current.rows.push({
        no: Number(r[1]),
        titleAsShown: r[2] ?? '',
        difficulty: (r[3] ?? 'Not shown in export') as TufRow['difficulty'],
        order: Number(r[4]),
        topic: current.topic,
      });
      continue;
    }
    if (TUF_FURNITURE.some((f) => line.startsWith(f))) continue;
    unparsed.push(line);
  }
  return { declared, sections, unparsed };
}

export interface A2zEntry {
  /** 1-based position among entries, in the PDF's own order. */
  readonly position: number;
  /** The top-level step the entry sits under — "Arrays", "Graphs". */
  readonly step: string;
  /** The heading directly above it — "FAQs(Medium)", "Theory". */
  readonly section: string;
  readonly titleAsShown: string;
  readonly label: Difficulty | 'Unlabelled';
}

export interface A2zParse {
  /** From the source note: "The export reports 495 total learning items". */
  readonly declaredTotal: number;
  readonly entries: ReadonlyArray<A2zEntry>;
  /** Headings with no entry under them in the supplied PDF. */
  readonly emptySections: ReadonlyArray<{ step: string; section: string }>;
  readonly unparsed: ReadonlyArray<string>;
}

/**
 * The A2Z PDF's top-level steps.
 *
 * The raw text does not distinguish a step heading from a section heading — both are a plain
 * line — and the layout text indents them inconsistently from page to page, so the step names
 * are listed here, copied from the PDF in its order. The test checks every one of them occurs
 * in the source as a heading line, so this list cannot name a step the PDF does not have.
 */
export const A2Z_STEPS: ReadonlyArray<string> = [
  'Beginner Problems',
  'Sorting',
  'Arrays',
  'Hashing',
  'Binary Search',
  '2D Arrays',
  'Strings (Basic and Medium)',
  'Recursion',
  'Linked-List',
  'Bit Manipulation',
  'Greedy Algorithms',
  'Sliding Window / 2 Pointer',
  'Stack / Queues',
  'Binary Trees',
  'Binary Search Trees',
  'Heaps',
  'Graphs',
  'Dynamic Programming',
  'Tries',
  'Maths',
];

/**
 * An entry the PDF prints as a ticked item but which reads as a step heading: what follows it
 * in the PDF is plainly that step's content. It is kept as an entry, flagged, and also starts
 * a step — dropping it would lose a line of the source; not starting a step would file string
 * algorithms under Tries.
 */
export const A2Z_HEADING_LIKE_ENTRIES: ReadonlyArray<string> = ['Strings (Advanced Algo)'];

const A2Z_ENTRY = /^s (.+?) \[(Basic|Core|Pro|Unlabelled in export)\]$/;
const A2Z_DECLARED = /The export reports (\d+) total learning items/;
const A2Z_FURNITURE = [
  'Striver',
  'STRIVER',
  'Complete Master Checklist',
  'Checklist:',
  'shown.',
  'Source note:',
  'preserves all identifiable',
];

export function parseA2z(text: string): A2zParse {
  const lines = text.split('\n');
  const declaredMatch = A2Z_DECLARED.exec(text);
  const declaredTotal = declaredMatch === null ? 0 : Number(declaredMatch[1]);
  const entries: A2zEntry[] = [];
  const unparsed: string[] = [];
  const sectionsSeen: Array<{ step: string; section: string; count: number }> = [];
  let step = '';
  let section = '';
  for (const line of lines) {
    if (line.trim() === '') continue;
    const e = A2Z_ENTRY.exec(line);
    if (e !== null) {
      const title = e[1] ?? '';
      const raw = e[2] ?? 'Unlabelled in export';
      if (A2Z_HEADING_LIKE_ENTRIES.includes(title)) {
        step = title;
        section = title;
      }
      entries.push({
        position: entries.length + 1,
        step,
        section,
        titleAsShown: title,
        label: raw === 'Unlabelled in export' ? 'Unlabelled' : (raw as Difficulty),
      });
      const last = sectionsSeen.at(-1);
      if (last !== undefined) last.count++;
      continue;
    }
    if (A2Z_FURNITURE.some((f) => line.startsWith(f))) continue;
    if (/^[A-Z0-9]/.test(line) && !line.includes('[')) {
      if (A2Z_STEPS.includes(line)) {
        step = line;
        // A step with entries directly under it, before any section heading, files them under
        // the step's own name.
        section = line;
      } else {
        section = line;
      }
      sectionsSeen.push({ step, section, count: 0 });
      continue;
    }
    unparsed.push(line);
  }
  const emptySections = sectionsSeen
    .filter((s) => s.count === 0 && !A2Z_STEPS.includes(s.section))
    .map(({ step: st, section: se }) => ({ step: st, section: se }));
  return { declaredTotal, entries, emptySections, unparsed };
}

/** Lower-case, `&` to `and`, punctuation to single spaces, a leading "12. " number removed. */
export function normaliseTitle(title: string): string {
  return title
    .replace(/^\d+\.\s+/, '')
    .toLowerCase()
    .replaceAll('&', ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** The leading number some titles carry, e.g. 1 in "1. Two Sum"; null when there is none. */
export function titleNumber(title: string): number | null {
  const m = /^(\d+)\.\s+/.exec(title);
  return m === null ? null : Number(m[1]);
}

// ── Canonical records ───────────────────────────────────────────────────────────────────────
/*
 * One canonical record per problem, from the two parsed checklists.
 *
 * **The merge rule is deliberately narrow.** An A2Z entry joins a TakeUForward row only when
 * their titles are equal after `normaliseTitle` — case, punctuation, `&` and a leading number
 * removed, and nothing else. Two titles that merely look alike ("K-th Largest element in an
 * array" against "Kth largest element in an array") are **not** merged; the pair is recorded as
 * a `possible-duplicate` flag for a person to decide, because a wrong merge silently deletes a
 * problem from the bank and a missed one only shows it twice.
 *
 */

/**
 * The visualizer families of brief §7. A problem's family says which kind of picture its
 * execution needs — a grid, a pointer chain, a graph — not how hard it is.
 */
export type Family =
  | 'array'
  | 'search-sort'
  | 'hashing'
  | 'string'
  | 'recursion'
  | 'linked-list'
  | 'stack-queue'
  | 'two-pointer'
  | 'tree'
  | 'heap'
  | 'graph'
  | 'greedy'
  | 'dp'
  | 'bits'
  | 'trie'
  | 'dsu'
  | 'range-tree'
  | 'math';

export type EntryKind = 'problem' | 'theory' | 'bundle' | 'heading';

/**
 * What is unusual about an entry, named rather than fixed.
 *
 * - `title-number-differs` — the TUF title carries a leading number that is not its row number
 *   ("1. Two Sum" on row 2). Kept as shown.
 * - `difficulty-differs` — the two sources label it differently. Both labels are kept.
 * - `topic-looks-like-a-title` — the TUF topic field is a one-problem heading that reads as a
 *   problem title. Kept; not reassigned.
 * - `topic-not-shown` — the TUF export had no topic for this row.
 * - `same-title-twice-in-tuf` — the same normalised title is two TUF rows under two topics.
 *   Kept as two records: whether they are one problem is unknown.
 * - `a2z-ambiguous-match` — an A2Z title equals two TUF rows; the match chose one, by topic.
 * - `a2z-only` — in A2Z, not in TUF.
 * - `possible-duplicate` — a near-identical title elsewhere; see `possibleDuplicateOf`.
 * - `heading-captured-as-entry` — A2Z printed a step heading as a ticked entry.
 * - `added-from-tuf-check` — in neither checklist: found on the TakeUForward site during the
 *   source check (rows `x001`–`x073` of `sources/dsa-sources.jsonl`); see `addedFrom`.
 * - `moved-from-sql-checklist` — on the owner's SQL checklist, but not a database problem, so it
 *   is filed here; see `addedFrom`.
 */
export type Flag =
  | 'title-number-differs'
  | 'difficulty-differs'
  | 'topic-looks-like-a-title'
  | 'topic-not-shown'
  | 'same-title-twice-in-tuf'
  | 'a2z-ambiguous-match'
  | 'a2z-only'
  | 'possible-duplicate'
  | 'heading-captured-as-entry'
  | 'added-from-tuf-check'
  | 'moved-from-sql-checklist';

export interface TufRef {
  readonly no: number;
  readonly order: number;
  readonly titleAsShown: string;
  readonly topic: string;
  readonly difficulty: Difficulty | 'Not shown in export';
}

export interface A2zRef {
  readonly position: number;
  readonly step: string;
  readonly section: string;
  readonly titleAsShown: string;
  readonly label: Difficulty | 'Unlabelled';
}

export interface CatalogueEntry {
  /** `t0001`–`t1476` for a TUF row (its source order), `a001`–`a474` for an A2Z-only entry. */
  readonly id: string;
  /** For display: the title with any leading number removed. The original is on each ref. */
  readonly title: string;
  readonly kind: EntryKind;
  /** TUF topic when there is a TUF row, otherwise the A2Z step. */
  readonly topic: string;
  /**
   * TUF's label when there is a TUF row, otherwise A2Z's. `null` when neither source gives
   * one — it is not guessed.
   */
  readonly difficulty: Difficulty | null;
  readonly tuf: TufRef | null;
  readonly a2z: ReadonlyArray<A2zRef>;
  /**
   * The family the topic suggests. **Derived from the topic, not from the problem** — for an
   * entry with no implementation this is a filing decision, not a claim about its solution.
   */
  readonly suggestedFamily: Family | null;
  readonly flags: ReadonlyArray<Flag>;
  readonly possibleDuplicateOf: ReadonlyArray<string>;
  /**
   * Only on rows that are not DSA checklist rows (`x001`–`x073` from the TakeUForward site check,
   * and rows moved from the SQL checklist): where the row came from, what was seen there, and the
   * date. Absent on every DSA checklist row.
   */
  readonly addedFrom?: AddedFrom;
}

export interface AddedFrom {
  readonly site: string;
  readonly url: string;
  /** In the dataset's own words: how the page was found and what it showed. */
  readonly basis: string;
  /** YYYY-MM-DD, the day the row was checked. */
  readonly checked: string;
}

const TUF_TOPIC_FAMILY: Readonly<Record<string, Family | null>> = {
  Arrays: 'array',
  'Binary Search': 'search-sort',
  'Binary Search Trees': 'tree',
  'Binary Trees': 'tree',
  'Bit Manipulation': 'bits',
  'Dynamic Programming': 'dp',
  'General & N-ary Trees': 'tree',
  Graphs: 'graph',
  'Greedy Algorithms': 'greedy',
  Hashing: 'hashing',
  Heaps: 'heap',
  'Linked List': 'linked-list',
  Mathematics: 'math',
  'Ordered Sets & Maps': 'hashing',
  'Pattern Printing': 'array',
  'Programming Fundamentals': null,
  'Range Data Structures': 'range-tree',
  'Recursion & Backtracking': 'recursion',
  Sorting: 'search-sort',
  'Stack & Queues': 'stack-queue',
  Strings: 'string',
  Tries: 'trie',
};

const A2Z_STEP_FAMILY: Readonly<Record<string, Family | null>> = {
  'Beginner Problems': null,
  Sorting: 'search-sort',
  Arrays: 'array',
  Hashing: 'hashing',
  'Binary Search': 'search-sort',
  '2D Arrays': 'array',
  'Strings (Basic and Medium)': 'string',
  Recursion: 'recursion',
  'Linked-List': 'linked-list',
  'Bit Manipulation': 'bits',
  'Greedy Algorithms': 'greedy',
  'Sliding Window / 2 Pointer': 'two-pointer',
  'Stack / Queues': 'stack-queue',
  'Binary Trees': 'tree',
  'Binary Search Trees': 'tree',
  Heaps: 'heap',
  Graphs: 'graph',
  'Dynamic Programming': 'dp',
  Tries: 'trie',
  'Strings (Advanced Algo)': 'string',
  Maths: 'math',
};

/**
 * Beginner Problems is one A2Z step holding several subjects, so its sections say more than
 * the step does. Used only to choose between two TUF rows with the same title.
 */
const A2Z_SECTION_FAMILY: Readonly<Record<string, Family>> = {
  'Basic Maths': 'math',
  'Basic Arrays': 'array',
  'Basic Hashing': 'hashing',
  'Basic Strings': 'string',
  'Basic Recursion': 'recursion',
};

/** One-problem TUF topics whose name reads as a problem title, not a topic. */
export const TOPICS_THAT_LOOK_LIKE_TITLES: ReadonlyArray<string> = [
  'Employee Register',
  'Identify the Data Structure',
  'Represent the Network',
  'Search comparison counter',
  'Selection Sort Operation Counter',
  'Simulate Recursive Tree Traversal',
  'Update a Key in a BST',
];

const BUNDLE_TITLES = new Set(['easy and medium', 'hard', 'faqs dll']);
const THEORY =
  /theory|introduction|^learn |prerequisite|myth|what are computers|think like|flowchart|dry runs|programming languages|^stl$|collections|libraries|^basic (maths|arrays|hashing|string)$|recursion concepts|implementation using different ds/i;

/** Classify an A2Z entry that has no TUF row. Matched entries are always problems. */
export function classifyA2zOnly(entry: A2zEntry): EntryKind {
  if (A2Z_HEADING_LIKE_ENTRIES.includes(entry.titleAsShown)) return 'heading';
  if (BUNDLE_TITLES.has(normaliseTitle(entry.titleAsShown))) return 'bundle';
  if (THEORY.test(entry.titleAsShown)) return 'theory';
  return 'problem';
}

/** Token-set similarity, for the possible-duplicate flag only. Never used to merge. */
function similarity(a: string, b: string): number {
  const squash = (s: string) =>
    new Set(
      normaliseTitle(s)
        .replace(/\bk th\b/g, 'kth')
        .replace(/\bll\b/g, 'linked list')
        .split(' ')
        .filter((w) => w.length > 0),
    );
  const x = squash(a);
  const y = squash(b);
  let inter = 0;
  for (const w of x) if (y.has(w)) inter++;
  const union = x.size + y.size - inter;
  return union === 0 ? 0 : inter / union;
}

export const DUPLICATE_SIMILARITY = 0.85;

function pad(n: number, w: number): string {
  return String(n).padStart(w, '0');
}

export interface Catalogue {
  readonly entries: ReadonlyArray<CatalogueEntry>;
  /** A2Z position → canonical id, for every A2Z entry. */
  readonly a2zToCanonical: ReadonlyMap<number, string>;
}

export function buildCatalogue(tuf: TufParse, a2z: A2zParse): Catalogue {
  const rows: TufRow[] = tuf.sections.flatMap((s) => [...s.rows]).sort((p, q) => p.order - q.order);
  const byTitle = new Map<string, TufRow[]>();
  for (const r of rows) {
    const k = normaliseTitle(r.titleAsShown);
    byTitle.set(k, [...(byTitle.get(k) ?? []), r]);
  }

  const a2zByRow = new Map<number, A2zRef[]>();
  const ambiguous = new Set<number>();
  const a2zToCanonical = new Map<number, string>();
  const a2zOnly: A2zEntry[] = [];

  for (const e of a2z.entries) {
    const candidates = byTitle.get(normaliseTitle(e.titleAsShown)) ?? [];
    if (candidates.length === 0) {
      a2zOnly.push(e);
      continue;
    }
    // More than one row with this title: prefer the one whose topic family matches the A2Z
    // step's; otherwise the earliest. Either way the choice is flagged.
    const stepFamily = A2Z_SECTION_FAMILY[e.section] ?? A2Z_STEP_FAMILY[e.step] ?? null;
    const chosen =
      candidates.find((c) => (TUF_TOPIC_FAMILY[c.topic] ?? null) === stepFamily) ?? candidates[0];
    if (chosen === undefined) continue;
    if (candidates.length > 1) ambiguous.add(chosen.order);
    const ref: A2zRef = {
      position: e.position,
      step: e.step,
      section: e.section,
      titleAsShown: e.titleAsShown,
      label: e.label,
    };
    a2zByRow.set(chosen.order, [...(a2zByRow.get(chosen.order) ?? []), ref]);
    a2zToCanonical.set(e.position, `t${pad(chosen.order, 4)}`);
  }

  const entries: CatalogueEntry[] = [];
  for (const r of rows) {
    const refs = a2zByRow.get(r.order) ?? [];
    const flags: Flag[] = [];
    const n = titleNumber(r.titleAsShown);
    if (n !== null && n !== r.no) flags.push('title-number-differs');
    const tufDifficulty = r.difficulty === 'Not shown in export' ? null : r.difficulty;
    if (refs.some((a) => a.label !== 'Unlabelled' && tufDifficulty !== null && a.label !== tufDifficulty)) {
      flags.push('difficulty-differs');
    }
    if (TOPICS_THAT_LOOK_LIKE_TITLES.includes(r.topic)) flags.push('topic-looks-like-a-title');
    if (r.topic === 'Not shown in export') flags.push('topic-not-shown');
    if ((byTitle.get(normaliseTitle(r.titleAsShown)) ?? []).length > 1) flags.push('same-title-twice-in-tuf');
    if (ambiguous.has(r.order)) flags.push('a2z-ambiguous-match');
    const firstLabel = refs.find((a) => a.label !== 'Unlabelled')?.label ?? null;
    entries.push({
      id: `t${pad(r.order, 4)}`,
      title: r.titleAsShown.replace(/^\d+\.\s+/, ''),
      kind: 'problem',
      topic: r.topic,
      difficulty: tufDifficulty ?? (firstLabel === 'Unlabelled' ? null : firstLabel),
      tuf: {
        no: r.no,
        order: r.order,
        titleAsShown: r.titleAsShown,
        topic: r.topic,
        difficulty: r.difficulty,
      },
      a2z: refs,
      // A2Z's steps are grouped by technique ("Sliding Window / 2 Pointer") where TUF's topics
      // are grouped by structure ("Arrays"), so A2Z's says more when there is one.
      suggestedFamily:
        refs.map((a) => A2Z_STEP_FAMILY[a.step] ?? null).find((f) => f !== null) ??
        TUF_TOPIC_FAMILY[r.topic] ??
        null,
      flags,
      possibleDuplicateOf: [],
    });
  }

  for (const e of a2zOnly) {
    const kind = classifyA2zOnly(e);
    const id = `a${pad(e.position, 3)}`;
    a2zToCanonical.set(e.position, id);
    const dupes =
      kind === 'problem'
        ? rows
            .filter((r) => similarity(r.titleAsShown, e.titleAsShown) >= DUPLICATE_SIMILARITY)
            .map((r) => `t${pad(r.order, 4)}`)
        : [];
    const flags: Flag[] = ['a2z-only'];
    if (kind === 'heading') flags.push('heading-captured-as-entry');
    if (dupes.length > 0) flags.push('possible-duplicate');
    entries.push({
      id,
      title: e.titleAsShown,
      kind,
      topic: e.step,
      difficulty: e.label === 'Unlabelled' ? null : e.label,
      tuf: null,
      a2z: [
        {
          position: e.position,
          step: e.step,
          section: e.section,
          titleAsShown: e.titleAsShown,
          label: e.label,
        },
      ],
      suggestedFamily: A2Z_STEP_FAMILY[e.step] ?? null,
      flags,
      possibleDuplicateOf: dupes,
    });
  }

  return { entries, a2zToCanonical };
}

/** One row of `sources/dsa-sources.jsonl`, only the fields the catalogue reads. */
interface SourceRow {
  readonly id: string;
  readonly title: string;
  readonly kind: EntryKind;
  readonly topic: string;
  readonly catalogueFlags: ReadonlyArray<string>;
  readonly best: { readonly url: string; readonly site: string; readonly basis: string } | null;
  readonly checked: string;
}

/**
 * The checklist catalogue plus the rows the TakeUForward site check added (`x001`–`x073`):
 * problems in neither checklist PDF, found as TakeUForward pages while checking sources. They
 * are appended after the 1,520 checklist records, in id order, with the page they were found on
 * (`addedFrom`) and no difficulty, because neither checklist gives one.
 */
export function withTufCheckRows(catalogue: Catalogue, sourcesJsonl: string): Catalogue {
  const rows = sourcesJsonl
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as SourceRow)
    .filter((r) => r.catalogueFlags.includes('added-from-TUF-check'))
    .sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const extra: CatalogueEntry[] = rows.map((r) => {
    if (r.best === null) throw new Error(`${r.id}: an added row must name the page it was found on`);
    return {
      id: r.id,
      title: r.title,
      kind: r.kind,
      topic: r.topic,
      difficulty: null,
      tuf: null,
      a2z: [],
      suggestedFamily: null,
      flags: ['added-from-tuf-check'],
      possibleDuplicateOf: [],
      addedFrom: { site: r.best.site, url: r.best.url, basis: r.best.basis, checked: r.checked },
    };
  });
  return { entries: [...catalogue.entries, ...extra], a2zToCanonical: catalogue.a2zToCanonical };
}

/**
 * Rows of the owner's SQL checklist that are not database problems, filed in the DSA bank
 * instead (STATUS 2026-12-07: lc2097 is a graph problem). Facts only, from the SQL checklist and
 * `../sql-bank/source/leetcode-facts.jsonl`.
 */
export const MOVED_FROM_SQL_CHECKLIST: ReadonlyArray<{ readonly id: string; readonly title: string; readonly sqlRow: number; readonly url: string; readonly checked: string }> = [
  { id: 'lc2097', title: 'Valid Arrangement of Pairs', sqlRow: 93, url: 'https://leetcode.com/problems/valid-arrangement-of-pairs/', checked: '2026-12-07' },
];

/** The catalogue plus the rows moved from the SQL checklist, appended after everything else. */
export function withSqlChecklistMoves(catalogue: Catalogue): Catalogue {
  const extra: CatalogueEntry[] = MOVED_FROM_SQL_CHECKLIST.map((m) => ({
    id: m.id,
    title: m.title,
    kind: 'problem',
    topic: 'Moved from the SQL checklist',
    difficulty: null,
    tuf: null,
    a2z: [],
    suggestedFamily: null,
    flags: ['moved-from-sql-checklist'],
    possibleDuplicateOf: [],
    addedFrom: {
      site: 'LeetCode',
      url: m.url,
      basis: `row ${String(m.sqlRow)} of the owner's SQL checklist; its LeetCode page, opened in the owner's browser, describes an algorithm task, not a database problem`,
      checked: m.checked,
    },
  }));
  return { entries: [...catalogue.entries, ...extra], a2zToCanonical: catalogue.a2zToCanonical };
}

/**
 * The generated module's text. A JSON string parsed at load, rather than a TypeScript literal:
 * 1,594 records as a literal would make the type checker infer and carry one enormous type for
 * no benefit, and the shape is checked by the test instead.
 */
export function renderGenerated(catalogue: Catalogue): string {
  const json = JSON.stringify(catalogue.entries);
  return [
    '// GENERATED by scripts/dsa-bank/build-catalogue.mjs from source/*.raw.txt and sources/dsa-sources.jsonl. Do not edit.',
    '// catalogue.test.ts fails if this file differs from what the script would write.',
    "import type { CatalogueEntry } from './catalogue-source.js';",
    '',
    `export const CATALOGUE: ReadonlyArray<CatalogueEntry> = JSON.parse(${JSON.stringify(json)}) as ReadonlyArray<CatalogueEntry>;`,
    '',
  ].join('\n');
}
