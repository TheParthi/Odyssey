import { difficultyFrom } from '../problem/difficulty.js';
import type { Studio } from './model/attempts.js';

const isEasy = (sourceWord: string | null | undefined): boolean => difficultyFrom(sourceWord ?? null).tier === 1;

/**
 * The real catalogue order of each studio that has problems, loaded on demand.
 *
 * Each loader is a dynamic import, so a studio home downloads its own list (DSA's is large) only
 * when it is opened, and the shell's entry chunk carries none of them. Order is exactly the
 * order the studio's own list shows; `nextRecommended` walks it and invents nothing.
 */

export interface CatalogueItem {
  readonly id: string;
  readonly title: string;
  /** The source grades this one Easy: what a learner with nothing passed yet is offered first. */
  readonly easy?: boolean;
}

export const PRACTICE_STUDIOS = ['dsa', 'sql', 'system-design', 'lld'] as const;
export type PracticeStudio = (typeof PRACTICE_STUDIOS)[number];

export const isPracticeStudio = (s: string): s is PracticeStudio => (PRACTICE_STUDIOS as ReadonlyArray<string>).includes(s);

export const STUDIO_NAME: Readonly<Record<PracticeStudio, string>> = {
  dsa: 'Data Structures',
  sql: 'SQL',
  'system-design': 'System Design',
  lld: 'Low-Level Design',
};

/** What the catalogue holds, in words, for "next in this list". */
export const LIST_NAME: Readonly<Record<PracticeStudio, string>> = {
  dsa: 'the DSA problem bank',
  sql: 'the SQL problem bank',
  'system-design': 'the 18 interview prompts',
  lld: 'the LLD problem bank',
};

export function loadCatalogue(studio: PracticeStudio): Promise<ReadonlyArray<CatalogueItem>> {
  switch (studio) {
    // DSA and SQL: only problems with a workspace, so "next" is always something the learner can
    // actually open and solve. (Catalogued-only rows stay in the bank, marked as such.)
    case 'dsa':
      return Promise.all([import('../content/dsa-bank/catalogue.generated.js'), import('@odyssey/engine-dsa/algo')]).then(([m, algo]) =>
        m.CATALOGUE.filter((e) => e.kind === 'problem' && algo.ALGORITHM_FOR_PROBLEM.has(e.id)).map((e) => ({ id: e.id, title: e.title, easy: isEasy(e.difficulty) })),
      );
    case 'sql':
      return Promise.all([import('../content/sql-bank/catalogue.generated.js'), import('../studios/sql/bank/status.js')]).then(([m, st]) =>
        m.SQL_CATALOGUE.filter((e) => st.PROBLEM_FOR_ENTRY.has(e.id)).map((e) => ({ id: e.id, title: e.title, easy: isEasy(e.sources.find((x) => x.difficulty !== null)?.difficulty) })),
      );
    case 'lld':
      return import('@odyssey/engine-lld').then((m) =>
        [...m.lldBank.LLD_BANK].sort((a, b) => a.source.number - b.source.number).map((p) => ({ id: p.id, title: p.source.title })),
      );
    case 'system-design':
      return import('@odyssey/engine-sysdesign').then((m) => m.sdInterview.INTERVIEW.map((p) => ({ id: p.id, title: p.source.title })));
  }
}

/** The lesson-route segment that opens one problem in its studio, matching each bank's own router. */
export function problemRoute(studio: PracticeStudio, id: string): string {
  // System Design holds two kinds: bank problems (`sd-NNN`) and interview prompts (`sdi-NN`).
  return studio === 'system-design' && !id.startsWith('sd-') ? `interview-${id}` : `problem-${id}`;
}

/**
 * Titles of things that can be attempted but are not part of the studio's "next" order: System
 * Design's implementation problems, next to the interview prompts its catalogue walks.
 */
export function extraTitles(studio: PracticeStudio): Promise<ReadonlyArray<CatalogueItem>> {
  if (studio !== 'system-design') return Promise.resolve([]);
  return import('@odyssey/engine-sysdesign').then((m) => m.sdBank.BANK.map((p) => ({ id: p.id, title: p.source.title })));
}

/** The list route of each studio's catalogue. */
export function listRoute(studio: PracticeStudio): string {
  return studio === 'system-design' ? 'interview' : 'bank';
}

/** Sync access to the catalogue once loaded, keyed by studio; shared across components. */
const cache = new Map<PracticeStudio, Promise<ReadonlyArray<CatalogueItem>>>();
export function catalogue(studio: PracticeStudio): Promise<ReadonlyArray<CatalogueItem>> {
  let p = cache.get(studio);
  if (p === undefined) {
    p = loadCatalogue(studio);
    // A failed download is not cached, so "Try again" really tries again.
    p.catch(() => cache.delete(studio));
    cache.set(studio, p);
  }
  return p;
}

export type { Studio };
