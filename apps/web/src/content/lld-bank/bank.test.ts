import { describe, expect, it } from 'vitest';
import { lldBank } from '@odyssey/engine-lld';
import rowsRaw from './source-dataset/lld-rows.json?raw';

interface Resource { readonly url: string; readonly match: string; readonly free: boolean }
interface Row { readonly id: string; readonly title: string; readonly level: string; readonly origin: string; readonly resources: ReadonlyArray<Resource> }

const rows = (JSON.parse(rowsRaw) as { rows: ReadonlyArray<Row> }).rows;

describe('LLD bank against the source dataset', () => {
  it('matches each row’s id, title, level and origin', () => {
    for (const p of lldBank.LLD_BANK) {
      const row = rows.find((r) => r.id === p.id);
      expect(row, p.id).toBeDefined();
      expect(p.source.title).toBe(row?.title);
      expect(p.source.origin).toBe(row?.origin);
      expect(p.source.level).toBe(row?.level);
    }
  });

  it('links only exact, free resources recorded for that row', () => {
    for (const p of lldBank.LLD_BANK) {
      const row = rows.find((r) => r.id === p.id);
      const allowed = new Set((row?.resources ?? []).filter((r) => r.match === 'exact' && r.free).map((r) => r.url));
      for (const link of p.credit.links) expect(allowed.has(link.url), `${p.id}: ${link.url}`).toBe(true);
    }
  });
});
