import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { forceLinting, linter, lintGutter, lintKeymap, type Diagnostic } from '@codemirror/lint';
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useRef, useState } from 'react';
import { languageById, type LanguageId } from './languages.js';
import './ide.css';

/**
 * The code editor every studio uses: CodeMirror 6 (MIT, https://codemirror.net), with line
 * numbers, syntax colours, bracket matching, completion, search, undo history and live error
 * marks from the language plug-in (languages.ts).
 *
 * Keyboard: Tab indents, as in any IDE. Press Escape and then Tab to move focus out of the
 * editor (CodeMirror's tab-focus mode) — the hint under the editor says so. Ctrl/Cmd+Enter runs
 * the host's primary action when one is given.
 *
 * Colours come from tokens only (`--c-code-*`, checked for contrast by check-contrast.mjs).
 */

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword, t.modifier, t.self, t.null, t.bool], color: 'var(--c-code-keyword)' },
  { tag: [t.string, t.special(t.string), t.regexp, t.escape], color: 'var(--c-code-string)' },
  { tag: [t.number, t.integer, t.float], color: 'var(--c-code-number)' },
  { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: 'var(--c-code-comment)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], color: 'var(--c-code-function)' },
  { tag: [t.typeName, t.className, t.namespace, t.definition(t.typeName)], color: 'var(--c-code-type)' },
  { tag: t.invalid, textDecoration: 'underline wavy' },
]);

const theme = EditorView.theme({
  '&': { color: 'var(--c-text)', backgroundColor: 'var(--c-bg)', fontSize: 'var(--t-14)' },
  '.cm-content': { fontFamily: 'var(--f-mono)', caretColor: 'var(--c-text)', padding: 'var(--s-2) 0' },
  '.cm-scroller': { fontFamily: 'var(--f-mono)', lineHeight: '1.6' },
  '.cm-gutters': { backgroundColor: 'var(--c-bg)', color: 'var(--c-text-muted)', borderRight: '1px solid var(--c-border)' },
  '.cm-activeLine': { backgroundColor: 'var(--c-surface-hover)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--c-surface-hover)', color: 'var(--c-text)' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--c-text)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'var(--c-accent-subtle)' },
  '.cm-matchingBracket': { outline: '1px solid var(--c-border-strong)', backgroundColor: 'transparent' },
  '.cm-tooltip': { backgroundColor: 'var(--c-surface)', color: 'var(--c-text)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-sm)' },
  // Eight rows and no inner scroll: a scrolling list here cannot take keyboard focus (axe).
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { maxHeight: 'none' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--c-accent-subtle)', color: 'var(--c-text)' },
  '.cm-diagnostic-error': { borderLeftColor: 'var(--c-danger)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--c-danger)' },
});

/** A message from a compiler or a run, placed on a line of this file. */
export interface EditorMessage {
  /** 1-based. 0 means "no line": shown on the first line. */
  readonly line: number;
  /** 1-based; 0 when unknown (the whole line is marked). */
  readonly column: number;
  readonly severity: 'error' | 'warning' | 'info';
  readonly message: string;
  /** Who said it, e.g. "clang", "javac", "Run". */
  readonly source: string;
}

function toDiagnostics(doc: { lines: number; line: (n: number) => { from: number; to: number } }, messages: ReadonlyArray<EditorMessage>): Diagnostic[] {
  return messages.map((m) => {
    const line = doc.line(Math.min(Math.max(1, m.line), doc.lines));
    const from = m.column > 0 ? Math.min(line.to, line.from + m.column - 1) : line.from;
    const to = m.column > 0 ? Math.min(line.to, from + 1) : line.to;
    return { from, to: Math.max(from, to), severity: m.severity, message: m.message, source: m.source };
  });
}

export interface CodeEditorProps {
  readonly value: string;
  readonly onChange: (next: string) => void;
  /** 'plain': no language support, for the studios' own command languages (operations, git). */
  readonly language: LanguageId | 'plain';
  /** The accessible name of the editing area, e.g. "Your solution". */
  readonly label: string;
  /** Ctrl/Cmd+Enter. */
  readonly onRun?: () => void;
  readonly id?: string;
  /** Compiler or run messages for this file; they are marked in the gutter and on the line. */
  readonly messages?: ReadonlyArray<EditorMessage>;
  /** Ids of text that describes the editing area, such as how to leave it by keyboard. */
  readonly describedBy?: string;
}

export function CodeEditor({ value, onChange, language, label, onRun, id, messages, describedBy }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lang = useRef(new Compartment());
  const latest = useRef({ onChange, onRun });
  latest.current = { onChange, onRun };
  const [loadError, setLoadError] = useState<string | null>(null);
  const external = useRef<ReadonlyArray<EditorMessage>>(messages ?? []);
  // A compiler message belongs to the text it was about: once the learner edits, it is dropped
  // rather than left pointing at a line that has changed.
  const messagesFor = useRef<string | null>(messages === undefined || messages.length === 0 ? null : value);

  // Create the view once.
  useEffect(() => {
    if (host.current === null) return;
    const base: Extension = [
      lineNumbers(),
      highlightActiveLineGutter(),
      lintGutter(),
      linter((v) => (messagesFor.current === v.state.doc.toString() ? toDiagnostics(v.state.doc, external.current) : []), { delay: 0 }),
      history(),
      drawSelection(),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      autocompletion({ maxRenderedOptions: 8 }),
      highlightActiveLine(),
      highlightSelectionMatches(),
      syntaxHighlighting(highlight),
      indentUnit.of('  '),
      EditorState.tabSize.of(2),
      theme,
      EditorView.lineWrapping,
      // tabindex: a long document scrolls, and this is what makes that scroll area keyboard reachable.
      EditorView.contentAttributes.of({ 'aria-label': label, tabindex: '0', ...(id === undefined ? {} : { id }), ...(describedBy === undefined ? {} : { 'aria-describedby': describedBy }) }),
      keymap.of([
        { key: 'Mod-Enter', run: () => (latest.current.onRun === undefined ? false : (latest.current.onRun(), true)) },
        ...closeBracketsKeymap,
        ...defaultKeymap,
        ...searchKeymap,
        ...historyKeymap,
        ...completionKeymap,
        ...lintKeymap,
        indentWithTab,
      ]),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) latest.current.onChange(u.state.doc.toString());
      }),
      lang.current.of([]),
    ];
    const v = new EditorView({ parent: host.current, state: EditorState.create({ doc: value, extensions: base }) });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The view is created once; later value, label and language changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the language plug-in (lazily) whenever it changes.
  useEffect(() => {
    if (language === 'plain') return;
    let live = true;
    const plugin = languageById(language);
    plugin
      .load()
      .then((ext) => {
        if (live) view.current?.dispatch({ effects: lang.current.reconfigure(ext) });
        if (live) setLoadError(null);
      })
      .catch((e: unknown) => {
        if (live) setLoadError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      live = false;
    };
  }, [language]);

  useEffect(() => {
    external.current = messages ?? [];
    messagesFor.current = messages === undefined || messages.length === 0 ? null : (view.current?.state.doc.toString() ?? null);
    if (view.current !== null) forceLinting(view.current);
  }, [messages]);

  // A value set from outside (Reset, Load the reference) replaces the document.
  useEffect(() => {
    const v = view.current;
    if (v === null) return;
    const now = v.state.doc.toString();
    if (now !== value) v.dispatch({ changes: { from: 0, to: now.length, insert: value } });
  }, [value]);

  return (
    <div className="ide-editor">
      <div ref={host} className="ide-editor__host" />
      {loadError !== null && (
        <p className="ide-editor__error" role="alert">
          The editor support for this language did not load: {loadError}
        </p>
      )}
    </div>
  );
}
