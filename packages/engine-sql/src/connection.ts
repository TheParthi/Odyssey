/**
 * Deciding whether to ASK before downloading the engine.
 *
 * The brief forbids resting this on a single arbitrary network-speed threshold, and it is
 * right to: the one API that reports connection quality is bucketed, advisory, and absent in
 * two of the three major browser engines. So this module does not produce a speed. It
 * produces a POSTURE — ask first, or one tap — and names its own confidence in that posture.
 *
 * The full strategy, its limitations and its fallback are written up in
 * `docs/design/02-engine-opt-in.md`. The short version:
 *
 *   · `saveData` set                 → ask first. The learner has already told their browser
 *                                      to spend less data; overriding that would be rude.
 *   · effectiveType 2g / slow-2g / 3g → ask first.
 *   · effectiveType 4g               → one tap. The cost is still printed on the control.
 *   · API absent or unreadable       → ASK FIRST. Conservative by default, learner decides.
 *
 * What this is never used for: gating the lesson. Reading never consults this module.
 */
export type EffectiveType = 'slow-2g' | '2g' | '3g' | '4g' | 'unknown';

export interface NetworkReading {
  /** `reported` means the browser told us; `unavailable` means no API, not "fast". */
  readonly kind: 'reported' | 'unavailable';
  readonly effectiveType: EffectiveType;
  readonly downlinkMbps: number | null;
  readonly rttMs: number | null;
  readonly saveData: boolean;
}

interface NavigatorConnection {
  readonly effectiveType?: string;
  readonly downlink?: number;
  readonly rtt?: number;
  readonly saveData?: boolean;
  addEventListener?: (type: 'change', fn: () => void) => void;
  removeEventListener?: (type: 'change', fn: () => void) => void;
}

const EFFECTIVE_TYPES: ReadonlyArray<EffectiveType> = ['slow-2g', '2g', '3g', '4g'];

export function connectionOf(nav: unknown): NavigatorConnection | null {
  const n = nav as { connection?: unknown } | null | undefined;
  const c = n?.connection;
  return typeof c === 'object' && c !== null ? (c as NavigatorConnection) : null;
}

export function readNetwork(nav: unknown = globalThis.navigator): NetworkReading {
  const c = connectionOf(nav);
  if (c === null) {
    return {
      kind: 'unavailable',
      effectiveType: 'unknown',
      downlinkMbps: null,
      rttMs: null,
      saveData: false,
    };
  }
  const raw = typeof c.effectiveType === 'string' ? c.effectiveType : '';
  const effectiveType = (EFFECTIVE_TYPES as ReadonlyArray<string>).includes(raw)
    ? (raw as EffectiveType)
    : 'unknown';
  return {
    kind: 'reported',
    effectiveType,
    downlinkMbps: typeof c.downlink === 'number' ? c.downlink : null,
    rttMs: typeof c.rtt === 'number' ? c.rtt : null,
    saveData: c.saveData === true,
  };
}

/** `ask-first` requires a confirmation step; `one-tap` does not. Neither downloads silently. */
export type Posture = 'ask-first' | 'one-tap';

export interface PostureDecision {
  readonly posture: Posture;
  /** Learner-facing sentence. Says what we know AND how well we know it. */
  readonly because: string;
  /** `reported` = the browser told us. `unknown` = no API; we assumed nothing. */
  readonly confidence: 'reported' | 'unknown';
}

export function decidePosture(reading: NetworkReading): PostureDecision {
  if (reading.kind === 'unavailable') {
    return {
      posture: 'ask-first',
      confidence: 'unknown',
      because:
        'This browser does not tell pages anything about the connection, so Odyssey will not ' +
        'guess. It is asking instead.',
    };
  }
  if (reading.saveData) {
    return {
      posture: 'ask-first',
      confidence: 'reported',
      because:
        'Your browser is set to use less data, so Odyssey will not start a large download ' +
        'without asking.',
    };
  }
  if (reading.effectiveType === 'slow-2g' || reading.effectiveType === '2g' || reading.effectiveType === '3g') {
    return {
      posture: 'ask-first',
      confidence: 'reported',
      because: `Your browser reports a ${reading.effectiveType} connection, so this download could take a while.`,
    };
  }
  if (reading.effectiveType === '4g') {
    return {
      posture: 'one-tap',
      confidence: 'reported',
      because:
        'Your browser reports a fast connection. That is an estimate from recent activity, ' +
        'not a live speed test.',
    };
  }
  return {
    posture: 'ask-first',
    confidence: 'unknown',
    because:
      'Your browser did not report a connection quality it recognises, so Odyssey is asking ' +
      'rather than assuming.',
  };
}

/**
 * How long the download might take, when and only when the browser gave us a downlink.
 *
 * Returns `null` rather than a made-up number. A rough estimate labelled as rough is useful;
 * an unlabelled one that turns out to be 40× wrong is not, and `S1` measured 95,929 ms on 3G
 * against an ~80 s expectation, so the error bars here are real.
 */
export function estimateSeconds(reading: NetworkReading, bytes: number): number | null {
  if (reading.kind === 'unavailable' || reading.downlinkMbps === null || reading.downlinkMbps <= 0) {
    return null;
  }
  return (bytes * 8) / (reading.downlinkMbps * 1_000_000);
}
