import { useCallback, useEffect, useRef, useState } from 'react';
import type { Submission as BankSubmission, useBank } from '../studios/dsa/bank/bankStore.js';
import type { LanguageId } from '../ide/languages.js';
import type { SaveState } from './notes.js';
import type { Submission, Verdict } from './types.js';

/**
 * The problem page on top of a bank store (DSA and LLD keep marks, notes, hints and submissions
 * in their bank: one store per bank, nothing kept twice).
 */
type Bank = ReturnType<typeof useBank>;

const VERDICTS = new Set<string>(['accepted', 'wrong', 'error', 'timeout']);
const LANGS = new Set<string>(['javascript', 'cpp', 'java', 'python']);

/**
 * Submissions live in the bank store (`bankStore.addSubmission`), the one store for them, next to
 * the learner's notes, marks and passes. This reads them in the list's shape, newest first.
 */
export function fromBank(list: ReadonlyArray<BankSubmission> | undefined): Submission[] {
  return [...(list ?? [])].reverse().map((s) => ({
    at: Date.parse(s.at),
    lang: (LANGS.has(s.lang) ? s.lang : 'javascript') as LanguageId,
    verdict: (VERDICTS.has(s.verdict) ? s.verdict : 'error') as Verdict,
    passed: s.passed,
    total: s.total,
    code: [{ name: 'solution', content: s.code }],
  }));
}

/** The note, autosaved into the bank store 400 ms after the learner stops typing. */
export function useBankNote(bank: Bank, id: string) {
  const [text, setTextState] = useState(bank.state.notes[id] ?? '');
  const [save, setSave] = useState<SaveState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<string | null>(null);
  const { setNote } = bank;
  const flush = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current === null) return;
    setNote(id, pending.current);
    pending.current = null;
    setSave('saved');
  }, [id, setNote]);
  useEffect(() => flush, [flush]);
  const setText = (t: string) => {
    setTextState(t);
    pending.current = t;
    setSave('pending');
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 400);
  };
  return { text, setText, save: bank.saveFailed ? ('refused' as const) : save };
}

