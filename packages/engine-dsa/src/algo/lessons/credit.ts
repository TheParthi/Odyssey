import { A2Z_SHEET } from '../algorithms/sources.js';
import type { SourceCredit } from '../types.js';

/**
 * Credit for an Odyssey Sheet learning item: the original lesson page on TakeUForward (and its
 * article when there is one). Odyssey's lesson text is its own; nothing is copied from the page.
 */
export function lessonCredit(title: string, sheetPosition: number, tufUrl: string, articleUrl?: string): SourceCredit {
  return {
    credit: `"${title}" — Odyssey Sheet position ${String(sheetPosition)} (from Striver's A2Z sheet). Original lesson by TakeUForward (Striver); Odyssey's notes are its own.`,
    links: [
      A2Z_SHEET,
      { label: `TakeUForward lesson page: "${title}"`, url: tufUrl, relation: 'same-problem' },
      ...(articleUrl ? [{ label: `TakeUForward article: "${title}"`, url: articleUrl, relation: 'related' as const }] : []),
    ],
    opened: false,
  };
}
