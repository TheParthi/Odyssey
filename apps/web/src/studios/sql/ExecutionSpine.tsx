import type { Tagged } from '@odyssey/contracts';
import { label } from '@odyssey/provenance';
import { ProvenanceMark } from '@odyssey/ui';
import './ExecutionSpine.css';

export type SpineStage =
  | { readonly kind: 'shown'; readonly label: string; readonly rows: Tagged<number> }
  | { readonly kind: 'refused'; readonly label: string; readonly reason: string };

/**
 * THE one memorable element of the product (art direction §6). Everything around it is quiet.
 *
 * Each stage carries a label, a row-count bar scaled to the largest cardinality in the run,
 * and a provenance marker. Where S4's refusal rule fires, the bar is replaced by a hatched
 * gap and the spine visibly breaks, with the reason in prose beside it. That break is the
 * product's thesis in one glyph: a stage the engine did not take is a lacuna in the record,
 * not a number we are willing to invent.
 *
 * Motion: the stages draw in execution order, 320ms apart. It is the only motion in the
 * product that the learner did not trigger directly, and it is informational — it shows the
 * shape of what happened. `prefers-reduced-motion` gets a designed state, not a dead one:
 * the spine appears complete in a single step (see ExecutionSpine.css).
 */
export function ExecutionSpine({
  stages,
  caption,
}: {
  stages: ReadonlyArray<SpineStage>;
  caption?: string;
}) {
  const max = stages.reduce(
    (m, s) => (s.kind === 'shown' ? Math.max(m, label(s.rows).value) : m),
    0,
  );

  return (
    <div className="spine">
      <ol className="spine__list">
        {stages.map((stage, i) => {
          const delay = `${i * 320}ms`;
          if (stage.kind === 'refused') {
            return (
              <li className="spine__row" data-refused="true" key={stage.label} style={{ animationDelay: delay }}>
                <span className="spine__mark">
                  <ProvenanceMark provenance="refused" />
                </span>
                <span className="spine__label u-mono">{stage.label}</span>
                <span className="spine__track">
                  <span className="spine__gap" />
                </span>
                <span className="spine__count u-mono" aria-hidden="true">
                  &mdash;
                </span>
                <span className="spine__word">refused</span>
                <span className="spine__reason">{stage.reason}</span>
              </li>
            );
          }
          const l = label(stage.rows);
          const pct = max === 0 ? 0 : Math.max(2, (l.value / max) * 100);
          return (
            <li
              className="spine__row"
              data-provenance={l.provenance}
              key={stage.label}
              style={{ animationDelay: delay }}
            >
              <span className="spine__mark">
                <ProvenanceMark provenance={l.provenance} />
              </span>
              <span className="spine__label u-mono">{stage.label}</span>
              <span className="spine__track">
                <span className="spine__bar" style={{ ['--bar-pct' as string]: `${pct}%` }} />
              </span>
              <span className="spine__count u-mono">{l.value.toLocaleString()}</span>
              <span className="spine__word">{l.label}</span>
              <span className="spine__reason">{l.attribution}</span>
            </li>
          );
        })}
      </ol>
      {caption !== undefined && <p className="spine__caption">{caption}</p>}
    </div>
  );
}
