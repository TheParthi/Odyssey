import type { Tagged } from '@odyssey/contracts';
import { label } from '@odyssey/provenance';
import { ProvenanceMark } from '@odyssey/ui';
import './ExecutionSpine.css';

export type SpineStage =
  | {
      readonly kind: 'shown';
      readonly label: string;
      readonly rows: Tagged<number>;
      /**
       * How many rows reached this stage — which is the preceding stage's output, and nothing
       * more than that. `J2` step 3 asks the product to *show* a join fanning out, and until
       * this existed the spine showed each stage's size but never the relationship between
       * two of them: `Hash 4,537` then `Hash Join 13,611` is a fan-out only to a reader who
       * already knows to divide. Absent on the first stage, because nothing came before it.
       */
      readonly from?: Tagged<number>;
    }
  | { readonly kind: 'refused'; readonly label: string; readonly reason: string };

/**
 * What one stage did to the row count, in words.
 *
 * Both cardinalities are the engine's. The comparison between them is arithmetic this component
 * performs, so it says `derived` out loud rather than letting a computed figure sit beside two
 * measured ones looking equally measured. A stage that changed nothing returns null: the spine
 * is quiet where there is nothing to say.
 */
export function changeText(from: number, to: number): string | null {
  if (from === to) return null;
  const f = from.toLocaleString();
  if (to > from) {
    const factor = from === 0 ? null : to / from;
    const times =
      factor === null ? '' : `${factor >= 10 ? factor.toFixed(0) : factor.toFixed(2)}x `;
    return `${times}the ${f} rows that reached it — ${(to - from).toLocaleString()} more came out than went in (derived)`;
  }
  return `${(from - to).toLocaleString()} of the ${f} rows that reached it did not come out (derived)`;
}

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
  current,
}: {
  stages: ReadonlyArray<SpineStage>;
  caption?: string;
  /**
   * Step-by-step mode (the Solution tab's player): stages after `current` are held back, and
   * the current one is marked. The scale is still set by every stage, so a bar never rescales
   * as later stages appear. Omitted: every stage is shown, as before.
   */
  current?: number;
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
              <li className="spine__row" data-refused="true" key={stage.label} style={{ animationDelay: delay }} hidden={current !== undefined && i > current} aria-current={current === i ? 'step' : undefined}>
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
                <span className="spine__word">not shown</span>
                <span className="spine__reason">{stage.reason}</span>
              </li>
            );
          }
          const l = label(stage.rows);
          const pct = max === 0 ? 0 : Math.max(2, (l.value / max) * 100);
          // The inlet: a dashed ghost drawn to the width of what came IN. Where a stage grew,
          // the solid bar runs past it; where it shrank, the ghost runs past the bar and the
          // rows that did not survive are the visible remainder. One element, both stories,
          // and no new colour — the restraint is deliberate, the bar is still the figure.
          const inlet = stage.from === undefined ? null : label(stage.from);
          const inletPct =
            inlet === null || max === 0 ? null : Math.max(2, (inlet.value / max) * 100);
          const change = inlet === null ? null : changeText(inlet.value, l.value);
          return (
            <li
              className="spine__row"
              data-provenance={l.provenance}
              data-change={change === null ? undefined : l.value > inlet!.value ? 'grew' : 'shrank'}
              key={stage.label}
              style={{ animationDelay: delay }}
              hidden={current !== undefined && i > current}
              aria-current={current === i ? 'step' : undefined}
            >
              <span className="spine__mark">
                <ProvenanceMark provenance={l.provenance} />
              </span>
              <span className="spine__label u-mono">{stage.label}</span>
              <span className="spine__track">
                {inletPct !== null && change !== null && (
                  <span
                    className="spine__inlet"
                    style={{ ['--inlet-pct' as string]: `${inletPct}%` }}
                  />
                )}
                <span className="spine__bar" style={{ ['--bar-pct' as string]: `${pct}%` }} />
              </span>
              <span className="spine__count u-mono">{l.value.toLocaleString()}</span>
              <span className="spine__word">{l.label}</span>
              <span className="spine__reason">
                {l.attribution}
                {change !== null && <span className="spine__change"> {change}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {caption !== undefined && <p className="spine__caption">{caption}</p>}
    </div>
  );
}
