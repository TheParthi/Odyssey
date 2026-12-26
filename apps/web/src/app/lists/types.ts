import type { ReactNode } from 'react';

/**
 * The data contract every categorised list supplies (art direction §1.10). A bank passes one
 * `ListSource`; the list UI is shared and owns no bank-specific knowledge.
 */
export type Tier = 1 | 2 | 3 | null;
export type Lang = 'js' | 'cpp' | 'java' | 'sql';

export interface ListItem {
  /** Unique within the list. */
  readonly id: string;
  /** The bank-mark ids this row stands for. A sheet position can map to several catalogue ids. */
  readonly markIds: ReadonlyArray<string>;
  readonly title: string;
  /** A real sequence number from the source (sheet position, checklist number), if it has one. */
  readonly number?: number;
  readonly groupPath: readonly [string] | readonly [string, string];
  /** Difficulty exactly as the source printed it; `tier` drives only the glyph and colour. */
  readonly difficulty: { readonly tier: Tier; readonly label: string | null };
  /** Replaces the difficulty chip for rows that are not graded problems ("Lesson", "Prompt"). */
  readonly kindLabel?: string;
  readonly topics: ReadonlyArray<string>;
  /** `lessonId` inside the bank's own studio route. */
  readonly open: { readonly kind: 'odyssey'; readonly route: string } | { readonly kind: 'external'; readonly url: string; readonly site: string };
  /** Whether Odyssey has built a workspace. `n/a` for rows that are not meant to have one. */
  readonly workspace: 'built' | 'missing' | 'n/a';
  /** Computed from real runners only. */
  readonly languages: ReadonlyArray<Lang>;
  /** One extra filterable fact the source records (which checklist, access marking). */
  readonly facet?: string;
  /** Values for the source's `tagFilters`, keyed by filter. A row may carry several. */
  readonly tags?: Readonly<Record<string, ReadonlyArray<string>>>;
  /** Companies on public record as having asked this, the ones to show first at the front. */
  readonly companies?: ReadonlyArray<string>;
  /** A secondary link to the source page, kept when the title already opens Odyssey's page. */
  readonly source?: { readonly url: string; readonly site: string };
}

export interface ListSource {
  readonly key: string;
  readonly title: string;
  readonly description: ReactNode;
  /** The provenance paragraph: moved out of the header into More → About this list. */
  readonly about: ReactNode;
  /** Whether level-1 group names are prefixed "Step n:" — only where the source IS a sequence. */
  readonly numbered: boolean;
  readonly items: ReadonlyArray<ListItem>;
  /** The three tier labels as the source prints them, for the card and the filter. */
  readonly tierLabels: readonly [string, string, string];
  /** True when one tier joins two vocabularies (SQL). The card then says so. */
  readonly tierMapped?: string;
  readonly sourceUrl?: { readonly url: string; readonly label: string };
  readonly filters: { readonly topic: boolean; readonly language: boolean };
  /** The order of the topic filter's options, where the rows' own order is not the topics' order (a sheet). */
  readonly topicOrder?: ReadonlyArray<string>;
  /** The legend for `ListItem.facet` in the filter popover, when the list has one. */
  readonly facetLegend?: string;
  /** Further filter fieldsets read from `ListItem.tags` (SD status, SQL difficulty as printed). */
  readonly tagFilters?: ReadonlyArray<{ readonly key: string; readonly legend: string; readonly order?: ReadonlyArray<string>; /** Label of a search box, for a filter with too many values to read down. */ readonly find?: string }>;
  /** One line under the coverage strip, stating both meanings. */
  readonly coverageLegend: (built: number, total: number) => string;
  /** How many rows the browser itself saw pass every test; null when the list records none. */
  readonly passedCount: number | null;
  /** What a row is called in counts ("problems", "positions"). */
  readonly noun: string;
}
