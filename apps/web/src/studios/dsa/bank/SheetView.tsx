import { ALGORITHM_FOR_PROBLEM, LESSONS } from '@odyssey/engine-dsa/algo';
import { Button } from '@odyssey/ui';
import { useMemo } from 'react';
import { CATALOGUE } from '../../../content/dsa-bank/catalogue.generated.js';
import { companyFields, companyFilter } from '../../../content/companies/companies.js';
import { creditsRoute } from '../../../app/creditSources.js';
import { TIER_LABELS } from '../../../app/lists/difficulty.js';
import { ListPage } from '../../../app/lists/ListPage.js';
import type { ListItem, ListSource } from '../../../app/lists/types.js';
import { BANK_KEY } from './bankStore.js';
import { DSA_TOPIC_ORDER, dsaDifficulty, dsaLanguages, dsaTopicOf } from './lists.js';
// `?raw`, like the sheet's completeness test, so this typechecks with the browser's types. The
// sheet is ~330 KB of JSON; this module is its own chunk, loaded only on `#/dsa/sheet`.
import sheetRaw from '../../../content/dsa-bank/sources/odyssey-sheet.json?raw';
import type { useBank } from './bankStore.js';

interface SheetItem {
  readonly position: number;
  readonly step: string;
  readonly section: string;
  readonly title: string;
  readonly kind: 'problem' | 'learning';
  readonly catalogueIds: ReadonlyArray<string>;
  readonly tufPremium: boolean;
  readonly access: 'free' | 'locked' | null;
  readonly links: Readonly<Record<string, string>>;
}
interface Sheet {
  readonly name: string;
  readonly credit: string;
  readonly source: { readonly url: string; readonly read: string };
  readonly counts: { readonly items: number; readonly problems: number; readonly learning: number; readonly steps: number; readonly contestsOmitted: number };
  readonly items: ReadonlyArray<SheetItem>;
}

export const SHEET = JSON.parse(sheetRaw) as Sheet;

interface Section {
  readonly name: string;
  readonly items: ReadonlyArray<SheetItem>;
}
interface Step {
  readonly number: number;
  readonly name: string;
  readonly sections: ReadonlyArray<Section>;
  readonly items: ReadonlyArray<SheetItem>;
}

/** Steps and sections in sheet order, as the file lists them. */
export function groupSheet(items: ReadonlyArray<SheetItem>): ReadonlyArray<Step> {
  const steps: { number: number; name: string; sections: { name: string; items: SheetItem[] }[]; items: SheetItem[] }[] = [];
  for (const item of items) {
    let step = steps[steps.length - 1];
    if (step === undefined || step.name !== item.step) {
      step = { number: steps.length + 1, name: item.step, sections: [], items: [] };
      steps.push(step);
    }
    let section = step.sections[step.sections.length - 1];
    if (section === undefined || section.name !== item.section) {
      section = { name: item.section, items: [] };
      step.sections.push(section);
    }
    section.items.push(item);
    step.items.push(item);
  }
  return steps;
}

const LESSON_IDS: ReadonlySet<string> = new Set(LESSONS.flatMap((l) => l.catalogueIds));

/** The catalogue id whose Odyssey page holds this item's workspace or lesson, if one is built. */
export function builtTarget(item: SheetItem): string | null {
  const known = item.catalogueIds.find((id) => (item.kind === 'learning' ? LESSON_IDS.has(id) : ALGORITHM_FOR_PROBLEM.has(id)));
  return known ?? null;
}

const BY_ID = new Map(CATALOGUE.map((e) => [e.id, e]));

/** The sheet as list rows: steps, then sections, in the sheet's own order. */
export function sheetItems(): ReadonlyArray<ListItem> {
  return SHEET.items.map((item): ListItem => {
    const target = builtTarget(item);
    const entry = item.catalogueIds.map((id) => BY_ID.get(id)).find((e) => e !== undefined);
    const lesson = item.kind === 'learning';
    const tuf = item.links.tuf;
    return {
      id: `pos-${String(item.position)}`,
      markIds: item.catalogueIds,
      title: item.title,
      number: item.position,
      groupPath: [item.step, item.section],
      difficulty: lesson ? { tier: null, label: null } : dsaDifficulty(entry),
      ...(lesson ? { kindLabel: 'Lesson' } : {}),
      topics: entry === undefined ? [] : [dsaTopicOf(entry)],
      open: target !== null ? { kind: 'odyssey', route: target } : tuf !== undefined ? { kind: 'external', url: tuf, site: 'TakeUForward' } : { kind: 'odyssey', route: item.catalogueIds[0] ?? '' },
      workspace: lesson ? 'n/a' : target !== null ? 'built' : 'missing',
      languages: lesson || target === null ? [] : dsaLanguages(target),
      ...(lesson ? {} : companyFields('dsa', item.catalogueIds)),
      ...(target !== null && tuf !== undefined ? { source: { url: tuf, site: 'TakeUForward' } } : {}),
    };
  });
}

/**
 * The Odyssey Sheet: all 495 positions in the source sheet's order, step by step. Each item opens
 * its Odyssey page when one is built, and otherwise the source page.
 *
 * The credit used to be printed here in full. It is not dropped: the owner asked (2026-12-11) for
 * the source's name off the practice screens and into one Credits page, so the sheet's credit,
 * what was taken from it, the licence position and the link are at `#/credits/a2z-sheet` — and the
 * line below opens it.
 */
export function SheetView({
  bank,
  onOpen,
  onBank,
}: {
  bank: ReturnType<typeof useBank>;
  onOpen: (catalogueId: string) => void;
  onBank: () => void;
}) {
  const items = useMemo(sheetItems, []);
  const problems = SHEET.counts.problems;
  const source: ListSource = useMemo(
    () => ({
      key: BANK_KEY,
      title: SHEET.name,
      noun: 'positions',
      numbered: true,
      items,
      tierLabels: TIER_LABELS,
      filters: { topic: true, language: true },
      topicOrder: DSA_TOPIC_ORDER,
      tagFilters: [companyFilter(items)],
      sourceUrl: { url: SHEET.source.url, label: 'Open the live source sheet' },
      passedCount: items.filter((i) => i.markIds.some((id) => bank.state.passed[id] !== undefined)).length,
      coverageLegend: (built) => `${String(built)} of ${String(problems)} problems open an Odyssey workspace; the ${String(SHEET.counts.learning)} lessons open Odyssey's lesson page.`,
      description: (
        <>
          <p className="bsheet__credit">
            The sequence of this sheet — its {SHEET.counts.steps} steps, their sections and the order of every position — is taken from a published sheet, read on {SHEET.source.read}; the problem statements are Odyssey's own.{' '}
            <a className="bprob__link" href={creditsRoute('a2z-sheet')}>
              Sources and credits
            </a>
          </p>
          <p>
            {SHEET.counts.items} positions in {SHEET.counts.steps} steps: {SHEET.counts.problems} problems and {SHEET.counts.learning} lessons, in the sheet's own order.
          </p>
        </>
      ),
      about: (
        <>
          <p>
            The sheet's {SHEET.counts.contestsOmitted} contest entries are left out. Difficulty is shown on one scale — Easy, Medium, Hard — worked out from the word the source printed, which is kept in the record. A tick is your own claim; a pass is recorded only when every test ran green in this browser.
          </p>
        </>
      ),
    }),
    [items, problems, bank.state.passed],
  );
  return (
    <ListPage
      source={source}
      bank={bank}
      onOpen={onOpen}
      actions={
        <Button onClick={onBank}>
          Open the whole problem bank
        </Button>
      }
    />
  );
}
