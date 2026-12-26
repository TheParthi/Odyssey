import { useCallback, useEffect, useState } from 'react';
import { onOutsideChange } from '../account/sync/status.js';
import type { SourceFile } from './runners/types.js';
import type { LanguageId } from './languages.js';

/**
 * Drafts: the learner's files, kept in this browser per (studio, problem, language), so switching
 * language or coming back tomorrow finds the work where it was left. Saving to the account, where there is one, is account/sync.
 *
 * A stored draft that cannot be read (hand-edited, or from another build) is ignored and the
 * starter is used; the starter is never written over a draft that exists.
 */
export const DRAFT_PREFIX = 'odyssey:ide:v1';

export function draftKey(studio: string, problem: string, language: LanguageId): string {
  return `${DRAFT_PREFIX}:${studio}:${problem}:${language}`;
}

function isFiles(v: unknown): v is SourceFile[] {
  return Array.isArray(v) && v.length > 0 && v.every((f) => typeof f === 'object' && f !== null && typeof (f as SourceFile).name === 'string' && typeof (f as SourceFile).content === 'string');
}

export function readDraft(key: string): SourceFile[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const v: unknown = JSON.parse(raw);
    return isFiles(v) ? v : null;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, files: ReadonlyArray<SourceFile>): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(files));
    return true;
  } catch {
    return false; // Storage full or blocked: the page says drafts are not being kept (see `saved`).
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing stored, nothing to clear */
  }
}

/**
 * The files for one problem in one language, saved as they change. `reset` goes back to the
 * starter and forgets the draft. `saved` is false when the browser refused to store the draft.
 */
export function useDraftFiles(studio: string, problem: string, language: LanguageId, starter: () => SourceFile[]) {
  const key = draftKey(studio, problem, language);
  const [files, setFiles] = useState<SourceFile[]>(() => readDraft(key) ?? starter());
  const [saved, setSaved] = useState(true);

  // A different problem or language loads its own draft.
  useEffect(() => {
    setFiles(readDraft(key) ?? starter());
    // starter is a factory for this key; it changes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // The draft was edited on another device or in another tab, and not here since: show that one.
  useEffect(
    () =>
      onOutsideChange(
        (k) => k === key,
        () => {
          const now = readDraft(key);
          if (now !== null) setFiles(now);
          else if (localStorage.getItem(key) === null) setFiles(starter());
        },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  const update = useCallback(
    (next: SourceFile[]) => {
      setFiles(next);
      setSaved(writeDraft(key, next));
    },
    [key],
  );

  const reset = useCallback(() => {
    clearDraft(key);
    setFiles(starter());
    setSaved(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { files, update, reset, saved };
}
