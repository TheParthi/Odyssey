import type { Provenance, Tagged } from '@odyssey/contracts';

export function derived<T>(
  value: T,
  derivedFrom: string,
  reconciledWith?: string,
): Tagged<T> {
  return reconciledWith === undefined
    ? { provenance: 'derived', value, derivedFrom }
    : { provenance: 'derived', value, derivedFrom, reconciledWith };
}

export function modelled<T>(value: T, reason: string): Tagged<T> {
  if (reason.length === 0) {
    throw new Error('modelled: an unexplained model is a lie by omission; give a reason');
  }
  return { provenance: 'modelled', value, reason };
}

export function curated<T>(value: T, source: string, reviewedBy: string | null = null): Tagged<T> {
  return { provenance: 'curated', value, source, reviewedBy };
}

export function isReal<T>(t: Tagged<T>): boolean {
  return t.provenance === 'real';
}

/**
 * What the interface needs to render a tagged value: the value, the provenance, and the
 * one-line attribution shown next to it.
 *
 * ADR-0013 §3 forbids communicating provenance by colour alone, so this returns a `label`
 * that the UI is required to render. The shape of the marker is a second, independent
 * channel and lives in the UI package.
 */
export interface LabelledValue<T> {
  readonly value: T;
  readonly provenance: Provenance;
  readonly label: string;
  readonly attribution: string;
}

export function label<T>(t: Tagged<T>): LabelledValue<T> {
  switch (t.provenance) {
    case 'real':
      return {
        value: t.value,
        provenance: 'real',
        label: 'real',
        attribution: `${t.engine} reported this`,
      };
    case 'derived':
      return {
        value: t.value,
        provenance: 'derived',
        label: 'derived',
        attribution:
          t.reconciledWith === undefined
            ? `reasoned from ${t.derivedFrom}`
            : `reasoned from ${t.derivedFrom}; reconciles with ${t.reconciledWith}`,
      };
    case 'modelled':
      return {
        value: t.value,
        provenance: 'modelled',
        label: 'modelled',
        attribution: t.reason,
      };
    case 'curated':
      return {
        value: t.value,
        provenance: 'curated',
        label: 'curated',
        attribution:
          t.reviewedBy === null
            ? `${t.source}; not reviewed yet`
            : `${t.source}; reviewed by ${t.reviewedBy}`,
      };
  }
}

/** Convenience for display code that has already decided it wants the labelled form. */
export function unwrapLabelled<T>(t: Tagged<T>): LabelledValue<T> {
  return label(t);
}
