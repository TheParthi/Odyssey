import { creditsRoute } from './creditSources.js';
import './SourcesLine.css';

/**
 * The one line a problem page says about where it came from.
 *
 * Every bank used to print its source's brand name on the row, on the filter and on the problem
 * (1,594 times in the DSA bank alone). The owner asked for that to stop and for one Credits page
 * instead (2026-12-11). So: one quiet line at the foot of a problem, no brand name in it, opening
 * the section of `#/credits` that belongs to this problem's source — where what was used, the
 * licence and the link are given in full.
 *
 * Nothing is dropped from the data. Two kinds of fact that no page-level credit can hold stay on
 * the problem, unbranded:
 *   - `extra`: the exact page this problem was found on, with the date it was checked.
 *   - `readings`: the reading a search returned for this problem. Numbered, because a label would
 *     put the site's name back on the line; each link still says where it goes on hover and to a
 *     screen reader, through its own URL.
 */
export function SourcesLine({
  creditId,
  extra,
  readings,
}: {
  /** A section id from `creditSources.ts`, so the link never lands on a dead anchor. */
  readonly creditId: string;
  readonly extra?: { readonly url: string; readonly label: string; readonly note: string };
  readonly readings?: ReadonlyArray<{ readonly url: string }>;
}) {
  return (
    <p className="psources">
      <a className="psources__link" href={creditsRoute(creditId)}>
        Sources and credits
      </a>
      {extra !== undefined && (
        <>
          {' · '}
          <span className="psources__note">
            {extra.note}{' '}
            <a className="psources__link" href={extra.url} rel="noreferrer noopener" target="_blank">
              {extra.label}
            </a>
          </span>
        </>
      )}
      {readings !== undefined && readings.length > 0 && (
        <>
          {' · '}
          <span className="psources__note">
            Further reading, found by search and not opened by a person:{' '}
            {readings.map((r, i) => (
              <span key={r.url}>
                {i > 0 && ' '}
                <a className="psources__link" href={r.url} rel="noreferrer noopener" target="_blank" title={r.url}>
                  {i + 1}
                  <span className="u-visually-hidden"> — reading {i + 1}, opens in a new tab</span>
                </a>
              </span>
            ))}
          </span>
        </>
      )}
    </p>
  );
}
