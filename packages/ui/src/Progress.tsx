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
