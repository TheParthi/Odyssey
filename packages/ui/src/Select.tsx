import { useId, type ReactNode } from 'react';
import './Select.css';

export interface SelectOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

/**
 * A native <select>, styled. Native because it gets keyboard handling, screen-reader support
 * and the platform's own touch picker for free, and because a custom listbox is a large
 * accessibility surface to own for a control with three options.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel = false,
  leading,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (next: T) => void;
  hideLabel?: boolean;
  leading?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="select">
      <label className={hideLabel ? 'u-visually-hidden' : 'select__label'} htmlFor={id}>
        {label}
      </label>
      <div className="select__field">
        {leading !== undefined && <span className="select__leading">{leading}</span>}
        <select
          className="select__control"
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg className="select__chevron" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </div>
    </div>
  );
}
