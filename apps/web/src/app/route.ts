import { useCallback, useEffect, useState } from 'react';

/**
 * Where the learner is, kept in the URL.
 *
 * This is not decoration. Before it existed, a reload returned the learner to the front page
 * and their place in the curriculum was lost even though their progress was not — which is
 * exactly the kind of quiet data-shaped failure the rest of the product refuses to ship.
 * It also makes a lesson linkable.
 *
 *   #/                      the studio index
 *   #/sql                   a studio, at its first lesson
 *   #/sql/sql-02-where      a studio, at a named lesson
 */
export type Route =
  | { readonly view: 'index' }
  | { readonly view: 'studio'; readonly studioId: string; readonly lessonId: string | null };

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter((p) => p.length > 0);
  const studioId = parts[0];
  if (studioId === undefined) return { view: 'index' };
  return { view: 'studio', studioId, lessonId: parts[1] ?? null };
}

export function formatRoute(route: Route): string {
  if (route.view === 'index') return '#/';
  return route.lessonId === null ? `#/${route.studioId}` : `#/${route.studioId}/${route.lessonId}`;
}

export function useRoute(): [Route, (next: Route, opts?: { readonly replace?: boolean }) => void] {
  const [route, setRouteState] = useState<Route>(() =>
    parseRoute(typeof location === 'undefined' ? '' : location.hash),
  );

  useEffect(() => {
    const onHash = () => setRouteState(parseRoute(location.hash));
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // `replace` is for a route the learner did not choose — resolving a studio's entry to the place
  // they left off. Pushing that would put a redirect in the history, so Back would bounce.
  const setRoute = useCallback((next: Route, opts?: { readonly replace?: boolean }) => {
    const target = formatRoute(next);
    if (location.hash !== target) {
      if (opts?.replace === true) history.replaceState(null, '', target);
      else location.hash = target;
    }
    setRouteState(next);
  }, []);

  return [route, setRoute];
}
