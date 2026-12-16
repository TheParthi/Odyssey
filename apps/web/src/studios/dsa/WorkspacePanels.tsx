import type { Tagged } from '@odyssey/contracts';
import {
  COUNTER_NAMES,
  ENGINE_ID,
  height,
  inOrder,
  type Counters,
  type Frame,
  type InvariantResult,
  type Snapshot,
} from '@odyssey/engine-dsa';
import { derived } from '@odyssey/provenance';
import { Button, TaggedValue } from '@odyssey/ui';
import { useEffect, useRef, useState } from 'react';
import { SPEEDS } from './bank/Player.js';
import { structureText } from './StructureView.js';
import './WorkspacePanels.css';

/* ===================================================================== scrubber */

/**
 * The step control.
 *
 * SQL Studio has no equivalent, and could not have one: a query's result arrives once. A data
 * structure execution is a sequence of states the engine retained, so `Timeline.reversible` is
 * `true` here and stepping backwards is a seek rather than a re-run (ADR-0015 decision 4).
 *
 * It is a `range` input on purpose. A slider is keyboard-operable with arrows, Home and End for
 * free, announces its own position, and is draggable — all of which a row of buttons would have
 * had to reimplement, worse.
 */
export function StepScrubber({
  index,
  total,
  label: stepLabel,
  onSeek,
  onNudge,
}: {
  index: number;
  total: number;
  label: string;
  /** Jump to an absolute step. The slider's own semantics. */
  onSeek: (next: number) => void;
  /**
   * Move by a delta, resolved against the *current* step rather than the rendered one.
   *
   * Not the same thing as `onSeek(index + 1)`, and the difference is a real defect found by
   * clicking Forward quickly in a browser on 2026-12-06: every click in one batch read the same
   * `index` from its render closure, computed the same `index + 1`, and the timeline advanced a
   * single step for all of them. A delta the parent applies functionally cannot go stale.
   */
  onNudge: (delta: number) => void;
}) {
  const atStart = index <= 0;
  const atEnd = index >= total - 1;
  // Play walks the same recorded steps on a timer and stops at the last one.
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const nudge = useRef(onNudge);
  nudge.current = onNudge;
  const ms = SPEEDS[speed]?.ms ?? 800;
  useEffect(() => {
    if (!playing) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => nudge.current(1), ms);
    return () => clearTimeout(t);
  }, [playing, index, atEnd, ms]);
  const stop = () => setPlaying(false);
  return (
    <div className="scrub">
      <div className="scrub__row">
        <Button onClick={() => { stop(); onNudge(-1); }} disabled={atStart}>
          Back
        </Button>
        <input
          className="scrub__range"
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          step={1}
          value={index}
          aria-label={`Step ${String(index + 1)} of ${String(total)}`}
          onChange={(e) => {
            stop();
            onSeek(Number(e.currentTarget.value));
          }}
        />
        <Button onClick={() => { stop(); onNudge(1); }} disabled={atEnd}>
          Forward
        </Button>
      </div>
      <div className="scrub__row">
        <Button variant="quiet" onClick={() => { stop(); onSeek(0); }} disabled={atStart} aria-label="Reset to the first step">
          Reset
        </Button>
        <Button
          aria-pressed={playing}
          disabled={total <= 1}
          onClick={() => {
            if (atEnd) onSeek(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <label className="scrub__speed">
          Speed
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s, i) => (
              <option key={s.label} value={i}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="scrub__label">
        <span className="scrub__count u-mono">
          step {index + 1} / {total}
        </span>
        <span className="scrub__what">{stepLabel}</span>
      </p>
    </div>
  );
}

/* ==================================================================== inspector */

/**
 * The state at the current step, in words and figures rather than as a picture.
 *
 * The invariant list is the part that matters. It is checked by the engine after every single
 * step, so a structure that is still a valid tree but no longer a search tree says so here —
 * the one place in the product that notices a silent wrong (ADR-0015 decision 3).
 */
export function Inspector({ frame }: { frame: Frame }) {
  const broken = frame.invariants.filter((i) => !i.holds);
  return (
    <div className="insp">
      <section className="insp__block" aria-labelledby="insp-inv">
        <h3 className="insp__h" id="insp-inv">
          Structural rules, checked after this step
        </h3>
        {broken.length > 0 && (
          <p className="insp__alarm" role="status">
            {broken.length === 1
              ? 'One rule is broken. The operation was still accepted.'
              : `${String(broken.length)} rules are broken. The operations were still accepted.`}
          </p>
        )}
        <ul className="insp__inv">
          {frame.invariants.map((inv) => (
            <InvariantRow inv={inv} key={inv.name} />
          ))}
        </ul>
      </section>

      <section className="insp__block" aria-labelledby="insp-state">
        <h3 className="insp__h" id="insp-state">
          State
        </h3>
        <dl className="insp__facts">
          {stateFacts(frame.snapshot).map(([k, v]) => (
            <div className="insp__fact" key={k}>
              <dt>{k}</dt>
              <dd className="u-mono">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="insp__text">{structureText(frame.snapshot)}</p>
      </section>
    </div>
  );
}

function InvariantRow({ inv }: { inv: InvariantResult }) {
  return (
    <li className="insp__inv-row" data-holds={inv.holds}>
      <span className="insp__inv-mark" aria-hidden="true">
        {inv.holds ? '✓' : '✕'}
      </span>
      <span className="insp__inv-name">{inv.name}</span>
      <span className="insp__inv-state">{inv.holds ? 'holds' : 'broken'}</span>
      <span className="insp__inv-detail u-mono">{inv.detail}</span>
    </li>
  );
}

function stateFacts(s: Snapshot): ReadonlyArray<readonly [string, string]> {
  if (s.kind === 'array') {
    const used = s.cells.filter((c) => c.index < s.length).map((c) => String(c.value ?? ''));
    return [
      ['length', String(s.length)],
      ['capacity', String(s.capacity)],
      ['spare slots', String(s.capacity - s.length)],
      ['elements', `[${used.join(', ')}]`],
      ...(s.window === undefined
        ? []
        : ([['search window', `indexes ${String(s.window.lo)}–${String(s.window.hi)}`]] as const)),
    ];
  }
  if (s.kind === 'list') {
    return [
      ['nodes', String(s.nodes.length)],
      ['head', s.head === null ? 'nothing' : String(s.nodes.find((n) => n.id === s.head)?.value ?? '')],
    ];
  }
  return [
    ['nodes', String(s.nodes.length)],
    ['height', `${String(height(s))} edge(s)`],
    ['in-order walk', inOrder(s).join(', ')],
  ];
}

/* ========================================================================= cost */

const COUNTER_MEANING: Readonly<Record<keyof Counters, string>> = {
  comparisons: 'two element values compared against each other',
  reads: 'a slot or a node field read',
  writes: 'a slot or a node field assigned',
  moves: 'an element shifted from one index to another',
  allocations: 'backing storage allocated',
  links: 'a pointer between nodes written',
};

/**
 * What the run cost, and what theory says it should cost — kept visibly apart.
 *
 * Three provenances appear in this one panel and that is deliberate (ADR-0015 decision 2): the
 * counters are `real` because the engine incremented them while working, the per-operation
 * average is `derived` because it is reasoned from those counters, and an asymptotic bound is
 * `curated` with a citation because no execution can produce a theorem. A learner who sees a
 * measurement and a bound agree is watching two different kinds of statement agree, and
 * collapsing them into one number would destroy the lesson.
 */
export function CostPanel({
  counters,
  soFar,
  operations,
  claims,
  executedAt,
}: {
  /** The totals for the whole run. What the lessons compare, and what the heading promises. */
  counters: Counters;
  /**
   * The running totals at the step the learner is looking at, when that is not the last one.
   *
   * The first version showed only this, under a heading that said "Measured in this run" — so
   * immediately after a run the panel read `comparisons 0`, because step 1 of a 40-step program
   * genuinely has compared nothing yet. Truthful, and misleading. The totals are now primary
   * and the step position is stated beside them.
   */
  soFar: { readonly counters: Counters; readonly step: number; readonly of: number } | null;
  /** How many operations the program ran, for the derived average. */
  operations: number;
  /** The asymptotic claims relevant to this lesson. Curated and cited; never measured. */
  claims: ReadonlyArray<readonly [string, Tagged<string>]>;
  executedAt: string;
}) {
  /*
   * Every counter, always, including the zeros.
   *
   * The first version hid any counter still at zero, which made the panel tidier and threw away
   * the lesson: *appending to an array performs no comparisons at all* is one of the things
   * lessons 1 and 2 are for, and a missing row says nothing while `comparisons 0` says it
   * exactly. It also made the panel's contents change as the learner stepped, which is the last
   * thing a measurement display should do.
   */
  const shown = COUNTER_NAMES;
  return (
    <div className="cost">
      <section className="cost__block" aria-labelledby="cost-measured">
        <h3 className="cost__h" id="cost-measured">
          Measured across the whole run
        </h3>
        {soFar !== null && (
          <p className="cost__note">
            {`You are at step ${String(soFar.step)} of ${String(soFar.of)}. These are the totals for the whole run; the figure in brackets is what had been counted by this step.`}
          </p>
        )}
        <ul className="cost__list">
          {shown.map((name) => (
            <li className="cost__row" key={name}>
              <span className="cost__name">{name}</span>
              <span className="cost__value">
                <TaggedValue
                  tagged={{
                    provenance: 'real',
                    value: counters[name],
                    engine: ENGINE_ID,
                    executedAt,
                  }}
                  compact
                  format={(v) => v.toLocaleString()}
                />
                {soFar !== null && (
                  <span className="cost__sofar u-mono">
                    {`(${soFar.counters[name].toLocaleString()} by this step)`}
                  </span>
                )}
              </span>
              <span className="cost__meaning">{COUNTER_MEANING[name]}</span>
            </li>
          ))}
        </ul>
      </section>

      {operations > 0 && (
        <section className="cost__block" aria-labelledby="cost-derived">
          <h3 className="cost__h" id="cost-derived">
            Reasoned from those counts
          </h3>
          <ul className="cost__list">
            {shown
              .filter((n) => counters[n] > 0)
              .map((name) => (
                <li className="cost__row" key={name}>
                  <span className="cost__name">{name} per operation</span>
                  <TaggedValue
                    tagged={derived(
                      Math.round((counters[name] / operations) * 100) / 100,
                      `${String(counters[name])} ${name} over ${String(operations)} operation(s)`,
                    )}
                    compact
                  />
                </li>
              ))}
          </ul>
        </section>
      )}

      {claims.length > 0 && (
        <section className="cost__block" aria-labelledby="cost-claims">
          <h3 className="cost__h" id="cost-claims">
            What the theory says
          </h3>
          <p className="cost__note">
            Nothing below was executed. An asymptotic bound is a mathematical claim about every
            run, so it is cited rather than measured — and it has not been reviewed yet.
          </p>
          <ul className="cost__list">
            {claims.map(([what, claim]) => (
              <li className="cost__row" key={what}>
                <span className="cost__name">{what}</span>
                <TaggedValue tagged={claim} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
