import { Button, Icon, Tooltip } from '@odyssey/ui';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { formatCode } from '../ide/format.js';
import type { LanguageId } from '../ide/languages.js';
import type { SourceFile } from '../ide/runners/types.js';

export type Action = 'run' | 'simulate' | 'submit';

/**
 * Run / Simulate / Submit are mutually exclusive: while one is busy the others are disabled, and
 * a second press of the busy one does nothing (no runner here supports cancel yet).
 */
export function useExclusive() {
  const [busy, setBusy] = useState<Action | null>(null);
  const lock = useRef<Action | null>(null);
  const start = useCallback(async (a: Action, job: () => Promise<void>) => {
    if (lock.current !== null) return;
    lock.current = a;
    setBusy(a);
    try {
      await job();
    } finally {
      lock.current = null;
      setBusy(null);
    }
  }, []);
  return { busy, start };
}

export const SIMULATE_JS_ONLY = "Step-by-step tracing works for JavaScript only. Compiled C++ and Java aren't instrumented, so this is a plain run.";

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** The three actions, at the problem bar's right end (or the phone dock). Submit is the primary. */
export function ProblemActions({
  busy,
  onRun,
  onSimulate,
  onSubmit,
  language,
  compact = false,
  simulateNote,
}: {
  busy: Action | null;
  onRun?: () => void;
  /** Omit when the studio cannot trace at all: the button is not rendered. */
  onSimulate?: () => void;
  onSubmit?: () => void;
  language: LanguageId | 'sql';
  /** Overrides the default reason Simulate gives for a plain run. */
  simulateNote?: string;
  /** Phone dock: full-width buttons. */
  compact?: boolean;
}) {
  const mod = isMac() ? 'Meta' : 'Control';
  const note = simulateNote ?? (language !== 'javascript' && language !== 'sql' ? SIMULATE_JS_ONLY : undefined);
  const plain = onSimulate !== undefined && note !== undefined;
  const simulate =
    onSimulate === undefined ? null : (
      <Button variant="secondary" onClick={onSimulate} loading={busy === 'simulate'} disabled={busy !== null && busy !== 'simulate'} aria-keyshortcuts={`${mod}+Shift+Enter`} {...(plain ? { 'aria-description': note } : {})}>
        <Icon name="simulate" size={18} />
        {busy === 'simulate' ? 'Simulating…' : 'Simulate'}
      </Button>
    );
  return (
    <div className="pactions" data-compact={compact || undefined} role="group" aria-label="Run your code">
      {onRun !== undefined && (
      <Button variant="secondary" onClick={onRun} loading={busy === 'run'} disabled={busy !== null && busy !== 'run'} aria-keyshortcuts={`${mod}+Enter`}>
        <Icon name="run" size={18} />
        {busy === 'run' ? 'Running…' : 'Run'}
      </Button>
      )}
      {simulate !== null && (plain && !compact ? <Tooltip label={note ?? ''}>{simulate}</Tooltip> : simulate)}
      {onSubmit !== undefined && (
      <Button variant="primary" onClick={onSubmit} loading={busy === 'submit'} disabled={busy !== null && busy !== 'submit'} aria-keyshortcuts={`${mod}+'`}>
        <Icon name="submit" size={18} />
        {busy === 'submit' ? 'Submitting…' : 'Submit'}
      </Button>
      )}
    </div>
  );
}

/**
 * Ctrl/Cmd+Enter = Run, Ctrl/Cmd+' = Submit, Ctrl/Cmd+Shift+Enter = Simulate, Alt+1…4 = left tabs.
 * They work while typing in the editor. A key the editor already handled (`defaultPrevented`,
 * e.g. CodeMirror's own Ctrl+Enter) is not handled twice.
 */
export function useProblemShortcuts(h: { run?: (() => void) | undefined; submit?: (() => void) | undefined; simulate?: (() => void) | undefined; tab?: ((n: number) => void) | undefined }) {
  const latest = useRef(h);
  latest.current = h;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter' && e.shiftKey) {
        if (latest.current.simulate === undefined) return;
        e.preventDefault();
        latest.current.simulate();
      } else if (mod && e.key === 'Enter') {
        if (latest.current.run === undefined) return;
        e.preventDefault();
        latest.current.run();
      } else if (mod && (e.key === "'" || e.code === 'Quote')) {
        if (latest.current.submit === undefined) return;
        e.preventDefault();
        latest.current.submit();
      } else if (e.altKey && !mod && /^Digit[1-4]$/.test(e.code)) {
        if (latest.current.tab === undefined) return;
        e.preventDefault();
        latest.current.tab(Number(e.code.slice(5)) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/**
 * The quiet row under the editor: Reset (confirmed), Copy (announced), Format (lazy; hidden for a
 * language with no formatter), and the draft status at the right. No Save button: drafts already
 * save on every change, so one would be a dead control.
 */
export function IdeFooter({
  files,
  activeFile,
  language,
  canFormat,
  onFormatted,
  onReset,
  draftSaved,
  extra,
  variant = 'footer',
}: {
  files: ReadonlyArray<SourceFile>;
  /** Name of the file Copy and Format act on. */
  activeFile: string;
  language: LanguageId;
  canFormat: boolean;
  onFormatted: (next: SourceFile[]) => void;
  onReset: () => void;
  draftSaved: boolean;
  /** A studio's own quiet tools (Load the reference, Stop). */
  extra?: ReactNode;
  /** 'toolbar': icon buttons with tooltips for the IDE's one header row (the problem page). */
  variant?: 'footer' | 'toolbar';
}) {
  const [confirm, setConfirm] = useState(false);
  const [say, setSay] = useState('');
  const [formatting, setFormatting] = useState(false);
  const clearSay = useRef<ReturnType<typeof setTimeout> | null>(null);
  const file = files.find((f) => f.name === activeFile) ?? files[0];

  const announce = (text: string, ms = 2000) => {
    setSay(text);
    if (clearSay.current !== null) clearTimeout(clearSay.current);
    clearSay.current = setTimeout(() => setSay(''), ms);
  };
  useEffect(() => () => {
    if (clearSay.current !== null) clearTimeout(clearSay.current);
  }, []);

  async function copy() {
    if (file === undefined) return;
    try {
      await navigator.clipboard.writeText(file.content);
      announce('Copied');
    } catch {
      announce('Copy blocked by the browser', 4000);
    }
  }

  async function format() {
    if (file === undefined) return;
    setFormatting(true);
    const r = await formatCode(language, file.name, file.content);
    setFormatting(false);
    if (r.ok) {
      onFormatted(files.map((f) => (f.name === file.name ? { ...f, content: r.code } : f)));
      announce('Formatted');
    } else announce(r.message, 6000);
  }

  if (variant === 'toolbar')
    return (
      <span className="ptools">
        {confirm ? (
          <span className="ptools__confirm" role="group" aria-label="Confirm reset">
            <Button
              variant="secondary"
              onClick={() => {
                onReset();
                setConfirm(false);
                announce('Back to the starter code');
              }}
            >
              Reset code
            </Button>
            <Button variant="quiet" onClick={() => setConfirm(false)}>
              Keep
            </Button>
          </span>
        ) : (
          <>
            <Tooltip label="Reset to the starter code">
              <button type="button" className="ide__icon" aria-label="Reset" onClick={() => setConfirm(true)}>
                <Icon name="reset" size={18} />
              </button>
            </Tooltip>
            <Tooltip label="Copy the code">
              <button type="button" className="ide__icon" aria-label="Copy code" onClick={() => void copy()}>
                <Icon name="copy" size={18} />
              </button>
            </Tooltip>
            {canFormat && (
              <Tooltip label="Format the code">
                <button type="button" className="ide__icon" aria-label="Format code" aria-busy={formatting || undefined} disabled={formatting} onClick={() => void format()}>
                  <Icon name="format" size={18} />
                </button>
              </Tooltip>
            )}
          </>
        )}
        {extra}
        {!draftSaved && (
          <span className="ptools__warn" title="Storage is blocked: copy your code before leaving">
            Not saved
          </span>
        )}
        <span className="u-visually-hidden" aria-live="polite">
          {say}
        </span>
        {say !== '' && <span className="ptools__say" aria-hidden="true">{say}</span>}
      </span>
    );

  return (
    <div className="pfoot">
      <div className="pfoot__tools">
        {confirm ? (
          <span className="pfoot__confirm" role="group" aria-label="Confirm reset">
            <Button
              variant="secondary"
              onClick={() => {
                onReset();
                setConfirm(false);
                announce('Back to the starter code');
              }}
            >
              Reset to the starter
            </Button>
            <Button variant="quiet" onClick={() => setConfirm(false)}>
              Keep my code
            </Button>
          </span>
        ) : (
          <Button variant="quiet" onClick={() => setConfirm(true)}>
            <Icon name="reset" size={18} />
            <span className="pfoot__word">Reset</span>
          </Button>
        )}
        <Button variant="quiet" onClick={() => void copy()} aria-label="Copy code">
          <Icon name="copy" size={18} />
          <span className="pfoot__word">Copy</span>
        </Button>
        {canFormat && (
          <Button variant="quiet" onClick={() => void format()} loading={formatting} aria-label="Format code">
            <Icon name="format" size={18} />
            <span className="pfoot__word">Format</span>
          </Button>
        )}
        {extra}
      </div>
      <p className="pfoot__status" data-saved={draftSaved}>
        {draftSaved ? (
          <>
            <span className="pfoot__long">Draft kept in this browser</span>
            <span className="pfoot__short" aria-hidden="true">Draft kept</span>
          </>
        ) : (
          'Not kept: storage is blocked. Copy your code before leaving'
        )}
      </p>
      <p className="u-visually-hidden" aria-live="polite">
        {say}
      </p>
      {say !== '' && (
        <p className="pfoot__say" aria-hidden="true">
          {say}
        </p>
      )}
    </div>
  );
}

export function FullscreenButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Button variant="quiet" aria-pressed={on} onClick={onToggle} aria-label={on ? 'Exit full screen (Escape)' : 'Full screen editor'}>
      <Icon name={on ? 'collapse' : 'fullscreen'} size={18} />
    </Button>
  );
}
