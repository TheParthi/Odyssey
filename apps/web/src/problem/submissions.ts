import { useCallback, useEffect, useState } from 'react';
import { onOutsideChange } from '../account/sync/status.js';
import { isRecord, readEnvelope, writeEnvelope, type ReadNotice } from './storage.js';
import type { Submission } from './types.js';

/**
 * The learner's submissions, kept in this browser
 * (and copied to the server by account/sync, in a build that has one).
 * Capped at 20 per problem and 200 overall; the oldest drop first and the page says so.
 */
export const SUBMISSIONS_KEY = 'odyssey:problem:submissions';
export const SUBMISSIONS_VERSION = 1;
export const PER_PROBLEM_CAP = 20;
export const OVERALL_CAP = 200;

/** `${studio}:${problemId}` -> newest first. */
export type SubmissionBook = Record<string, Submission[]>;

const VERDICTS = new Set(['accepted', 'wrong', 'error', 'timeout']);

function isSubmission(v: unknown): v is Submission {
  if (!isRecord(v)) return false;
  return (
    typeof v.at === 'number' &&
    typeof v.lang === 'string' &&
    typeof v.verdict === 'string' &&
    VERDICTS.has(v.verdict) &&
    typeof v.passed === 'number' &&
    typeof v.total === 'number' &&
    Array.isArray(v.code) &&
    v.code.every((f) => isRecord(f) && typeof f.name === 'string' && typeof f.content === 'string')
  );
}

export function isBook(v: unknown): v is SubmissionBook {
  return isRecord(v) && Object.values(v).every((list) => Array.isArray(list) && list.every(isSubmission));
}

export function readSubmissions() {
  return readEnvelope<SubmissionBook>(SUBMISSIONS_KEY, SUBMISSIONS_VERSION, isBook, () => ({}));
}

/** Adds one, newest first, and applies both caps. Returns the new book and how many were dropped. */
export function addSubmission(book: SubmissionBook, key: string, s: Submission): { book: SubmissionBook; dropped: number } {
  let dropped = 0;
  const mine = [s, ...(book[key] ?? [])];
  if (mine.length > PER_PROBLEM_CAP) dropped += mine.length - PER_PROBLEM_CAP;
  const next: SubmissionBook = { ...book, [key]: mine.slice(0, PER_PROBLEM_CAP) };
  // Overall cap: drop the globally oldest entries.
  const all = Object.entries(next).flatMap(([k, list]) => list.map((x) => ({ k, at: x.at })));
  const excess = all.length - OVERALL_CAP;
  if (excess > 0) {
    const cut = all.sort((a, b) => a.at - b.at).slice(0, excess);
    for (const c of cut) {
      const list = next[c.k];
      if (list === undefined) continue;
      let i = -1;
      for (let j = list.length - 1; j >= 0; j--) if (list[j]?.at === c.at) { i = j; break; }
      if (i >= 0) next[c.k] = [...list.slice(0, i), ...list.slice(i + 1)];
    }
    dropped += excess;
  }
  return { book: next, dropped };
}

export function useSubmissions(studio: string, problemId: string) {
  const key = `${studio}:${problemId}`;
  const [state, setState] = useState(() => {
    const r = readSubmissions();
    return { book: r.data, notice: r.notice as ReadNotice, saved: true, dropped: 0 };
  });

  // Submissions that arrived from another device or tab, unless this page's own were refused.
  useEffect(
    () =>
      onOutsideChange(
        (k) => k === SUBMISSIONS_KEY,
        () =>
          setState((prev) => {
            const r = readSubmissions();
            return prev.saved && r.notice === null ? { ...prev, book: r.data, notice: null } : prev;
          }),
      ),
    [],
  );

  const add = useCallback(
    (s: Submission) => {
      setState((prev) => {
        const { book, dropped } = addSubmission(prev.book, key, s);
        const saved = writeEnvelope(SUBMISSIONS_KEY, SUBMISSIONS_VERSION, book, prev.notice === 'corrupt');
        return { book, notice: saved ? null : prev.notice, saved, dropped: prev.dropped + dropped };
      });
    },
    [key],
  );

  return { list: state.book[key] ?? [], add, notice: state.notice, saved: state.saved, dropped: state.dropped };
}
