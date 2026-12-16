/**
 * S-7: timed interview mode for the 18 interview prompts — the logic only (the shell is A's, D-6).
 *
 * Three pure pieces:
 * - `phasePlan(promptId)`: the four timed phases (requirements → capacity → design → deep dive),
 *   minutes per phase, and which rubric sections (S-5) and checks (S-4) each phase feeds.
 * - `timedStep(state, event)`: a timer state machine. Every event carries the time (`now`, ms), so
 *   the machine never reads a clock. Invalid events return the same state object plus a reason;
 *   nothing throws. The state is plain JSON (`serializeTimed` / `parseTimed`).
 * - `timedSummary(state, inputs)`: per-phase times plus ONLY the real results of `check()` (S-4)
 *   and `rubricReport()` (S-5). There is no score: anything not computed says "not checked".
 *
 * Shape follows engine-dsa's D-6 machine (practice/interview.ts): events are `{ type, now }` with
 * `start`, `tick`, `pause`, `resume`; time is charged only while running; time going backwards
 * is clamped to zero. Differences: the idle state is `idle` (D-6 says `ready`), the field is
 * `status` (here "phase" means an interview phase), there is an `overrun` status, and the ending
 * event is `finish` (D-6's `end` is accepted as the same event).
 */

import { check, type CheckResult } from './check.js';
import { INTERVIEW } from './interview/index.js';
import { INTERVIEW_TARGETS } from './interview/targets.js';
import type { Design } from './model.js';
import { rubricReport, type RubricReport, type RubricSection, type SdAnswer } from './rubric.js';
import { validateDesign } from './validate.js';

// ---------------------------------------------------------------- phase plan

export type PhaseId = 'requirements' | 'capacity' | 'design' | 'deep-dive';
export const PHASE_ORDER: ReadonlyArray<PhaseId> = ['requirements', 'capacity', 'design', 'deep-dive'];

export interface PlannedPhase {
  readonly id: PhaseId;
  readonly title: string;
  readonly minutes: number;
  /** What the learner produces in this phase. */
  readonly asks: string;
  /** The S-5 rubric sections (by number) this phase's work is reported under. */
  readonly rubricSections: ReadonlyArray<number>;
  /** What the engine can compute about this phase's work, in words. */
  readonly engineChecks: string;
}

export interface PhasePlan {
  readonly promptId: string;
  readonly title: string;
  readonly totalMinutes: number;
  readonly phases: ReadonlyArray<PlannedPhase>;
  /** Null when the default 5/5/20/15 split is used; otherwise why this prompt differs. */
  readonly adjustment: string | null;
}

export const DEFAULT_MINUTES: Readonly<Record<PhaseId, number>> = { requirements: 5, capacity: 5, design: 20, 'deep-dive': 15 };

/**
 * Prompts whose split differs from the default, with the reason taken from the prompt itself.
 * The total stays 45 minutes; only design and deep-dive time move.
 */
const ADJUSTED: Readonly<Record<string, { readonly minutes: Readonly<Record<PhaseId, number>>; readonly reason: string }>> = {
  'sdi-03': {
    minutes: { requirements: 5, capacity: 5, design: 15, 'deep-dive': 20 },
    reason: 'Google Docs: the statement asks that overlapping edits never lose or scramble text; that convergence argument is the crux and needs deep-dive time more than extra boxes.',
  },
  'sdi-06': {
    minutes: { requirements: 5, capacity: 5, design: 15, 'deep-dive': 20 },
    reason: 'Rate limiter: the request path is short (gateway → counter store); the prompt turns on accuracy across many servers and failing open, which are deep-dive questions.',
  },
  'sdi-17': {
    minutes: { requirements: 5, capacity: 5, design: 15, 'deep-dive': 20 },
    reason: 'TicketMaster: never selling one seat twice under a burst is the crux; the hold/booking consistency argument needs deep-dive time.',
  },
};

const PHASE_TEXT: Readonly<Record<PhaseId, Omit<PlannedPhase, 'id' | 'minutes'>>> = {
  requirements: {
    title: 'Requirements',
    asks: 'Problem statement, functional and non-functional requirements (latency, availability, peak load as numbers), clarifying questions with assumptions.',
    rubricSections: [1, 2, 3, 4],
    engineChecks: 'Section 3: your latency and availability numbers are compared with the ones the prompt states. Sections 1, 2 and 4 are self-assessed.',
  },
  capacity: {
    title: 'Capacity estimate',
    asks: 'Users, requests per user per day, peak factor, bytes per request; average and peak requests/second and daily storage.',
    rubricSections: [5],
    engineChecks: 'Section 5: your average rate, peak rate and daily storage are recomputed from your own inputs (5% tolerance), and your inputs are shown beside Odyssey’s.',
  },
  design: {
    title: 'Design on the canvas',
    asks: 'API, data model, the architecture on the canvas, one responsibility per component, request flows through named components.',
    rubricSections: [6, 7, 8, 9, 11],
    engineChecks: 'Sections 6, 7, 9, 11 are structural checks. Section 8 validates the design and runs check() against the prompt’s targets (capacity, latency, availability, cost…) in the stated queueing model.',
  },
  'deep-dive': {
    title: 'Deep dive',
    asks: 'Deep dives, scaling, reliability, security, trade-offs, alternatives, evolution, and a self-rating against the rubric.',
    rubricSections: [10, 12, 13, 14, 15, 16, 17, 18],
    engineChecks: 'Section 12 shows the modelled breaking point; section 13 lists single points of failure. The rest is self-assessed against the model answer.',
  },
};

/** The phase plan of one interview prompt, or undefined for an unknown id. */
export function phasePlan(promptId: string): PhasePlan | undefined {
  const prompt = INTERVIEW.find((p) => p.id === promptId);
  if (prompt === undefined) return undefined;
  const adj = ADJUSTED[promptId];
  const minutes = adj?.minutes ?? DEFAULT_MINUTES;
  const phases = PHASE_ORDER.map((id): PlannedPhase => ({ id, minutes: minutes[id], ...PHASE_TEXT[id] }));
  return { promptId, title: prompt.source.title, totalMinutes: phases.reduce((a, p) => a + p.minutes, 0), phases, adjustment: adj?.reason ?? null };
}

// ---------------------------------------------------------------- state machine

export type TimedStatus = 'idle' | 'running' | 'paused' | 'overrun' | 'finished';
export type TimedFinish = 'completed' | 'ended-early';

export interface PhaseClock {
  readonly id: PhaseId;
  readonly plannedMs: number;
  readonly elapsedMs: number;
  /** True once this phase ran past its plan. Sticky; the clock keeps running, nothing is skipped. */
  readonly overrun: boolean;
}

export interface TimedState {
  readonly kind: 'sd-timed';
  readonly version: 1;
  readonly promptId: string;
  readonly status: TimedStatus;
  /** Index into `phases` of the phase being worked on. */
  readonly current: number;
  readonly phases: ReadonlyArray<PhaseClock>;
  /** Time charged so far (sum of phase elapsed), ms. */
  readonly totalMs: number;
  readonly plannedTotalMs: number;
  /** Time spent paused, ms (not charged to any phase). */
  readonly pausedMs: number;
  readonly pauses: number;
  /** Wall time of the last event that moved the clock. */
  readonly since: number;
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
  readonly finish: TimedFinish | null;
}

export type TimedEvent =
  | { readonly type: 'start'; readonly now: number }
  | { readonly type: 'tick'; readonly now: number }
  | { readonly type: 'pause'; readonly now: number }
  | { readonly type: 'resume'; readonly now: number }
  | { readonly type: 'advance'; readonly now: number }
  | { readonly type: 'finish'; readonly now: number }
  | { readonly type: 'end'; readonly now: number };

export interface TimedResult {
  readonly state: TimedState;
  readonly ok: boolean;
  /** Why the event was refused; absent when ok. */
  readonly reason?: string;
}

const MIN = 60_000;

/** A fresh session for a prompt, from its phase plan. Undefined for an unknown prompt. */
export function newTimedSession(promptId: string): TimedState | undefined {
  const plan = phasePlan(promptId);
  if (plan === undefined) return undefined;
  const phases = plan.phases.map((p): PhaseClock => ({ id: p.id, plannedMs: p.minutes * MIN, elapsedMs: 0, overrun: false }));
  return {
    kind: 'sd-timed',
    version: 1,
    promptId,
    status: 'idle',
    current: 0,
    phases,
    totalMs: 0,
    plannedTotalMs: phases.reduce((a, p) => a + p.plannedMs, 0),
    pausedMs: 0,
    pauses: 0,
    since: 0,
    startedAt: null,
    finishedAt: null,
    finish: null,
  };
}

const refuse = (state: TimedState, reason: string): TimedResult => ({ state, ok: false, reason });
const accept = (state: TimedState): TimedResult => ({ state, ok: true });
const isLive = (s: TimedState): boolean => s.status === 'running' || s.status === 'overrun';
const runningStatus = (phases: ReadonlyArray<PhaseClock>, i: number): TimedStatus => (phases[i]?.overrun === true ? 'overrun' : 'running');

/** Charge the time since the last event to the current phase (only while live). */
function charge(s: TimedState, now: number): TimedState {
  if (!isLive(s)) return s;
  const dt = Math.max(0, now - s.since);
  const phases = s.phases.map((p, i) => {
    if (i !== s.current) return p;
    const elapsedMs = p.elapsedMs + dt;
    return { ...p, elapsedMs, overrun: p.overrun || elapsedMs > p.plannedMs };
  });
  return { ...s, phases, totalMs: s.totalMs + dt, since: Math.max(s.since, now), status: runningStatus(phases, s.current) };
}

/** The state machine. Never throws; a refused event returns the same state object and a reason. */
export function timedStep(s: TimedState, e: TimedEvent): TimedResult {
  if (typeof e.now !== 'number' || !Number.isFinite(e.now)) return refuse(s, 'the event has no valid time (now)');
  if (s.status === 'finished') return refuse(s, 'the interview has finished');
  const type = e.type === 'end' ? 'finish' : e.type;

  if (s.status === 'idle') {
    if (type === 'start') return accept({ ...s, status: 'running', since: e.now, startedAt: e.now });
    return refuse(s, `cannot ${type} before the interview starts`);
  }

  if (s.status === 'paused') {
    switch (type) {
      case 'resume':
        return accept({ ...s, status: runningStatus(s.phases, s.current), pausedMs: s.pausedMs + Math.max(0, e.now - s.since), since: Math.max(s.since, e.now) });
      case 'finish': {
        const t = { ...s, pausedMs: s.pausedMs + Math.max(0, e.now - s.since), since: Math.max(s.since, e.now) };
        return accept(close(t, e.now));
      }
      case 'tick':
        return accept(s);
      case 'start':
        return refuse(s, 'the interview has already started');
      case 'pause':
        return refuse(s, 'the interview is already paused');
      case 'advance':
        return refuse(s, 'resume before moving to the next phase');
    }
  }

  // running or overrun
  const t = charge(s, e.now);
  switch (type) {
    case 'tick':
      return accept(t);
    case 'start':
      return refuse(s, 'the interview has already started');
    case 'resume':
      return refuse(s, 'the interview is not paused');
    case 'pause':
      return accept({ ...t, status: 'paused', pauses: t.pauses + 1 });
    case 'advance': {
      if (t.current >= t.phases.length - 1) return refuse(s, 'this is the last phase; finish the interview instead');
      const next = t.current + 1;
      return accept({ ...t, current: next, status: runningStatus(t.phases, next) });
    }
    case 'finish':
      return accept(close(t, e.now));
  }
}

function close(s: TimedState, now: number): TimedState {
  return { ...s, status: 'finished', finishedAt: now, finish: s.current === s.phases.length - 1 ? 'completed' : 'ended-early' };
}

/** A read-only view at `now` for the shell's display (does not change the state). */
export function timedView(s: TimedState, now: number): { readonly phase: PhaseClock | undefined; readonly phaseElapsedMs: number; readonly phaseRemainingMs: number; readonly totalMs: number; readonly overrun: boolean } {
  const t = charge(s, now);
  const phase = t.phases[t.current];
  const elapsed = phase?.elapsedMs ?? 0;
  return { phase, phaseElapsedMs: elapsed, phaseRemainingMs: Math.max(0, (phase?.plannedMs ?? 0) - elapsed), totalMs: t.totalMs, overrun: phase?.overrun ?? false };
}

// ---------------------------------------------------------------- serialization

export function serializeTimed(s: TimedState): string {
  return JSON.stringify(s);
}

const STATUSES: ReadonlyArray<TimedStatus> = ['idle', 'running', 'paused', 'overrun', 'finished'];
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const nonNeg = (x: unknown): x is number => num(x) && x >= 0;

/** Parses a stored state, checking its shape. Never throws. */
export function parseTimed(json: string): { readonly ok: true; readonly state: TimedState } | { readonly ok: false; readonly reason: string } {
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'not valid JSON' };
  }
  if (typeof v !== 'object' || v === null) return { ok: false, reason: 'not an object' };
  const o = v as Record<string, unknown>;
  if (o.kind !== 'sd-timed' || o.version !== 1) return { ok: false, reason: 'not a version-1 sd-timed state' };
  if (typeof o.promptId !== 'string' || phasePlan(o.promptId) === undefined) return { ok: false, reason: 'unknown prompt id' };
  if (!STATUSES.includes(o.status as TimedStatus)) return { ok: false, reason: 'unknown status' };
  if (!Array.isArray(o.phases) || o.phases.length !== PHASE_ORDER.length) return { ok: false, reason: 'phases must list the four phases' };
  for (const [i, p] of (o.phases as unknown[]).entries()) {
    const q = p as Record<string, unknown> | null;
    if (q === null || typeof q !== 'object' || q.id !== PHASE_ORDER[i] || !nonNeg(q.plannedMs) || !nonNeg(q.elapsedMs) || typeof q.overrun !== 'boolean') return { ok: false, reason: `phase ${String(i)} is malformed` };
  }
  if (!Number.isInteger(o.current) || (o.current as number) < 0 || (o.current as number) >= PHASE_ORDER.length) return { ok: false, reason: 'current phase out of range' };
  for (const k of ['totalMs', 'plannedTotalMs', 'pausedMs', 'pauses'] as const) if (!nonNeg(o[k])) return { ok: false, reason: `${k} must be a number of at least 0` };
  if (!num(o.since)) return { ok: false, reason: 'since must be a number' };
  for (const k of ['startedAt', 'finishedAt'] as const) if (o[k] !== null && !num(o[k])) return { ok: false, reason: `${k} must be a number or null` };
  if (o.finish !== null && o.finish !== 'completed' && o.finish !== 'ended-early') return { ok: false, reason: 'unknown finish' };
  return { ok: true, state: v as TimedState };
}

// ---------------------------------------------------------------- summary

export type NotChecked = { readonly checked: false; readonly reason: string };

export interface PhaseSummary {
  readonly id: PhaseId;
  readonly title: string;
  readonly plannedMs: number;
  readonly elapsedMs: number;
  readonly overrun: boolean;
  /** The S-5 sections for this phase, exactly as rubricReport returned them; or not checked. */
  readonly rubric: ReadonlyArray<RubricSection> | NotChecked;
}

export interface TimedSummary {
  readonly promptId: string;
  readonly status: TimedStatus;
  readonly finish: TimedFinish | null;
  readonly totalMs: number;
  readonly plannedTotalMs: number;
  readonly pausedMs: number;
  readonly pauses: number;
  readonly phases: ReadonlyArray<PhaseSummary>;
  /** S-4: check() on the learner's design against the prompt's targets; or not checked, with why. */
  readonly check: ({ readonly checked: true } & CheckResult) | NotChecked;
  /** S-5: the whole rubricReport; or not checked, with why. */
  readonly rubric: ({ readonly checked: true } & RubricReport) | NotChecked;
  readonly provenance: 'modelled';
}

export interface TimedSummaryInputs {
  /** The learner's answer (S-5). Absent: the rubric is reported as not checked. */
  readonly answer?: SdAnswer;
  /** The learner's design (S-4). Absent: `answer.design` is used; neither: not checked. */
  readonly design?: Design;
}

/**
 * The end-of-interview summary: per-phase times, and only what check() and rubricReport() really
 * returned. No score is computed or invented.
 */
export function timedSummary(s: TimedState, inputs: TimedSummaryInputs = {}): TimedSummary {
  const plan = phasePlan(s.promptId);
  const prompt = INTERVIEW.find((p) => p.id === s.promptId);
  const targets = INTERVIEW_TARGETS[s.promptId];
  const missingRef = plan === undefined || prompt === undefined || targets === undefined;

  let checkOut: TimedSummary['check'];
  const design = inputs.design ?? inputs.answer?.design;
  if (missingRef) checkOut = { checked: false, reason: `no prompt or targets for ${s.promptId}` };
  else if (design === undefined) checkOut = { checked: false, reason: 'no design was submitted' };
  else {
    const v = validateDesign(design);
    checkOut = v.ok
      ? { checked: true, ...check(design, targets.targets) }
      : { checked: false, reason: `the design cannot be evaluated: ${v.problems.filter((p) => p.severity === 'error').map((p) => p.message).join(' ')}` };
  }

  let rubricOut: TimedSummary['rubric'];
  if (missingRef) rubricOut = { checked: false, reason: `no prompt or targets for ${s.promptId}` };
  else if (inputs.answer === undefined) rubricOut = { checked: false, reason: 'no answer was submitted' };
  else rubricOut = { checked: true, ...rubricReport(prompt, targets, inputs.answer) };

  const phases = s.phases.map((p): PhaseSummary => {
    const planned = plan?.phases.find((x) => x.id === p.id);
    const rubric: PhaseSummary['rubric'] = rubricOut.checked ? rubricOut.sections.filter((x) => planned?.rubricSections.includes(x.n) === true) : { checked: false, reason: rubricOut.reason };
    return { id: p.id, title: planned?.title ?? p.id, plannedMs: p.plannedMs, elapsedMs: p.elapsedMs, overrun: p.overrun, rubric };
  });

  return { promptId: s.promptId, status: s.status, finish: s.finish, totalMs: s.totalMs, plannedTotalMs: s.plannedTotalMs, pausedMs: s.pausedMs, pauses: s.pauses, phases, check: checkOut, rubric: rubricOut, provenance: 'modelled' };
}
