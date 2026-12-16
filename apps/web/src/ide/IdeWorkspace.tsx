import { Button, Icon, Select } from '@odyssey/ui';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { CodeEditor, type EditorMessage } from './CodeEditor.js';
import { LANGUAGES, languageById, type LanguageId } from './languages.js';
import type { CompilerMessage, SourceFile } from './runners/types.js';
import './ide.css';

/**
 * The IDE every studio shares: a language picker, the program's files in tabs (add and remove
 * where the problem allows several classes), the editor, the host's own actions (Run, Submit…),
 * the compiler's messages as a clickable list and as marks in the editor, and a console.
 *
 * It owns no running and no judging: the host passes what happened in, so a verdict on screen is
 * always the host's real result, never something this component made up.
 */

export interface ConsoleLine {
  readonly kind: 'stdout' | 'stderr' | 'info' | 'error';
  readonly text: string;
}

const FILE_NAME = /^[A-Za-z_][A-Za-z0-9_]*\.[a-z]+$/;

export function IdeWorkspace({
  files,
  onFilesChange,
  language,
  onLanguageChange,
  label,
  messages = [],
  consoleLines = [],
  onClearConsole,
  actions,
  onRun,
  allowFiles = false,
  fixedFiles = [],
  newFile,
  notes,
  compact = false,
  headerEnd,
  foot,
  toolsInFoot = true,
}: {
  files: ReadonlyArray<SourceFile>;
  onFilesChange: (next: SourceFile[]) => void;
  language: LanguageId;
  /** Omit to hide the picker (a studio with one language). */
  onLanguageChange?: (next: LanguageId) => void;
  /** Accessible name of the editing area. */
  label: string;
  messages?: ReadonlyArray<CompilerMessage>;
  consoleLines?: ReadonlyArray<ConsoleLine>;
  onClearConsole?: () => void;
  /** The host's buttons: Run, Submit, Reset… */
  actions: ReactNode;
  /** Ctrl/Cmd+Enter in the editor. */
  onRun?: () => void;
  /** Whether the learner may add and remove files (several classes). */
  allowFiles?: boolean;
  /** Files that cannot be removed (the entry point, files a harness needs). */
  fixedFiles?: ReadonlyArray<string>;
  /** Text a new file starts with, from its name (e.g. a class skeleton). */
  newFile?: (name: string) => string;
  /** What this language can and cannot do here, shown under the editor. */
  notes?: ReactNode;
  /**
   * The problem page's layout: one 44px header row (file tabs, then the language picker and
   * `headerEnd` at the right), and the editor grows to fill the height it is given.
   */
  compact?: boolean;
  /** Controls at the right end of the compact header (fullscreen). */
  headerEnd?: ReactNode;
  /**
   * Compact only. Given it, the header keeps the files, the language and `headerEnd`; this goes
   * at the left of one slim bar under the editor, with `actions` and the "?" at its right.
   */
  foot?: ReactNode;
  /** False where the bar has no width for them (a phone, a tablet's half): the tools stay in the header. */
  toolsInFoot?: boolean;
}) {
  const ids = useId();
  const [active, setActive] = useState(files[0]?.name ?? '');
  const [adding, setAdding] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const lang = languageById(language);
  const current = files.find((f) => f.name === active) ?? files[0];
  const available = LANGUAGES.filter((l) => l.available);
  const unavailable = LANGUAGES.filter((l) => !l.available);

  const byFile = useMemo(() => {
    const m = new Map<string, EditorMessage[]>();
    for (const msg of messages) {
      // A message with no file (a link error) is shown on the first file.
      const file = files.some((f) => f.name === msg.file) ? msg.file : (files[0]?.name ?? '');
      const list = m.get(file) ?? [];
      list.push({ line: msg.line, column: msg.column, severity: msg.severity === 'note' ? 'info' : msg.severity, message: msg.message, source: lang.label });
      m.set(file, list);
    }
    return m;
  }, [messages, files, lang.label]);

  const addError = (() => {
    if (adding === null) return null;
    if (!FILE_NAME.test(adding)) return `Use a name like Shape.${lang.fileExtension}: letters, digits and _, then .${lang.fileExtension}.`;
    const allowed = language === 'cpp' ? ['cpp', 'hpp', 'h'] : [lang.fileExtension];
    if (!allowed.some((x) => adding.endsWith(`.${x}`))) return `A ${lang.label} file ends in ${allowed.map((x) => `.${x}`).join(' or ')}.`;
    if (files.some((f) => f.name === adding)) return `There is already a file named ${adding}.`;
    return null;
  })();

  function edit(content: string) {
    if (current === undefined) return;
    onFilesChange(files.map((f) => (f.name === current.name ? { ...f, content } : f)));
  }

  function add() {
    if (adding === null || addError !== null) return;
    onFilesChange([...files, { name: adding, content: newFile?.(adding) ?? '' }]);
    setActive(adding);
    setAdding(null);
  }

  function remove(name: string) {
    const next = files.filter((f) => f.name !== name);
    onFilesChange(next);
    setConfirmRemove(null);
    if (active === name) setActive(next[0]?.name ?? '');
  }

  const languagePicker = onLanguageChange !== undefined && (
        <div className="ide__lang">
          <Select label="Language" hideLabel={compact} value={language} options={available.map((l) => ({ value: l.id, label: l.label }))} onChange={onLanguageChange} />
          {unavailable.length > 0 && (
            <ul className="ide__unavailable" aria-label="Languages not available here yet">
              {unavailable.map((l) => (
                <li key={l.id}>
                  <strong>{l.label}</strong>: not available yet — {l.unavailableReason}
                </li>
              ))}
            </ul>
          )}
        </div>
      );

  const footed = compact && foot !== undefined;
  const toolsBelow = footed && toolsInFoot;
  const removeFile = allowFiles && current !== undefined && !fixedFiles.includes(current.name) && files.length > 1 && (
    confirmRemove === current.name ? (
      <span className="ide__confirm">
        <Button variant="quiet" onClick={() => remove(current.name)}>
          Remove {current.name} and its code
        </Button>
        <Button variant="quiet" onClick={() => setConfirmRemove(null)}>
          Keep it
        </Button>
      </span>
    ) : (
      <Button variant="quiet" onClick={() => setConfirmRemove(current.name)}>
        Remove file…
      </Button>
    )
  );
  const tools = (
    <>
      {actions !== undefined && actions !== null && <span className="ide__tools">{actions}</span>}
      <HelpButton>
        <p>Tab indents. Press Escape, then Tab, to leave the editor. Ctrl+Enter (Cmd+Enter on a Mac) runs.</p>
        {notes}
      </HelpButton>
    </>
  );

  return (
    <div className={compact ? 'ide ide--compact' : 'ide'} data-foot={footed || undefined} data-single={files.length === 1 && !allowFiles ? true : undefined}>
      {!compact && languagePicker}

      <div className="ide__files">
        <div role="tablist" aria-label="Files" className="ide__tabs">
          {files.map((f) => {
            const errs = (byFile.get(f.name) ?? []).filter((m) => m.severity === 'error').length;
            return (
              <button
                key={f.name}
                type="button"
                role="tab"
                id={`${ids}-tab-${f.name}`}
                aria-selected={current?.name === f.name}
                aria-controls={`${ids}-panel`}
                tabIndex={current?.name === f.name ? 0 : -1}
                className="ide__tab"
                onClick={() => setActive(f.name)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                  const i = files.findIndex((x) => x.name === f.name);
                  const next = files[(i + (e.key === 'ArrowRight' ? 1 : files.length - 1)) % files.length];
                  if (next !== undefined) {
                    setActive(next.name);
                    document.getElementById(`${ids}-tab-${next.name}`)?.focus();
                  }
                }}
              >
                {f.name}
                {errs > 0 && <span className="ide__tab-errs"> — {errs} error{errs === 1 ? '' : 's'}</span>}
              </button>
            );
          })}
        </div>
        {allowFiles && adding === null && (
          compact ? (
            <button type="button" className="ide__icon" aria-label="New file" title="New file" onClick={() => setAdding('')}>
              <Icon name="plus" size={16} />
            </button>
          ) : (
            <Button variant="quiet" onClick={() => setAdding('')}>
              New file
            </Button>
          )
        )}
        {!toolsBelow && removeFile}
        {compact && (
          <span className="ide__head-end">
            {languagePicker}
            {!toolsBelow && tools}
            {headerEnd}
          </span>
        )}
      </div>

      {adding !== null && (
        <form
          className="ide__add"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <label htmlFor={`${ids}-new`}>New file name</label>
          <input
            id={`${ids}-new`}
            className="ide__input"
            value={adding}
            autoFocus
            placeholder={`Shape.${lang.fileExtension}`}
            aria-invalid={adding !== '' && addError !== null}
            aria-describedby={`${ids}-new-hint`}
            onChange={(e) => setAdding(e.target.value.trim())}
          />
          <p id={`${ids}-new-hint`} className="ide__hint">
            {adding === '' ? `Letters, digits and _, ending in .${lang.fileExtension}.` : (addError ?? 'Ready to add.')}
          </p>
          <Button type="submit" disabled={addError !== null}>
            Add file
          </Button>
          <Button variant="quiet" onClick={() => setAdding(null)}>
            Cancel
          </Button>
        </form>
      )}

      <div role="tabpanel" className="ide__panel" id={`${ids}-panel`} aria-labelledby={current === undefined ? undefined : `${ids}-tab-${current.name}`}>
        {current !== undefined && (
          <CodeEditor
            key={`${language}:${current.name}`}
            value={current.content}
            onChange={edit}
            language={language}
            label={files.length > 1 ? `${label}, ${current.name}` : label}
            messages={byFile.get(current.name) ?? []}
            {...(compact ? { describedBy: `${ids}-keys` } : {})}
            {...(onRun === undefined ? {} : { onRun })}
          />
        )}
      </div>
      {compact && (
        <p id={`${ids}-keys`} className={footed ? 'u-visually-hidden' : 'ide__hint ide__keys'}>
          Tab indents. Press Escape, then Tab, to leave the editor.
        </p>
      )}
      {!compact && (
        <>
          <p className="ide__hint">Tab indents. Press Escape, then Tab, to leave the editor. Ctrl+Enter (Cmd+Enter on a Mac) runs.</p>
          {notes !== undefined && <div className="ide__notes">{notes}</div>}
          <div className="ide__actions">{actions}</div>
        </>
      )}

      {messages.length > 0 && (
        <section className="ide__problems" aria-label="Compiler messages">
          <h4 className="ide__h">
            {lang.label} compiler: {messages.filter((m) => m.severity === 'error').length} error{messages.filter((m) => m.severity === 'error').length === 1 ? '' : 's'}
          </h4>
          <ul>
            {messages.map((m, i) => (
              <li key={i} data-severity={m.severity}>
                <button type="button" className="ide__problem" onClick={() => setActive(files.some((f) => f.name === m.file) ? m.file : (files[0]?.name ?? ''))}>
                  {m.file}
                  {m.line > 0 ? `:${String(m.line)}` : ''}
                  {m.column > 0 ? `:${String(m.column)}` : ''} — {m.severity}: {m.message}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {consoleLines.length > 0 && (
        <section className="ide__console" aria-label="Console">
          <div className="ide__console-bar">
            <h4 className="ide__h">Console</h4>
            {onClearConsole !== undefined && (
              <Button variant="quiet" onClick={onClearConsole}>
                Clear
              </Button>
            )}
          </div>
          <pre className="ide__console-out" aria-live="polite">
            {consoleLines.map((l, i) => (
              <span key={i} className="ide__line" data-kind={l.kind}>
                {l.text}
                {'\n'}
              </span>
            ))}
          </pre>
        </section>
      )}
      {footed && (
        <div className="ide__foot">
          <div className="ide__foot-start">{foot}</div>
          {toolsBelow && (
            <div className="ide__foot-end">
              {removeFile}
              {tools}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The compact header's "?": the keyboard hint and the language's notes, out of the way until
 * asked for (owner, 2026-12-09: "everything dumped"). Escape or a click outside closes it.
 */
function HelpButton({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current !== null && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        box.current?.querySelector('button')?.focus();
      }
    };
    addEventListener('pointerdown', onDown);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onDown);
      removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span className="ide__help" ref={box}>
      <button type="button" className="ide__icon" aria-expanded={open} aria-controls={id} aria-label="Editor notes and shortcuts" title="Editor notes and shortcuts" onClick={() => setOpen((o) => !o)}>
        ?
      </button>
      {open && (
        <div id={id} className="ide__help-pop" role="region" aria-label="Editor notes and shortcuts">
          {children}
        </div>
      )}
    </span>
  );
}
