import { useId, type KeyboardEvent } from 'react';
import './SqlEditor.css';

/**
 * THE EDITOR INTEGRATION BOUNDARY (ADR-0006 §5).
 *
 * This is the interface the studio codes against. The implementation below is a plain
 * textarea, deliberately: it is a real, working, accessible editor, and swapping in CodeMirror
 * 6 later changes this file only.
 *
 * Two constraints are already satisfied here and must survive the swap:
 *  - Text is 16px. S6 measured CodeMirror's default at 13px, which is below the body floor.
 *  - Tab moves focus and is not captured. WCAG 2.1.2 (No Keyboard Trap) is why Monaco was
 *    rejected in ADR-0013; an editor that eats Tab strands a keyboard user in the query box.
 *    Cmd/Ctrl+Enter runs the query, which is the only key this component claims.
 */
export function SqlEditor({
  value,
  onChange,
  onRun,
  disabled = false,
}: {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  disabled?: boolean;
}) {
  const id = useId();
  const hintId = `${id}-hint`;

  function keyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onRun();
    }
  }

  return (
    <div className="editor">
      <label className="u-visually-hidden" htmlFor={id}>
        Your SQL query
      </label>
      <textarea
        className="editor__area u-mono"
        id={id}
        value={value}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        disabled={disabled}
        aria-describedby={hintId}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={keyDown}
      />
      <p className="editor__hint" id={hintId}>
        Tab moves to the next control. Press Ctrl+Enter, or Cmd+Enter, to run.
      </p>
    </div>
  );
}
