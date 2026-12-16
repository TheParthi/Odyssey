import { VOCABULARY, type StructureId } from '@odyssey/engine-dsa';
import { useId } from 'react';
import { CodeEditor } from '../../ide/CodeEditor.js';
import './OpsEditor.css';

/**
 * The operations editor: the shared code editor, holding one operation per line.
 */
export function OpsEditor({
  value,
  onChange,
  onRun,
}: {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
}) {
  return (
    <>
      <CodeEditor value={value} onChange={onChange} language="plain" label="Your operations" onRun={onRun} />
      <p className="lsn__hint">
        One operation per line, run in order. Lines starting with # are notes. Press Ctrl+Enter to
        run; press Escape then Tab to leave the editor.
      </p>
    </>
  );
}

/** Every operation the lesson's structure understands, listed in full. */
export function OpsVocabulary({ structure }: { structure: StructureId }) {
  const id = useId();
  return (
    <section className="ops__vocab" aria-labelledby={`${id}-vocab`}>
      <h3 className="ops__vocab-h" id={`${id}-vocab`}>
        Operations on this structure
      </h3>
      <dl className="ops__vocab-list">
        {Object.entries(VOCABULARY[structure]).map(([verb, sig]) => (
          <div className="ops__vocab-row" key={verb}>
            <dt className="u-mono">{sig.usage}</dt>
            <dd>{sig.summary}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * The engine's own fault, echoed with a caret under the offending character.
 *
 * `ProgramFault.offset` is **zero-based** — `parseProgram` records the index at which the token
 * starts — and everything shown to the learner is converted back to a 1-based position, because
 * that is what every other tool they will use reports. When the engine gives no offset, nothing
 * is drawn: a caret under a guessed position would be worse than no caret at all.
 */
export function FaultPosition({ offset, source }: { offset: number; source: string }) {
  const i = Math.max(0, offset);
  const before = source.slice(0, i);
  const multiline = source.includes('\n');
  const lineNumber = before.split('\n').length;
  const lineStart = before.lastIndexOf('\n') + 1;
  const column = i - lineStart + 1;
  const line = source.split('\n')[lineNumber - 1] ?? '';
  if (line.length === 0) return null;
  const at = line.slice(column - 1, column + 12).trim();
  const where = multiline
    ? `line ${String(lineNumber)}, column ${String(column)}`
    : `column ${String(column)}`;
  return (
    <div className="ops__at">
      <p>
        The engine stopped at <strong>character {i + 1}</strong> of your operations — {where}.
      </p>
      <pre className="ops__at-line u-mono" aria-hidden="true">
        {`${line}\n${' '.repeat(column - 1)}^`}
      </pre>
      <p className="u-visually-hidden">
        That is {where}, at {at === '' ? 'the end of the line' : `“${at}”`}.
      </p>
    </div>
  );
}
