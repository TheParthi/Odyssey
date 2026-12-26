/**
 * The page's side of saving to the account: starts it for whoever is signed in, stops it when
 * they leave. The saving itself (sync/) is downloaded only when it is needed, so a visitor and a
 * build without a server carry none of it.
 */
import { API_BASE, HAS_SERVER } from './apiBase.js';
import { loadClient, sessionNow, watchSession } from './session.js';
import { resetSyncStatus, setSyncStatus } from './sync/status.js';
import type { Cleared } from './sync/owner.js';
import type { Saver } from './sync/run.js';

const codeOf = (err: unknown): string => String((err as { code?: unknown } | null)?.code ?? '');

/**
 * Calls the server as the signed-in person. Rejects only when it could not be reached. With `uid`,
 * only as that person: work is never sent with the sign-in of whoever came after them.
 */
export async function api(path: string, init: RequestInit = {}, uid?: string): Promise<Response> {
  const c = await loadClient();
  const send = async (fresh: boolean): Promise<Response> => {
    let token: string;
    try {
      token = await c.token(fresh, uid);
    } catch (err) {
      if (codeOf(err) === 'auth/network-request-failed') throw err;
      // The sign-in service itself says this session is over.
      return new Response(null, { status: 401 });
    }
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${token}`);
    return fetch(`${API_BASE}${path}`, { ...init, headers });
  };
  const first = await send(false);
  // An old token may predate the confirmed address, or have just run out: once more with a new one.
  return first.status === 401 || first.status === 403 ? send(true) : first;
}

let running: { readonly uid: string; saver: Saver | null; stopped: boolean } | null = null;
let lastUid: string | null = null;
/** Signing out: the session still looks open for a moment, and saving must not start again for it. */
let leaving = false;

function begin(uid: string): void {
  const me = { uid, saver: null as Saver | null, stopped: false };
  running = me;
  lastUid = uid;
  setSyncStatus({ phase: 'loading' });
  import('./sync/run.js').then(
    ({ startSaving }) => {
      if (!me.stopped) me.saver = startSaving(uid, (path, init) => api(path, init, uid));
    },
    () => {
      if (!me.stopped) setSyncStatus({ phase: 'unloaded' });
    },
  );
}

function end(): void {
  if (running === null) return;
  running.stopped = true;
  running.saver?.stop();
  running = null;
  resetSyncStatus();
}

function onChange(): void {
  const s = sessionNow();
  if (s.kind === 'checking') return;
  const uid = s.kind === 'in' && s.user.verified ? s.user.uid : null;
  if (running !== null && running.uid !== uid) end();
  if (uid !== null && running === null && !leaving) begin(uid);
  if (s.kind === 'out') leaving = false;
  if (s.kind === 'out' && lastUid !== null) {
    const left = lastUid;
    lastUid = null;
    // A page closing after the sign-out can still write its last lines, in this tab or another.
    setTimeout(() => {
      if (sessionNow().kind === 'out') void import('./sync/run.js').then((m) => m.sweep(left)).catch(() => undefined);
    }, 1500);
  }
}

/** Called once at start-up. */
export function startCloud(): void {
  if (!HAS_SERVER) return;
  watchSession(onChange);
  onChange();
}

/** The person said the work found in this browser is theirs, or is not. */
export const acceptWork = (): void => running?.saver?.accept();
export const refuseWork = (): void => running?.saver?.refuse();

export function retryLoading(): void {
  if (running === null) return;
  if (running.saver !== null) return running.saver.retry();
  const { uid } = running;
  end();
  begin(uid);
}

/** Open the pages without the saved work; it is brought in as soon as the server can be reached. */
export const goOnWithout = (): void => running?.saver?.goOn();

/**
 * Before signing out: send what is left, and only if all of it is saved, clear this person's
 * work from the browser. What could not be saved stays here for their next visit.
 */
export async function leave(): Promise<void> {
  const me = running;
  if (me === null) return;
  await me.saver?.leave().catch(() => undefined);
  leaving = true;
  if (running === me) end();
}

/** The sign-out itself failed, so they are still here. */
export function stay(): void {
  leaving = false;
  if (HAS_SERVER) onChange();
}

/** Delete everything this person has saved, on the server and then here. Rejects, having removed nothing here, when the server did not confirm it. */
export async function eraseSaved(): Promise<Cleared> {
  if (running?.saver == null) throw new Error('Nothing is being saved.');
  return running.saver.erase();
}
