import { useCallback, useState } from 'react';
import { LANGUAGES, type LanguageId } from './languages.js';

/**
 * The learner's language, remembered across problems and studios in this browser. Java is the
 * default (the owner's choice); a saved choice always wins. Only an available language is read back.
 */
export const LANGUAGE_KEY = 'odyssey:ide:v1:language';
export const DEFAULT_LANGUAGE: LanguageId = 'java';

export function readLanguage(): LanguageId {
  try {
    const raw = localStorage.getItem(LANGUAGE_KEY);
    const hit = LANGUAGES.find((l) => l.id === raw && l.available);
    if (hit !== undefined) return hit.id;
  } catch {
    // storage blocked: use the default
  }
  return DEFAULT_LANGUAGE;
}

export function writeLanguage(id: LanguageId): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, id);
  } catch {
    // not remembered; nothing worse
  }
}

/** [language, choose]: `choose` switches and remembers. */
export function useLanguagePreference(): readonly [LanguageId, (next: LanguageId) => void] {
  const [lang, setLang] = useState<LanguageId>(readLanguage);
  const choose = useCallback((next: LanguageId) => {
    writeLanguage(next);
    setLang(next);
  }, []);
  return [lang, choose] as const;
}
