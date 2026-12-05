import type { Provenance } from '@odyssey/contracts';
import './ProvenanceMark.css';

/**
 * Provenance has THREE independent channels: shape, text label, and colour — in that order
 * of authority. ADR-0013 §3 forbids colour alone, and this is the product's central
 * distinction, so it must survive colour blindness and a greyscale printout.
 *
 * The shapes are drawn, not typed: no glyph, no emoji.
 */
export const PROVENANCE_SHAPE: Record<Provenance | 'refused', string> = {
  real: 'solid',
  derived: 'hollow',
  modelled: 'dashed',
  curated: 'underscored',
  refused: 'hatched gap',
};

export function ProvenanceMark({
  provenance,
  size = 12,
}: {
  provenance: Provenance | 'refused';
  size?: number;
}) {
  const c = `var(--c-${provenance === 'refused' ? 'lacuna' : provenance})`;
  return (
    <svg
      className="pmark"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
    >
      {provenance === 'real' && <circle cx="6" cy="6" r="4" fill={c} />}
      {provenance === 'derived' && (
        <circle cx="6" cy="6" r="3.6" fill="none" stroke={c} strokeWidth="1.6" />
      )}
      {provenance === 'modelled' && (
        <circle
          cx="6"
          cy="6"
          r="3.6"
          fill="none"
          stroke={c}
          strokeWidth="1.6"
          strokeDasharray="2.2 2"
        />
      )}
      {provenance === 'curated' && (
        <>
          <circle cx="6" cy="4.6" r="2.6" fill="none" stroke={c} strokeWidth="1.6" />
          <line x1="1.5" y1="10.2" x2="10.5" y2="10.2" stroke={c} strokeWidth="1.6" />
        </>
      )}
      {provenance === 'refused' && (
        <>
          <line x1="0" y1="9" x2="9" y2="0" stroke={c} strokeWidth="1.3" />
          <line x1="3" y1="12" x2="12" y2="3" stroke={c} strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}
