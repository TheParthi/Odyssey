import { describe, expect, it } from 'vitest';
import { Repo, hasMarkers } from './repo.js';
import { runGit, tokenizeCommand } from './session.js';

/**
 * The Git model's own tests, in Node with no browser.
 *
 * The one that matters most is the conflict suite: `M09` tranche 1's value is that the
 * conflicts are produced by a three-way merge rather than scripted, and that is only
 * believable if a test shows the merge base deciding the outcome.
 */

const script = (...lines: ReadonlyArray<string>) => runGit(lines.join('\n'));
const last = (s: ReturnType<typeof runGit>) => s.outcomes[s.outcomes.length - 1];
const out = (s: ReturnType<typeof runGit>) => s.outcomes.flatMap((o) => o.lines);

describe('the index is a real step, not a formality', () => {
  it('refuses to commit when nothing is staged, and says why', () => {
    const s = script('write a.txt hello', 'commit "first"');
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('Nothing is staged');
    expect(last(s)?.remedy).toContain('commits the index, not the working tree');
  });

  it('reports staged and unstaged changes separately', () => {
    const s = script('write a.txt one', 'write b.txt two', 'add a.txt', 'status');
    const lines = last(s)?.lines ?? [];
    expect(lines).toContain('Changes to be committed:');
    expect(lines).toContain('  a.txt');
    expect(lines).toContain('Changes not staged for commit:');
    expect(lines).toContain('  b.txt');
  });

  it('commits only what was staged', () => {
    const s = script('write a.txt one', 'write b.txt two', 'add a.txt', 'commit "only a"');
    const committed = s.repo.committedFiles;
    expect(committed['a.txt']).toBe('one');
    expect(committed['b.txt']).toBeUndefined();
  });

  it('stages a snapshot: editing after `add` does not change what is committed', () => {
    const s = script('write a.txt one', 'add a.txt', 'write a.txt two', 'commit "first"');
    expect(s.repo.committedFiles['a.txt']).toBe('one');
  });

  /** The clearest proof the index is a place and not a flag. `eng-01` makes this claim. */
  it('shows a file in BOTH lists when it was staged and then edited again', () => {
    const s = script('write a.txt one', 'add a.txt', 'write a.txt two', 'status');
    const lines = last(s)?.lines ?? [];
    const stagedAt = lines.indexOf('Changes to be committed:');
    const unstagedAt = lines.indexOf('Changes not staged for commit:');
    expect(stagedAt).toBeGreaterThan(-1);
    expect(unstagedAt).toBeGreaterThan(-1);
    expect(lines.filter((l) => l === '  a.txt')).toHaveLength(2);
  });

  it('reports a clean tree after everything is committed', () => {
    const s = script('write a.txt one', 'add .', 'commit "all"', 'status');
    expect(last(s)?.lines).toContain('nothing to commit, working tree clean');
  });
});

describe('branches are pointers, and the graph is real', () => {
  it('creates a branch at the current commit and marks the checked-out one', () => {
    const s = script('write a.txt one', 'add .', 'commit "first"', 'branch feature', 'branch');
    expect(last(s)?.lines).toEqual(['  feature', '* main']);
    expect(s.repo.branches.get('feature')).toBe(s.repo.branches.get('main'));
  });

  it('refuses to switch branches with uncommitted changes', () => {
    const s = script(
      'write a.txt one',
      'add .',
      'commit "first"',
      'branch feature',
      'write a.txt changed',
      'checkout feature',
    );
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('uncommitted changes');
  });

  it('restores the working tree when switching branches', () => {
    const s = script(
      'write a.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write a.txt from-feature',
      'add .',
      'commit "feature work"',
      'checkout main',
    );
    expect(s.repo.work['a.txt']).toBe('base');
  });

  it('records two parents on a merge commit', () => {
    const s = script(
      'write a.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write b.txt theirs',
      'add .',
      'commit "theirs"',
      'checkout main',
      'write c.txt ours',
      'add .',
      'commit "ours"',
      'merge feature',
    );
    const head = s.repo.headCommit;
    expect(head?.parents).toHaveLength(2);
    expect(head?.message).toBe("Merge branch 'feature'");
  });
});

describe('the merge base is what makes a three-way merge work', () => {
  const diverge = (ours: string, theirs: string, base = 'base') => [
    `write shared.txt ${base}`,
    'add .',
    'commit "base"',
    'branch feature',
    'checkout feature',
    `write shared.txt ${theirs}`,
    'add .',
    'commit "theirs"',
    'checkout main',
    `write shared.txt ${ours}`,
    'add .',
    'commit "ours"',
    'merge feature',
  ];

  it('fast-forwards when this branch has not moved since the split', () => {
    const s = script(
      'write a.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write a.txt ahead',
      'add .',
      'commit "ahead"',
      'checkout main',
      'merge feature',
    );
    expect(last(s)?.lines[0]).toContain('Fast-forward');
    expect(last(s)?.lines[1]).toContain('No merge commit was needed');
    // A fast-forward adds no commit: the pointer moved.
    expect(s.repo.headCommit?.parents).toHaveLength(1);
  });

  it('says already up to date when there is nothing to bring in', () => {
    const s = script('write a.txt one', 'add .', 'commit "one"', 'branch feature', 'merge feature');
    expect(last(s)?.lines).toEqual(['Already up to date.']);
  });

  it('merges cleanly when the two branches touched different files', () => {
    const s = script(
      'write shared.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write theirs.txt t',
      'add .',
      'commit "theirs"',
      'checkout main',
      'write ours.txt o',
      'add .',
      'commit "ours"',
      'merge feature',
    );
    expect(last(s)?.lines[0]).toContain('Merge made by the three-way strategy');
    expect(s.repo.committedFiles['ours.txt']).toBe('o');
    expect(s.repo.committedFiles['theirs.txt']).toBe('t');
  });

  /** The point of the base: one side changed, so there is nothing to argue about. */
  it('takes the changed side without conflict when only one side moved a file', () => {
    const s = script(
      'write shared.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write shared.txt changed-by-them',
      'add .',
      'commit "theirs"',
      'checkout main',
      'write other.txt x',
      'add .',
      'commit "ours"',
      'merge feature',
    );
    expect(last(s)?.ok).toBe(true);
    expect(last(s)?.lines[0]).toContain('Merge made');
    expect(s.repo.committedFiles['shared.txt']).toBe('changed-by-them');
  });

  it('CONFLICTS when both sides changed the same file since the split', () => {
    const s = script(...diverge('ours-version', 'theirs-version'));
    expect(last(s)?.lines[0]).toContain('CONFLICT: 1 file(s)');
    expect(s.conflicts).toHaveLength(1);
    expect(s.conflicts[0]?.base).toBe('base');
    expect(s.conflicts[0]?.ours).toBe('ours-version');
    expect(s.conflicts[0]?.theirs).toBe('theirs-version');
  });

  it('writes real conflict markers into the file', () => {
    const s = script(...diverge('ours-version', 'theirs-version'));
    const content = s.repo.work['shared.txt'] ?? '';
    expect(hasMarkers(content)).toBe(true);
    expect(content).toContain('<<<<<<< main');
    expect(content).toContain('ours-version');
    expect(content).toContain('=======');
    expect(content).toContain('theirs-version');
    expect(content).toContain('>>>>>>> feature');
  });

  it('refuses to commit while a conflict is unresolved', () => {
    const s = runGit(
      [...diverge('ours-version', 'theirs-version'), 'add .', 'commit "merge"'].join('\n'),
    );
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('unresolved conflicts');
  });

  it('refuses a resolution that still contains markers', () => {
    const s = runGit(
      [
        ...diverge('ours-version', 'theirs-version'),
        'resolve shared.txt <<<<<<< main ours ======= theirs >>>>>>> feature',
      ].join('\n'),
    );
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('still contains conflict markers');
  });

  it('completes the merge once the conflict is resolved and committed', () => {
    const s = runGit(
      [
        ...diverge('ours-version', 'theirs-version'),
        'resolve shared.txt both-versions-combined',
        'commit "resolve the conflict"',
      ].join('\n'),
    );
    expect(last(s)?.ok).toBe(true);
    expect(s.conflicts).toHaveLength(0);
    expect(s.repo.committedFiles['shared.txt']).toBe('both-versions-combined');
  });

  it('finds the most recent common ancestor, not just any ancestor', () => {
    const repo = new Repo();
    runGit(
      [
        'write a.txt 1',
        'add .',
        'commit "one"',
        'write a.txt 2',
        'add .',
        'commit "two"',
        'branch feature',
      ].join('\n'),
      repo,
    );
    const second = repo.branches.get('main');
    expect(repo.mergeBase(second ?? '', repo.branches.get('feature') ?? '')).toBe(second);
  });
});

describe('the session refuses what it does not implement', () => {
  it('names an unknown command rather than ignoring it', () => {
    const s = script('rebase main');
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('no command called rebase');
    expect(last(s)?.remedy).toContain('status');
  });

  it('accepts commands with or without the git prefix', () => {
    expect(last(script('git status'))?.ok).toBe(true);
    expect(last(script('status'))?.ok).toBe(true);
  });

  it('stops at the first failure rather than running on bad state', () => {
    const s = script('commit "nothing staged"', 'write a.txt x', 'status');
    expect(s.outcomes).toHaveLength(1);
    expect(s.outcomes[0]?.ok).toBe(false);
  });

  it('gives every failure a remedy', () => {
    for (const bad of ['add missing.txt', 'checkout nope', 'merge nope', 'commit ""', 'cat x']) {
      const o = last(script(bad));
      expect(o?.ok, bad).toBe(false);
      expect((o?.remedy ?? '').length, bad).toBeGreaterThan(5);
    }
  });

  it('keeps a quoted commit message in one piece', () => {
    expect(tokenizeCommand('commit "add the login page"')).toEqual([
      'commit',
      'add the login page',
    ]);
  });

  it('ignores comments and blank lines', () => {
    const s = script('# set up', '', 'write a.txt x', 'add .', 'commit "x"');
    expect(s.outcomes).toHaveLength(3);
  });
});

describe('the log reflects the graph that exists', () => {
  it('lists commits newest first and marks a merge', () => {
    const s = script(
      'write a.txt base',
      'add .',
      'commit "base"',
      'branch feature',
      'checkout feature',
      'write b.txt t',
      'add .',
      'commit "theirs"',
      'checkout main',
      'write c.txt o',
      'add .',
      'commit "ours"',
      'merge feature',
      'log',
    );
    const lines = last(s)?.lines ?? [];
    expect(lines[0]).toContain('Merge branch');
    expect(lines[0]).toContain('merge of 2 parents');
    expect(lines).toHaveLength(4);
  });

  it('says so plainly when there are no commits', () => {
    expect(out(script('log'))).toEqual(['no commits yet']);
  });
});

describe('commit -m', () => {
  it('takes -m as the flag it is in real Git, not as part of the message', () => {
    const s = script('write a.txt one', 'add a.txt', 'commit -m "base work"', 'log');
    expect(out(s).join('\n')).toContain('base work');
    expect(out(s).join('\n')).not.toContain('-m base');
  });

  it('still needs a message after -m', () => {
    const s = script('write a.txt one', 'add a.txt', 'commit -m');
    expect(last(s)?.ok).toBe(false);
    expect(last(s)?.lines[0]).toContain('needs a message');
  });
});
