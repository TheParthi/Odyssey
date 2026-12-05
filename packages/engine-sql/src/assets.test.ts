import { describe, expect, it } from 'vitest';
import { ENGINE_ASSETS, ENGINE_SIZE, formatMiB } from './assets.js';

describe('the disclosed engine size', () => {
  it('is the sum of the assets, not a separately maintained number', () => {
    const raw = ENGINE_ASSETS.reduce((t, a) => t + a.rawBytes, 0);
    expect(ENGINE_SIZE.rawBytes).toBe(raw);
  });

  it('includes the engine JavaScript, not only the WASM', () => {
    expect(ENGINE_ASSETS.some((a) => a.name.includes('JavaScript'))).toBe(true);
  });

  it('is ordered raw > gzip > brotli, which any real measurement must be', () => {
    expect(ENGINE_SIZE.rawBytes).toBeGreaterThan(ENGINE_SIZE.gzipBytes);
    expect(ENGINE_SIZE.gzipBytes).toBeGreaterThan(ENGINE_SIZE.brotliBytes);
  });

  it('says when it was measured, so a stale figure can be spotted', () => {
    expect(ENGINE_SIZE.measuredOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(ENGINE_SIZE.packageVersion).toBe('0.6.1');
  });

  it('formats to one decimal place of MB', () => {
    expect(formatMiB(3_932_160)).toBe('3.8 MB');
  });
});
