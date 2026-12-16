import { describe, expect, it } from 'vitest';
import { sdInterview } from '@odyssey/engine-sysdesign';
import checklistRaw from './source/system-design-checklist.transcribed.txt?raw';
import interviewRaw from './source-dataset/interview-rows.json?raw';
import { parseSysChecklist } from './catalogue.js';

interface Resource { readonly url: string; readonly match: string; readonly free: boolean }
interface Row { readonly id: string; readonly title: string; readonly resources: ReadonlyArray<Resource> }

const cat = parseSysChecklist(checklistRaw);
const parsed = JSON.parse(interviewRaw) as { rows: ReadonlyArray<Row> };

describe('interview prompts against the checklist and the source dataset', () => {
  it('match the catalogue’s ids, labels and titles', () => {
    for (const p of sdInterview.INTERVIEW) {
      const row = cat.interview.find((r) => r.id === p.id);
      expect(row?.label).toBe(p.source.label);
      expect(row?.title).toBe(p.source.title);
    }
  });

  it('link only exact, free resources that the source collection recorded for that prompt', () => {
    for (const p of sdInterview.INTERVIEW) {
      const row = parsed.rows.find((r) => r.id === p.id);
      const allowed = new Set((row?.resources ?? []).filter((r) => r.match === 'exact' && r.free).map((r) => r.url));
      for (const link of p.credit.links) expect(allowed.has(link.url), `${p.id}: ${link.url}`).toBe(true);
    }
  });
});
