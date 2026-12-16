import type { Tagged } from '@odyssey/contracts';
import { label } from '@odyssey/provenance';
import { ProvenanceMark } from './ProvenanceMark.js';
import './TaggedValue.css';

/**
 * The only way a tagged value reaches the screen. It renders the mark, the value, and the
 * provenance word — so a learner never sees a number whose authority is unstated.
 *
 * `attribution` is exposed as the accessible description rather than a hover-only tooltip,
 * because on a touch device there is no hover and the attribution is not optional detail.
 */
/**
 * An attribution in a learner's words. The data keeps the source document and the test that pins a
 * measured value; neither file name means anything on the page.
 */
export function learnerAttribution(attribution: string): string {
  return attribution.replace(/^docs\/[^;]*/, 'Written for Odyssey').replace(/ and pinned by [\w-]+(\.[\w-]+)*\.ts/, ' and checked by an automated test');
}

export function TaggedValue<T extends string | number>({
  tagged,
  format,
  compact = false,
}: {
  tagged: Tagged<T>;
  format?: (v: T) => string;
  /** Drop the visible attribution where the column is too narrow for it. The attribution
   *  stays in the accessible description, so nothing is hidden from a screen reader. */
  compact?: boolean;
}) {
  const l = label(tagged);
  const shown = format !== undefined ? format(l.value) : String(l.value);
  const attribution = learnerAttribution(l.attribution);
  return (
    <span className="tval" data-provenance={l.provenance}>
      <ProvenanceMark provenance={l.provenance} />
      <span className="tval__value u-mono">{shown}</span>
      <span className="tval__label">{l.label}</span>
      <span className="u-visually-hidden">{` — ${attribution}`}</span>
      {!compact && (
        <span className="tval__attr" aria-hidden="true">
          {attribution}
        </span>
      )}
    </span>
  );
}
