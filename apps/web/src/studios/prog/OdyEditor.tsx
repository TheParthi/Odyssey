import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { HighlightStyle, bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import { odySupport } from './odyLanguage.js';

/**
 * The Programming studio's editor: CodeMirror with Ody support (odyLanguage.ts). Same rules as
 * the other studio editors: 16px text, colours from `--c-code-*` tokens, Tab moves focus and is
 * not captured (WCAG 2.1.2), Enter keeps the indentation, Ctrl/Cmd+Enter runs.
 */
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.atom], color: 'var(--c-code-keyword)' },
  { tag: t.string, color: 'var(--c-code-string)' },
  { tag: t.number, color: 'var(--c-code-number)' },
  { tag: t.comment, color: 'var(--c-code-comment)', fontStyle: 'italic' },
  { tag: t.standard(t.variableName), color: 'var(--c-code-function)' },
]);

const theme = EditorView.theme({
  '&': { color: 'var(--c-text)', backgroundColor: 'var(--c-surface)', fontSize: 'var(--t-16)', height: '100%' },
  '.cm-content': { fontFamily: 'var(--f-mono)', caretColor: 'var(--c-text)', padding: 'var(--s-2) 0' },
  '.cm-scroller': { fontFamily: 'var(--f-mono)', lineHeight: '1.6', overflow: 'auto' },
  '.cm-gutters': { backgroundColor: 'var(--c-surface)', color: 'var(--c-text-muted)', borderRight: '1px solid var(--c-border)' },
  '.cm-activeLine': { backgroundColor: 'var(--c-surface-hover)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--c-surface-hover)', color: 'var(--c-text)' },
  '&.cm-focused': { outline: '2px solid var(--c-focus)', outlineOffset: '-2px' },
  '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--c-text)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'var(--c-accent-subtle)' },
  '.cm-tooltip': { backgroundColor: 'var(--c-surface)', color: 'var(--c-text)', border: '1px solid var(--c-border)', borderRadius: 'var(--r-sm)' },
  // Eight rows and no inner scroll: a scrolling list here cannot take keyboard focus (axe).
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { maxHeight: 'none' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--c-accent-subtle)', color: 'var(--c-text)' },
});

export function OdyEditor({
  value,
  onChange,
  onRun,
  disabled = false,
  describedBy,
}: {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  disabled?: boolean;
  describedBy?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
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
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          autocompletion({ icons: false, maxRenderedOptions: 8 }),
          highlightActiveLine(),
          syntaxHighlighting(highlight),
          odySupport(),
          theme,
          EditorView.contentAttributes.of({
            'aria-label': 'Your program',
            tabindex: '0',
            'aria-multiline': 'true',
            spellcheck: 'false',
            autocapitalize: 'off',
            autocorrect: 'off',
            ...(describedBy === undefined ? {} : { 'aria-describedby': describedBy }),
          }),
          keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.onRun(), true) }, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString());
          }),
          editable.current.of(EditorView.editable.of(!disabled)),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // Created once; value and disabled are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: editable.current.reconfigure(EditorView.editable.of(!disabled)) });
  }, [disabled]);

  useEffect(() => {
    const v = view.current;
    if (v === null) return;
    const now = v.state.doc.toString();
    if (now !== value) v.dispatch({ changes: { from: 0, to: now.length, insert: value } });
  }, [value]);

  return <div ref={host} className="pcode__host" />;
}
