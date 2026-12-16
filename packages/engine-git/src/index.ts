// @odyssey/engine-git — a real Git object model for the Engineering Practice studio.
//
// M09 tranche 1 is "Git, including real conflicts", and the value is entirely in the conflicts
// being real. This implements Git's MODEL — content-addressed objects, commits with parents,
// branches as pointers, a three-way merge with a genuine merge base — so a conflict is produced
// by the merge algorithm rather than scripted by a lesson.
//
// It is not Git, and the studio says so: no remotes, no packfiles, no rename detection, and a
// short content digest rather than SHA-1.

export {
  GitError,
  Repo,
  conflictMarkers,
  hasMarkers,
  type Commit,
  type Conflict,
  type FileMap,
  type MergeResult,
} from './repo.js';
export { runGit, type GitOutcome, type GitSession } from './session.js';
