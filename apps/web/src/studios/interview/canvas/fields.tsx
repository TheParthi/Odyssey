import type { ValidationProblem } from '@odyssey/engine-sysdesign';
import { useEffect, useId, useState, type ReactNode } from 'react';

/**
 * Form fields for the canvas. A number field keeps what the learner typed (an empty box, "0.")
 * and passes the parsed value on every keystroke; text that is not a number becomes NaN, which
 * the engine's validation reports beside the field. Messages are tied to the input with
 * aria-describedby and aria-invalid, so a screen reader hears them where they apply.
 */

export function Messages({ id, problems }: { id: string; problems: ReadonlyArray<ValidationProblem> }) {
  if (problems.length === 0) return null;
  return (
    <ul className="sdc-msgs" id={id}>
      {problems.map((p, i) => (
        <li key={`${p.code}-${String(i)}`} className="sdc-msg" data-severity={p.severity}>
          <span className="sdc-msg__word">{p.severity === 'error' ? 'Fix:' : 'Note:'}</span> {p.message}
        </li>
      ))}
    </ul>
  );
}

const parse = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));
const show = (n: number): string => (Number.isFinite(n) ? String(n) : '');

export function NumField({
  label,
  value,
  onChange,
  problems = [],
  hint,
  name,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  problems?: ReadonlyArray<ValidationProblem>;
  hint?: ReactNode;
  /** A stable name for tests and the e2e spec, e.g. "replicas-app". */
  name?: string;
}) {
  const id = useId();
  const [text, setText] = useState(show(value));
  // Follow changes made elsewhere (reset, undo, a rename) without fighting the learner's typing.
  useEffect(() => {
    setText((t) => (parse(t) === value || (Number.isNaN(parse(t)) && Number.isNaN(value)) ? t : show(value)));
  }, [value]);
  const msgId = `${id}-msg`;
  const hintId = `${id}-hint`;
  const describedBy = [problems.length > 0 ? msgId : '', hint !== undefined ? hintId : ''].filter((x) => x !== '').join(' ');
  return (
    <div className="sdc-field">
      <label className="sdc-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        className="sdc-input u-mono"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        aria-invalid={problems.some((p) => p.severity === 'error') || undefined}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parse(e.target.value));
        }}
      />
      {hint !== undefined && (
        <p className="sdc-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      <Messages id={msgId} problems={problems} />
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  problems = [],
  hint,
  name,
  wide = false,
  onCommit,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  /** Called when the learner leaves the field or presses Enter in it. */
  onCommit?: () => void;
  problems?: ReadonlyArray<ValidationProblem>;
  hint?: ReactNode;
  name?: string;
  wide?: boolean;
}) {
  const id = useId();
  const msgId = `${id}-msg`;
  const hintId = `${id}-hint`;
  const describedBy = [problems.length > 0 ? msgId : '', hint !== undefined ? hintId : ''].filter((x) => x !== '').join(' ');
  return (
    <div className="sdc-field" data-wide={wide || undefined}>
      <label className="sdc-field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        className="sdc-input"
        type="text"
        autoComplete="off"
        value={value}
        aria-invalid={problems.some((p) => p.severity === 'error') || undefined}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onCommit?.();
        }}
      />
      {hint !== undefined && (
        <p className="sdc-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      <Messages id={msgId} problems={problems} />
    </div>
  );
}

export function CheckField({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (b: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="sdc-check">
      <input id={id} type="checkbox" className="sdc-check__box" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby={hint === undefined ? undefined : `${id}-hint`} />
      <label htmlFor={id} className="sdc-check__label">
        {label}
      </label>
      {hint !== undefined && (
        <p className="sdc-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
