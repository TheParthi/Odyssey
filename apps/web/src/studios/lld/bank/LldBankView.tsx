import type { lldBank } from '@odyssey/engine-lld';
import { Button } from '@odyssey/ui';
import { useMemo } from 'react';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { ListPage } from '../../../app/lists/ListPage.js';
import { TIER_LABELS, difficultyFromWord } from '../../../app/lists/difficulty.js';
import type { ListItem, ListSource } from '../../../app/lists/types.js';
import { companyFields, companyFilter } from '../../../content/companies/companies.js';
import type { useBank } from '../../dsa/bank/bankStore.js';

export type Problem = lldBank.LldProblem<never, never>;
type Origin = Problem['source']['origin'];

/** How each origin value reads on screen. The values themselves come from the problem data. */
export const ORIGIN_LABEL: Readonly<Record<Origin, string>> = {
  'owner-brief': "From the owner's list",
  'added-from-public-list': 'Added public extra',
};

/** The plain word for a source level ("Beginner" -> "Easy"), through the one shared scale. */
const plainLevel = (level: string): string => difficultyFromWord(level).label ?? level;

/** Level, then origin. Every LLD problem is built, and runs in JavaScript and C++. */
export function lldItems(problems: ReadonlyArray<Problem>): ReadonlyArray<ListItem> {
  const levels = [...new Set(problems.map((p) => p.source.level))];
  const ordered = levels.flatMap((l) =>
    (['owner-brief', 'added-from-public-list'] as const).flatMap((o) => problems.filter((p) => p.source.level === l && p.source.origin === o)),
  );
  return ordered.map(
    (p): ListItem => ({
      id: p.id,
      markIds: [p.id],
      title: p.source.title,
      number: p.source.number,
      groupPath: [plainLevel(p.source.level), ORIGIN_LABEL[p.source.origin]],
      // The source's own word still decides the tier; only the word shown is the shared one.
      difficulty: difficultyFromWord(p.source.level),
      topics: [],
      open: { kind: 'odyssey', route: `problem-${p.id}` },
      workspace: 'built',
      languages: ['js', 'cpp'],
      ...companyFields('lld', [p.id]),
    }),
  );
}

/** The whole LLD bank, grouped by level, then by where the problem came from. */
export function LldBankView({
  problems,
  bank,
  onOpen,
  onLessons,
}: {
  problems: ReadonlyArray<Problem>;
  bank: ReturnType<typeof useBank>;
  onOpen: (route: string) => void;
  onLessons: () => void;
}) {
  const items = useMemo(() => lldItems(problems), [problems]);
  const companies = useMemo(() => companyFilter(items), [items]);
  const owner = problems.filter((p) => p.source.origin === 'owner-brief').length;
  const source: ListSource = {
    key: BANK_KEYS.lld,
    title: 'Low-Level Design problem bank',
    noun: 'problems',
    numbered: false,
    items,
    tierLabels: TIER_LABELS,
    filters: { topic: false, language: false },
    tagFilters: [companies],
    passedCount: null,
    coverageLegend: (b, t) => (b === t ? `All ${String(t)} have a workspace whose reference classes really run.` : `${String(b)} of ${String(t)} have a workspace.`),
    description: (
      <p>
        {problems.length} worked object-oriented designs whose reference classes really run. Each page has the requirements, the class design, the code that runs, and a script you can run yourself.
      </p>
    ),
    about: (
      <p>
        {owner} come from the owner's list and {problems.length - owner} were added from a public problem list. Levels are shown on the same Easy, Medium and Hard scale as every other list; the source's own level words are kept in the catalogue.
      </p>
    ),
  };
  return (
    <ListPage
      source={source}
      bank={bank}
      studio="lld"
      onOpen={onOpen}
      actions={
        <Button onClick={onLessons}>
          Back to the lessons
        </Button>
      }
    />
  );
}
