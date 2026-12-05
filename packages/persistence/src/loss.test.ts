import { describe, expect, it } from 'vitest';
import { MemoryStore } from './store.js';
import { load, outcomeMessage, type Breadcrumb } from './loss.js';

const none = async () => null;
const crumb = (lastSeenAt: string) => async (lessonId: string): Promise<Breadcrumb> => ({
  lessonId,
  lastSeenAt,
});

describe('three load states (ADR-0009 §4)', () => {
  it('no snapshot and no breadcrumb is a first visit', async () => {
    expect((await load(new MemoryStore(), 'l1', none)).kind).toBe('first-visit');
  });

  it('a snapshot is a restore', async () => {
    const s = new MemoryStore();
    await s.write({ lessonId: 'l1', sql: 'select 1', savedAt: '2026-12-05T00:00:00Z' });
    const out = await load(s, 'l1', none);
    expect(out.kind).toBe('restored');
    if (out.kind !== 'restored') throw new Error('unreachable');
    expect(out.snapshot.sql).toBe('select 1');
  });

  it('a breadcrumb with no snapshot is LOSS, not a first visit', async () => {
    const out = await load(new MemoryStore(), 'l1', crumb('2026-12-01T09:00:00Z'));
    expect(out.kind).toBe('lost');
    if (out.kind !== 'lost') throw new Error('unreachable');
    expect(out.lastSeenAt).toBe('2026-12-01T09:00:00Z');
  });

  it('the three states produce three different messages', async () => {
    const msgs = new Set([
      outcomeMessage({ kind: 'first-visit' }),
      outcomeMessage({ kind: 'lost', lastSeenAt: 'x' }),
      outcomeMessage({
        kind: 'restored',
        snapshot: { lessonId: 'l', sql: '', savedAt: 'x' },
      }),
    ]);
    expect(msgs.size).toBe(3);
  });

  it('never says "saved" unqualified on first visit (ADR-0009 §3)', () => {
    const m = outcomeMessage({ kind: 'first-visit' });
    expect(m).toMatch(/this browser on this device/);
    expect(m).not.toMatch(/\bsaved\b/);
  });
});
