import type { Tagged } from '@odyssey/contracts';

/**
 * Who wrote this lesson and whether a person has checked it, in a learner's words. The internal
 * source path the provenance tag carries stays in the data; it is not something to read.
 */
export function ReviewNote({ of, className }: { of: Tagged<unknown>; className: string }) {
  const reviewer = of.provenance === 'curated' ? of.reviewedBy : null;
  return (
    <p className={className}>
      {reviewer === null ? 'Written for Odyssey; not reviewed yet by a person.' : `Written for Odyssey; reviewed by ${reviewer}.`}
    </p>
  );
}
