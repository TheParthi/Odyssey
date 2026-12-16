import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  decidePosture,
  readNetwork,
  type NetworkReading,
  type PostureDecision,
  type SlotState,
} from '@odyssey/engine-sql';
import { acquireEngineSlot, releaseEngineSlot, shutdownEngine } from './engineHost.js';

const CONSENT_KEY = 'odyssey:engine-optin';

/** `granted` survives reloads. Nothing else is remembered. */
export type Consent = 'granted' | 'not-asked';

function readConsent(): Consent {
  try {
    return globalThis.localStorage?.getItem(CONSENT_KEY) === 'granted' ? 'granted' : 'not-asked';
  } catch {
    // Storage can throw outright in private modes. A learner who cannot be remembered is
    // asked again; that is worse than remembering and better than crashing.
    return 'not-asked';
  }
}

/**
 * The engine's life, and the learner's decision about whether to start it.
 *
 * Two things are deliberately kept apart: whether the engine is loaded, and whether the
 * learner has agreed to load it. Reading a lesson needs neither. ADR-0007 §4 and
 * `docs/design/02-engine-opt-in.md` own the policy; this hook only applies it.
 */
export function useEngine() {
  // One slot for the whole page — see `engineHost.ts`. A slot per mount started a second
  // PGlite engine every time a learner left a studio and came back.
  const slot = useMemo(() => acquireEngineSlot(), []);
  const [state, setState] = useState<SlotState>(slot.state);
  const [consent, setConsent] = useState<Consent>(readConsent);
  const [reading, setReading] = useState<NetworkReading>(() => readNetwork());

  useEffect(() => slot.subscribe(setState), [slot]);
  useEffect(() => () => releaseEngineSlot(), []);

  // The connection can change mid-session. Re-read it when the browser says so, so a learner
  // who walks out of wifi is not held to a posture decided on a different network.
  useEffect(() => {
    const connection = (globalThis.navigator as { connection?: unknown } | undefined)
      ?.connection as { addEventListener?: (t: 'change', f: () => void) => void; removeEventListener?: (t: 'change', f: () => void) => void } | undefined;
    if (connection?.addEventListener === undefined) return;
    const onChange = (): void => setReading(readNetwork());
    connection.addEventListener('change', onChange);
    return () => connection.removeEventListener?.('change', onChange);
  }, []);

  const posture: PostureDecision = useMemo(() => decidePosture(reading), [reading]);

  /**
   * Does the learner need to be asked before we download?
   *
   * No, once the engine is up. No, once they have said yes — asking again would be nagging,
   * which the brief forbids. Otherwise it is the network posture's call, and `ask-first` is
   * the fallback whenever we do not know.
   */
  const needsConsent =
    state.kind !== 'ready' && consent !== 'granted' && posture.posture === 'ask-first';

  const grant = useCallback(() => {
    try {
      globalThis.localStorage?.setItem(CONSENT_KEY, 'granted');
    } catch {
      // Not being able to remember the choice does not invalidate it for this session.
    }
    setConsent('granted');
  }, []);

  const request = useCallback(() => slot.request(), [slot]);
  const cancel = useCallback(() => slot.cancel(), [slot]);
  const shutdown = useCallback(async () => {
    await shutdownEngine();
    setState({ kind: 'absent', reason: { kind: 'not-requested' } });
  }, []);

  return { state, consent, needsConsent, posture, reading, grant, request, cancel, shutdown };
}
