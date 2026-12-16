import { difficultyFrom } from '../../problem/difficulty.js';
import type { ListItem, Tier } from './types.js';

/**
 * One difficulty scale across every list: Easy, Medium, Hard.
 *
 * The problem *pages* already did this (`problem/difficulty.ts`, owner 2026-12-09), and this
 * module exists so the *lists* use that same mapping rather than a second one. The lists used to
 * print each source's own vocabulary — "Basic / Core / Pro" from one checklist, "TUF Easy" and
 * "LC Medium" from another — so the same difficulty read three ways and named a source on every
 * row (owner, 2026-12-11). The source's own word is still in the catalogue and still decides the
 * tier; only the word shown changes, and every source is credited on `#/credits`.
 */
export const TIER_LABELS: readonly [string, string, string] = ['Easy', 'Medium', 'Hard'];

/** The plain label for a tier, or `null` when the source gave no difficulty (never guessed). */
export function plainDifficulty(tier: Tier): ListItem['difficulty'] {
  return { tier, label: tier === null ? null : (TIER_LABELS[tier - 1] ?? null) };
}

/**
 * A source's own word turned into a row's difficulty, through the one scale the problem pages
 * use. A word the scale does not know is shown as the source wrote it rather than guessed at.
 */
export function difficultyFromWord(sourceWord: string | null): ListItem['difficulty'] {
  const d = difficultyFrom(sourceWord);
  return { tier: d.tier, label: d.label };
}
