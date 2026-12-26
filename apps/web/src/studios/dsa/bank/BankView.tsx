import { ALGORITHM_FOR_PROBLEM } from '@odyssey/engine-dsa/algo';
import { creditsRoute } from '../../../app/creditSources.js';
import { Button } from '@odyssey/ui';
import { useMemo } from 'react';
import { TIER_LABELS } from '../../../app/lists/difficulty.js';
import { ListPage } from '../../../app/lists/ListPage.js';
import type { ListItem, ListSource } from '../../../app/lists/types.js';
import { companyFields, companyFilter } from '../../../content/companies/companies.js';
import type { CatalogueEntry } from '../../../content/dsa-bank/catalogue-source.js';
import { BANK_KEY, type useBank } from './bankStore.js';
import { DSA_TIER, dsaDifficulty, dsaLanguages, dsaTopicOf, dsaTopicRank } from './lists.js';

/** Topic, then the difficulty on Odyssey's one scale. Topics in the order a learner meets them. */
export function bankItems(catalogue: ReadonlyArray<CatalogueEntry>): ReadonlyArray<ListItem> {
  const rank: Readonly<Record<string, number>> = { Basic: 0, Core: 1, Pro: 2 };
  const groupDifficulty = (printed: string | null) =>
    printed === null ? 'Difficulty not given' : (TIER_LABELS[(DSA_TIER[printed] ?? 1) - 1] ?? 'Difficulty not given');
  const ordered = catalogue
    .map((e, i) => ({ e, i, topic: dsaTopicOf(e) }))
    .sort(
      (a, b) =>
        dsaTopicRank(a.topic) - dsaTopicRank(b.topic) ||
        (rank[a.e.difficulty ?? ''] ?? 3) - (rank[b.e.difficulty ?? ''] ?? 3) ||
        a.i - b.i,
    );
  return ordered.map(({ e, topic }): ListItem => {
    const built = ALGORITHM_FOR_PROBLEM.has(e.id);
    return {
      id: e.id,
      markIds: [e.id],
      title: e.title,
      groupPath: [topic, groupDifficulty(e.difficulty)],
      difficulty: dsaDifficulty(e),
      ...(e.kind !== 'problem' ? { kindLabel: e.kind.charAt(0).toUpperCase() + e.kind.slice(1) } : {}),
      topics: [topic],
      facet: e.tuf !== null && e.a2z.length > 0 ? 'In both source lists' : e.tuf !== null || e.a2z.length > 0 ? 'In one source list' : 'In neither source list',
      open: { kind: 'odyssey', route: e.id },
      workspace: built ? 'built' : 'missing',
      languages: dsaLanguages(e.id),
      ...companyFields('dsa', [e.id]),
    };
  });
}

/** The whole DSA bank: 1,594 records grouped by topic, then by the difficulty the source printed. */
export function BankView({
  catalogue,
  bank,
  onOpen,
  onLessons,
  onSheet,
}: {
  catalogue: ReadonlyArray<CatalogueEntry>;
  bank: ReturnType<typeof useBank>;
  onOpen: (id: string) => void;
  onLessons: () => void;
  onSheet: () => void;
}) {
  const items = useMemo(() => bankItems(catalogue), [catalogue]);
  const companies = useMemo(() => companyFilter(items), [items]);
  const counts = useMemo(() => {
    let tufRows = 0;
    let a2zEntries = 0;
    let both = 0;
    for (const e of catalogue) {
      if (e.tuf !== null) tufRows += 1;
      a2zEntries += e.a2z.length;
      if (e.tuf !== null && e.a2z.length > 0) both += 1;
    }
    return { tufRows, a2zEntries, both };
  }, [catalogue]);
  const ids = useMemo(() => new Set(catalogue.map((e) => e.id)), [catalogue]);
  const builtRows = useMemo(() => catalogue.filter((e) => ALGORITHM_FOR_PROBLEM.has(e.id)).length, [catalogue]);

  const source: ListSource = {
    key: BANK_KEY,
    title: 'Problem bank',
    noun: 'problems',
    numbered: false,
    items,
    tierLabels: TIER_LABELS,
    filters: { topic: true, language: true },
    facetLegend: 'Listed in',
    tagFilters: [companies],
    passedCount: Object.keys(bank.state.passed).filter((id) => ids.has(id)).length,
    coverageLegend: (built, total) => `${built.toLocaleString('en')} are ready to practise. ${(total - built).toLocaleString('en')} are not ready yet, and their page says so.`,
    description: (
      <p>
        Pick a topic, open a problem and solve it. Topics go from the basics to the hardest, and each topic goes from easy to hard. <strong>{builtRows.toLocaleString('en')} problems are ready to practise</strong>, each with a solution you can watch step by step.
      </p>
    ),
    about: (
      <>
        <p>
          The problems come from two public practice lists; {counts.both} are in both and appear here once. Topics run in the order a learner meets them, from fundamentals to graphs and dynamic programming; within a topic, problems are grouped by difficulty. A problem that neither list gave a difficulty says so.
        </p>
        <p>
          Difficulty is shown on one scale — Easy, Medium, Hard — based on what the lists said. Both lists, what was taken from each and the licence where one is stated are named on{' '}
          <a className="bprob__link" href={creditsRoute('dsa-checklist')}>
            Sources and credits
          </a>
          .
        </p>
      </>
    ),
  };

  return (
    <ListPage
      source={source}
      bank={bank}
      studio="dsa"
      onOpen={onOpen}
      actions={
        <>
          <Button onClick={onSheet}>
            Follow the Odyssey Sheet
          </Button>
          <Button onClick={onLessons}>
            Back to the lessons
          </Button>
        </>
      }
    />
  );
}
