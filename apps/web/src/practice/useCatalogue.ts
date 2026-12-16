import { useCallback, useEffect, useState } from 'react';
import { catalogue, type CatalogueItem, type PracticeStudio } from './catalogues.js';

export type CatalogueState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly items: ReadonlyArray<CatalogueItem> }
  | { readonly kind: 'failed'; readonly detail: string };

export function useCatalogue(studio: PracticeStudio) {
  const [state, setState] = useState<CatalogueState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ kind: 'loading' });
    catalogue(studio).then(
      (items) => live && setState({ kind: 'ready', items }),
      (e: unknown) => live && setState({ kind: 'failed', detail: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      live = false;
    };
  }, [studio, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
