import { phasePlan } from '@odyssey/engine-sysdesign';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { STUDIO_NAME, extraTitles, type PracticeStudio } from './catalogues.js';
import type { AttemptRecord } from './model/attempts.js';
import type { Phase } from './model/clock.js';
import { ATTEMPT_RECORDED_EVENT } from './record.js';
import { TimedLockContext } from './timedLock.js';
import { TimedSession, type SessionVerdict } from './TimedSession.js';
import { useCatalogue } from './useCatalogue.js';

/**
 * Timed practice around a studio's own problem page (D-6, S-7, L-7).
 *
 * The problem page is rendered unchanged inside the session and learns about the session only
 * through `useTimedLock()`: it hides hints and solutions while `locked`, and records each
 * judged submission with `recordAttempt({ ..., mode })`. This wrapper listens for those records,
 * so the summary's submission count and verdict are the judge's own — nothing is computed here.
 */
export function TimedPractice({
  studio,
  problemId,
  onLeave,
  children,
}: {
  studio: PracticeStudio;
  problemId: string;
  onLeave: () => void;
  /** The studio's problem page for `problemId`. */
  children: ReactNode;
}) {
  const { state: cat } = useCatalogue(studio);
  // A System Design bank problem is not in the studio's "next" list, so its title is looked up apart.
  const [extra, setExtra] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    extraTitles(studio).then((items) => live && setExtra(items.find((i) => i.id === problemId)?.title ?? null), () => undefined);
    return () => {
      live = false;
    };
  }, [studio, problemId]);
  const title = (cat.kind === 'ready' ? cat.items.find((i) => i.id === problemId)?.title : undefined) ?? extra ?? problemId;
  const [submissions, setSubmissions] = useState(0);
  const [verdict, setVerdict] = useState<SessionVerdict | null>(null);
  const live = useRef(false);

  // SD prompts carry their own phase plan from the engine; other studios have none.
  const phases = useMemo<Phase[]>(() => {
    if (studio !== 'system-design') return [];
    const plan = phasePlan(problemId);
    return plan === undefined ? [] : plan.phases.map((p) => ({ id: p.id, label: p.title, minutes: p.minutes }));
  }, [studio, problemId]);

  useEffect(() => {
    const on = (e: Event) => {
      const a = (e as CustomEvent<AttemptRecord>).detail;
      if (!live.current || a.studio !== studio || a.problemId !== problemId) return;
      setSubmissions((n) => n + 1);
      setVerdict({ verdict: a.verdict });
    };
    addEventListener(ATTEMPT_RECORDED_EVENT, on);
    return () => removeEventListener(ATTEMPT_RECORDED_EVENT, on);
  }, [studio, problemId]);

  return (
    <div className="tp">
      <TimedSession
        studio={studio}
        problemTitle={`${STUDIO_NAME[studio]}: ${title}`}
        durations={studio === 'system-design' ? [30, 45, 60] : [20, 30, 45]}
        defaultMinutes={studio === 'system-design' ? (phases.reduce((n, p) => n + p.minutes, 0) || 45) : 30}
        phases={phases}
        attempts={submissions}
        verdict={verdict}
        onStart={() => {
          live.current = true;
        }}
        onEnd={() => {
          live.current = false;
        }}
        onClose={onLeave}
      >
        {(view) => (
          <TimedLockContext.Provider value={{ locked: view.locked, mode: view.locked ? 'timed' : 'untimed' }}>
            <div className="tp-work">{children}</div>
          </TimedLockContext.Provider>
        )}
      </TimedSession>
    </div>
  );
}
