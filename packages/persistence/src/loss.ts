import type { WorkspaceSnapshot, WorkspaceStore } from './store.js';

/**
 * Three load states, not two (ADR-0009 §4). The third is the one every product gets wrong:
 * the learner HAD work, the browser removed it, and showing an empty editor silently is a
 * data-loss event presented as a fresh start.
 */
export type LoadOutcome =
  | { readonly kind: 'first-visit' }
  | { readonly kind: 'restored'; readonly snapshot: WorkspaceSnapshot }
  | { readonly kind: 'lost'; readonly lastSeenAt: string };

/**
 * A breadcrumb written on the first successful save. If the breadcrumb survives but the
 * snapshot does not, work was lost. S7 measured both stores dying together, so the
 * breadcrumb lives in the SAME store on purpose: a breadcrumb in a store with a different
 * eviction lifetime would report phantom losses.
 */
export interface Breadcrumb {
  readonly lessonId: string;
  readonly lastSeenAt: string;
}

export const BREADCRUMB_PREFIX = 'breadcrumb:';

export async function load(
  store: WorkspaceStore,
  lessonId: string,
  readBreadcrumb: (lessonId: string) => Promise<Breadcrumb | null>,
): Promise<LoadOutcome> {
  const snapshot = await store.read(lessonId);
  if (snapshot !== null) return { kind: 'restored', snapshot };
  const crumb = await readBreadcrumb(lessonId);
  if (crumb !== null) return { kind: 'lost', lastSeenAt: crumb.lastSeenAt };
  return { kind: 'first-visit' };
}

/**
 * The copy shown for each outcome. ADR-0009 forbids an unqualified "saved": the product says
 * WHERE the work lives, because it cannot promise the browser will keep it.
 * `toAccount`: this build saves work to the person's account as well.
 */
export function outcomeMessage(outcome: LoadOutcome, toAccount = false): string {
  switch (outcome.kind) {
    case 'first-visit':
      if (toAccount) return 'Your work is saved to your account as you go, with a copy in this browser.';
      return 'Your work stays in this browser on this device. It is not sent anywhere, and clearing site data removes it.';
    case 'restored':
      return 'Picked up where you left off, from this browser.';
    case 'lost':
      return 'Your work was removed by the browser. Export your queries to keep them next time.';
  }
}
