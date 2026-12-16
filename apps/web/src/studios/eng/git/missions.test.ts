import { describe, expect, it } from 'vitest';
import { MISSIONS, play } from './missions.js';

describe('the Git exercises', () => {
  it.each(MISSIONS.filter((m) => m.steps.length > 0).map((m) => [m.title, m] as const))('%s: each suggested command works and finishes its own step, and nothing else does', (_, m) => {
    expect(play(m, []).step).toBe(0);
    const typed: string[] = [];
    m.steps.forEach((s, i) => {
      // A harmless command must not count as doing the step.
      expect(play(m, [...typed, 'git branch']).step, s.type).toBe(i);
      typed.push(s.type);
      const now = play(m, typed);
      expect(now.said.at(-1)!.ok, s.type).toBe(true);
      expect(now.step, s.type).toBe(i + 1);
    });
  });

  it('ends each exercise in the state its text says', () => {
    const end = (id: string) => {
      const m = MISSIONS.find((x) => x.id === id)!;
      return play(m, m.steps.map((s) => s.type)).repo;
    };
    const choose = end('choose');
    expect(choose.committedFiles).toEqual({ 'menu.txt': 'Soup 6', 'hours.txt': '9 to 5' });
    expect(choose.work['hours.txt']).toBe('9 to ?');
    const branch = end('branch');
    expect([branch.head, branch.work['menu.txt']]).toEqual(['main', 'Soup 5']);
    expect(end('merge').headCommit!.parents).toHaveLength(1);
    expect(end('both').committedFiles).toEqual({ 'menu.txt': 'Soup 6', 'hours.txt': '8 to 6' });
    expect(end('conflict').committedFiles['menu.txt']).toBe('Soup 5');
    expect(end('conflict').conflicts).toEqual([]);
    // The answer joins both lines, as in Git.
    expect(end('conflict').headCommit!.parents).toHaveLength(2);
  });

  it('keeps a wrong command from moving the exercise on, and says what to do', () => {
    const now = play(MISSIONS[0]!, ['git commit -m "too early"']);
    expect(now.step).toBe(0);
    expect(now.said[0]!.ok).toBe(false);
    expect(now.said[0]!.remedy).not.toBeNull();
  });
});
