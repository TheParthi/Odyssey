import { sdBank } from '@odyssey/engine-sysdesign';
import { describe, expect, it } from 'vitest';
import { runSdJs } from '../../sysdesign/bank/sdJs.js';
import { SOLUTIONS } from '../solution/SolutionTab.js';
import { problemOf, solutionIn, TASKS, type CodeTask, type Field } from './index.js';

/** Runs JavaScript the way the page's worker does, and judges it on the task's cases. */
async function judge(t: CodeTask, source: string) {
  const { problem } = problemOf(t);
  const batch = runSdJs(source, t.cases.map((c) => c.input));
  if (batch.kind !== 'ran') throw new Error(JSON.stringify(batch));
  let i = 0;
  return sdBank.judgeSolve(problem, () => batch.runs[i++]!);
}

/** One likely mistake for each task: the cases must catch it. */
const MISTAKES: Readonly<Record<string, readonly [string, string]>> = {
  'sdi-01': ['letters[left % 62] + code', 'code + letters[left % 62]'],
  'sdi-02': ['Math.min(wait * 2, longestWait)', 'wait * 2'],
  'sdi-03': ['change.spot <= spot', 'change.spot < spot'],
  'sdi-04': [' || (a < b ? -1 : 1)', ''],
  'sdi-05': ['c <= column + 1', 'c <= column'],
  'sdi-06': ['Math.min(most, tokens.get(who) + given)', 'tokens.get(who) + given'],
  'sdi-07': ['minute < end', 'minute <= end'],
  'sdi-08': ['told.delete(computer);', ''],
  'sdi-09': ['b.times - a.times || ', ''],
  'sdi-10': ['level + 1', 'level'],
  'sdi-11': ['page.slice(0, show)', 'page'],
  'sdi-12': ['waiting.delete(who);', ''],
  'sdi-13': ['sent.add(block);', ''],
  'sdi-14': ['at += 1', 'at = fits'],
  'sdi-15': [' || (way === shortest && driver < best)', ''],
  'sdi-16': [' || arrive < time.get(road.to)', ''],
  'sdi-17': ['minute < hold.until', 'minute <= hold.until'],
  'sdi-18': ['if (from !== \'main store\') free.set(from, free.get(from) + 1);', ''],
};

describe('Code it', () => {
  it('has one task for each of the 18 interviews, about a part its solution really has', () => {
    expect(TASKS.map((t) => t.id)).toEqual(Object.keys(SOLUTIONS).sort());
    for (const t of TASKS) expect(SOLUTIONS[t.id]!.parts[t.part], `${t.id} ${t.part}`).toBeDefined();
  });

  describe.each(TASKS.map((t) => [t.id, t] as const))('%s', (id, t) => {
    it('the solution passes every case', async () => {
      const r = await judge(t, await solutionIn(id, 'javascript'));
      expect(r.results.filter((x) => x.status !== 'pass').map((x) => `${x.name} ${JSON.stringify(x.firstDiff ?? x.error)}`)).toEqual([]);
    });

    it('a likely mistake and the untouched starter are caught', async () => {
      const [from, to] = MISTAKES[id]!;
      const source = await solutionIn(id, 'javascript');
      expect(source).toContain(from);
      const wrong = await judge(t, source.replace(from, to));
      expect(wrong.passed).toBeLessThan(wrong.total);
      expect((await judge(t, problemOf(t).starters.javascript)).passed).toBe(0);
    });

    it('every input has exactly the fields the page names, and one answer for each request', () => {
      const kindOf = (f: Field, v: unknown, at: string): void => {
        if (f.kind === 'number') expect(Number.isInteger(v), at).toBe(true);
        else if (f.kind === 'text') expect(typeof v, at).toBe('string');
        else expect(Array.isArray(v), at).toBe(true);
        if (f.kind === 'records') for (const one of v as ReadonlyArray<Record<string, unknown>>) same(f.fields, one, at);
      };
      const same = (fields: ReadonlyArray<Field>, v: Readonly<Record<string, unknown>>, at: string): void => {
        expect(Object.keys(v).sort(), at).toEqual(fields.map((f) => f.name).sort());
        for (const f of fields) kindOf(f, v[f.name], `${at}.${f.name}`);
      };
      for (const c of t.cases) {
        const { requests, ...settings } = c.input;
        same(t.settings, settings, c.name);
        for (const r of requests) {
          same(t.request, r, c.name);
          expect(t.say(r)).not.toMatch(/undefined/);
        }
        expect(c.expected.length, c.name).toBe(requests.length);
      }
      expect(t.cases.filter((c) => c.kind === 'example').length).toBeGreaterThanOrEqual(2);
      expect(t.cases.length).toBeGreaterThanOrEqual(4);
      expect(t.hints.length).toBeGreaterThanOrEqual(3);
    });
  });
});
