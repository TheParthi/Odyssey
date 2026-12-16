// @vitest-environment jsdom
// These tests are about localStorage, which only the jsdom environment has.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accept, readLocal, reject, removeLocal, stringRecord, writeLocal } from './local.js';

const always = accept('anything');

describe('reading a key that may be anything', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reports absent for a key that was never written', () => {
    expect(readLocal('missing', () => always).kind).toBe('absent');
  });

  it('reports malformed for text that is not JSON, and hands back the raw text', () => {
    localStorage.setItem('k', '{oops');
    const r = readLocal('k', () => always);
    expect(r.kind).toBe('malformed');
    if (r.kind === 'malformed') expect(r.raw).toBe('{oops');
  });

  it('leaves a malformed value exactly where it was', () => {
    localStorage.setItem('k', '{oops');
    readLocal('k', () => always);
    expect(localStorage.getItem('k')).toBe('{oops');
  });

  it("carries the decoder's own reason, not a generic one", () => {
    localStorage.setItem('k', '{}');
    const r = readLocal('k', () => reject('the shelf is the wrong shape'));
    expect(r.kind).toBe('malformed');
    if (r.kind === 'malformed') expect(r.detail).toBe('the shelf is the wrong shape');
  });

  it('reports unavailable when storage itself throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied in this mode');
    });
    const r = readLocal('k', () => always);
    expect(r.kind).toBe('unavailable');
    spy.mockRestore();
  });
});

describe('writing, and saying whether it happened', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns written on success and refused when the quota is full', () => {
    expect(writeLocal('k', { a: 1 })).toBe('written');
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(writeLocal('k', { a: 1 })).toBe('refused');
    spy.mockRestore();
  });

  it('removes a key and reports that it did', () => {
    writeLocal('k', 1);
    expect(removeLocal('k')).toBe('written');
    expect(localStorage.getItem('k')).toBeNull();
  });
});

describe('the string-record decoder', () => {
  it('accepts a record of short strings', () => {
    const r = stringRecord(10)({ a: 'short' });
    expect(r.ok).toBe(true);
  });

  it('refuses a value that is not text, by key', () => {
    const r = stringRecord(10)({ a: 7 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.why).toMatch(/"a" is not text/);
  });

  it('refuses an entry longer than the cap, and says both numbers', () => {
    const r = stringRecord(4)({ a: 'far too long' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.why).toMatch(/12 characters, over the 4/);
  });
});
