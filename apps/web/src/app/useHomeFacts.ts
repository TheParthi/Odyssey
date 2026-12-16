import { ProgressStore, lessonStatus, studioCompletion, type Completion, type Progress } from '@odyssey/progress';
import { useEffect, useMemo, useState } from 'react';
import { catalogue, extraTitles, isPracticeStudio, PRACTICE_STUDIOS, type PracticeStudio } from '../practice/catalogues.js';
import { STUDIOS } from '../studios/registry.js';

/**
 * The home page's facts about each studio: how many lessons and problems it holds, and how far
 * this learner is through the lessons. Every figure is counted from the real curricula, the real
 * catalogues and the learner's own stored progress; a figure that has not arrived, or could not
 * be loaded, is simply absent (`null`), never a placeholder number.
 *
 * Nothing here is in the entry chunk. The curricula (about 50 KiB of lesson text) and the problem
 * catalogues are separate downloads that start after the page has painted: the curricula at once,
 * the catalogues when the browser is idle, except the one the Continue block needs for its title.
 */
export interface StudioFacts {
  /** Lessons in the studio's curriculum, or null until the curricula arrive. */
  readonly lessons: number | null;
  readonly lessonsDone: number;
  /** Problems that can be opened and solved, or null (no catalogue, or not arrived). */
  readonly problems: number | null;
}

export type TitleState = { readonly kind: 'loading' } | { readonly kind: 'known'; readonly title: string } | { readonly kind: 'unknown' };

export interface HomeFacts {
  readonly progress: Progress;
  readonly facts: Readonly<Record<string, StudioFacts>>;
  /** Lesson exercises done across every studio, or null until the curricula arrive. */
  readonly exercises: Completion | null;
  /** The learner-facing title of a lesson route (`problem-…`, `interview-…` or a lesson id). */
  readonly titleOf: (studioId: string, lessonId: string) => TitleState;
}

type Titles = ReadonlyMap<string, string>;
type Settled = 'pending' | 'ok' | 'failed';

/** `problem-t0002` and `interview-sdi-01` name a catalogue entry; anything else is a lesson id. */
export function placeKind(lessonId: string): { readonly kind: 'problem' | 'prompt' | 'lesson'; readonly id: string } {
  if (lessonId.startsWith('problem-')) return { kind: 'problem', id: lessonId.slice('problem-'.length) };
  if (lessonId.startsWith('interview-')) return { kind: 'prompt', id: lessonId.slice('interview-'.length) };
  return { kind: 'lesson', id: lessonId };
}

const idle = (run: () => void): (() => void) => {
  if (typeof requestIdleCallback === 'function') {
    const h = requestIdleCallback(run, { timeout: 4000 });
    return () => cancelIdleCallback(h);
  }
  const h = setTimeout(run, 1500);
  return () => clearTimeout(h);
};

export function useHomeFacts(firstCatalogue: string | null): HomeFacts {
  const progress = useMemo(() => new ProgressStore().load().progress, []);
  const [lessonTitles, setLessonTitles] = useState<Titles>(new Map());
  const [lessonCounts, setLessonCounts] = useState<Readonly<Record<string, { lessons: number; done: number }>> | null>(null);
  const [exercises, setExercises] = useState<Completion | null>(null);
  const [lessonsState, setLessonsState] = useState<Settled>('pending');
  const [problemTitles, setProblemTitles] = useState<Titles>(new Map());
  const [problemCounts, setProblemCounts] = useState<Readonly<Record<string, number>>>({});
  const [catState, setCatState] = useState<Readonly<Record<string, Settled>>>({});

  useEffect(() => {
    let live = true;
    import('./curricula.js').then(
      (m) => {
        if (!live) return;
        const titles = new Map<string, string>();
        const counts: Record<string, { lessons: number; done: number }> = {};
        for (const s of STUDIOS) {
          const lessons = m.lessonsOf(s.id);
          for (const l of lessons) titles.set(`${s.id}/${l.id}`, l.title);
          counts[s.id] = {
            lessons: lessons.length,
            done: lessons.filter((l) => lessonStatus(progress, l.id, [...l.exerciseIds]) === 'complete').length,
          };
        }
        setLessonTitles(titles);
        setLessonCounts(counts);
        setExercises(studioCompletion(progress, [...m.allLessons()]));
        setLessonsState('ok');
      },
      () => live && setLessonsState('failed'),
    );

    const load = (s: PracticeStudio) =>
      Promise.all([catalogue(s), extraTitles(s)]).then(
        ([list, extra]) => {
          if (!live) return;
          setProblemTitles((t) => new Map([...t, ...[...list, ...extra].map((i) => [`${s}/${i.id}`, i.title] as const)]));
          setProblemCounts((c) => ({ ...c, [s]: list.length + extra.length }));
          setCatState((c) => ({ ...c, [s]: 'ok' }));
        },
        () => live && setCatState((c) => ({ ...c, [s]: 'failed' })),
      );
    const first = firstCatalogue !== null && isPracticeStudio(firstCatalogue) ? firstCatalogue : null;
    if (first !== null) void load(first);
    const cancel = idle(() => {
      for (const s of PRACTICE_STUDIOS) if (s !== first) void load(s);
    });
    return () => {
      live = false;
      cancel();
    };
  }, [progress, firstCatalogue]);

  const facts = useMemo(() => {
    const out: Record<string, StudioFacts> = {};
    for (const s of STUDIOS) {
      const c = lessonCounts?.[s.id];
      out[s.id] = { lessons: c?.lessons ?? null, lessonsDone: c?.done ?? 0, problems: problemCounts[s.id] ?? null };
    }
    return out;
  }, [lessonCounts, problemCounts]);

  const titleOf = (studioId: string, lessonId: string): TitleState => {
    const place = placeKind(lessonId);
    const [titles, state] = place.kind === 'lesson' ? [lessonTitles, lessonsState] : [problemTitles, catState[studioId] ?? 'pending'];
    const title = titles.get(`${studioId}/${place.id}`);
    if (title !== undefined) return { kind: 'known', title };
    return state === 'pending' ? { kind: 'loading' } : { kind: 'unknown' };
  };

  return { progress, facts, exercises, titleOf };
}
