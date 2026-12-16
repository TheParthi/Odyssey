/**
 * D-6 timed interview mode: the logic only (the screen is A's).
 *
 * Three pure pieces:
 * - `drawInterview`: picks problems from a pool by topic and difficulty, seeded so a session can be
 *   replayed, never the same problem twice, spread across the asked topics, and avoiding problems
 *   the learner was shown recently while anything else is left.
 * - `interviewStep`: a timer state machine. Every event carries the time (`now`, ms), so the
 *   machine never reads a clock and a test can play a whole session in microseconds.
 * - `postMortem`: what happened, per problem, from the judge results and the clock.
 */
import { seeded } from '../algo/inputs.js';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface PoolProblem {
  readonly id: string;
  /** The topics it trains (e.g. the engine family, or the catalogue's topic tags). */
  readonly topics: ReadonlyArray<string>;
  readonly difficulty: Difficulty;
}

export interface DrawRequest {
  readonly count: number;
  /** Only problems in at least one of these topics. Empty or absent: any topic. */
  readonly topics?: ReadonlyArray<string>;
  /** How many of each difficulty. Absent: any difficulty. Must add up to `count` when given. */
  readonly mix?: Readonly<Partial<Record<Difficulty, number>>>;
  readonly seed: number;
  /** Problems to avoid (e.g. seen in the last sessions). Used only while others remain. */
  readonly avoid?: ReadonlyArray<string>;
}

export type DrawResult =
  | { readonly ok: true; readonly picks: ReadonlyArray<PoolProblem>; readonly reusedAvoided: number }
  | { readonly ok: false; readonly reason: string };

const DIFFICULTIES: ReadonlyArray<Difficulty> = ['easy', 'medium', 'hard'];

function shuffled<T>(xs: ReadonlyArray<T>, rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

export function drawInterview(pool: ReadonlyArray<PoolProblem>, req: DrawRequest): DrawResult {
  if (!Number.isInteger(req.count) || req.count < 1) return { ok: false, reason: 'count must be a whole number of at least 1' };
  const topics = req.topics ?? [];
  const inTopic = (p: PoolProblem): boolean => topics.length === 0 || p.topics.some((t) => topics.includes(t));
  const seen = new Set<string>();
  const candidates = pool.filter((p) => inTopic(p) && !seen.has(p.id) && (seen.add(p.id), true));
  const quota: Array<[Difficulty | null, number]> = [];
  if (req.mix !== undefined) {
    let total = 0;
    for (const d of DIFFICULTIES) {
      const n = req.mix[d] ?? 0;
      if (!Number.isInteger(n) || n < 0) return { ok: false, reason: `the ${d} count must be a whole number of at least 0` };
      if (n > 0) quota.push([d, n]);
      total += n;
    }
    if (total !== req.count) return { ok: false, reason: `the difficulty mix adds up to ${String(total)}, not ${String(req.count)}` };
  } else quota.push([null, req.count]);

  const rand = seeded(req.seed);
  const avoid = new Set(req.avoid ?? []);
  const taken = new Set<string>();
  const picks: PoolProblem[] = [];
  let reusedAvoided = 0;
  for (const [diff, n] of quota) {
    const bucket = candidates.filter((p) => diff === null || p.difficulty === diff);
    if (bucket.length < n) {
      const what = `${diff ?? 'any'}-difficulty problems${topics.length > 0 ? ` in ${topics.join(', ')}` : ''}`;
      return { ok: false, reason: `asked for ${String(n)} ${what}, the bank has ${String(bucket.length)}` };
    }
    // Fresh problems first, then (only if needed) avoided ones; within each, round-robin over the
    // asked topics so one big topic does not crowd out the rest.
    const fresh = shuffled(bucket.filter((p) => !avoid.has(p.id)), rand);
    const stale = shuffled(bucket.filter((p) => avoid.has(p.id)), rand);
    const order = topics.length > 1 ? [...roundRobin(fresh, topics), ...roundRobin(stale, topics)] : [...fresh, ...stale];
    let got = 0;
    for (const p of order) {
      if (got === n) break;
      if (taken.has(p.id)) continue;
      taken.add(p.id);
      picks.push(p);
      if (avoid.has(p.id)) reusedAvoided++;
      got++;
    }
    if (got < n) return { ok: false, reason: `only ${String(got)} distinct ${diff ?? ''} problems left for ${String(n)} places` };
  }
  return { ok: true, picks, reusedAvoided };
}

function roundRobin(xs: ReadonlyArray<PoolProblem>, topics: ReadonlyArray<string>): PoolProblem[] {
  const lanes = topics.map((t) => xs.filter((p) => p.topics.includes(t)));
  const out: PoolProblem[] = [];
  const used = new Set<string>();
  for (let k = 0; lanes.some((l) => k < l.length); k++)
    for (const l of lanes) {
      const p = l[k];
      if (p !== undefined && !used.has(p.id)) {
        used.add(p.id);
        out.push(p);
      }
    }
  return out;
}

// ---------------------------------------------------------------- timer state machine

export type ProblemState = 'unseen' | 'open' | 'solved' | 'attempted' | 'skipped';

export interface ProblemClock {
  readonly id: string;
  readonly state: ProblemState;
  /** Time spent with this problem open, ms. */
  readonly spentMs: number;
  /** Submissions made. */
  readonly submissions: number;
  /** Time since start at the first passing submission, or null. */
  readonly solvedAtMs: number | null;
}

export type Phase = 'ready' | 'running' | 'paused' | 'finished';
export type FinishReason = 'time-up' | 'all-solved' | 'ended-early';

export interface InterviewState {
  readonly phase: Phase;
  readonly limitMs: number;
  /** Time used so far, ms, up to `since` (the last event while running). */
  readonly usedMs: number;
  /** Wall time of the last event that moved the clock (only meaningful while running). */
  readonly since: number;
  readonly current: number;
  readonly problems: ReadonlyArray<ProblemClock>;
  readonly pausesLeft: number;
  readonly finish: FinishReason | null;
}

export type InterviewEvent =
  | { readonly type: 'start'; readonly now: number }
  | { readonly type: 'tick'; readonly now: number }
  | { readonly type: 'pause'; readonly now: number }
  | { readonly type: 'resume'; readonly now: number }
  | { readonly type: 'open'; readonly index: number; readonly now: number }
  | { readonly type: 'submit'; readonly passed: boolean; readonly now: number }
  | { readonly type: 'skip'; readonly now: number }
  | { readonly type: 'end'; readonly now: number };

export interface InterviewOptions {
  readonly limitMs: number;
  /** Pauses allowed (a real interview allows none; practice may allow some). Default 0. */
  readonly pauses?: number;
}

export function newInterview(ids: ReadonlyArray<string>, opts: InterviewOptions): InterviewState {
  if (ids.length === 0) throw new Error('an interview needs at least one problem');
  if (!(opts.limitMs > 0)) throw new Error('the time limit must be above 0');
  return {
    phase: 'ready',
    limitMs: opts.limitMs,
    usedMs: 0,
    since: 0,
    current: 0,
    problems: ids.map((id) => ({ id, state: 'unseen', spentMs: 0, submissions: 0, solvedAtMs: null })),
    pausesLeft: opts.pauses ?? 0,
    finish: null,
  };
}

/** Time left at `now`, ms, never below 0. */
export function remainingMs(s: InterviewState, now: number): number {
  const used = s.phase === 'running' ? s.usedMs + Math.max(0, now - s.since) : s.usedMs;
  return Math.max(0, s.limitMs - used);
}

const setProblem = (s: InterviewState, i: number, f: (p: ProblemClock) => ProblemClock): ReadonlyArray<ProblemClock> => s.problems.map((p, k) => (k === i ? f(p) : p));

/** Move the clock to `now`, charging the time to the open problem; finishes the session at the limit. */
function advance(s: InterviewState, now: number): InterviewState {
  if (s.phase !== 'running') return s;
  const dt = Math.max(0, now - s.since);
  const charge = Math.min(dt, s.limitMs - s.usedMs);
  const problems = setProblem(s, s.current, (p) => (p.state === 'open' ? { ...p, spentMs: p.spentMs + charge } : p));
  const usedMs = s.usedMs + charge;
  const next = { ...s, usedMs, since: Math.max(s.since, now), problems };
  return usedMs >= s.limitMs ? close(next, 'time-up') : next;
}

function close(s: InterviewState, why: FinishReason): InterviewState {
  const problems = s.problems.map((p) => (p.state === 'open' ? { ...p, state: p.submissions > 0 ? ('attempted' as const) : ('skipped' as const) } : p.state === 'unseen' ? { ...p, state: 'skipped' as const } : p));
  return { ...s, phase: 'finished', problems, finish: why };
}

/** Leave the current problem: unsolved but tried → attempted; untouched → back to unseen-like skipped later. */
function leave(p: ProblemClock): ProblemClock {
  if (p.state !== 'open') return p;
  return { ...p, state: p.submissions > 0 ? 'attempted' : 'skipped' };
}

/**
 * The state machine. Events that make no sense in the current phase are ignored (returned state
 * is the same object), so the screen can send what the learner did without guarding.
 */
export function interviewStep(s: InterviewState, e: InterviewEvent): InterviewState {
  if (s.phase === 'finished') return s;
  if (e.type === 'start') {
    if (s.phase !== 'ready') return s;
    return { ...s, phase: 'running', since: e.now, problems: setProblem(s, 0, (p) => ({ ...p, state: 'open' })) };
  }
  if (s.phase === 'ready') return e.type === 'end' ? close(s, 'ended-early') : s;
  if (s.phase === 'paused') {
    if (e.type === 'resume') return { ...s, phase: 'running', since: e.now };
    if (e.type === 'end') return close(s, 'ended-early');
    return s;
  }
  // running
  const t = advance(s, e.now);
  if (t.phase === 'finished') return t;
  switch (e.type) {
    case 'tick':
      return t;
    case 'pause':
      return t.pausesLeft > 0 ? { ...t, phase: 'paused', pausesLeft: t.pausesLeft - 1 } : t;
    case 'resume':
      return t;
    case 'end':
      return close(t, 'ended-early');
    case 'open': {
      if (!Number.isInteger(e.index) || e.index < 0 || e.index >= t.problems.length || e.index === t.current) return t;
      const target = t.problems[e.index];
      if (target === undefined || target.state === 'solved') return t;
      const left = setProblem(t, t.current, leave);
      return { ...t, current: e.index, problems: left.map((p, k) => (k === e.index ? { ...p, state: 'open' as const } : p)) };
    }
    case 'skip': {
      const left = { ...t, problems: setProblem(t, t.current, leave) };
      return openNext(left);
    }
    case 'submit': {
      const cur = t.problems[t.current];
      if (cur === undefined || cur.state !== 'open') return t;
      const solved = e.passed;
      const after = { ...t, problems: setProblem(t, t.current, (p) => ({ ...p, submissions: p.submissions + 1, state: solved ? 'solved' : 'open', solvedAtMs: solved ? t.usedMs : p.solvedAtMs })) };
      if (!solved) return after;
      if (after.problems.every((p) => p.state === 'solved')) return close(after, 'all-solved');
      return openNext(after);
    }
  }
}

/** Open the next problem not yet solved, after the current one, wrapping round. Stays put if none. */
function openNext(s: InterviewState): InterviewState {
  const n = s.problems.length;
  for (let k = 1; k <= n; k++) {
    const i = (s.current + k) % n;
    const p = s.problems[i];
    if (p !== undefined && p.state !== 'solved') return { ...s, current: i, problems: setProblem(s, i, (q) => ({ ...q, state: 'open' })) };
  }
  return s;
}

// ---------------------------------------------------------------- post-mortem

/** What the judge said about the learner's last submission of one problem (the C++/Java or JS judge). */
export interface JudgeSummary {
  readonly passed: number;
  readonly total: number;
  /** The first failing test's status, if any ('wrong' | 'error' | 'limit' | 'compile-error' …). */
  readonly failure: string | null;
  /** The growth verdict, when it was measured: true if the learner's cost grew faster than the optimal. */
  readonly slowerThanOptimal?: boolean;
}

export type Finding =
  | 'solved-fast'
  | 'solved'
  | 'solved-slowly'
  | 'wrong-answer'
  | 'runtime-error'
  | 'too-slow'
  | 'did-not-compile'
  | 'ran-out-of-time'
  | 'not-attempted';

export interface ProblemReport {
  readonly id: string;
  readonly finding: Finding;
  readonly spentMs: number;
  readonly submissions: number;
  /** Tests passed out of total on the last submission, or null when nothing was judged. */
  readonly score: { readonly passed: number; readonly total: number } | null;
  /** True when the solution passed but is asymptotically slower than the optimal. */
  readonly suboptimal: boolean;
}

export interface PostMortem {
  readonly finish: FinishReason;
  readonly usedMs: number;
  readonly limitMs: number;
  readonly solved: number;
  readonly total: number;
  readonly problems: ReadonlyArray<ProblemReport>;
  /** Problems to revise, worst first: everything not solved, then solved-but-slow or suboptimal. */
  readonly revise: ReadonlyArray<string>;
}

/**
 * The post-mortem. `fair` is the time one problem "should" take (default: an even share of the
 * limit); a solve under half of it is fast, over it is slow.
 */
export function postMortem(s: InterviewState, judged: Readonly<Record<string, JudgeSummary | undefined>>, opts: { readonly fairMs?: number } = {}): PostMortem {
  if (s.phase !== 'finished' || s.finish === null) throw new Error('the post-mortem is written once the interview has finished');
  const fair = opts.fairMs ?? s.limitMs / s.problems.length;
  const problems = s.problems.map((p): ProblemReport => {
    const j = judged[p.id];
    const score = j === undefined ? null : { passed: j.passed, total: j.total };
    const suboptimal = p.state === 'solved' && j?.slowerThanOptimal === true;
    let finding: Finding;
    if (p.state === 'solved') finding = p.spentMs <= fair / 2 ? 'solved-fast' : p.spentMs <= fair ? 'solved' : 'solved-slowly';
    else if (p.submissions === 0) finding = p.spentMs > 0 && s.finish === 'time-up' && s.problems[s.current]?.id === p.id ? 'ran-out-of-time' : 'not-attempted';
    else if (j?.failure === 'compile-error') finding = 'did-not-compile';
    else if (j?.failure === 'limit') finding = 'too-slow';
    else if (j?.failure === 'error') finding = 'runtime-error';
    else finding = s.finish === 'time-up' && s.problems[s.current]?.id === p.id && j?.failure == null ? 'ran-out-of-time' : 'wrong-answer';
    return { id: p.id, finding, spentMs: p.spentMs, submissions: p.submissions, score, suboptimal };
  });
  const rank = (r: ProblemReport): number => (r.finding === 'not-attempted' || r.finding === 'ran-out-of-time' ? 0 : r.finding.startsWith('solved') ? (r.suboptimal ? 2 : r.finding === 'solved-slowly' ? 3 : 9) : 1);
  const revise = problems.filter((r) => rank(r) < 9).sort((a, b) => rank(a) - rank(b)).map((r) => r.id);
  return { finish: s.finish, usedMs: s.usedMs, limitMs: s.limitMs, solved: problems.filter((r) => r.finding.startsWith('solved')).length, total: problems.length, problems, revise };
}
