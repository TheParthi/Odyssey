import { Button, Icon } from '@odyssey/ui';
import { useCallback, useEffect, useId, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { Studio, Verdict } from './model/attempts.js';
import {
  clockReducer,
  elapsed,
  formatClock,
  idleClock,
  remaining,
  scalePhases,
  spokenDuration,
  type EndReason,
  type Phase,
} from './model/clock.js';
import './practice.css';

/**
 * Timed interview mode (STUDIO-DEPTH-PLAN D-6, S-7, L-7). Self-paced practice under D4: no
 * proctoring, no comparison with anyone. The shell owns only the clock and the phases; the
 * caller owns the workspace (rendered through `children`) and the verdict, which is passed in
 * from the real judge and never computed here.
 */

export interface PhaseUse {
  readonly id: string;
  readonly label: string;
  readonly plannedMs: number;
  readonly usedMs: number;
}

export interface SessionSummary {
  readonly limitMs: number;
  readonly timeMs: number;
  readonly endReason: EndReason;
  readonly pauses: number;
  readonly phases: ReadonlyArray<PhaseUse>;
}

export interface SessionVerdict {
  readonly verdict: Verdict;
  /** One line from the judge, e.g. "38 of 40 hidden cases passed". */
  readonly detail?: string;
}

export interface SessionView {
  readonly status: 'idle' | 'running' | 'paused' | 'ended';
  /** True while the clock is running or paused: hide hints and solutions. */
  readonly locked: boolean;
  readonly phase: Phase | null;
  /** End the session now, e.g. when the learner submits. */
  readonly finish: () => void;
}

export interface TimedSessionProps {
  readonly studio: Studio;
  readonly problemTitle: string;
  /** Minutes offered. The first is selected unless `defaultMinutes` says otherwise. */
  readonly durations?: ReadonlyArray<number>;
  readonly defaultMinutes?: number;
  /** The caller's phase plan, e.g. SD: requirements, capacity, design, deep dive. Scaled to the picked duration. */
  readonly phases?: ReadonlyArray<Phase>;
  /** Submissions the caller counted during this session. */
  readonly attempts: number;
  /** The judge's result for this session, or null if nothing was judged. */
  readonly verdict: SessionVerdict | null;
  readonly onStart?: () => void;
  readonly onEnd?: (summary: SessionSummary) => void;
  /** Leave timed mode from the summary. Omitted: no such button is drawn. */
  readonly onClose?: () => void;
  readonly children: (view: SessionView) => ReactNode;
}

const TICK_MS = 250;
const MIN = 60_000;
const MILESTONES_MS = [5 * MIN, MIN];

const END_TEXT: Record<EndReason, string> = {
  'time-up': 'Time is up',
  finished: 'You finished',
  stopped: 'You stopped the timer',
};

const VERDICT_TEXT: Record<Verdict, string> = {
  passed: 'Passed',
  failed: 'Did not pass',
  'not-judged': 'Not judged',
};

export function TimedSession({
  studio,
  problemTitle,
  durations = [30, 45, 60],
  defaultMinutes,
  phases = [],
  attempts,
  verdict,
  onStart,
  onEnd,
  onClose,
  children,
}: TimedSessionProps) {
  const headingId = useId();
  const [minutes, setMinutes] = useState<number>(defaultMinutes ?? durations[0] ?? 30);
  const [clock, dispatch] = useReducer(clockReducer, minutes * MIN, idleClock);
  const [now, setNow] = useState(() => Date.now());
  /** Elapsed ms at which each phase began; index = phase. */
  const [phaseStarts, setPhaseStarts] = useState<number[]>([0]);
  const [announce, setAnnounce] = useState('');
  const announced = useRef(new Set<string>());
  const reported = useRef(false);

  const plan = useMemo(() => scalePhases(phases, minutes), [phases, minutes]);
  const scaled = phases.length > 0 && plan.some((p, i) => p.minutes !== phases[i]?.minutes);

  // The interval only refreshes the display; the time itself comes from timestamps.
  useEffect(() => {
    if (clock.status !== 'running') return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      dispatch({ type: 'tick', now: t });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [clock.status]);

  const used = elapsed(clock, now);
  const left = remaining(clock, now);
  const phaseIndex = Math.max(0, phaseStarts.length - 1);
  const phase = plan[phaseIndex] ?? null;
  const phaseUsed = used - (phaseStarts[phaseIndex] ?? 0);
  const phaseOver = phase !== null ? phaseUsed - phase.minutes * MIN : 0;

  // Spoken milestones: a polite live region, never a ticking one.
  useEffect(() => {
    if (clock.status !== 'running') return;
    for (const m of MILESTONES_MS) {
      const k = `left-${String(m)}`;
      if (left <= m && left > 0 && clock.limitMs > m && !announced.current.has(k)) {
        announced.current.add(k);
        setAnnounce(`${spokenDuration(m)} left.`);
      }
    }
    if (phase !== null && phaseOver >= 0 && phaseIndex < plan.length - 1) {
      const k = `phase-${phase.id}`;
      if (!announced.current.has(k)) {
        announced.current.add(k);
        setAnnounce(`Planned time for ${phase.label} is used. Move on when you are ready.`);
      }
    }
  }, [clock.status, clock.limitMs, left, phase, phaseOver, phaseIndex, plan.length]);

  const phaseUses = useCallback(
    (endMs: number): PhaseUse[] =>
      plan.map((p, i) => {
        const start = phaseStarts[i];
        const next = phaseStarts[i + 1] ?? endMs;
        return { id: p.id, label: p.label, plannedMs: p.minutes * MIN, usedMs: start === undefined ? 0 : Math.max(0, next - start) };
      }),
    [plan, phaseStarts],
  );

  // Report the end exactly once, whatever ended it.
  useEffect(() => {
    if (clock.status !== 'ended' || reported.current || clock.endReason === null) return;
    reported.current = true;
    if (clock.endReason === 'time-up') setAnnounce('Time is up. Hints and solutions are unlocked.');
    onEnd?.({ limitMs: clock.limitMs, timeMs: clock.bankedMs, endReason: clock.endReason, pauses: clock.pauses, phases: phaseUses(clock.bankedMs) });
  }, [clock, onEnd, phaseUses]);

  const start = () => {
    const t = Date.now();
    setNow(t);
    dispatch({ type: 'start', now: t, limitMs: minutes * MIN });
    onStart?.();
  };
  const finish = useCallback(() => dispatch({ type: 'end', now: Date.now(), reason: 'finished' }), []);
  const stop = () => dispatch({ type: 'end', now: Date.now(), reason: 'stopped' });
  const togglePause = () => {
    const t = Date.now();
    setNow(t);
    dispatch({ type: clock.status === 'paused' ? 'resume' : 'pause', now: t });
  };
  const nextPhase = () => setPhaseStarts((s) => [...s, used]);


  const locked = clock.status === 'running' || clock.status === 'paused';
  const view: SessionView = { status: clock.status, locked, phase: clock.status === 'idle' ? null : phase, finish };

  return (
    <section className="ts" data-studio={studio} data-status={clock.status} aria-labelledby={headingId}>
      <p className="u-visually-hidden" aria-live="polite" aria-atomic="true">
        {announce}
      </p>

      {clock.status === 'idle' && (
        <div className="ts-setup">
          <h3 id={headingId} className="ts-setup__title">
            Timed practice
          </h3>
          <p className="ts-setup__problem">{problemTitle}</p>
          <p className="ts-setup__lede">
            Self-paced and private. Nobody watches and nothing is compared with anyone else. While the timer runs, hints
            and solutions stay locked. You can pause at any time.
          </p>

          <fieldset className="ts-durations">
            <legend className="ts-label">Time limit</legend>
            <div className="ts-durations__row">
              {durations.map((m) => (
                <label key={m} className="ts-duration">
                  <input
                    type="radio"
                    name={`${headingId}-minutes`}
                    value={m}
                    checked={minutes === m}
                    onChange={() => setMinutes(m)}
                  />
                  <span className="u-mono">{m}</span>
                  <span>min</span>
                </label>
              ))}
            </div>
          </fieldset>

          {plan.length > 0 && (
            <div className="ts-plan">
              <p className="ts-label" id={`${headingId}-plan`}>
                Phases
              </p>
              <ol className="ts-plan__list" aria-labelledby={`${headingId}-plan`}>
                {plan.map((p) => (
                  <li key={p.id} className="ts-plan__item">
                    <span>{p.label}</span>
                    <span className="u-mono ts-plan__min">{p.minutes} min</span>
                  </li>
                ))}
              </ol>
              {scaled && <p className="ts-note">Phase times are scaled to your {minutes} minutes.</p>}
            </div>
          )}

          <div className="ts-setup__actions">
            <Button variant="primary" onClick={start}>
              <Icon name="play" size={16} />
              Start the {minutes}-minute timer
            </Button>
          </div>
        </div>
      )}

      {locked && (
        <div className="ts-bar">
          <div className="ts-bar__clock">
            <h3 id={headingId} className="u-visually-hidden">
              Timed practice: {problemTitle}
            </h3>
            <span
              className="ts-digits u-mono"
              role="timer"
              aria-live="off"
              aria-label={`${spokenDuration(left)} left of ${spokenDuration(clock.limitMs)}`}
            >
              {formatClock(left)}
            </span>
            <span className="ts-bar__of">
              left of <span className="u-mono">{formatClock(clock.limitMs)}</span>
              {clock.status === 'paused' && <strong className="ts-paused">Paused</strong>}
            </span>
          </div>
          <div className="ts-bar__actions">
            <Button onClick={togglePause} aria-pressed={clock.status === 'paused'}>
              <Icon name={clock.status === 'paused' ? 'play' : 'pause'} size={16} />
              {clock.status === 'paused' ? 'Resume' : 'Pause'}
            </Button>
            <Button variant="quiet" onClick={stop}>
              Stop
            </Button>
          </div>

          {plan.length > 0 && phase !== null ? (
            <div className="ts-phases">
              <div className="ts-rail" aria-hidden="true">
                {plan.map((p, i) => {
                  const s = phaseStarts[i];
                  const u = s === undefined ? 0 : (phaseStarts[i + 1] ?? used) - s;
                  const pct = Math.min(100, (u / (p.minutes * MIN)) * 100);
                  return (
                    <span
                      key={p.id}
                      className="ts-rail__seg"
                      data-state={i < phaseIndex ? 'done' : i === phaseIndex ? 'current' : 'next'}
                      style={{ flexGrow: p.minutes, ['--ts-fill' as string]: `${String(pct)}%` }}
                    />
                  );
                })}
              </div>
              <div className="ts-phase">
                <p className="ts-phase__name">
                  <span className="ts-phase__step">
                    Phase {phaseIndex + 1} of {plan.length}
                  </span>{' '}
                  <strong>{phase.label}</strong>
                </p>
                <p className="ts-phase__time u-mono" data-over={phaseOver > 0 ? 'true' : undefined}>
                  {formatClock(phaseUsed)} of {phase.minutes}:00
                  {phaseOver > 0 && <span className="ts-over"> over by {formatClock(phaseOver)}</span>}
                </p>
                {phaseIndex < plan.length - 1 ? (
                  <Button onClick={nextPhase}>
                    Next phase: {plan[phaseIndex + 1]?.label}
                  </Button>
                ) : (
                  <Button onClick={finish}>
                    Finish session
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="ts-phase ts-phase--solo">
              <p className="ts-note">Hints and solutions are locked until you finish or time runs out.</p>
              <Button onClick={finish}>
                Finish session
              </Button>
            </div>
          )}
        </div>
      )}

      {clock.status === 'ended' && clock.endReason !== null && (
        <Summary
          headingId={headingId}
          problemTitle={problemTitle}
          reason={clock.endReason}
          timeMs={clock.bankedMs}
          limitMs={clock.limitMs}
          pauses={clock.pauses}
          attempts={attempts}
          verdict={verdict}
          phases={phaseUses(clock.bankedMs)}
          onClose={onClose}
        />
      )}

      {clock.status !== 'idle' && <div className="ts-work">{children(view)}</div>}
    </section>
  );
}

function Summary({
  headingId,
  problemTitle,
  reason,
  timeMs,
  limitMs,
  pauses,
  attempts,
  verdict,
  phases,
  onClose,
}: {
  headingId: string;
  problemTitle: string;
  reason: EndReason;
  timeMs: number;
  limitMs: number;
  pauses: number;
  attempts: number;
  verdict: SessionVerdict | null;
  phases: ReadonlyArray<PhaseUse>;
  onClose: (() => void) | undefined;
}) {
  return (
    <div className="ts-summary">
      <h3 id={headingId} className="ts-summary__title">
        {END_TEXT[reason]}
      </h3>
      <p className="ts-summary__problem">{problemTitle}</p>

      <dl className="ts-facts">
        <div className="ts-fact">
          <dt>Time used</dt>
          <dd>
            <span className="u-mono ts-fact__big">{formatClock(timeMs)}</span>
            <span className="ts-fact__sub">of {spokenDuration(limitMs)}</span>
          </dd>
        </div>
        <div className="ts-fact">
          <dt>Submissions</dt>
          <dd>
            <span className="u-mono ts-fact__big">{attempts}</span>
          </dd>
        </div>
        <div className="ts-fact">
          <dt>Result</dt>
          <dd>
            {verdict === null ? (
              <span className="ts-fact__plain">Nothing was submitted to the judge</span>
            ) : (
              <>
                <span className="ts-verdict" data-verdict={verdict.verdict}>
                  <Icon name={verdict.verdict === 'passed' ? 'check' : verdict.verdict === 'failed' ? 'close' : 'note'} size={16} />
                  {VERDICT_TEXT[verdict.verdict]}
                </span>
                {verdict.detail !== undefined && <span className="ts-fact__sub">{verdict.detail}</span>}
              </>
            )}
          </dd>
        </div>
      </dl>
      <p className="ts-note">
        {pauses === 0 ? 'No pauses.' : `Paused ${String(pauses)} ${pauses === 1 ? 'time' : 'times'}; paused time is not counted.`} Hints
        and solutions are unlocked.
      </p>

      {phases.length > 0 && (
        <table className="ts-phase-table">
          <caption className="ts-label">Time per phase</caption>
          <thead>
            <tr>
              <th scope="col">Phase</th>
              <th scope="col">Planned</th>
              <th scope="col">Used</th>
            </tr>
          </thead>
          <tbody>
            {phases.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.label}</th>
                <td className="u-mono">{formatClock(p.plannedMs)}</td>
                <td className="u-mono" data-over={p.usedMs > p.plannedMs ? 'true' : undefined}>
                  {p.usedMs === 0 ? 'not reached' : formatClock(p.usedMs)}
                  {p.usedMs > p.plannedMs && <span className="ts-over"> over</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {onClose !== undefined && (
        <div className="ts-setup__actions">
          <Button onClick={onClose}>Leave timed mode</Button>
        </div>
      )}
    </div>
  );
}
