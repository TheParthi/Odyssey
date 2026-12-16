import type { Difficulty } from './types.js';

/**
 * One difficulty scale everywhere (owner, 2026-12-09, overriding the art direction's
 * "source's own words" rule): Easy / Medium / Hard. The source's own word is kept and shown in
 * the chip's tooltip, so nothing is hidden.
 */
const SCALE: Readonly<Record<string, { tier: 1 | 2 | 3; word: 'Easy' | 'Medium' | 'Hard' }>> = {
  basic: { tier: 1, word: 'Easy' },
  easy: { tier: 1, word: 'Easy' },
  beginner: { tier: 1, word: 'Easy' },
  core: { tier: 2, word: 'Medium' },
  medium: { tier: 2, word: 'Medium' },
  intermediate: { tier: 2, word: 'Medium' },
  pro: { tier: 3, word: 'Hard' },
  hard: { tier: 3, word: 'Hard' },
  advanced: { tier: 3, word: 'Hard' },
};

export function difficultyFrom(sourceWord: string | null): Difficulty {
  if (sourceWord === null) return { tier: null, label: null };
  const hit = SCALE[sourceWord.trim().toLowerCase()];
  return hit === undefined ? { tier: null, label: sourceWord } : { tier: hit.tier, label: hit.word, source: sourceWord };
}
