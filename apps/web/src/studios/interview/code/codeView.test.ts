import { shownText, structurePictures } from '@odyssey/engine-dsa/algo';
import { describe, expect, it } from 'vitest';
import type { StructStep } from '../../../sim/structure.js';
import { viewOf } from '../../../sim/view.js';
import { traceSdJs } from '../../sysdesign/bank/sdJs.js';
import { answerText, codeView, plain } from './codeView.js';
import { solutionIn, solveOf, TASKS, type CodeInput, type CodeTask } from './index.js';

/** A run of JavaScript as the simulation workspace turns it into a picture. */
function watch(t: CodeTask, source: string, input: CodeInput) {
  const run = traceSdJs(source, input);
  if (run.kind === 'compile-error') throw new Error(run.message);
  const pictures = structurePictures(source, run.steps, {}, { together: true });
  const steps = run.steps.map((s, i): StructStep => ({ line: s.line, vars: s.vars.map(([k, v]) => [k, shownText(v)] as const), viz: pictures[i] ?? null }));
  const view = codeView({ task: t, partName: 'The part', prop: 'server', input, expected: solveOf(t.id)(structuredClone(input)) }, run.steps, viewOf(source, steps), { stopped: run.kind === 'error', ...(run.kind === 'ok' ? { answer: run.value } : {}) });
  return { run, view };
}

describe('the learner’s own code, drawn as the part it is', () => {
  it.each(TASKS.map((t) => [t.id, t] as const))('%s: every request arrives once, in order, and every answer is right', async (id, t) => {
    const source = await solutionIn(id, 'javascript');
    for (const c of t.cases) {
      const { run, view } = watch(t, source, c.input);
      expect(run.kind, c.name).toBe('ok');
      expect(view, c.name).not.toBeNull();
      const frames = view!.frames;
      expect(frames.length).toBe(run.steps.length);
      const arrived = frames.flatMap((f) => /^Request (\d+) arrives\. (.*)\.$/.exec(f.caption.what)?.slice(1, 3) ?? []);
      expect(arrived, c.name).toEqual(c.input.requests.flatMap((r, i) => [String(i + 1), t.say(r)]));
      expect(frames.some((f) => f.word === 'Wrong answer')).toBe(false);
      expect(frames.at(-1)!.caption.what).toBe(`Finished. All ${String(c.input.requests.length)} answers are right.`);
      for (const a of c.expected) expect(frames.at(-1)!.summary).toContain(answerText(a));
    }
  });

  it('does not call a shortened run finished', async () => {
    const t = TASKS[0]!;
    const source = await solutionIn(t.id, 'javascript');
    const input = t.cases[0]!.input;
    const steps = traceSdJs(source, input);
    if (steps.kind === 'compile-error') throw new Error(steps.message);
    const some = steps.steps.slice(0, Math.floor(steps.steps.length / 2));
    const view = codeView({ task: t, partName: 'The part', prop: 'server', input, expected: solveOf(t.id)(structuredClone(input)) }, some, viewOf(source, some.map((s) => ({ line: s.line, vars: s.vars.map(([k, v]) => [k, shownText(v)] as const), viz: null }))), { stopped: false, cut: true });
    expect(view!.frames.at(-1)!.word).toBe('Not the end');
    expect(view!.frames.at(-1)!.caption.what).not.toContain('Finished');
  });

  it('says what a record holds, and reads a key that is not text', () => {
    const p = (text: string) => ({ kind: 'primitive', text }) as const;
    expect(plain(p('Road[to=Main Street, minutes=5]'))).toBe('to Main Street, minutes 5');
    expect(plain(p('{Ana, 10}'))).toBe('Ana, 10');
    expect(plain(p('"{Ana, 10}"'))).toBe('{Ana, 10}');
    expect(plain({ kind: 'object', className: null, more: 0, entries: [[JSON.stringify(p('9')), p('"Milan"')]] })).toBe('9 Milan');
  });

  it('shows a wrong answer the moment it comes out, and what it should be', async () => {
    const t = TASKS[0]!;
    const source = (await solutionIn('sdi-01', 'javascript')).replace('letters[left % 62] + code', 'code + letters[left % 62]');
    const { view } = watch(t, source, t.cases[0]!.input);
    const wrong = view!.frames.filter((f) => f.word === 'Wrong answer').map((f) => f.caption.what);
    expect(wrong[0]).toBe('Request 1 is answered: bc. It should be: cb.');
    expect(view!.frames.at(-1)!.caption.what).toMatch(/^Finished\. \d of 5 answers are right\.$/);
  });

  it('follows code that keeps nothing of the starter', () => {
    const t = TASKS[3]!;
    const source = `function solve({ top, requests }) {
  const n = {};
  const out = [];
  for (let i = 0; i < requests.length; i++) {
    const song = requests[i].song;
    n[song] = (n[song] || 0) + 1;
    out.push(Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)).slice(0, top));
  }
  return out;
}`;
    const { view } = watch(t, source, t.cases[0]!.input);
    expect(view!.frames.filter((f) => f.word === 'Answered' || f.word === 'Finished').length).toBeGreaterThanOrEqual(6);
    expect(view!.frames.some((f) => f.word === 'Wrong answer')).toBe(false);
  });

  it('says where a run stopped', () => {
    const t = TASKS[0]!;
    const { view } = watch(t, 'function solve(input) {\n  const answers = [];\n  for (const request of input.requests) {\n    const { action } = request;\n    answers.push(action.missing.name);\n  }\n  return answers;\n}', t.cases[0]!.input);
    expect(view!.frames.at(-1)!.caption.what).toBe('The code stopped while it worked on request 1.');
  });
});
