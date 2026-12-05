import { describe, expect, it } from 'vitest';
import { decidePosture, estimateSeconds, readNetwork } from './connection.js';

const nav = (connection: unknown) => ({ connection });

describe('readNetwork', () => {
  it('reports `unavailable` when the API is absent, and does not call that fast', () => {
    const r = readNetwork({});
    expect(r.kind).toBe('unavailable');
    expect(r.effectiveType).toBe('unknown');
    expect(r.downlinkMbps).toBeNull();
  });

  it('reads what the browser reports', () => {
    const r = readNetwork(nav({ effectiveType: '3g', downlink: 1.4, rtt: 300, saveData: false }));
    expect(r).toEqual({
      kind: 'reported',
      effectiveType: '3g',
      downlinkMbps: 1.4,
      rttMs: 300,
      saveData: false,
    });
  });

  it('does not accept an effectiveType it does not recognise', () => {
    expect(readNetwork(nav({ effectiveType: '5g' })).effectiveType).toBe('unknown');
  });
});

describe('decidePosture', () => {
  it('asks first when there is no API at all — the documented fallback', () => {
    const d = decidePosture(readNetwork({}));
    expect(d.posture).toBe('ask-first');
    expect(d.confidence).toBe('unknown');
    expect(d.because).toMatch(/will not guess/);
  });

  it('asks first on a slow connection', () => {
    for (const t of ['slow-2g', '2g', '3g']) {
      const d = decidePosture(readNetwork(nav({ effectiveType: t })));
      expect(d.posture, t).toBe('ask-first');
    }
  });

  it('respects saveData even on a fast connection', () => {
    const d = decidePosture(readNetwork(nav({ effectiveType: '4g', saveData: true })));
    expect(d.posture).toBe('ask-first');
    expect(d.because).toMatch(/use less data/);
  });

  it('allows one tap on a fast connection, and still calls it an estimate', () => {
    const d = decidePosture(readNetwork(nav({ effectiveType: '4g', downlink: 10 })));
    expect(d.posture).toBe('one-tap');
    expect(d.because).toMatch(/not a live speed test/);
  });

  it('asks first on an unrecognised reading rather than assuming', () => {
    const d = decidePosture(readNetwork(nav({ effectiveType: 'wat' })));
    expect(d.posture).toBe('ask-first');
    expect(d.confidence).toBe('unknown');
  });
});

describe('estimateSeconds', () => {
  it('returns null rather than inventing a number when downlink is unknown', () => {
    expect(estimateSeconds(readNetwork({}), 4_000_000)).toBeNull();
    expect(estimateSeconds(readNetwork(nav({ effectiveType: '4g' })), 4_000_000)).toBeNull();
    expect(estimateSeconds(readNetwork(nav({ downlink: 0 })), 4_000_000)).toBeNull();
  });

  it('divides bits by bits per second', () => {
    const r = readNetwork(nav({ effectiveType: '4g', downlink: 8 }));
    expect(estimateSeconds(r, 1_000_000)).toBeCloseTo(1, 5);
  });
});
