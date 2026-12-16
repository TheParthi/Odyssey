/**
 * Cross-studio practice: timed mode, revision, the attempt record, continue card and the
 * first-run walkthrough. Nothing here is mounted; the shell and studios import from this file.
 */
export * from './model/attempts.js';
export * from './model/schedule.js';
export { formatClock, spokenDuration, scalePhases, type Phase, type EndReason } from './model/clock.js';
export { useAttempts } from './useAttempts.js';
export { recordAttempt, ATTEMPTS_CHANGE_EVENT, ATTEMPT_RECORDED_EVENT } from './record.js';
export { useTimedLock, TimedLockContext, type TimedLock } from './timedLock.js';
export { TimedSession, type TimedSessionProps, type SessionSummary, type SessionVerdict, type SessionView, type PhaseUse } from './TimedSession.js';
export { RevisionQueue, type RevisionQueueProps } from './RevisionQueue.js';
export { ContinueCard, type ContinueCardProps } from './ContinueCard.js';
export { FirstRunWalkthrough, useWalkthrough, WALKTHROUGH_KEY, type WalkthroughStep, type FirstRunWalkthroughProps } from './FirstRunWalkthrough.js';
