import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { PostgreSQL, sql } from '@codemirror/lang-sql';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder } from '@codemirror/view';
import type { DatasetDescriptor } from '@odyssey/contracts';
import { tags as t } from '@lezer/highlight';
import { useEffect, useId, useRef } from 'react';
import './SqlEditor.css';

/**
 * THE EDITOR INTEGRATION BOUNDARY (ADR-0006 §5): the SQL editor, now CodeMirror 6 with
 * `@codemirror/lang-sql` (MIT, pinned) in its PostgreSQL dialect.
 *
 * What it adds over the textarea it replaces: line numbers, SQL colours from the `--c-code-*`
 * tokens, and completion that knows the tables — table names everywhere, then the columns of
 * the tables a query names. The schema comes from the dataset the lesson actually runs against.
 *
 * Two constraints from the textarea survive the swap, deliberately:
 *  - Text is 16px (the body floor; CodeMirror's default is 13px).
 *  - Tab moves focus and is NOT captured (WCAG 2.1.2, No Keyboard Trap; the reason Monaco was
 *    rejected in ADR-0013). Indentation is two spaces typed by hand or kept from Enter.
 *    Ctrl/Cmd+Enter runs the query.
 */

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier, t.null, t.bool], color: 'var(--c-code-keyword)' },
  { tag: [t.string, t.special(t.string)], color: 'var(--c-code-string)' },
  { tag: [t.number, t.integer, t.float], color: 'var(--c-code-number)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--c-code-comment)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.standard(t.name)], color: 'var(--c-code-function)' },
  { tag: [t.typeName, t.special(t.name)], color: 'var(--c-code-type)' },
]);

const theme = EditorView.theme({
  '&': { color: 'var(--c-text)', backgroundColor: 'var(--c-surface)', fontSize: 'var(--t-16)', height: '100%' },
  '.cm-content': { fontFamily: 'var(--f-mono)', caretColor: 'var(--c-text)', padding: 'var(--s-2) 0', minHeight: '8rem' },
  '.cm-scroller': { fontFamily: 'var(--f-mono)', lineHeight: '1.6', overflow: 'auto' },
  '.cm-gutters': { backgroundColor: 'var(--c-surface)', color: 'var(--c-text-muted)', borderRight: '1px solid var(--c-border)' },
  '.cm-activeLine': { backgroundColor: 'var(--c-surface-hover)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--c-surface-hover)', color: 'var(--c-text)' },
  // The visible focus ring sits on the editor box (within two levels of the focused content).
  '&.cm-focused': { outline: '2px solid var(--c-focus)', outlineOffset: '-2px' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--c-text)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'var(--c-accent-subtle)' },
  // Secondary, not muted: it sits on the active line's tint, where muted fell to 4.41:1 in dark.
  '.cm-placeholder': { color: 'var(--c-text-secondary)' },
  '.cm-tooltip': { backgroundColor: 'var(--c-surface)', color: 'var(--c-text)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-sm)' },
  // Eight rows and no inner scroll: a scrolling list here cannot take keyboard focus (axe).
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { maxHeight: 'none' },
  '.cm-tooltip-autocomplete > ul > li': { fontFamily: 'var(--f-mono)', padding: 'var(--s-1) var(--s-2)' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--c-accent-subtle)', color: 'var(--c-text)' },
});

/** The schema lang-sql completes from: every table, with its columns, as the dataset lists them. */
export function schemaOf(dataset: DatasetDescriptor): Record<string, ReadonlyArray<string>> {
  return Object.fromEntries(dataset.tables.map((tb) => [tb.name, tb.columns.map((c) => c.name)]));
}

export function SqlEditor({
  value,
  onChange,
  onRun,
  dataset,
  schema,
  disabled = false,
}: {
  /** Completion tables given directly (a bank problem's own tables). Wins over `dataset`. */
  schema?: Record<string, ReadonlyArray<string>>;
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  /** The tables completion offers. */
  dataset?: DatasetDescriptor;
  disabled?: boolean;
}) {
  const tables = schema ?? (dataset === undefined ? {} : schemaOf(dataset));
  const id = useId();
  const hintId = `${id}-hint`;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lang = useRef(new Compartment());
  const editable = useRef(new Compartment());
  const latest = useRef({ onChange, onRun });
  latest.current = { onChange, onRun };

  useEffect(() => {
    if (host.current === null) return;
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          history(),
          drawSelection(),
          bracketMatching(),
          closeBrackets(),
          autocompletion({ icons: false, maxRenderedOptions: 8 }),
          highlightActiveLine(),
          syntaxHighlighting(highlight),
          placeholder('select …'),
          theme,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            'aria-label': 'Your SQL query',
            'aria-describedby': hintId,
            'aria-multiline': 'true',
            spellcheck: 'false',
            autocapitalize: 'off',
            autocorrect: 'off',
          }),
          keymap.of([
            { key: 'Mod-Enter', run: () => (latest.current.onRun(), true) },
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
            ...completionKeymap,
          ]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString());
          }),
          lang.current.of(sql({ dialect: PostgreSQL, schema: tables as Record<string, string[]> })),
          editable.current.of(EditorView.editable.of(!disabled)),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // Created once; value, schema and disabled are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: lang.current.reconfigure(sql({ dialect: PostgreSQL, schema: tables as Record<string, string[]> })) });
    // `tables` is derived from these two.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, schema]);

  useEffect(() => {
    view.current?.dispatch({ effects: editable.current.reconfigure(EditorView.editable.of(!disabled)) });
  }, [disabled]);

  // A value set from outside (a restored draft, "Try it", a replayed query) replaces the document.
  useEffect(() => {
    const v = view.current;
    if (v === null) return;
    const now = v.state.doc.toString();
    if (now !== value) v.dispatch({ changes: { from: 0, to: now.length, insert: value } });
  }, [value]);

  return (
    <div className="editor">
      <div ref={host} className="editor__host" />
      <p className="editor__hint" id={hintId}>
        Ctrl+Enter runs the query. Table and column names complete as you type; Tab leaves the editor.
      </p>
    </div>
  );
}
