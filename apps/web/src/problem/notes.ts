import { useCallback, useEffect, useRef, useState } from 'react';
import { isRecord, readEnvelope, writeEnvelope, type ReadNotice } from './storage.js';

/**
 * Per-problem notes and the hint ladder's progress, kept in this browser
 * (and copied to the server by account/sync, in a build that has one).
 * Studios that keep notes in their own bank store pass a `NotesAdapter` instead.
 */
export const NOTES_KEY = 'odyssey:problem:notes';
export const NOTES_VERSION = 1;

export interface ProblemNote {
  readonly text: string;
  /** How many hints the learner has revealed. */
  readonly hints: number;
  readonly updatedAt: number;
}

export type NoteBook = Record<string, ProblemNote>;

function isNote(v: unknown): v is ProblemNote {
  return isRecord(v) && typeof v.text === 'string' && typeof v.hints === 'number' && typeof v.updatedAt === 'number';
}
export const isBook = (v: unknown): v is NoteBook => isRecord(v) && Object.values(v).every(isNote);

export function readNotes() {
  return readEnvelope<NoteBook>(NOTES_KEY, NOTES_VERSION, isBook, () => ({}));
}

const EMPTY: ProblemNote = { text: '', hints: 0, updatedAt: 0 };

/** Returns false when storage refused. */
export function writeNote(key: string, patch: Partial<ProblemNote>): boolean {
  const r = readNotes();
  const next: NoteBook = { ...r.data, [key]: { ...(r.data[key] ?? EMPTY), ...patch, updatedAt: Date.now() } };
  return writeEnvelope(NOTES_KEY, NOTES_VERSION, next, r.notice === 'corrupt');
}

export const NOTE_DEBOUNCE_MS = 400;

export type SaveState = 'idle' | 'pending' | 'saved' | 'refused';

/** The note for one problem: text autosaves after 400 ms of quiet. */
export function useProblemNote(studio: string, problemId: string) {
  const key = `${studio}:${problemId}`;
  const [initial] = useState(() => readNotes());
  const [note, setNote] = useState<ProblemNote>(() => initial.data[key] ?? EMPTY);
  const [notice] = useState<ReadNotice>(initial.notice);
  const [save, setSave] = useState<SaveState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<string | null>(null);

  const flush = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current === null) return;
    const text = pending.current;
    pending.current = null;
    setSave(writeNote(key, { text }) ? 'saved' : 'refused');
  }, [key]);

  useEffect(() => flush, [flush]);

  const setText = useCallback(
    (text: string) => {
      setNote((n) => ({ ...n, text }));
      pending.current = text;
      setSave('pending');
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(flush, NOTE_DEBOUNCE_MS);
    },
    [flush],
  );

  const revealHint = useCallback(() => {
    setNote((n) => {
      const hints = n.hints + 1;
      writeNote(key, { hints });
      return { ...n, hints };
    });
  }, [key]);

  return { note, setText, revealHint, save, notice };
}
