/**
 * A real Git object model, in memory.
 *
 * `M09` tranche 1 is **Git, including real conflicts**, and
 * `phase0.5/05-engineering-practice.md` is explicit that the value is in the conflicts being
 * real. So this is not a simulation of Git's *interface* — it is an implementation of Git's
 * *model*: a content-addressed object graph, commits with parents, branches as movable
 * pointers, a three-way merge with a genuine merge base, and conflicts produced by the merge
 * algorithm rather than scripted by a lesson.
 *
 * What it is **not** is Git. It has no index staging subtleties, no remotes, no packfiles, no
 * rename detection, and its hashes are a short digest of content rather than SHA-1. The studio
 * says so; a learner who believes they have used Git when they have used this would have been
 * misled, which is the failure mode this product exists to avoid.
 */

export type FileMap = Readonly<Record<string, string>>;

export interface Commit {
  readonly id: string;
  readonly message: string;
  /** Empty for the root commit; two entries for a merge. */
  readonly parents: ReadonlyArray<string>;
  readonly files: FileMap;
  /** Monotonic, so a log can be ordered without wall-clock time. */
  readonly seq: number;
}

export interface Conflict {
  readonly path: string;
  readonly base: string | null;
  readonly ours: string;
  readonly theirs: string;
}

export type MergeResult =
  | { readonly kind: 'up-to-date' }
  | { readonly kind: 'fast-forward'; readonly to: string }
  | { readonly kind: 'merged'; readonly commit: string }
  | { readonly kind: 'conflict'; readonly conflicts: ReadonlyArray<Conflict> };

export class GitError extends Error {
  constructor(
    message: string,
    readonly remedy: string,
  ) {
    super(message);
    this.name = 'GitError';
  }
}

/** A short, stable digest. Not SHA-1, and the studio never calls it one. */
function digest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c + i, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 7);
}

export class Repo {
  readonly commits = new Map<string, Commit>();
  readonly branches = new Map<string, string>();
  /** The branch currently checked out. Detached HEAD is out of scope and is refused. */
  head = 'main';
  /** The working tree: what `commit` will record. */
  work: Record<string, string> = {};
  /**
   * The index: the content staged for the next commit, **as it was when `add` ran**.
   *
   * A set of paths was the first attempt and it was wrong in a way that mattered: it made
   * `add` a label rather than a snapshot, so editing a file after staging it silently changed
   * what would be committed. Real Git copies the content, and lesson `eng-01`'s whole point is
   * that it does. Caught by the answer-key test, not by reading the code.
   */
  index = new Map<string, string>();
  private seq = 0;
  /** Conflicts from the last merge, which must be resolved before the next commit. */
  conflicts: ReadonlyArray<Conflict> = [];
  /** The branch tip a stopped merge was bringing in: the next commit joins it, as in Git. */
  private merging: string | null = null;

  get headCommit(): Commit | null {
    const id = this.branches.get(this.head);
    return id === undefined ? null : (this.commits.get(id) ?? null);
  }

  /** The files as the last commit on this branch recorded them. */
  get committedFiles(): FileMap {
    return this.headCommit?.files ?? {};
  }

  write(path: string, content: string): void {
    this.work[path] = content;
  }

  add(path: string): void {
    const content = this.work[path];
    if (content === undefined) {
      throw new GitError(
        `There is no file called ${path} in the working tree.`,
        'Write the file first, then add it.',
      );
    }
    this.stage(path, content);
  }

  /** Adding a conflicted file whose markers are gone is how Git is told that it is settled. */
  private stage(path: string, content: string): void {
    this.index.set(path, content);
    if (!hasMarkers(content)) this.conflicts = this.conflicts.filter((c) => c.path !== path);
  }

  addAll(): void {
    for (const [path, content] of Object.entries(this.work)) this.stage(path, content);
  }

  /**
   * What has changed, in Git's own two senses.
   *
   * **Staged** compares the index with the last commit. **Unstaged** compares the working tree
   * with the index. A file can legitimately appear in both — staged one way and since edited
   * another — and showing that is the clearest demonstration there is that the index is a real
   * place and not a flag.
   */
  status(): {
    staged: ReadonlyArray<string>;
    unstaged: ReadonlyArray<string>;
    clean: boolean;
  } {
    const committed = this.committedFiles;
    const paths = new Set([
      ...Object.keys(this.work),
      ...this.index.keys(),
      ...Object.keys(committed),
    ]);
    const staged: string[] = [];
    const unstaged: string[] = [];
    for (const p of [...paths].sort((a, b) => a.localeCompare(b))) {
      const inIndex = this.index.get(p);
      const inWork = this.work[p];
      const inCommit = committed[p];
      if (inIndex !== undefined && inIndex !== inCommit) staged.push(p);
      const base = inIndex ?? inCommit;
      if (inWork !== base) unstaged.push(p);
    }
    return { staged, unstaged, clean: staged.length === 0 && unstaged.length === 0 };
  }

  commit(message: string): Commit {
    if (this.conflicts.length > 0) {
      throw new GitError(
        'There are unresolved conflicts.',
        'Edit each conflicted file to the content you want, add it, then commit.',
      );
    }
    const { staged } = this.status();
    if (staged.length === 0 && this.merging === null) {
      throw new GitError(
        'Nothing is staged, so there is nothing to commit.',
        'Use `add <file>` to stage a change first. Git commits the index, not the working tree.',
      );
    }
    const files: Record<string, string> = { ...this.committedFiles };
    for (const [path, content] of this.index) files[path] = content;
    const parent = this.branches.get(this.head);
    return this.record(message, parent === undefined ? [] : this.merging === null ? [parent] : [parent, this.merging], files);
  }

  private record(
    message: string,
    parents: ReadonlyArray<string>,
    files: FileMap,
  ): Commit {
    this.seq += 1;
    const id = digest(`${message}|${parents.join(',')}|${JSON.stringify(files)}|${String(this.seq)}`);
    const commit: Commit = { id, message, parents, files, seq: this.seq };
    this.commits.set(id, commit);
    this.branches.set(this.head, id);
    this.index.clear();
    this.conflicts = [];
    this.merging = null;
    return commit;
  }

  branch(name: string): void {
    if (this.branches.has(name)) {
      throw new GitError(`A branch called ${name} already exists.`, 'Pick another name.');
    }
    const at = this.branches.get(this.head);
    if (at === undefined) {
      throw new GitError(
        'There are no commits yet, so there is nothing to branch from.',
        'Make a commit first.',
      );
    }
    this.branches.set(name, at);
  }

  checkout(name: string): void {
    const at = this.branches.get(name);
    if (at === undefined) {
      throw new GitError(
        `There is no branch called ${name}.`,
        'Create it with `branch <name>`, or check the spelling.',
      );
    }
    const { staged, unstaged } = this.status();
    if (staged.length + unstaged.length > 0) {
      throw new GitError(
        'You have uncommitted changes that switching branches would overwrite.',
        'Commit them, or undo them, before switching.',
      );
    }
    this.head = name;
    this.work = { ...(this.commits.get(at)?.files ?? {}) };
    this.index.clear();
  }

  /** Every ancestor of a commit, including itself. */
  ancestors(id: string): Set<string> {
    const seen = new Set<string>();
    const stack = [id];
    while (stack.length > 0) {
      const next = stack.pop();
      if (next === undefined || seen.has(next)) continue;
      seen.add(next);
      for (const p of this.commits.get(next)?.parents ?? []) stack.push(p);
    }
    return seen;
  }

  /**
   * The merge base: the most recent commit both branches share.
   *
   * This is what makes the merge a *three-way* merge, and it is the thing most explanations of
   * Git skip. Without it you cannot tell "they changed this line" from "we deleted their
   * change", and every merge would conflict.
   */
  mergeBase(a: string, b: string): string | null {
    const fromA = this.ancestors(a);
    let best: Commit | null = null;
    for (const id of this.ancestors(b)) {
      if (!fromA.has(id)) continue;
      const c = this.commits.get(id);
      if (c === undefined) continue;
      if (best === null || c.seq > best.seq) best = c;
    }
    return best?.id ?? null;
  }

  merge(name: string): MergeResult {
    const theirsId = this.branches.get(name);
    const oursId = this.branches.get(this.head);
    if (theirsId === undefined) {
      throw new GitError(`There is no branch called ${name}.`, 'Check the branch list.');
    }
    if (oursId === undefined) {
      throw new GitError('This branch has no commits to merge into.', 'Commit something first.');
    }
    if (oursId === theirsId) return { kind: 'up-to-date' };

    const base = this.mergeBase(oursId, theirsId);

    if (base === theirsId) return { kind: 'up-to-date' };

    // Nothing happened here since the split, so the branch pointer just moves forward.
    if (base === oursId) {
      this.branches.set(this.head, theirsId);
      this.work = { ...(this.commits.get(theirsId)?.files ?? {}) };
      return { kind: 'fast-forward', to: theirsId };
    }

    const baseFiles: FileMap = base === null ? {} : (this.commits.get(base)?.files ?? {});
    const ours = this.commits.get(oursId)?.files ?? {};
    const theirs = this.commits.get(theirsId)?.files ?? {};
    const paths = new Set([...Object.keys(ours), ...Object.keys(theirs), ...Object.keys(baseFiles)]);

    const merged: Record<string, string> = {};
    const conflicts: Conflict[] = [];

    for (const path of paths) {
      const b = baseFiles[path] ?? null;
      const o = ours[path];
      const t = theirs[path];

      if (o === t) {
        if (o !== undefined) merged[path] = o;
        continue;
      }
      // Only one side moved: take that side. This is what the base buys.
      if (o === b || o === undefined) {
        if (t !== undefined) merged[path] = t;
        continue;
      }
      if (t === b || t === undefined) {
        merged[path] = o;
        continue;
      }
      conflicts.push({ path, base: b, ours: o, theirs: t });
      merged[path] = conflictMarkers(o, t, this.head, name);
    }

    if (conflicts.length > 0) {
      this.work = { ...this.work, ...merged };
      this.conflicts = conflicts;
      this.merging = theirsId;
      this.index.clear();
      return { kind: 'conflict', conflicts };
    }

    this.work = { ...merged };
    this.index = new Map(Object.entries(merged));
    const commit = this.record(`Merge branch '${name}'`, [oursId, theirsId], merged);
    return { kind: 'merged', commit: commit.id };
  }

  /** The commits on this branch, newest first. */
  log(): ReadonlyArray<Commit> {
    const at = this.branches.get(this.head);
    if (at === undefined) return [];
    return [...this.ancestors(at)]
      .map((id) => this.commits.get(id))
      .filter((c): c is Commit => c !== undefined)
      .sort((a, b) => b.seq - a.seq);
  }
}

export function conflictMarkers(ours: string, theirs: string, head: string, other: string): string {
  return [`<<<<<<< ${head}`, ours, '=======', theirs, `>>>>>>> ${other}`].join('\n');
}

/** True when a file still carries the markers a merge wrote into it. */
export function hasMarkers(content: string): boolean {
  return content.includes('<<<<<<<') || content.includes('=======') || content.includes('>>>>>>>');
}
