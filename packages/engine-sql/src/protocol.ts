/** The message protocol between the page and the engine worker. Deliberately tiny. */

export type WorkerRequest =
  | { readonly id: number; readonly kind: 'init' }
  | { readonly id: number; readonly kind: 'query'; readonly sql: string; readonly rowMode?: 'array' | 'object' }
  | { readonly id: number; readonly kind: 'exec'; readonly sql: string }
  | { readonly id: number; readonly kind: 'close' };

/** PostgreSQL's error fields, carried across the boundary rather than flattened to a string. */
export interface WireError {
  readonly message: string;
  readonly position?: string;
  readonly hint?: string;
  readonly detail?: string;
  /** SQLSTATE. Present on PostgreSQL's own errors and nothing else. */
  readonly code?: string;
}

export type WorkerResponse =
  | {
      readonly kind: 'progress';
      readonly asset: string;
      readonly bytesLoaded: number;
      /** Null whenever the byte total cannot be trusted — see `fetchWithProgress`. */
      readonly bytesTotal: number | null;
    }
  | { readonly kind: 'ok'; readonly id: number; readonly value: unknown }
  | { readonly kind: 'error'; readonly id: number; readonly error: WireError };

export function toWireError(err: unknown): WireError {
  const e = err as Record<string, unknown>;
  const pick = (k: string): string | undefined =>
    typeof e?.[k] === 'string' ? (e[k] as string) : undefined;
  return {
    message: typeof e?.['message'] === 'string' ? (e['message'] as string) : String(err),
    ...(pick('position') === undefined ? {} : { position: pick('position')! }),
    ...(pick('hint') === undefined ? {} : { hint: pick('hint')! }),
    ...(pick('detail') === undefined ? {} : { detail: pick('detail')! }),
    ...(pick('code') === undefined ? {} : { code: pick('code')! }),
  };
}

/** Rebuild an Error that `asFault` can read the PostgreSQL fields off. */
export function fromWireError(w: WireError): Error {
  return Object.assign(new Error(w.message), w);
}
