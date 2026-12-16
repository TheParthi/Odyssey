import { useEffect, useState } from 'react';
import { catalogue, extraTitles, isPracticeStudio } from './catalogues.js';
import type { AttemptRecord, Studio } from './model/attempts.js';

/**
 * The title of every attempted problem, so a learner reads "Two Sum" and never "t0002".
 *
 * A problem bank's titles come from its catalogue; a lesson attempt's from the curricula. Both are
 * downloaded only for the studios the learner has attempts in. Until a title arrives, or if it
 * cannot be fetched, the id stands in: the row still works.
 */
export function useAttemptTitles(attempts: ReadonlyArray<AttemptRecord>): (studio: Studio, problemId: string) => string {
  const [titles, setTitles] = useState<ReadonlyMap<string, string>>(new Map());
  const studios = [...new Set(attempts.map((a) => a.studio))].sort();

  useEffect(() => {
    let live = true;
    const add = (studio: Studio, items: ReadonlyArray<{ readonly id: string; readonly title: string }>) => {
      if (live) setTitles((m) => new Map([...m, ...items.map((i) => [`${studio}/${i.id}`, i.title] as const)]));
    };
    for (const s of studios) {
      import('../app/curricula.js').then((m) => add(s, m.lessonsOf(s)), () => undefined);
      if (isPracticeStudio(s)) {
        Promise.all([catalogue(s), extraTitles(s)]).then(([a, b]) => add(s, [...a, ...b]), () => undefined);
      }
    }
    return () => {
      live = false;
    };
  }, [studios.join()]);

  return (studio, problemId) => titles.get(`${studio}/${problemId}`) ?? problemId;
}
