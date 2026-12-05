import type { ButtonHTMLAttributes, ReactNode } from 'react';
import './Button.css';

/**
 * Three variants and all eight interactive states. `loading` is a state of the button, not a
 * replacement for it: the label stays readable so the learner knows what is in progress.
 */
export function Button({
  variant = 'secondary',
  loading = false,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet';
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      {...rest}
      className={`btn btn--${variant}`}
      disabled={rest.disabled === true || loading}
      data-loading={loading ? 'true' : undefined}
      aria-busy={loading || undefined}
    >
      {children}
    </button>
  );
}
