import { Button } from '@odyssey/ui';
import { useMemo } from 'react';
import { BANK_KEYS } from '../../../app/bankKeys.js';
import { ListPage } from '../../../app/lists/ListPage.js';
import type { ListItem, ListSource, Tier } from '../../../app/lists/types.js';
import { companyFields, companyFilter } from '../../../content/companies/companies.js';
import { STATES, type State, type SysCatalogue } from '../../../content/sysdesign-bank/catalogue.js';
import type { useBank } from '../../dsa/bank/bankStore.js';
import type { SdEntry } from './SdBank.js';

/** The furthest state a row's evidence supports, as `statusOf` reports it. */
export const currentState = (e: SdEntry): State => e.status.reached.at(-1) ?? 'catalogued';

/** A state id (`trace-implemented`) as words ("Trace implemented"). The ids come from catalogue.ts. */
export const stateLabel = (s: State): string => {
  const words = s.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const accessLabel = (a: 'free' | 'premium'): string => (a === 'premium' ? 'Premium-marked' : 'Free');

export const SD_TIER: Readonly<Record<string, Tier>> = { Easy: 1, Medium: 2, Hard: 3 };

export function sdItems(entries: ReadonlyArray<SdEntry>, catalogue: SysCatalogue): ReadonlyArray<ListItem> {
  const problems = entries.map(
    (e): ListItem => ({
      id: e.row.id,
      markIds: [e.row.id],
      title: e.row.title,
      number: e.row.number,
      groupPath: ['Implementation problems', e.row.section],
      difficulty: { tier: SD_TIER[e.row.difficulty] ?? null, label: e.row.difficulty },
      topics: e.row.topics,
      facet: accessLabel(e.row.access),
      tags: { status: [stateLabel(currentState(e))] },
      open: { kind: 'odyssey', route: `problem-${e.row.id}` },
      workspace: e.problem !== undefined ? 'built' : 'missing',
      languages: e.problem !== undefined ? ['js'] : [],
    }),
  );
  // Interview prompts have a design page with a starter canvas, not a judged workspace: they are
  // not graded problems, so they carry no tier and no workspace mark.
  const prompts = catalogue.interview.map(
    (p): ListItem => ({
      id: p.id,
      markIds: [p.id],
      title: p.title,
      groupPath: ['Interview prompts'],
      difficulty: { tier: null, label: null },
      kindLabel: `Prompt ${p.label}`,
      topics: [],
      open: { kind: 'odyssey', route: `interview-${p.id}` },
      workspace: 'n/a',
      languages: [],
      ...companyFields('sd', [p.id]),
    }),
  );
  return [...problems, ...prompts];
}

/** The whole System Design checklist: every implementation row, then the 18 interview prompts. */
export function SdBankView({
  entries,
  catalogue,
  bank,
  onNavigate,
  onLessons,
}: {
  entries: ReadonlyArray<SdEntry>;
  catalogue: SysCatalogue;
  bank: ReturnType<typeof useBank>;
  onNavigate: (lessonId: string) => void;
  onLessons: () => void;
}) {
  const items = useMemo(() => sdItems(entries, catalogue), [entries, catalogue]);
  const companies = useMemo(() => companyFilter(items), [items]);
  const premium = entries.filter((e) => e.row.access === 'premium').length;
  const built = entries.filter((e) => e.problem !== undefined).length;
  const source: ListSource = {
    key: BANK_KEYS.sd,
    title: 'System Design problem bank',
    noun: 'problems',
    numbered: false,
    items,
    tierLabels: ['Easy', 'Medium', 'Hard'],
    filters: { topic: true, language: false },
    facetLegend: 'Access in the checklist',
    // Statuses in the order catalogue.ts lists its states; only those some row has are offered.
    tagFilters: [{ key: 'status', legend: 'Implementation status', order: STATES.filter((st) => entries.some((e) => currentState(e) === st)).map(stateLabel) }, companies],
    passedCount: null,
    coverageLegend: (b) => `${String(b)} of ${String(entries.length)} implementation problems are ready to practise. The ${String(catalogue.interview.length)} interview prompts open a design page instead.`,
    description: (
      <p>
        <strong>{built} problems to build</strong> and {catalogue.interview.length} interview questions to design.
        {built < entries.length ? ` ${String(entries.length - built)} more are not ready yet.` : ''}
      </p>
    ),
    about: (
      <>
        <p>
          {premium} problems are Premium-marked in the checklist; they are built as Odyssey originals inspired by the topic. Nothing here is released: release needs a human educational review, and that has not happened yet. No problem is source-verified, because no source page has been opened by a person.
        </p>
        <p>Difficulty is the checklist's own (Easy, Medium, Hard). Interview prompts are not graded.</p>
      </>
    ),
  };
  return (
    <ListPage
      source={source}
      bank={bank}
      studio="system-design"
      onOpen={onNavigate}
      actions={
        <Button onClick={onLessons}>
          Back to the lessons
        </Button>
      }
    />
  );
}
