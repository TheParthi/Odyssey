import { LOGO_O } from './Logo.js';
import './RouteLoading.css';

/** The path round the O: an ellipse, begun at its left end so that its first half passes behind. */
const ORBIT = 'M2 50A47 15 0 0 1 96 50A47 15 0 0 1 2 50Z';

/** The star and the light behind it. Each length ends at the star, so together they fade out. */
function Comet() {
  return (
    <>
      {([[38, 0.3], [24, 0.5], [11, 1]] as const).map(([long, strength]) => (
        <path key={long} className="rload__tail" d={ORBIT} pathLength={100} strokeOpacity={strength} strokeDasharray={`0 ${String(100 - long)} ${String(long)} 0`} />
      ))}
      <path className="rload__star" d="M0-9Q1.4-1.4 9 0Q1.4 1.4 0 9Q-1.4 1.4-9 0Q-1.4-1.4 0-9Z" style={{ offsetPath: `path('${ORBIT}')` }} />
    </>
  );
}

/**
 * What a route shows while its own download arrives: Odyssey's mark, with the star travelling its
 * path, behind the O and round the front (owner, 2026-12-16). It never claims a percentage,
 * because nothing here knows how much has arrived, and it waits a moment before appearing so that
 * a quick page does not flash it.
 *
 * Nothing here is imported from a studio: this file is in the entry chunk, and must stay small.
 */
export function RouteLoading({ label }: { label: string }) {
  return (
    <div className="rload">
      <svg className="rload__mark" viewBox="-4 -4 106 108" aria-hidden="true" focusable="false">
        <clipPath id="rload-front">
          <rect x="-20" y="50" width="140" height="40" />
        </clipPath>
        <g transform="rotate(-27 49 50)">
          <path className="rload__orbit" d={ORBIT} />
          <Comet />
        </g>
        <path d={LOGO_O} fill="currentColor" fillRule="evenodd" />
        <g transform="rotate(-27 49 50)">
          <g clipPath="url(#rload-front)">
            <path className="rload__orbit rload__orbit--front" d={ORBIT} />
            <path className="rload__orbit" d={ORBIT} />
            <Comet />
          </g>
        </g>
      </svg>
      <p className="rload__status" role="status" aria-live="polite">
        {label}
      </p>
    </div>
  );
}
