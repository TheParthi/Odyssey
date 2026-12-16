import { Button } from '@odyssey/ui';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { LanguageId } from '../../../../ide/languages.js';
import type { CompilerMessage, RunnerProgress, SourceFile } from '../../../../ide/runners/types.js';
import { COMPILER_LANGUAGES } from '../../../prog/compiler/languages.js';
import { runTyped, stopProgram, type TypedRan } from '../../../prog/compiler/runProgram.js';
import './terminal.css';

/**
 * A terminal for a program of several files: it starts, prints, waits, and goes on with each line
 * that is typed, until it ends. How a program in this browser can wait is in ide/runners/typed.ts.
 */

type Piece = { readonly kind: 'out' | 'err' | 'typed'; readonly text: string };
interface Session {
  readonly pieces: ReadonlyArray<Piece>;
  /** Everything typed so far, as the program receives it. */
  readonly typed: string;
  readonly last: TypedRan;
}

const END_WORDS: Record<Exclude<TypedRan['end'], 'waiting'>, string> = {
  finished: 'The program ended.',
  failed: 'The program stopped with an error.',
  'compile-error': 'Not run: fix the error first.',
  'too-long': 'Stopped after 10 seconds without asking for input. Look for a loop that never ends.',
  stopped: 'Stopped.',
  unavailable: 'Could not run.',
};

/** What a longer run added. The program repeats itself exactly, so the earlier part is cut off. */
const added = (before: string, now: string): string => (now.startsWith(before) ? now.slice(before.length) : now);

const words = (p: RunnerProgress | null, name: string): string => {
  if (p?.phase === 'downloading') return p.fromCache ? `Starting ${name}…` : `Getting ${name} ready, the first time only: ${(p.loadedBytes / 1e6).toFixed(1)}${p.totalBytes === null ? '' : ` of ${(p.totalBytes / 1e6).toFixed(1)}`} MB…`;
  return p?.phase === 'compiling' ? 'Compiling…' : 'Running…';
};

export function Terminal({
  language,
  files,
  start,
  send,
  idle,
  label = 'Terminal',
  onMessages,
}: {
  readonly language: LanguageId;
  readonly files: ReadonlyArray<SourceFile>;
  /** Raised by the host to start the program (its own Run button); 0 means not started. */
  readonly start: number;
  /** Lines the host types for the learner; a new `n` sends them, after a fresh start. */
  readonly send?: { readonly n: number; readonly lines: ReadonlyArray<string> };
  /** Shown before the first run. */
  readonly idle: ReactNode;
  readonly label?: string;
  readonly onMessages?: (m: ReadonlyArray<CompilerMessage>) => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<RunnerProgress | null>(null);
  const [line, setLine] = useState('');
  const [back, setBack] = useState(0);
  const turn = useRef(0);
  const typedLines = useRef<string[]>([]);
  const screen = useRef<HTMLDivElement>(null);
  const entry = useRef<HTMLInputElement>(null);
  const program = useRef(files);
  const name = COMPILER_LANGUAGES.find((l) => l.id === language)?.name ?? language;

  useEffect(
    () => () => {
      turn.current++;
      stopProgram();
    },
    [],
  );
  useEffect(() => {
    const el = screen.current;
    if (el !== null) el.scrollTop = el.scrollHeight;
  }, [session, busy]);

  /** Starts the program afresh (`from` null) or goes on with the open one, typing `lines` one by one. */
  async function go(from: Session | null, lines: ReadonlyArray<string>, over = false, focus = true) {
    const mine = ++turn.current;
    const alive = () => turn.current === mine;
    if (from === null) program.current = files;
    setBusy(true);
    setProgress(null);
    let now: Session | null = from;
    const step = async (more: string | null, end: boolean): Promise<Session | null> => {
      const was: Session | null = now;
      const typed = (was?.typed ?? '') + (more === null ? '' : `${more}\n`);
      const r = await runTyped(language, program.current, { text: typed, over: end, again: was !== null }, (p) => {
        if (alive()) setProgress(p);
      }).catch((e: unknown): TypedRan => ({ out: '', err: '', problems: [], end: 'unavailable', why: e instanceof Error ? e.message : String(e), ms: 0 }));
      if (!alive()) return null;
      const pieces: Piece[] = [...(was?.pieces ?? [])];
      if (more !== null) pieces.push({ kind: 'typed', text: `${more}\n` });
      // A run that was stopped has lost what it printed: the screen keeps what was there.
      if (r.end !== 'stopped' && r.end !== 'too-long' && r.end !== 'unavailable') pieces.push({ kind: 'out', text: added(was?.last.out ?? '', r.out) }, { kind: 'err', text: added(was?.last.err ?? '', r.err) });
      now = { pieces: pieces.filter((p) => p.text !== ''), typed, last: r };
      setSession(now);
      return now;
    };
    let at: Session | null = from;
    if (from === null) {
      at = await step(null, false);
      if (at !== null) onMessages?.(at.last.problems);
    }
    for (const l of lines) if (at !== null && at.last.end === 'waiting') at = await step(l, false);
    if (over && at !== null && at.last.end === 'waiting') await step(null, true);
    if (!alive()) return;
    setBusy(false);
    if (focus) requestAnimationFrame(() => entry.current?.focus({ preventScroll: true }));
  }

  const latest = useRef(go);
  latest.current = go;
  const started = useRef(0);
  useEffect(() => {
    if (start === 0 || started.current === start) return;
    started.current = start;
    stopProgram();
    void latest.current(null, []);
  }, [start]);
  const sent = useRef(0);
  useEffect(() => {
    if (send === undefined || send.n === 0 || sent.current === send.n) return;
    sent.current = send.n;
    stopProgram();
    void latest.current(null, send.lines, false, false);
  }, [send]);

  const waiting = session?.last.end === 'waiting';
  const enter = (text: string) => {
    if (session === null || !waiting || busy) return;
    const lines = text.split('\n');
    typedLines.current.push(...lines.filter((l) => l !== ''));
    setBack(0);
    setLine('');
    void go(session, lines);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      enter(line);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const to = Math.min(typedLines.current.length, Math.max(0, back + (e.key === 'ArrowUp' ? 1 : -1)));
      setBack(to);
      setLine(to === 0 ? '' : (typedLines.current.at(-to) ?? ''));
    }
  };

  const last = session?.last;
  const errors = last?.end === 'compile-error' ? last.problems.filter((p) => p.severity === 'error').slice(0, 8) : [];
  return (
    <section className="term" aria-label={label}>
      <div className="term__bar">
        <span className="term__state" role="status">
          {busy ? words(progress, name) : last === undefined ? 'Not started' : last.end === 'waiting' ? 'Waiting for you to type' : END_WORDS[last.end]}
        </span>
        {busy ? (
          <Button variant="quiet" onClick={stopProgram}>
            Stop
          </Button>
        ) : (
          <>
            {waiting && session !== null && (
              <Button variant="quiet" onClick={() => void go(session, [], true)} title="Tells the program there is nothing more to read, as Ctrl+D does in a terminal.">
                End input
              </Button>
            )}
            <Button variant={session === null ? 'secondary' : 'quiet'} onClick={() => void go(null, [])}>
              {session === null ? 'Start' : 'Start again'}
            </Button>
          </>
        )}
      </div>
      <div
        className="term__screen"
        ref={screen}
        role="region"
        aria-label={`${label} screen`}
        tabIndex={0}
        onClick={() => {
          if (getSelection()?.toString() === '') entry.current?.focus({ preventScroll: true });
        }}
      >
        {session === null ? (
          <div className="term__idle">{idle}</div>
        ) : (
          <div className="term__text">
            {session.pieces.map((p, i) => (
              <span key={i} data-kind={p.kind}>
                {p.text}
              </span>
            ))}
            {waiting && (
              <input
                ref={entry}
                className="term__entry"
                aria-label="Type a line, then press Enter"
                value={line}
                readOnly={busy}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                onChange={(e) => setLine(e.target.value)}
                onKeyDown={keys}
                onPaste={(e) => {
                  const text = e.clipboardData.getData('text').replace(/\r\n?/g, '\n');
                  if (!text.includes('\n')) return;
                  e.preventDefault();
                  enter((line + text).replace(/\n$/, ''));
                }}
              />
            )}
          </div>
        )}
        {errors.map((p, i) => (
          <p key={i} className="term__bad">
            {p.line > 0 ? `${p.file}, line ${String(p.line)}: ` : ''}
            {p.message}
          </p>
        ))}
        {last !== undefined && last.why !== null && !last.err.includes(last.why.replace(/^Uncaught exception: /, '')) && <p className="term__bad">{last.why}</p>}
      </div>
    </section>
  );
}
