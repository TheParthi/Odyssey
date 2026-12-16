import { GitError, Repo, hasMarkers, type Commit, type Conflict } from './repo.js';

/**
 * A command session over the repository model.
 *
 * The learner types commands, one per line, exactly as they would in a terminal. Each one is
 * executed against the model and produces real output — `status` reports what is genuinely
 * staged, `log` lists commits that genuinely exist, and `merge` conflicts because the merge
 * algorithm found a conflict.
 *
 * Only a handful of commands exist, and anything else is refused by name rather than ignored:
 * a learner who types `git rebase` and sees nothing happen would reasonably conclude it worked.
 */

export interface GitOutcome {
  readonly command: string;
  readonly ok: boolean;
  readonly lines: ReadonlyArray<string>;
  /** Present when the command failed. `Q-G2`: every failure names a next action. */
  readonly remedy: string | null;
}

export interface GitSession {
  readonly outcomes: ReadonlyArray<GitOutcome>;
  readonly repo: Repo;
  readonly conflicts: ReadonlyArray<Conflict>;
  /** The commit graph, for the visualisation. Newest first. */
  readonly log: ReadonlyArray<Commit>;
  readonly branches: ReadonlyArray<readonly [string, string]>;
  readonly head: string;
  readonly files: ReadonlyArray<readonly [string, string]>;
}

const USAGE: Readonly<Record<string, string>> = {
  status: 'status',
  add: 'add <file> | add .',
  commit: 'commit "<message>"',
  log: 'log',
  branch: 'branch [<name>]',
  checkout: 'checkout [-b] <branch>',
  switch: 'switch [-c] <branch>',
  merge: 'merge <branch>',
  write: 'write <file> <text…>',
  cat: 'cat <file>',
  resolve: 'resolve <file> <text…>',
};

/**
 * Split a command line, honouring double quotes so a commit message can contain spaces.
 *
 * Written out rather than done with a regex because a learner whose message loses half its
 * words gets no error, only a surprise in the log later.
 */
export function tokenizeCommand(line: string): ReadonlyArray<string> {
  const out: string[] = [];
  let current = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') {
      quoted = !quoted;
      continue;
    }
    if (ch === ' ' && !quoted) {
      if (current.length > 0) out.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.length > 0) out.push(current);
  return out;
}

export function runGit(script: string, start?: Repo): GitSession {
  const repo = start ?? new Repo();
  const outcomes: GitOutcome[] = [];

  for (const raw of script.split('\n')) {
    const line = (raw.split('#')[0] ?? '').trim();
    if (line.length === 0) continue;

    const parts = tokenizeCommand(line);
    // `git status` and `status` both work: a learner should not be caught out by the prefix.
    const words = parts[0] === 'git' ? parts.slice(1) : parts;
    const verb = words[0] ?? '';
    const args = words.slice(1);

    try {
      outcomes.push({ command: line, ok: true, remedy: null, lines: execute(repo, verb, args) });
    } catch (err) {
      if (err instanceof GitError) {
        outcomes.push({ command: line, ok: false, lines: [err.message], remedy: err.remedy });
        // Stop at the first failure, as a shell script with `set -e` would. Continuing would
        // report later commands as though the earlier state were what the learner intended.
        break;
      }
      throw err;
    }
  }

  return {
    outcomes,
    repo,
    conflicts: repo.conflicts,
    log: repo.log(),
    branches: [...repo.branches.entries()].sort(([a], [b]) => a.localeCompare(b)),
    head: repo.head,
    files: Object.entries(repo.work).sort(([a], [b]) => a.localeCompare(b)),
  };
}

function execute(repo: Repo, verb: string, args: ReadonlyArray<string>): ReadonlyArray<string> {
  switch (verb) {
    case 'status': {
      const s = repo.status();
      const out = [`On branch ${repo.head}`];
      if (repo.conflicts.length > 0) {
        out.push('You have unmerged paths:');
        for (const c of repo.conflicts) out.push(`  both modified:   ${c.path}`);
        out.push('Fix them, add them, then commit.');
        return out;
      }
      if (s.clean) {
        out.push('nothing to commit, working tree clean');
        return out;
      }
      if (s.staged.length > 0) {
        out.push('Changes to be committed:');
        for (const p of s.staged) out.push(`  ${p}`);
      }
      if (s.unstaged.length > 0) {
        out.push('Changes not staged for commit:');
        for (const p of s.unstaged) out.push(`  ${p}`);
      }
      return out;
    }

    case 'write': {
      const path = args[0];
      if (path === undefined || args.length < 2) {
        throw new GitError('write needs a file and some text.', `Use: ${USAGE['write'] ?? ''}`);
      }
      repo.write(path, args.slice(1).join(' '));
      return [`wrote ${path}`];
    }

    case 'cat': {
      const path = args[0];
      if (path === undefined) throw new GitError('cat needs a file.', `Use: ${USAGE['cat'] ?? ''}`);
      const content = repo.work[path];
      if (content === undefined) {
        throw new GitError(`There is no file called ${path}.`, 'Check the name with `status`.');
      }
      return content.split('\n');
    }

    case 'add': {
      const path = args[0];
      if (path === undefined) throw new GitError('add needs a file.', `Use: ${USAGE['add'] ?? ''}`);
      if (path === '.') {
        repo.addAll();
        return ['staged every changed file'];
      }
      repo.add(path);
      return [`staged ${path}`];
    }

    case 'resolve': {
      const path = args[0];
      if (path === undefined || args.length < 2) {
        throw new GitError(
          'resolve needs a file and the content you want.',
          `Use: ${USAGE['resolve'] ?? ''}`,
        );
      }
      if (!repo.conflicts.some((c) => c.path === path)) {
        throw new GitError(
          `${path} is not conflicted.`,
          'resolve only applies to a file a merge left with markers in it.',
        );
      }
      const content = args.slice(1).join(' ');
      if (hasMarkers(content)) {
        throw new GitError(
          'That content still contains conflict markers.',
          'Choose what the file should actually say, and remove the <<<<<<<, ======= and >>>>>>> lines.',
        );
      }
      repo.write(path, content);
      repo.add(path);
      repo.conflicts = repo.conflicts.filter((c) => c.path !== path);
      return [
        `resolved ${path}`,
        ...(repo.conflicts.length === 0
          ? ['all conflicts resolved; commit to finish the merge']
          : [`${String(repo.conflicts.length)} conflict(s) left`]),
      ];
    }

    case 'commit': {
      // Real Git's `-m` marks the message; it is not part of it.
      const message = (args[0] === '-m' ? args.slice(1) : args).join(' ').trim();
      if (message.length === 0) {
        throw new GitError('A commit needs a message.', `Use: ${USAGE['commit'] ?? ''}`);
      }
      const c = repo.commit(message);
      return [`[${repo.head} ${c.id}] ${c.message}`];
    }

    case 'log': {
      const entries = repo.log();
      if (entries.length === 0) return ['no commits yet'];
      return entries.map(
        (c) =>
          `${c.id} ${c.message}${c.parents.length > 1 ? ` (merge of ${c.parents.length} parents)` : ''}`,
      );
    }

    case 'branch': {
      const name = args[0];
      if (name === undefined) {
        return [...repo.branches.keys()]
          .sort((a, b) => a.localeCompare(b))
          .map((b) => `${b === repo.head ? '* ' : '  '}${b}`);
      }
      repo.branch(name);
      return [`created branch ${name}`];
    }

    // `switch` is the newer name for what `checkout <branch>` does. With -c (or -b) it makes the branch first.
    case 'switch':
    case 'checkout': {
      const make = args[0] === (verb === 'switch' ? '-c' : '-b');
      const name = make ? args[1] : args[0];
      if (name === undefined || name.startsWith('-')) {
        throw new GitError(`${verb} needs a branch.`, `Use: ${USAGE[verb] ?? ''}`);
      }
      if (make) {
        repo.branch(name);
        // A new branch starts exactly here, so unsaved work comes along, as it does in Git.
        repo.head = name;
        return [`switched to a new branch ${name}`];
      }
      repo.checkout(name);
      return [`switched to branch ${name}`];
    }

    case 'merge': {
      const name = args[0];
      if (name === undefined) {
        throw new GitError('merge needs a branch.', `Use: ${USAGE['merge'] ?? ''}`);
      }
      const result = repo.merge(name);
      switch (result.kind) {
        case 'up-to-date':
          return ['Already up to date.'];
        case 'fast-forward':
          return [`Fast-forward to ${result.to}`, 'No merge commit was needed.'];
        case 'merged':
          return [`Merge made by the three-way strategy: ${result.commit}`];
        case 'conflict':
          return [
            `CONFLICT: ${String(result.conflicts.length)} file(s) could not be merged automatically:`,
            ...result.conflicts.map((c) => `  both modified: ${c.path}`),
            'Both branches changed the same file since they split, so Git will not choose for you.',
            'Use `cat <file>` to see both versions. Write the file the way it should be, add it, and commit.',
          ];
      }
    }

    default:
      throw new GitError(
        verb.length === 0 ? 'No command given.' : `This studio has no command called ${verb}.`,
        `Available: ${Object.values(USAGE).join(' · ')}`,
      );
  }
}
