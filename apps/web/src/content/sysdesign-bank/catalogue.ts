/**
 * The System Design problem catalogue: every row of the owner's checklist, parsed from
 * `source/system-design-checklist.transcribed.txt` and nothing else, with a status per problem.
 *
 * **What it refuses to do.** It invents no URL, no statement and no difficulty. Original
 * numbers, titles, topics, difficulty, Premium markers and section order are kept as printed;
 * the stable internal id (`sd-001`, `sdi-01`) is separate from the source number because the
 * source numbering is not sequential across sections.
 *
 * **Status** follows the System Design brief §12. A row is only as far along as the evidence:
 * `built` problems are the ones in the engine's bank, whose cases, trace and explanations are
 * machine-checked (`bank.conformance.test.ts`); nothing is `released`, because release needs a
 * human educational review that has not happened. Premium-marked rows are built as Odyssey
 * originals inspired by the topic (owner rule of 2026-12-07): never a version of the locked
 * original, so they can never be source-verified against it.
 *
 * Plain parsing, no imports, so it runs under Vitest and in the browser alike.
 */

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface ImplementationRow {
  readonly kind: 'implementation';
  /** Stable internal id: `sd-` + the source number padded to three digits. */
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly section: string;
  /** Position of the section in the source, from 0. */
  readonly sectionIndex: number;
  readonly topics: ReadonlyArray<string>;
  readonly difficulty: Difficulty;
  readonly access: 'free' | 'premium';
}

export interface InterviewRow {
  readonly kind: 'interview';
  /** Stable internal id: `sdi-` + the prompt number padded to two digits. */
  readonly id: string;
  /** As printed: I1 … I18. */
  readonly label: string;
  readonly title: string;
}

export interface SysCatalogue {
  readonly declared: { implementation: number; interview: number; easy: number; medium: number; hard: number; premium: number };
  readonly sections: ReadonlyArray<{ heading: string; declared: number; rows: number }>;
  readonly implementation: ReadonlyArray<ImplementationRow>;
  readonly interview: ReadonlyArray<InterviewRow>;
  readonly unparsed: ReadonlyArray<string>;
}

const HEADER = /^# Header as printed: Implementation problems (\d+) · Interview prompts (\d+) · Easy (\d+) · Medium (\d+) · Hard (\d+) · Premium-marked (\d+)\.$/;
const SECTION = /^## (.+) \((\d+)\)$/;
const ROW = /^(\d+)\|([^|]+)\|([^|]+)\|(Easy|Medium|Hard)\|(—|Premium)$/;
const PROMPT = /^I(\d+)\|(.+)$/;
const INTERVIEW_SECTION = 'System Design Interview Questions';

export function parseSysChecklist(text: string): SysCatalogue {
  const declared = { implementation: 0, interview: 0, easy: 0, medium: 0, hard: 0, premium: 0 };
  const sections: Array<{ heading: string; declared: number; rows: number }> = [];
  const implementation: ImplementationRow[] = [];
  const interview: InterviewRow[] = [];
  const unparsed: string[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (line.trim() === '') continue;
    const h = HEADER.exec(line);
    if (h !== null) {
      declared.implementation = Number(h[1]); declared.interview = Number(h[2]);
      declared.easy = Number(h[3]); declared.medium = Number(h[4]); declared.hard = Number(h[5]); declared.premium = Number(h[6]);
      continue;
    }
    if (line.startsWith('#') && !line.startsWith('## ')) continue;
    const s = SECTION.exec(line);
    if (s !== null) {
      sections.push({ heading: s[1] ?? '', declared: Number(s[2]), rows: 0 });
      continue;
    }
    const current = sections.at(-1);
    if (current === undefined) { unparsed.push(line); continue; }
    if (current.heading === INTERVIEW_SECTION) {
      const p = PROMPT.exec(line);
      if (p === null) { unparsed.push(line); continue; }
      current.rows++;
      interview.push({ kind: 'interview', id: `sdi-${(p[1] ?? '').padStart(2, '0')}`, label: `I${p[1] ?? ''}`, title: (p[2] ?? '').trim() });
      continue;
    }
    const r = ROW.exec(line);
    if (r === null) { unparsed.push(line); continue; }
    current.rows++;
    const number = Number(r[1]);
    implementation.push({
      kind: 'implementation',
      id: `sd-${String(number).padStart(3, '0')}`,
      number,
      title: (r[2] ?? '').trim(),
      section: current.heading,
      sectionIndex: sections.length - 1,
      topics: (r[3] ?? '').split(',').map((t) => t.trim()),
      difficulty: r[4] as Difficulty,
      access: r[5] === 'Premium' ? 'premium' : 'free',
    });
  }
  return { declared, sections, implementation, interview, unparsed };
}

/**
 * The brief's §12 states, in order. A row reports the furthest state its evidence supports;
 * the states a built problem has *not* reached are listed with it so nothing is implied.
 */
export const STATES = [
  'catalogued',
  'source-verified',
  'statement-available',
  'explanation-complete',
  'model-implemented',
  'tests-passing',
  'trace-implemented',
  'visualization-verified',
  'playground-verified',
  'educational-review-pending',
  'released',
] as const;
export type State = (typeof STATES)[number];

export interface RowStatus {
  /** States reached, in order. */
  readonly reached: ReadonlyArray<State>;
  /** Why the next state is not reached. */
  readonly blockedBy: string;
}

/**
 * Status for one implementation row. `built` is whether the engine's bank holds it.
 * Source verification is false for every row: no page has been opened by a person.
 */
export function statusOf(row: ImplementationRow, built: boolean): RowStatus {
  if (!built) {
    return {
      reached: ['catalogued'],
      blockedBy: row.access === 'premium'
        ? 'Premium-marked: queued as an Odyssey original inspired by the topic (owner rule 2026-12-07).'
        : 'Not built yet — queued for a later batch.',
    };
  }
  if (row.access === 'premium') {
    return {
      reached: ['catalogued', 'statement-available', 'explanation-complete', 'model-implemented', 'tests-passing', 'trace-implemented'],
      blockedBy: 'Odyssey original inspired by a Premium-marked title: it can never be source-verified against the original; human educational review not done.',
    };
  }
  return {
    // Explanation and trace are machine-checked for consistency; teaching quality is not.
    reached: ['catalogued', 'statement-available', 'explanation-complete', 'model-implemented', 'tests-passing', 'trace-implemented'],
    blockedBy: 'Not source-verified (statement interpreted from the title); human educational review not done.',
  };
}
