import { lessonOrder } from '@odyssey/contracts';
import { runGit } from '@odyssey/engine-git';
import { describe, expect, it } from 'vitest';
import {
  ENG_CURRICULUM,
  LESSON_SCRIPT,
  NOT_IMPLEMENTED,
  type EngExercise,
} from './eng-curriculum.js';

/**
 * Every claim the Git and Tools curriculum makes about a command, re-run.
 *
 * The Git lessons describe specific output — a fast-forward, a conflict, the exact marker
 * lines. Each of those is executed here against the real model, so a lesson cannot drift from
 * what the console would actually print.
 */

const ALL = lessonOrder(ENG_CURRICULUM);
const LESSON = new Map(ALL.map(({ lesson }) => [lesson.id, lesson]));

function lesson(id: string) {
  const l = LESSON.get(id);
  if (l === undefined) throw new Error(`no lesson ${id}`);
  return l;
}

const prose = (id: string) =>
  lesson(id)
    .blocks.map((b) => b.body)
    .join('\n');

function exercise(lessonId: string, exerciseId: string): EngExercise {
  const e = lesson(lessonId).exercises.find((x) => x.id === exerciseId);
  if (e === undefined) throw new Error(`no exercise ${exerciseId}`);
  return e;
}

const predicted = (lessonId: string, exerciseId: string): number => {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'predict') throw new Error(`${exerciseId} is not a predict exercise`);
  return e.expected.value;
};

const script = (id: string) => runGit(LESSON_SCRIPT[id] ?? '');
const allLines = (id: string) => script(id).outcomes.flatMap((o) => o.lines);

describe('the curriculum is well formed', () => {
  it('has seven lessons in three units, in order', () => {
    expect(ALL.map(({ lesson: l }) => l.id)).toEqual([
      'eng-01-commits',
      'eng-02-branches',
      'eng-03-conflicts',
      'eng-04-debugging',
      'eng-05-testing',
      'eng-06-http',
      'eng-07-secure',
    ]);
    expect(ENG_CURRICULUM.units).toHaveLength(3);
  });

  it('declares every lesson unreviewed', () => {
    for (const { lesson: l } of ALL) {
      expect(l.provenance.reviewedBy, l.id).toBeNull();
    }
  });

  it('runs every lesson script without a failing command', () => {
    for (const [id, text] of Object.entries(LESSON_SCRIPT)) {
      const s = runGit(text);
      const failed = s.outcomes.find((o) => !o.ok);
      expect(failed, `${id}: ${failed?.command ?? ''} — ${failed?.lines.join(' ') ?? ''}`).toBeUndefined();
    }
  });

  it('keeps tranche 3 out of scope, and names what is missing', () => {
    expect(NOT_IMPLEMENTED.length).toBeGreaterThan(3);
    for (const [, why] of NOT_IMPLEMENTED) expect(why).toContain('research-required');
    // And no lesson claims to teach any of it.
    const everything = ALL.map(({ lesson: l }) => `${l.title} ${prose(l.id)}`.toLowerCase()).join(
      '\n',
    );
    for (const word of ['docker', 'kubernetes', 'pipeline', 'deploy to production']) {
      expect(everything.includes(word), word).toBe(false);
    }
  });
});

describe('eng-01: the index is a real step', () => {
  it('moves the file from unstaged to staged, exactly as the example says', () => {
    const s = script('eng-01-commits');
    const first = s.outcomes[1]?.lines ?? [];
    const second = s.outcomes[3]?.lines ?? [];
    expect(first).toContain('Changes not staged for commit:');
    expect(second).toContain('Changes to be committed:');
    expect(prose('eng-01-commits')).toContain('Changes not staged for commit');
    expect(prose('eng-01-commits')).toContain('Changes to be committed');
  });

  it('really does refuse a commit with nothing staged', () => {
    const s = runGit('write a.txt x\ncommit "nope"');
    const last = s.outcomes[s.outcomes.length - 1];
    expect(last?.ok).toBe(false);
    expect(last?.remedy).toContain('commits the index, not the working tree');
  });

  it('stages a snapshot, so a later edit is not included — the claim in x1', () => {
    const s = runGit('write a.txt one\nadd a.txt\nwrite a.txt two\ncommit "first"');
    expect(s.repo.committedFiles['a.txt']).toBe('one');
  });
});

describe('eng-02: branches and fast-forward', () => {
  it('fast-forwards and says no merge commit was needed', () => {
    const lines = allLines('eng-02-branches');
    expect(lines.some((l) => l.includes('Fast-forward'))).toBe(true);
    expect(lines).toContain('No merge commit was needed.');
    expect(prose('eng-02-branches')).toContain('**Fast-forward**');
  });

  it('leaves exactly two commits on main, as the exercise predicts', () => {
    expect(script('eng-02-branches').log).toHaveLength(2);
    expect(predicted('eng-02-branches', 'eng-02-x1')).toBe(2);
  });

  it('adds no commit for the fast-forward itself', () => {
    const s = script('eng-02-branches');
    expect(s.repo.headCommit?.parents).toHaveLength(1);
    expect(s.repo.headCommit?.message).toBe('add the feature');
  });
});

describe('eng-03: a conflict produced by the merge, not by the lesson', () => {
  it('conflicts on exactly one file, as the exercise predicts', () => {
    const s = script('eng-03-conflicts');
    expect(s.conflicts).toHaveLength(1);
    expect(s.conflicts[0]?.path).toBe('config.txt');
    expect(predicted('eng-03-conflicts', 'eng-03-x1')).toBe(1);
  });

  it('records the merge base, which is the third version the lesson talks about', () => {
    expect(script('eng-03-conflicts').conflicts[0]?.base).toBe('timeout = 30');
    expect(prose('eng-03-conflicts')).toContain('`timeout = 30`');
  });

  it('writes the exact marker lines the example quotes', () => {
    const catLines = script('eng-03-conflicts').outcomes.at(-1)?.lines ?? [];
    expect(catLines).toEqual([
      '<<<<<<< main',
      'timeout = 10',
      '=======',
      'timeout = 60',
      '>>>>>>> tuning',
    ]);
    const text = prose('eng-03-conflicts');
    for (const fragment of ['<<<<<<< main', 'timeout = 10', '=======', 'timeout = 60', '>>>>>>> tuning']) {
      expect(text, fragment).toContain(fragment);
    }
  });

  it('refuses a resolution that still has markers, as the caution promises', () => {
    const s = runGit(
      [
        LESSON_SCRIPT['eng-03-conflicts'] ?? '',
        'resolve config.txt <<<<<<< main timeout = 10 ======= timeout = 60 >>>>>>> tuning',
      ].join('\n'),
    );
    const last = s.outcomes[s.outcomes.length - 1];
    expect(last?.ok).toBe(false);
    expect(last?.lines[0]).toContain('still contains conflict markers');
  });

  it('refuses a commit while the conflict is unresolved', () => {
    const s = runGit([LESSON_SCRIPT['eng-03-conflicts'] ?? '', 'add .', 'commit "merge"'].join('\n'));
    const last = s.outcomes[s.outcomes.length - 1];
    expect(last?.ok).toBe(false);
    expect(last?.lines[0]).toContain('unresolved conflicts');
  });

  it('finishes the merge once resolved, which is what the lesson tells them to do', () => {
    const s = runGit(
      [
        LESSON_SCRIPT['eng-03-conflicts'] ?? '',
        'resolve config.txt timeout = 45',
        'commit "settle on 45"',
      ].join('\n'),
    );
    expect(s.outcomes.every((o) => o.ok)).toBe(true);
    expect(s.conflicts).toHaveLength(0);
    expect(s.repo.committedFiles['config.txt']).toBe('timeout = 45');
  });

  it('does not conflict when only one branch changed the file', () => {
    const s = runGit(
      [
        'write shared.txt base',
        'add .',
        'commit "base"',
        'branch other',
        'checkout other',
        'write shared.txt theirs',
        'add .',
        'commit "theirs"',
        'checkout main',
        'write unrelated.txt x',
        'add .',
        'commit "ours"',
        'merge other',
      ].join('\n'),
    );
    expect(s.conflicts).toHaveLength(0);
    expect(s.repo.committedFiles['shared.txt']).toBe('theirs');
  });
});

describe('the lessons without a console still hold together', () => {
  it('gives every exercise in every lesson hints and an explanation', () => {
    for (const { lesson: l } of ALL) {
      expect(l.exercises.length, l.id).toBeGreaterThan(0);
      for (const e of l.exercises) {
        expect(e.hints.length, e.id).toBeGreaterThan(0);
        expect(e.explanation.length, e.id).toBeGreaterThan(30);
      }
    }
  });

  it('states Odyssey’s own data position in the security lesson, rather than only abstractly', () => {
    expect(prose('eng-07-secure')).toContain('runs entirely in your browser');
    expect(prose('eng-07-secure')).toContain('export');
  });
});
