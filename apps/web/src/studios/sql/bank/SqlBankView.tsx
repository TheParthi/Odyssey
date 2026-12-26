import { Button } from '@odyssey/ui';
import { useMemo } from 'react';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { creditsRoute } from '../../../app/creditSources.js';
import { TIER_LABELS, difficultyFromWord } from '../../../app/lists/difficulty.js';
import { ListPage } from '../../../app/lists/ListPage.js';
import type { ListItem, ListSource, Tier } from '../../../app/lists/types.js';
import { companyFields, companyFilter } from '../../../content/companies/companies.js';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';
import type { useBank } from '../../dsa/bank/bankStore.js';
import { AreaMap } from './AreaMap.js';
import { PROBLEM_FOR_ENTRY } from './status.js';
import { sqlTopicOf, sqlTopicRank } from './topics.js';

/** Two source vocabularies, one tier each. The row shows the tier's plain word, not the source's. */
const SQL_TIER: Readonly<Record<string, Tier>> = { Basic: 1, Easy: 1, Core: 2, Medium: 2, Pro: 3, Hard: 3 };
const tierOf = (e: SqlCatalogueEntry): Tier | null => SQL_TIER[e.sources.find((s) => s.difficulty !== null)?.difficulty ?? ''] ?? null;

/** How much there is to write: inside one difficulty the shortest solution comes first. */
const size = (e: SqlCatalogueEntry): number => PROBLEM_FOR_ENTRY.get(e.id)?.reference.length ?? Infinity;

/** The bank in learning order: by topic, then easy to hard, then the shortest solution first. */
export function inTopicOrder(catalogue: ReadonlyArray<SqlCatalogueEntry>): ReadonlyArray<{ readonly e: SqlCatalogueEntry; readonly topic: string }> {
  return catalogue
    .map((e, i) => ({ e, i, topic: sqlTopicOf(e) }))
    .sort((a, b) => sqlTopicRank(a.topic) - sqlTopicRank(b.topic) || (tierOf(a.e) ?? 4) - (tierOf(b.e) ?? 4) || size(a.e) - size(b.e) || a.i - b.i);
}

export function sqlItems(catalogue: ReadonlyArray<SqlCatalogueEntry>): ReadonlyArray<ListItem> {
  return inTopicOrder(catalogue).map(({ e, topic }): ListItem => {
    const tier = tierOf(e);
    const built = PROBLEM_FOR_ENTRY.get(e.id);
    const printed = e.sources.find((s) => s.difficulty !== null);
    const label = printed?.difficulty ?? null;
    return {
      id: e.id,
      markIds: [e.id],
      title: e.title,
      groupPath: [topic, tier === null ? 'Difficulty not given' : (TIER_LABELS[tier - 1] ?? 'Difficulty not given')],
      difficulty: difficultyFromWord(label),
      topics: [topic],
      facet: e.sources.length === 2 ? 'In both source lists' : 'In one source list',
      open: { kind: 'odyssey', route: e.id },
      workspace: built !== undefined ? 'built' : 'missing',
      languages: built !== undefined ? ['sql'] : [],
      ...companyFields('sql', [e.id]),
    };
  });
}

/**
 * Every row of the owner's SQL checklist, grouped by topic in learning order, then by
 * difficulty. No row names a source: both are credited at `#/credits` (owner, 2026-12-11).
 */
export function SqlBankView({
  catalogue,
  bank,
  onOpen,
  onLessons,
  onLesson,
}: {
  catalogue: ReadonlyArray<SqlCatalogueEntry>;
  bank: ReturnType<typeof useBank>;
  onOpen: (id: string) => void;
  onLessons: () => void;
  onLesson: (lessonId: string) => void;
}) {
  const items = useMemo(() => sqlItems(catalogue), [catalogue]);
  const companies = useMemo(() => companyFilter(items), [items]);
  const counts = useMemo(() => {
    const refs = catalogue.flatMap((e) => e.sources);
    return {
      tuf: refs.filter((r) => r.platform === 'TakeUForward').length,
      lc: refs.filter((r) => r.platform === 'LeetCode').length,
      both: catalogue.filter((e) => e.sources.length === 2).length,
    };
  }, [catalogue]);
  const ids = useMemo(() => new Set(catalogue.map((e) => e.id)), [catalogue]);

  const source: ListSource = {
    key: BANK_KEYS.sql,
    title: 'SQL problem bank',
    noun: 'problems',
    numbered: false,
    items,
    tierLabels: TIER_LABELS,
    filters: { topic: true, language: false },
    facetLegend: 'Listed in',
    tagFilters: [companies],
    passedCount: Object.keys(bank.state.passed).filter((id) => ids.has(id)).length,
    coverageLegend: (built, total) => `${String(built)} are ready to practise. ${String(total - built)} not ready yet; its page says so.`,
    description: (
      <p>
        Pick a topic, open a problem and write the query. Topics go from simple filtering to the hardest, and each topic goes from easy to hard. <strong>{catalogue.filter((e) => PROBLEM_FOR_ENTRY.has(e.id)).length} problems are ready to practise</strong>, each with a solution you can watch step by step.
      </p>
    ),
    about: (
      <>
        <p>
          The problems come from two public practice lists; {counts.both} are in both and appear here once. Topics run in the order a learner meets them, from filtering rows to window functions and changing data; within a topic, rows go from easy to hard.
        </p>
        <p>
          Difficulty is shown on one scale — Easy, Medium, Hard — based on what the lists said. Both lists, what was taken from each and the licence position are named on{' '}
          <a className="bprob__link" href={creditsRoute('sql-checklist')}>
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
      studio="sql"
      onOpen={onOpen}
      before={<AreaMap onOpen={onOpen} onLesson={onLesson} />}
      actions={
        <Button onClick={onLessons}>
          Back to the lessons
        </Button>
      }
    />
  );
}
