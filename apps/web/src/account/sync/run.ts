/** When to save: the timers and page events around the engine, for one signed-in person. */
import { ATTEMPTS_KEY } from '../../practice/model/attempts.js';
import { ATTEMPTS_CHANGE_EVENT } from '../../practice/record.js';
import { PROFILE_CHANGE_EVENT } from '../../profile/model.js';
import { BANK_CHANGE_EVENT, BANK_KEYS } from '../../app/bankKeys.js';
import { CHOICE_EVENT, readThemeChoice, resolveTheme, THEME_KEY } from '../../app/theme.js';
import { createEngine, SyncFailed } from './engine.js';
import { LEFT_KEY, OWNER_KEY, profileKey, stateKey } from './keys.js';
import { accept as acceptWork, claim, clearOwn, hasState, leftJustNow, refuse as refuseWork, wipe, type Cleared } from './owner.js';
import { ARRIVED_EVENT, setSyncStatus, syncStatus, type Arrived } from './status.js';

export interface Saver {
  accept(): void;
  /** The work found here is somebody else's. */
  refuse(): void;
  retry(): void;
  goOn(): void;
  leave(): Promise<void>;
  erase(): Promise<Cleared>;
  stop(): void;
}

const TICK_MS = 3000;
/** Somebody who types without a pause is still saved this often. */
const LONGEST_WAIT_MS = 15_000;
/** Coming back to the page looks for other devices' work, at most this often. */
const PULL_EVERY_MS = 60_000;
/** In a browser that already has their work, how long the pages wait for news before opening. */
const PATIENCE_MS = 2500;
const LEAVE_MS = 8000;
/** Longer than any page waits before writing down what is being typed. */
const SETTLE_MS = 500;

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Tell the open pages that values under them changed, in the words each already listens for. */
function announce(uid: string, keys: ReadonlyArray<string>): void {
  dispatchEvent(new CustomEvent<Arrived>(ARRIVED_EVENT, { detail: { keys } }));
  if (keys.includes(ATTEMPTS_KEY)) dispatchEvent(new Event(ATTEMPTS_CHANGE_EVENT));
  if (keys.includes(profileKey(uid))) dispatchEvent(new Event(PROFILE_CHANGE_EVENT));
  if (Object.values(BANK_KEYS).some((k) => keys.includes(k))) dispatchEvent(new Event(BANK_CHANGE_EVENT));
  if (keys.includes(THEME_KEY)) {
    const choice = readThemeChoice();
    document.documentElement.dataset['theme'] = resolveTheme(choice);
    dispatchEvent(new CustomEvent(CHOICE_EVENT, { detail: choice }));
  }
}

export function startSaving(uid: string, call: (path: string, init?: RequestInit) => Promise<Response>): Saver {
  const store = localStorage;
  const locks = (navigator as { locks?: LockManager }).locks;
  const engine = createEngine({
    uid,
    store,
    call,
    report: setSyncStatus,
    arrived: (keys) => announce(uid, keys),
    ...(locks === undefined ? {} : { lock: <T>(fn: () => Promise<T>) => locks.request(stateKey(uid), fn) as Promise<T> }),
  });

  let stopped = false;
  let busy: Promise<boolean> | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let mark: string | null = null;
  let dirtySince = 0;
  let pulledAt = 0;
  let fails = 0;
  let nextTry = 0;

  /** One round, never two at once. Answers whether it went through. */
  function go(opts: { pull?: boolean; farewell?: boolean } = {}): Promise<boolean> {
    busy ??= engine
      .round(opts)
      .then(
        () => {
          fails = 0;
          if (opts.pull === true) pulledAt = Date.now();
          return true;
        },
        (err: unknown) => {
          if (!stopped && !(err instanceof SyncFailed)) setSyncStatus({ saving: 'error' });
          nextTry = Date.now() + Math.min(60_000, 5000 * 2 ** fails);
          fails += 1;
          return false;
        },
      )
      .finally(() => {
        busy = null;
      });
    return busy;
  }

  function tick(): void {
    if (stopped || busy !== null || document.visibilityState === 'hidden') return;
    const now = Date.now();
    const owner = store.getItem(OWNER_KEY);
    if (owner !== uid) {
      if (owner === null && store.getItem(LEFT_KEY) === null) {
        // This site's data was cleared under the open page. What was saved comes back, and what is
        // done from here on is saved.
        if (acceptWork(store, uid)) void go({ pull: true });
        else setSyncStatus({ saving: 'error' });
      } else {
        // Signed out in another tab, or in use by somebody else.
        setSyncStatus({ saving: 'signed-out' });
      }
      return;
    }
    const next = engine.unsent();
    if (fails > 0) {
      if (now >= nextTry) void go({ pull: true });
      return;
    }
    if (next === null) {
      mark = null;
      if (syncStatus().saving === 'pending') setSyncStatus({ saving: 'saved', savedAt: now });
      return;
    }
    if (mark === null) dirtySince = now;
    const quiet = next === mark;
    mark = next;
    setSyncStatus({ saving: 'pending' });
    if (quiet || now - dirtySince >= LONGEST_WAIT_MS) {
      mark = null;
      void go();
    }
  }

  const onVisible = (): void => {
    if (stopped || timer === null) return;
    if (document.visibilityState === 'hidden') {
      if (engine.unsent() !== null) void go({ farewell: true });
    } else if (Date.now() - pulledAt >= PULL_EVERY_MS) {
      void go({ pull: true });
    }
  };
  const onOnline = (): void => {
    if (stopped) return;
    if (timer !== null) void go({ pull: true });
    else if (syncStatus().phase === 'failed') void open();
  };
  document.addEventListener('visibilitychange', onVisible);
  addEventListener('pagehide', onVisible);
  addEventListener('online', onOnline);

  function ready(): void {
    if (stopped) return;
    setSyncStatus({ phase: 'ready' });
    timer ??= setInterval(tick, TICK_MS);
  }

  async function open(): Promise<void> {
    setSyncStatus({ phase: 'loading' });
    if (hasState(store, uid)) {
      await Promise.race([go({ pull: true }), pause(PATIENCE_MS)]);
      ready();
    } else if (await go({ pull: true })) {
      ready();
    } else if (!stopped) {
      setSyncStatus({ phase: 'failed' });
    }
  }

  function begin(): void {
    const whose = claim(store, uid);
    if (whose === 'mine') void open();
    // The pages stay shut: they would show, and save to, work that is not this person's.
    else setSyncStatus({ phase: whose });
  }
  begin();

  function stop(): void {
    stopped = true;
    engine.stop();
    if (timer !== null) clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    removeEventListener('pagehide', onVisible);
    removeEventListener('online', onOnline);
  }

  return {
    accept() {
      if (acceptWork(store, uid)) void open();
      else setSyncStatus({ phase: 'no-room' });
    },
    refuse() {
      if (refuseWork(store, uid)) void open();
      else setSyncStatus({ phase: 'no-room' });
    },
    retry: () => (store.getItem(OWNER_KEY) === uid && syncStatus().phase === 'failed' ? void open() : begin()),
    goOn: ready,
    async leave() {
      if (syncStatus().phase === 'ready' && store.getItem(OWNER_KEY) === uid) {
        await pause(SETTLE_MS);
        const all = await engine.finish(LEAVE_MS);
        stop();
        if (all) wipe(store, uid, Date.now());
      }
      stop();
    },
    erase: () =>
      engine.erase(() => {
        const cleared = clearOwn(store, uid);
        // Pages holding a copy in memory let go of it, or their next save would bring it back. The
        // profile is left out: hearing of that would close the page that says what was deleted.
        announce(uid, cleared.removed.filter((k) => k !== profileKey(uid)));
        return cleared;
      }),
    stop,
  };
}

/** After a sign-out that cleared this browser: clear what a closing page wrote since. */
export function sweep(uid: string): void {
  const now = Date.now();
  if (localStorage.getItem(OWNER_KEY) === null && leftJustNow(localStorage, now)) wipe(localStorage, uid, now);
}
