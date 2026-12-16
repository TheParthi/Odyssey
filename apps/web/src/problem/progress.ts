/**
 * The step bar's truth (UI standard §13; owner's correction 2026-12-09: "steps are false").
 *
 * A step is ticked only by a real event that completes it. Running code does not complete
 * "Run" unless the tests passed, and a failed run or submit sends the learner back to Run with
 * a plain "fix and run again". A step the learner skipped (Plan, say) stays unticked: the
 * current step is the first unfinished step after the furthest finished one, so skipping does
 * not hold the learner back and does not claim work that was not done.
 */
export interface ProgressEvents {
  /** Pressed "I have read it" at the end of the statement: the one real event that finishes step 1. */
  readonly read: boolean;
  /** Opened a hint. */
  readonly hints: boolean;
  /** Checked a prediction quiz answer. */
  readonly quiz: boolean;
  /** Changed the code. */
  readonly edited: boolean;
  /** Outcome of the latest Run: null before the first. */
  readonly lastRun: 'pass' | 'fail' | null;
  /**
   * A simulation finished and its steps are on screen. It is a real event for "Run or simulate",
   * but it carries no verdict, so it makes that step current without ticking it.
   */
  readonly simulated: boolean;
  /** Outcome of the latest Submit: null before the first. */
  readonly lastSubmit: 'pass' | 'fail' | null;
  /** The most recent judged outcome of either Run or Submit. */
  readonly latest: 'pass' | 'fail' | null;
  /** Opened the solution or design review after an accepted submit. */
  readonly reviewed: boolean;
  /** Opened the change-request exercises (LLD step 6). */
  readonly change: boolean;
}

export const NO_EVENTS: ProgressEvents = { read: false, hints: false, quiz: false, edited: false, simulated: false, lastRun: null, lastSubmit: null, latest: null, reviewed: false, change: false };

export type StepFlow = 'problem' | 'design';

export interface StepState {
  readonly done: ReadonlySet<string>;
  readonly current: string;
  /** The latest Run or Submit failed: the bar says so and points back at Run. */
  readonly failed: boolean;
}

const ORDER: Readonly<Record<StepFlow, ReadonlyArray<string>>> = {
  problem: ['understand', 'plan', 'code', 'run', 'submit', 'review'],
  design: ['requirements', 'model', 'code', 'run', 'review', 'change'],
};

export function stepState(flow: StepFlow, e: ProgressEvents): StepState {
  const accepted = e.lastSubmit === 'pass';
  const ranClean = e.lastRun === 'pass' || accepted;
  const started = e.read || e.edited || e.hints || e.quiz || e.simulated || e.lastRun !== null || e.lastSubmit !== null;
  const done = new Set<string>();
  if (flow === 'problem') {
    if (started) done.add('understand');
    if (e.hints || e.quiz) done.add('plan');
    if (e.edited) done.add('code');
    if (ranClean) done.add('run');
    if (accepted) done.add('submit');
    if (accepted && e.reviewed) done.add('review');
  } else {
    if (started) done.add('requirements');
    if (e.edited) done.add('model');
    if (e.edited) done.add('code');
    if (ranClean) done.add('run');
    if (accepted && e.reviewed) done.add('review');
    if (e.change) done.add('change');
  }
  const order = ORDER[flow];
  // The most recent judged outcome decides "failed".
  const failed = e.latest === 'fail';
  if (failed) return { done, current: 'run', failed };
  let furthest = -1;
  order.forEach((id, i) => {
    if (done.has(id)) furthest = i;
  });
  const current = order.slice(furthest + 1).find((id) => !done.has(id)) ?? order[order.length - 1] ?? order[0] ?? '';
  // A finished simulation is a real event for "Run or simulate": the learner is at that step, so
  // the bar follows them there. It is not ticked — a simulation has no verdict to tick it with.
  const run = order.indexOf('run');
  if (e.simulated && !done.has('run') && run >= 0 && order.indexOf(current) < run) return { done, current: 'run', failed };
  return { done, current, failed };
}

/**
 * Which step's material to show after real progress moved the current step from `previous` to
 * `current`, given the step the learner is looking at. The view follows progress, with one
 * exception: opening a hint or checking the prediction finishes Plan, and the hint or the answer
 * just shown is on the Plan step. Moving on would take it off the screen the moment it appeared,
 * so the learner stays on Plan (now ticked) until they move themselves.
 */
export function followStep(view: string, previous: string, current: string): string {
  if (view === 'plan' && previous === 'plan' && current === 'code') return view;
  return current;
}
