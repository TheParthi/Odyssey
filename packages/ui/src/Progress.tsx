import './Progress.css';

/**
 * A determinate bar when the total is known, and an honest indeterminate track when it is
 * not. It never fakes motion toward a total it has not been told: ADR-0010 requires real byte
 * progress, and an animation that implies progress it cannot measure is the same lie in a
 * smaller place.
 */
export function Progress({
  label,
  value,
  max,
  detail,
}: {
  label: string;
  value: number;
  max: number | null;
  detail?: string;
}) {
  const known = max !== null && max > 0;
  const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="progress">
      <div className="progress__row">
        <span className="progress__label">{label}</span>
        {detail !== undefined && <span className="progress__detail u-mono">{detail}</span>}
      </div>
      <div
        className="progress__track"
        data-indeterminate={known ? undefined : 'true'}
        role="progressbar"
        aria-label={label}
        {...(known
          ? { 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 }
          : {})}
      >
        <div
          className="progress__fill"
          style={known ? { ['--progress-pct' as string]: `${pct}%` } : undefined}
        />
      </div>
    </div>
  );
}

export type ProgressTone = 'accent' | 'diff-1' | 'diff-2' | 'diff-3';

/**
 * A bare bar for lists: no visible label row, because the list draws its own count beside it
 * in a fixed column. The accessible values are the COUNTS, not a percentage — "12 of 40 done"
 * is the fact; 30% is arithmetic on it.
 *
 * `pattern="lacuna"` is the coverage strip: the filled part is solid, the rest is the hatched
 * lacuna — a gap Odyssey has not built, drawn as a gap rather than as an empty track.
 */
export function ProgressBar({
  label,
  value,
  max,
  tone = 'accent',
  size = 'md',
  pattern,
  valueText,
}: {
  label: string;
  /** `null` while the count is not known yet: an honest indeterminate track. */
  value: number | null;
  max: number;
  tone?: ProgressTone;
  size?: 'sm' | 'md' | 'xs';
  pattern?: 'lacuna';
  valueText?: string;
}) {
  const known = value !== null && max > 0;
  const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className="gauge"
      data-size={size}
      data-tone={tone}
      data-pattern={pattern}
      data-indeterminate={value === null ? 'true' : undefined}
      role="progressbar"
      aria-label={label}
      {...(known
        ? {
            'aria-valuenow': value,
            'aria-valuemin': 0,
            'aria-valuemax': max,
            'aria-valuetext': valueText ?? `${String(value)} of ${String(max)}`,
          }
        : value === null
          ? { 'aria-busy': true }
          : {})}
    >
      <div className="gauge__fill" style={{ ['--progress-pct' as string]: `${String(pct)}%` }} />
    </div>
  );
}
