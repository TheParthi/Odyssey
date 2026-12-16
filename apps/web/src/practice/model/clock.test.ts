import { describe, expect, it } from 'vitest';
import { clockReducer, elapsed, formatClock, idleClock, remaining, scalePhases, spokenDuration } from './clock.js';

describe('clock reducer', () => {
  it('banks running time across a pause and ignores paused time', () => {
    let c = clockReducer(idleClock(60_000), { type: 'start', now: 1000 });
    c = clockReducer(c, { type: 'pause', now: 11_000 });
    expect(elapsed(c, 50_000)).toBe(10_000);
    c = clockReducer(c, { type: 'resume', now: 50_000 });
    expect(elapsed(c, 55_000)).toBe(15_000);
    expect(remaining(c, 55_000)).toBe(45_000);
    expect(c.pauses).toBe(1);
  });

  it('ends with time-up at the limit, and never reports more than the limit', () => {
    let c = clockReducer(idleClock(10_000), { type: 'start', now: 0 });
    c = clockReducer(c, { type: 'tick', now: 9_999 });
    expect(c.status).toBe('running');
    c = clockReducer(c, { type: 'tick', now: 12_000 });
    expect(c.status).toBe('ended');
    expect(c.endReason).toBe('time-up');
    expect(c.bankedMs).toBe(10_000);
  });

  it('start takes the picked limit; ending only applies to a live clock', () => {
    const idle = idleClock(1);
    expect(clockReducer(idle, { type: 'end', now: 5, reason: 'finished' })).toBe(idle);
    const c = clockReducer(idle, { type: 'start', now: 0, limitMs: 45 * 60_000 });
    expect(c.limitMs).toBe(2_700_000);
    const e = clockReducer(c, { type: 'end', now: 61_000, reason: 'finished' });
    expect(e).toMatchObject({ status: 'ended', endReason: 'finished', bankedMs: 61_000 });
  });
});

describe('formatting', () => {
  it('formats the display and the spoken form', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(59_001)).toBe('1:00');
    expect(formatClock(45 * 60_000)).toBe('45:00');
    expect(formatClock(3_600_000 + 65_000)).toBe('1:01:05');
    expect(spokenDuration(725_000)).toBe('12 min 5 s');
    expect(spokenDuration(0)).toBe('0 s');
  });
});

describe('phase scaling', () => {
  const sd = [
    { id: 'req', label: 'Requirements', minutes: 5 },
    { id: 'cap', label: 'Capacity', minutes: 5 },
    { id: 'design', label: 'Design', minutes: 15 },
    { id: 'deep', label: 'Deep dive', minutes: 20 },
  ];
  it('keeps the plan when it already matches', () => {
    expect(scalePhases(sd, 45)).toEqual(sd);
  });
  it.each([30, 60, 90])('scales to %i minutes with an exact total', (t) => {
    const s = scalePhases(sd, t);
    expect(s.reduce((n, p) => n + p.minutes, 0)).toBe(t);
    expect(s.every((p) => p.minutes >= 1)).toBe(true);
  });
});
