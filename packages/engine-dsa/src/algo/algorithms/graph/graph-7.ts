import { err, intValue } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { ADJ_LINES, adjNotes, cellViz, credit, edgeText, graphInput, graphViz, gridOf, N, randInt, randomGraph, randomGrid, traceAdj, type Cell, type Edge, type GraphIn } from './kit.js';

/**
 * The Odyssey Sheet's last graph problems (positions 417–423): accounts merge, number of islands
 * II, making a large island, most stones removed, Kosaraju's algorithm, bridges and articulation
 * points.
 *
 * **Fixed output orders.** Where the original accepts several orders, Odyssey fixes one so every
 * approach can be compared exactly: merged accounts list their emails sorted and the accounts
 * sorted by name, then by first email; bridges are written smaller node first and sorted; the
 * articulation points are sorted (and `[-1]` when there are none, as in the original).
 *
 * Every union–find here is written in its own listing (no shared DSU module), with path
 * compression in the `find` helper, so each listing runs on its own.
 */

const S = String;
const arr = (xs: ReadonlyArray<number | string>) => `[${xs.join(',')}]`;

/** Sorts merged accounts: by name, then by first email (emails are unique, so this is a total order). */
const byNameThenEmail = (a: ReadonlyArray<string>, b: ReadonlyArray<string>): number =>
  a[0] === b[0] ? ((a[1] ?? '') < (b[1] ?? '') ? -1 : 1) : (a[0] ?? '') < (b[0] ?? '') ? -1 : 1;

/** The `hash` picture: a number row plus a key → value table. */
function hashViz(
  values: ReadonlyArray<number>,
  table: ReadonlyArray<readonly [string, string]>,
  more: { marks?: Record<string, number> | undefined; highlight?: ReadonlyArray<number> | undefined; hot?: string | null | undefined; found?: boolean | null | undefined } = {},
): Viz {
  return {
    kind: 'hash',
    values: [...values],
    marks: { ...(more.marks ?? {}) },
    highlight: [...(more.highlight ?? [])],
    table: table.map(([key, value]) => ({ key, value })),
    hot: more.hot ?? null,
    found: more.found ?? null,
  };
}

// ───────────────────────────── 417 Accounts merge ─────────────────────────────

interface AccIn {
  readonly accounts: string[][];
}

const ACC_MAX = 5;
const ACC_EMAILS = 3;
const NAME_RE = /^[A-Za-z]{1,12}$/;
const EMAIL_RE = /^[a-z0-9._]{1,12}@[a-z0-9.]{1,12}$/;

function parseAccounts(raw: string | undefined): Parsed<AccIn> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('accounts', 'Enter at least one account: a name followed by its emails.');
  if (lines.length > ACC_MAX) return err('accounts', `${S(lines.length)} accounts is over the limit of ${S(ACC_MAX)}.`);
  const accounts: string[][] = [];
  const nameOf = new Map<string, string>();
  for (const [k, line] of lines.entries()) {
    const [name, ...emails] = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (name === undefined || !NAME_RE.test(name)) return err('accounts', `Line ${S(k + 1)} must start with a name made of 1 to 12 letters.`);
    if (emails.length < 1 || emails.length > ACC_EMAILS) return err('accounts', `Line ${S(k + 1)} has ${S(emails.length)} email(s); each account needs 1 to ${S(ACC_EMAILS)}.`);
    for (const e of emails) {
      if (!EMAIL_RE.test(e)) return err('accounts', `Line ${S(k + 1)}: "${e}" is not an email here. Use lower-case letters, digits, dots or _ on both sides of one @, like ann@home.`);
    }
    if (new Set(emails).size !== emails.length) return err('accounts', `Line ${S(k + 1)} lists the same email twice.`);
    for (const e of emails) {
      const other = nameOf.get(e);
      if (other !== undefined && other !== name) return err('accounts', `"${e}" belongs to both ${other} and ${name}; accounts that share an email always have the same name.`);
      nameOf.set(e, name);
    }
    accounts.push([name, ...emails]);
  }
  return { ok: true, input: { accounts } };
}

/** Independent check: link accounts that share an email, walk each linked group breadth first. */
function accountsOracle({ accounts }: AccIn): string[][] {
  const n = accounts.length;
  const linked = (a: number, b: number) => (accounts[a] ?? []).slice(1).some((e) => (accounts[b] ?? []).slice(1).includes(e));
  const done = new Array<boolean>(n).fill(false);
  const out: string[][] = [];
  for (let s = 0; s < n; s++) {
    if (done[s]) continue;
    done[s] = true;
    const queue = [s];
    const emails = new Set<string>();
    for (let q = 0; q < queue.length; q++) {
      const a = queue[q] ?? 0;
      for (const e of (accounts[a] ?? []).slice(1)) emails.add(e);
      for (let b = 0; b < n; b++) {
        if (!done[b] && linked(a, b)) {
          done[b] = true;
          queue.push(b);
        }
      }
    }
    out.push([accounts[s]?.[0] ?? '', ...[...emails].sort()]);
  }
  return out.sort(byNameThenEmail);
}

const accFn = N(1, 'Declares solve, which merges the accounts that belong to one person and returns them sorted.', 'The playground and the tests call solve with the list of accounts.', 'Destructuring names accounts: each entry is a name followed by that account\'s emails.', 'Returning arrays of strings keeps the original shape: name first, then emails.', 'De-duplicating customer records, contacts or user profiles that overlap.');
const accSortNote = (line: number) =>
  N(line, 'Sorts the merged accounts by name, then by their first email.', 'The original accepts any account order; Odyssey fixes one so every answer can be compared exactly.', 'The comparator checks names first; for equal names it compares the first (smallest) email, which is unique.', 'Sorting by name alone would leave two people with the same name in an unpredictable order.', 'Producing stable, comparable output from a grouping step.');
const accShow = (out: ReadonlyArray<ReadonlyArray<string>>) => out.map((a) => `${a[0] ?? ''}: ${a.slice(1).join(' ')}`).join(' | ');

const accBrute: Approach<AccIn, string[][]> = {
  key: 'brute',
  name: 'Merge any two groups that share an email, pass after pass',
  idea: 'Start with one group per account. Compare every pair of groups; when two share an email, pour one into the other and remove it. A merge can create new overlaps with groups already checked, so repeat whole passes until a pass merges nothing. Each pass compares O(A²) pairs, each comparison costs up to O(E), and there can be up to A passes.',
  listing: `function solve({ accounts }) {
  const groups = accounts.map((a) => ({ name: a[0], emails: new Set(a.slice(1)) }));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < groups.length; i++) {
      for (let j = groups.length - 1; j > i; j--) {
        const shares = [...groups[j].emails].some((e) => groups[i].emails.has(e));
        if (!shares) continue;
        for (const e of groups[j].emails) groups[i].emails.add(e);
        groups.splice(j, 1);
        changed = true;
      }
    }
  }
  const out = groups.map((g) => [g.name, ...[...g.emails].sort()]);
  out.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  return out;
}`,
  syntaxLines: [13, 14, 15, 19],
  notes: [
    accFn,
    N(2, 'Turns every account into a group: its name and a set of its emails.', 'Groups are what get merged; at the start each account is a group on its own.', 'map builds one object per account; slice(1) skips the name and new Set holds the emails.', 'A Set makes "does this group have that email" an O(1) question and drops repeats when groups merge.', 'Starting a clustering job with every item in its own cluster.'),
    N(3, 'Sets the "something merged" flag to true so the first pass runs.', 'Passes repeat until one finds nothing to merge; the flag carries that news between passes.', 'A let variable, set before the loop so the while body runs at least once.', 'A do...while loop would express the same "at least once" idea.', 'Repeating a clean-up until it stops changing anything (a fixed point).'),
    N(4, 'Runs another pass while the last pass merged something.', 'A merge can make a group overlap one that was already checked, so one pass may not be enough.', 'The while condition reads the flag before each pass.', 'Union–find (the optimal approach) needs only one pass because links are remembered, not re-found.', 'Iterating until convergence, as in relaxation or fixed-point algorithms.'),
    N(5, 'Clears the flag at the start of the pass.', 'If nothing merges during this pass, the flag stays false and the loop ends.', 'A plain assignment; line 12 sets it back to true on any merge.', 'Counting merges instead of a flag gives the same stopping rule.', 'Detecting that a repeated process has settled.'),
    N(6, 'Picks group i, the group that will absorb others.', 'Every pair of groups has to be compared, so i walks all groups.', 'groups.length is read each time, because merges shrink the list.', 'A fixed upper bound would run past the end after a removal.', 'Pairwise comparison over a list that shrinks as you go.'),
    N(7, 'Picks group j after i, walking from the end of the list backwards.', 'Going backwards means removing group j never shifts the groups still to be checked.', 'j starts at the last index and stops just after i.', 'Walking forwards would need j-- after every removal, an easy bug.', 'Deleting items from an array while looping over it.'),
    N(8, 'Checks whether groups i and j have an email in common.', 'One shared email means both groups belong to the same person.', 'some stops at the first email of group j that group i\'s set also has.', 'Comparing names instead would wrongly merge different people who share a name.', 'Testing two sets for overlap.'),
    N(9, 'Moves on to the next j when the groups share nothing.', 'Two groups with no common email stay apart, at least for this pass.', 'continue jumps to the next round of the inner loop.', 'A later merge may still join them, which is why passes repeat.', 'Skipping pairs that fail a test.'),
    N(10, 'Copies every email of group j into group i.', 'Group i now stands for both accounts\' person.', 'Set.add ignores emails group i already had.', 'Building a brand-new merged set would work too but costs an extra copy.', 'Merging two clusters\' members.'),
    N(11, 'Removes group j from the list.', 'Its emails now live in group i; keeping it would list the person twice.', 'splice(j, 1) deletes one element at index j.', 'Marking it dead and skipping it later avoids the shift but adds checks everywhere.', 'Removing an absorbed record.'),
    N(12, 'Notes that this pass merged something.', 'The merge may have created new overlaps, so another pass is needed.', 'Sets the flag that the while loop reads.', 'Restarting from scratch immediately would also work but rechecks more pairs.', 'Signalling that a fixed point has not been reached yet.'),
    N(16, 'Turns each group into an output row: the name, then its emails sorted.', 'The answer lists emails in sorted order, as the original asks.', 'Spreading the set into an array and calling sort() orders the emails by character codes.', 'Sorting at the end is simpler than keeping every set sorted during merging.', 'Formatting grouped records for display.'),
    accSortNote(17),
    N(18, 'Returns the merged accounts.', 'Every group is one person with all of their emails.', 'The sorted array of rows.', 'Same shape as the input: name first, then emails.', 'Handing back the de-duplicated records.'),
  ],
  complexity: { time: 'O(A³ × K)', space: 'O(A × K)', reason: 'A is the number of accounts and K the emails per account. Each pass compares up to A² pairs at O(A × K) each in the worst case, and there can be up to A passes; the sets hold every email once.' },
  run({ accounts }, t) {
    const groups = accounts.map((a) => ({ name: a[0] ?? '', emails: new Set(a.slice(1)) }));
    let marks: Record<string, number> = {};
    const pic = (): Viz =>
      hashViz(
        groups.map((g) => g.emails.size),
        groups.map((g, k) => [`group ${S(k)}: ${g.name}`, [...g.emails].join(' ')] as const),
        { marks, highlight: Object.values(marks) },
      );
    t.emit('init', 2, `Make ${S(groups.length)} group(s), one per account.`, pic(), [['groups', S(groups.length)]]);
    let changed = true;
    t.emit('init', 3, 'Set changed = true so the first pass runs.', pic(), [['changed', true]]);
    for (;;) {
      marks = {};
      t.emit('loop', 4, changed ? 'The last pass merged something (or none has run yet): run a pass.' : 'A whole pass merged nothing: every group is final.', pic(), [['changed', changed]]);
      if (!changed) break;
      changed = false;
      t.emit('reset', 5, 'Clear the flag for this pass.', pic(), [['changed', false]]);
      for (let i = 0; i < groups.length; i++) {
        marks = { i };
        t.emit('i', 6, `Group ${S(i)} (${groups[i]?.name ?? ''}) may absorb later groups.`, pic(), [['i', i]]);
        for (let j = groups.length - 1; j > i; j--) {
          marks = { i, j };
          t.emit('j', 7, `Compare group ${S(i)} with group ${S(j)}.`, pic(), [['j', j]]);
          const gi = groups[i]?.emails ?? new Set<string>();
          const gj = groups[j]?.emails ?? new Set<string>();
          const common = [...gj].find((e) => gi.has(e));
          t.emit('shares', 8, common !== undefined ? `Both groups contain ${common}: same person.` : `Groups ${S(i)} and ${S(j)} have no email in common.`, pic(), [['shares', common !== undefined]]);
          if (common === undefined) {
            t.emit('skip', 9, `Leave group ${S(j)} alone for now.`, pic(), [['shares', false]]);
            continue;
          }
          for (const e of gj) gi.add(e);
          t.emit('merge', 10, `Copy group ${S(j)}'s emails into group ${S(i)}.`, pic(), [['group i', [...gi].join(' ')]]);
          groups.splice(j, 1);
          marks = { i };
          t.emit('remove', 11, `Remove group ${S(j)}; ${S(groups.length)} group(s) remain.`, pic(), [['groups', S(groups.length)]]);
          changed = true;
          t.emit('flag', 12, 'Something merged, so another pass will follow.', pic(), [['changed', true]]);
        }
      }
    }
    const out = groups.map((g) => [g.name, ...[...g.emails].sort()]);
    t.emit('rows', 16, `Write ${S(out.length)} row(s) with sorted emails: ${accShow(out)}.`, pic(), [['out', accShow(out)]]);
    out.sort(byNameThenEmail);
    t.emit('sort', 17, `Sort the rows by name, then first email: ${accShow(out)}.`, pic(), [['out', accShow(out)]]);
    t.emit('return', 18, `Return ${S(out.length)} merged account(s).`, pic(), [['result', accShow(out)]]);
    return out;
  },
};

export const accountsMerge: AlgorithmDef<AccIn, string[][]> = {
  id: 'accounts-merge',
  title: 'Accounts merge',
  source: credit(82, 'Accounts merge', 417, 'accounts-merge'),
  family: 'graph',
  catalogueIds: ['t0082'],
  fields: [{ name: 'accounts', label: 'Accounts', hint: `One account per line: a name, then 1 to ${S(ACC_EMAILS)} emails, e.g. "Mia mia@home, mia@work". Up to ${S(ACC_MAX)} lines.`, multiline: true }],
  limits: `1–${S(ACC_MAX)} accounts with 1–${S(ACC_EMAILS)} emails each; names are letters, emails are short lower-case addresses. Accounts that share an email must have the same name, as the original promises. (The original allows 1000 accounts of up to 9 emails; this size keeps every step visible.)`,
  parse: (raw) => parseAccounts(raw['accounts']),
  optimalName: 'Union–find over accounts, with an email → first-owner map',
  approaches: [accBrute],
  listing: `function solve({ accounts }) {
  const parent = accounts.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const owner = new Map();
  for (let i = 0; i < accounts.length; i++) {
    for (const email of accounts[i].slice(1)) {
      if (!owner.has(email)) owner.set(email, i);
      else parent[find(i)] = find(owner.get(email));
    }
  }
  const groups = new Map();
  for (const [email, i] of owner) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(email);
  }
  const out = [];
  for (const [root, emails] of groups) out.push([accounts[root][0], ...emails.sort()]);
  out.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  return out;
}`,
  syntaxLines: [9, 10, 16, 21],
  notes: [
    accFn,
    N(2, 'Gives every account a parent pointer to itself.', 'In union–find each account starts as the root of its own one-account group.', 'map over the accounts returns its index i, so parent[i] = i.', 'Storing a group number per account and relabelling on merge costs O(A) per merge.', 'Setting up a disjoint-set structure.'),
    N(3, 'Defines find, which returns the root (the group leader) of account x.', 'Two accounts are in one group exactly when their roots are equal.', 'It climbs parent links recursively and, on the way back, points each visited account straight at the root (path compression).', 'Without path compression long chains can make every find slow; union by size would be the other half of the classic speed-up.', 'The core query of every union–find: which group is this in?'),
    N(4, 'Creates the owner map: email → the first account that listed it.', 'A second account listing the same email must be joined to that first owner.', 'A Map keyed by the email string.', 'Comparing every pair of accounts (the brute force) finds the same links far more slowly.', 'Indexing records by a shared key to find duplicates in one pass.'),
    N(5, 'Walks the accounts by index.', 'Every account\'s emails must be read once.', 'A counting loop, because the index i is what gets stored and joined.', 'for...of would need entries() to get the index.', 'Single pass over the input records.'),
    N(6, 'Walks the emails of account i, skipping the name.', 'Each email either claims ownership or reveals a link to an earlier account.', 'slice(1) drops element 0, the name.', 'Names are never used to link accounts: two people may share a name.', 'Reading the keys of a record.'),
    N(7, 'Records account i as the owner of an email seen for the first time.', 'Later accounts with this email will be joined to account i.', 'Map.has checks for the key and Map.set stores it.', 'Storing every owner in a list per email would also work but only the first is needed.', 'First-seen indexing.'),
    N(8, 'Otherwise joins account i\'s group to the group of the email\'s first owner.', 'A shared email proves both accounts belong to one person.', 'parent[root of i] = root of the owner: one root now hangs under the other. If both roots are the same, nothing changes.', 'Linking roots, never plain accounts, keeps every group a single tree.', 'The union step of union–find.'),
    N(11, 'Creates a map from group root to the list of that group\'s emails.', 'Emails must be gathered per person before they can be written out.', 'A Map keyed by the root account index.', 'An array of lists indexed by account would also work, with empty entries for non-roots.', 'Grouping items by a computed key.'),
    N(12, 'Walks every distinct email with the account that first owned it.', 'Every email appears once in owner, so it is placed in exactly one group.', 'for...of over a Map yields [key, value] pairs in insertion order.', 'Walking the accounts again would meet shared emails twice.', 'Iterating a dictionary\'s entries.'),
    N(13, 'Finds the root of the email\'s owner account.', 'The root names the person the email belongs to.', 'find also compresses the path, so later lookups are quicker.', 'Reading parent[i] directly would be wrong: i may not be a root.', 'Resolving an item to its group after all unions are done.'),
    N(14, 'Starts an empty email list the first time a root is seen.', 'Each person needs exactly one list.', 'Map.has then Map.set with a new empty array.', 'A default-dict style helper would hide this check.', 'Lazily creating buckets.'),
    N(15, 'Adds the email to its person\'s list.', 'All of a person\'s emails end up together.', 'Map.get returns the list and push appends to it.', 'A Set is not needed: every email reaches this line once.', 'Filling buckets during grouping.'),
    N(17, 'Starts the output list empty.', 'One row per group will be added next.', 'An array literal.', 'map over groups would need Array.from first; a loop reads more plainly here.', 'Collecting result rows.'),
    N(18, 'Adds one row per group: the root account\'s name, then the emails sorted.', 'All accounts in a group have the same name, so the root\'s name is the person\'s name.', 'emails.sort() orders the strings by character codes, then the spread places them after the name.', 'Sorting each list once at the end is cheaper than keeping lists sorted while filling them.', 'Formatting grouped records.'),
    accSortNote(19),
    N(20, 'Returns the merged accounts.', 'Each row is one person with every one of their emails.', 'The sorted array of rows.', 'Same shape as the input: name first, then emails.', 'Handing back de-duplicated records.'),
  ],
  complexity: { time: 'O(T log T)', space: 'O(T)', reason: 'T is the total number of emails. Each email costs one map lookup and at most two near-constant finds; sorting the emails dominates. The owner map, parent array and groups hold O(T) entries.' },
  run({ accounts }, t) {
    const parent = accounts.map((_, i) => i);
    const find = (x: number): number => {
      const p = parent[x] ?? x;
      if (p === x) return x;
      const r = find(p);
      parent[x] = r;
      return r;
    };
    const owner = new Map<string, number>();
    const groups = new Map<number, string[]>();
    let phase: 'owner' | 'groups' = 'owner';
    let marks: Record<string, number> = {};
    let hot: string | null = null;
    let found: boolean | null = null;
    const pic = (): Viz =>
      hashViz(
        parent,
        phase === 'owner' ? [...owner].map(([e, i]) => [e, `account ${S(i)}`] as const) : [...groups].map(([r, es]) => [`root ${S(r)}`, es.join(' ')] as const),
        { marks, highlight: Object.values(marks), hot, found },
      );
    t.emit('init', 2, `Every account is its own group: parent = ${arr(parent)}.`, pic(), [['parent', arr(parent)]]);
    t.emit('find', 3, 'find(x) climbs parent links to the root and points each visited account straight at it.', pic(), []);
    t.emit('init', 4, 'The owner map starts empty.', pic(), [['owner', '{}']]);
    for (let i = 0; i < accounts.length; i++) {
      marks = { i };
      hot = null;
      found = null;
      t.emit('account', 5, `Account ${S(i)} belongs to ${accounts[i]?.[0] ?? ''}.`, pic(), [['i', i]]);
      for (const email of (accounts[i] ?? []).slice(1)) {
        hot = email;
        found = owner.has(email);
        t.emit('email', 6, `Email ${email}.`, pic(), [['email', email]]);
        const first = owner.get(email);
        if (first === undefined) {
          owner.set(email, i);
          t.emit('own', 7, `${email} is new: account ${S(i)} owns it.`, pic(), [['owner', S(owner.size)]]);
        } else {
          const a = find(i);
          const b = find(first);
          parent[a] = b;
          marks = { i, owner: first };
          t.emit('union', 8, a === b ? `${email} was first listed by account ${S(first)}, already in the same group (root ${S(b)}).` : `${email} was first listed by account ${S(first)}: hang root ${S(a)} under root ${S(b)}.`, pic(), [['parent', arr(parent)]]);
          marks = { i };
        }
      }
    }
    phase = 'groups';
    marks = {};
    hot = null;
    found = null;
    t.emit('init', 11, 'Start an empty map from root to emails.', pic(), [['groups', '{}']]);
    for (const [email, i] of owner) {
      marks = { i };
      hot = email;
      t.emit('entry', 12, `${email} was first owned by account ${S(i)}.`, pic(), [['email', email], ['i', i]]);
      const root = find(i);
      marks = { i, root };
      t.emit('root', 13, `The root of account ${S(i)} is ${S(root)}.`, pic(), [['root', root], ['parent', arr(parent)]]);
      const had = groups.has(root);
      if (!had) groups.set(root, []);
      found = had;
      t.emit('bucket', 14, had ? `Root ${S(root)} already has a list.` : `First email for root ${S(root)}: start its list.`, pic(), [['groups', S(groups.size)]]);
      groups.get(root)?.push(email);
      t.emit('push', 15, `Add ${email} to root ${S(root)}'s list.`, pic(), [['list', (groups.get(root) ?? []).join(' ')]]);
    }
    marks = {};
    hot = null;
    found = null;
    const out: string[][] = [];
    t.emit('init', 17, 'Start the output rows.', pic(), [['out', '[]']]);
    for (const [root, emails] of groups) {
      out.push([accounts[root]?.[0] ?? '', ...emails.sort()]);
      marks = { root };
      t.emit('row', 18, `Root ${S(root)} becomes the row ${accShow([out[out.length - 1] ?? []])}.`, pic(), [['out', accShow(out)]]);
    }
    marks = {};
    out.sort(byNameThenEmail);
    t.emit('sort', 19, `Sort the rows by name, then first email: ${accShow(out)}.`, pic(), [['out', accShow(out)]]);
    t.emit('return', 20, `Return ${S(out.length)} merged account(s).`, pic(), [['result', accShow(out)]]);
    return out;
  },
  oracle: accountsOracle,
  format: (o) => accShow(o),
  teaching: {
    statement: 'You get a list of accounts. Each one is a person\'s name followed by some of their email addresses. Two accounts belong to the same person exactly when they share at least one email; sharing a name proves nothing, because different people can have the same name. Merge the accounts of each person and return, for every person, their name followed by all of their emails in sorted order.',
    inputFormat: `One account per line (1 to ${S(ACC_MAX)} lines): a name made of letters, then 1 to ${S(ACC_EMAILS)} emails, separated by spaces or commas. Accounts that share an email must carry the same name.`,
    outputFormat: 'Each merged account as "Name: email email …" with the emails sorted, accounts joined by " | ". The original accepts the accounts in any order; Odyssey sorts them by name and then by first email so every answer can be compared exactly.',
    intuition: 'Accounts are nodes and a shared email is an edge between them. Each person is one connected component. Union–find builds the components as the emails are read: the first account to list an email owns it, and any later account listing it is joined to that owner\'s group.',
    bruteForce: 'Keep a set of emails per group and repeatedly merge any two groups that overlap. One pass of pairwise comparisons is not enough, because a merge can create a new overlap with a group already checked, so passes repeat until nothing changes. Roughly O(A³ × K) for A accounts of K emails.',
    optimal: 'Union–find on account indices plus a map from each email to its first owner. Each email either claims ownership or triggers one union. Afterwards, group every email under the root of its owner, sort each group\'s emails and write the root account\'s name in front. O(T log T) for T emails, dominated by sorting.',
    edgeCases: ['A single account: it is returned as it is, with its emails sorted.', 'Two people with the same name and no shared email stay separate.', 'A chain A–B–C where A and C share nothing directly still merges into one person through B.', 'An account whose emails are all already owned by others simply joins their group.'],
    mistakes: ['Merging accounts because their names match.', 'Linking an account to an email\'s owner without first finding both roots, which splits a group into several trees.', 'Forgetting to sort the emails of each merged account.', 'Doing only one pass of pairwise merging and missing groups joined through a later merge.'],
    hints: ['Think of accounts as nodes. What should an edge between two accounts mean?', 'For each email, which single account is it enough to remember?', 'Once every account knows its group\'s root, how do you collect each person\'s emails?'],
    interview: 'Model it as connected components; offer union–find (or DFS over an email graph) and give O(T log T) with sorting. Mention path compression, explain why names are not keys, and note that the output order of accounts is free unless the interviewer fixes one.',
  },
  examples: [
    { name: 'Same name, two people', raw: { accounts: 'Mia mia@home, mia@work\nRaj raj@uni\nMia mia@gym, mia@work\nMia mia@old\nRaj raj@uni, raj@lab' }, why: 'Two Mia accounts share mia@work and merge; the third Mia shares nothing and stays a separate person. The two Raj accounts share raj@uni.' },
    { name: 'Single account', raw: { accounts: 'Leo leo@b, leo@a' }, why: 'Nothing to merge: the one account comes back with its emails sorted, leo@a before leo@b.' },
    { name: 'Joined through the middle', raw: { accounts: 'Zoe zoe@a\nZoe zoe@a, zoe@b\nZoe zoe@b' }, why: 'The first and last accounts share nothing directly; the middle account links them. The brute force needs a second pass to see it.' },
  ],
  generate(rand) {
    const names = ['Ann', 'Bo', 'Cy'];
    const count = randInt(rand, 1, ACC_MAX);
    const lines: string[] = [];
    for (let k = 0; k < count; k++) {
      const name = names[randInt(rand, 0, names.length - 1)] ?? 'Ann';
      const pool = [1, 2, 3, 4, 5].map((d) => `${name.toLowerCase()}${S(d)}@mail`);
      const take = randInt(rand, 1, ACC_EMAILS);
      const picked: string[] = [];
      while (picked.length < take) {
        const e = pool[randInt(rand, 0, pool.length - 1)] ?? '';
        if (!picked.includes(e)) picked.push(e);
      }
      lines.push(`${name} ${picked.join(', ')}`);
    }
    return { accounts: lines.join('\n') };
  },
};

// ───────────────────────────── 418 Number of islands II ─────────────────────────────

interface IslandsIIIn {
  readonly rows: number;
  readonly cols: number;
  readonly ops: Cell[];
}

const ISL2_MAX_SIDE = 4;
const ISL2_MAX_OPS = 6;

function parseCells(raw: string | undefined, field: string, rows: number, cols: number, max: number): Parsed<Cell[]> {
  const parts = (raw ?? '').split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err(field, 'Enter at least one cell, written as "row col", like 0 2.');
  if (parts.length > max) return err(field, `${S(parts.length)} cells is over the limit of ${S(max)}.`);
  const out: Cell[] = [];
  for (const p of parts) {
    const m = /^(\d+)\s+(\d+)$/.exec(p);
    if (m === null) return err(field, `"${p}" is not a cell. Write the row and the column with a space between, like 1 0.`);
    const r = Number(m[1]);
    const c = Number(m[2]);
    if (r >= rows || c >= cols) return err(field, `"${p}" is outside the grid: rows are 0 to ${S(rows - 1)} and columns 0 to ${S(cols - 1)}.`);
    out.push([r, c]);
  }
  return { ok: true, input: out };
}

/** Independent check: after each operation, label the islands breadth first and count them. */
function islandsIIOracle({ rows, cols, ops }: IslandsIIIn): number[] {
  const land = new Set<string>();
  const out: number[] = [];
  for (const [r, c] of ops) {
    land.add(`${S(r)},${S(c)}`);
    const seen = new Set<string>();
    let islands = 0;
    for (const key of land) {
      if (seen.has(key)) continue;
      islands++;
      seen.add(key);
      const queue = [key];
      for (let q = 0; q < queue.length; q++) {
        const [y, x] = (queue[q] ?? '0,0').split(',').map(Number) as [number, number];
        for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
          const k = `${S(y + dy)},${S(x + dx)}`;
          if (y + dy >= 0 && y + dy < rows && x + dx >= 0 && x + dx < cols && land.has(k) && !seen.has(k)) {
            seen.add(k);
            queue.push(k);
          }
        }
      }
    }
    out.push(islands);
  }
  return out;
}

const isl2Fn = N(1, 'Declares solve, which returns the number of islands after each add-land operation.', 'The playground and the tests call solve with the grid size and the list of operations.', 'Destructuring names rows and cols (the grid size, all water at first) and ops (the [row, col] cells turned to land, in order).', 'One count per operation, in the same order, is the whole answer.', 'Online connectivity: a count that must stay correct as pieces are added one at a time.');
const isl2Push = (line: number) => N(line, 'Records the island count after this operation.', 'The answer has one number per operation, in order.', 'push appends to the answer array.', 'Returning only the final count would lose the history the problem asks for.', 'Reporting a running total after each event.');
const isl2Return = (line: number) => N(line, 'Returns the list of counts.', 'Every operation has its count, in the order the operations came.', 'The answer array built by the loop.', 'Same length as ops: one entry per operation, even for repeated cells.', 'Handing back a time series of answers.');

const isl2Brute: Approach<IslandsIIIn, number[]> = {
  key: 'brute',
  name: 'After every operation, count all islands again with a flood fill',
  idea: 'Apply the operation, then forget everything and count the islands from scratch: scan every cell, and each unseen land cell starts a new island whose cells are flooded with a stack. Each count costs O(R × C), so k operations cost O(k × R × C).',
  listing: `function solve({ rows, cols, ops }) {
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
  const answer = [];
  for (const [r, c] of ops) {
    grid[r][c] = 1;
    const seen = Array.from({ length: rows }, () => new Array(cols).fill(false));
    let count = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (grid[i][j] === 0 || seen[i][j]) continue;
        count++;
        seen[i][j] = true;
        const stack = [[i, j]];
        while (stack.length > 0) {
          const [y, x] = stack.pop();
          for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
            if (grid[ny]?.[nx] !== 1 || seen[ny][nx]) continue;
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
    }
    answer.push(count);
  }
  return answer;
}`,
  syntaxLines: [20, 21, 22, 23, 25, 27],
  notes: [
    isl2Fn,
    N(2, 'Builds the grid, all water (0).', 'The operations turn cells to land one by one, so the map must be kept between them.', 'Array.from with a function makes rows separate rows of cols zeros.', 'A set of land cells would also work; a grid makes the neighbour test a plain lookup.', 'Keeping a 2-D map that changes over time.'),
    N(3, 'Starts the answer list empty.', 'One count will be appended per operation.', 'An array literal.', 'Pre-sizing it to ops.length would work just as well.', 'Collecting a running series of results.'),
    N(4, 'Takes the operations one at a time, in order.', 'Each count must reflect exactly the land added so far.', 'Destructuring names the row r and column c of the cell.', 'Processing them out of order would give counts for the wrong moments.', 'Replaying a stream of events.'),
    N(5, 'Turns the cell into land.', 'This is the change the operation makes; a cell that is already land just stays land.', 'Writes 1 into grid[r][c].', 'Checking first is not needed here: the full recount handles repeats correctly.', 'Applying one update to a map.'),
    N(6, 'Makes fresh "seen" flags for this count.', 'The count starts from scratch after every operation, so last time\'s flags must not be reused.', 'Another rows × cols array of false, rebuilt for each operation: the cost of this approach.', 'Keeping island labels between operations (union–find) avoids the rebuild.', 'Recomputing a result from zero after each change.'),
    N(7, 'Starts the island count at zero.', 'Each new island found during the scan adds one.', 'A let counter that line 11 increases.', 'Same idea as the classic number-of-islands problem.', 'Counting connected components.'),
    N(8, 'Walks the rows of the grid.', 'Every land cell must be checked to see if it starts a new island.', 'i runs from 0 to rows − 1.', 'Walking only the land cells added so far would need a separate list.', 'Row-by-row grid scans.'),
    N(9, 'Walks the cells of row i.', 'Together with line 8 this visits every cell once.', 'j runs from 0 to cols − 1.', 'Order does not matter for the count; row order is just the simplest.', 'Nested loops over a matrix.'),
    N(10, 'Skips water and land already claimed by an island found earlier.', 'Only unseen land can be the first cell of a new island.', 'Two tests joined by ||; continue moves to the next cell.', 'Testing land first avoids reading seen for water cells.', 'Finding the next start point of a flood fill.'),
    N(11, 'Counts a new island.', 'This land cell was not reached from any earlier island, so it starts a new one.', 'The ++ operator on the counter.', 'Counting after the flood would be equivalent.', 'Counting components as they are discovered.'),
    N(12, 'Marks the starting cell as seen.', 'It must never start another island or be pushed again.', 'Sets seen[i][j] to true.', 'Marking when pushed (not when popped) keeps each cell on the stack at most once.', 'Visited flags in a flood fill.'),
    N(13, 'Puts the starting cell on a stack.', 'Cells on the stack still need their neighbours looked at.', 'An array holding one [row, col] pair.', 'A queue (breadth first) reaches the same cells in a different order.', 'Iterative depth-first flood fill.'),
    N(14, 'Keeps flooding while some cell waits on the stack.', 'An empty stack means the whole island has been found.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a flood fill.'),
    N(15, 'Takes the most recently pushed cell.', 'Its four neighbours are checked next.', 'pop removes the last pair; destructuring names its row y and column x.', 'shift would make it breadth first; either works for counting.', 'Stack-based search.'),
    N(16, 'Lists the four neighbours: down, up, right, left.', 'Islands connect only through shared sides, never corners.', 'An array of four [row, col] pairs built from y and x.', 'Adding diagonals would join cells the problem keeps apart.', 'Four-way moves on a grid.'),
    N(17, 'Skips neighbours that are off the grid, water, or already seen.', 'Only unseen land belongs to this island and still needs visiting.', 'grid[ny]?.[nx] is undefined off the grid, so !== 1 rejects it too; continue moves on.', 'Explicit bounds tests are longer but say the same.', 'Neighbour filtering in grid searches.'),
    N(18, 'Marks the neighbour as seen.', 'It is part of this island and must not start or join another.', 'Sets seen[ny][nx] to true.', 'Marking at push time keeps duplicates off the stack.', 'Visited flags in a flood fill.'),
    N(19, 'Pushes the neighbour so its own neighbours get checked.', 'The island may continue beyond it.', 'push appends the pair.', 'Recursing here would be the recursive form of the same fill.', 'Growing a search frontier.'),
    isl2Push(24),
    isl2Return(26),
  ],
  complexity: { time: 'O(k × R × C)', space: 'O(R × C)', reason: 'Each of the k operations rescans all R × C cells and floods every land cell once. The grid, the seen flags and the stack each take O(R × C).' },
  run({ rows, cols, ops }, t) {
    const grid = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
    const answer: number[] = [];
    let seen = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
    let stack: Cell[] = [];
    let cur: Cell | null = null;
    const pic = () =>
      cellViz(grid, {
        tone: (v, r, c) => (v === 0 ? 'off' : seen[r]?.[c] ? 'done' : 'on'),
        current: cur,
        waiting: stack,
      });
    t.emit('init', 2, `A ${S(rows)} × ${S(cols)} grid of water.`, pic(), []);
    t.emit('init', 3, 'The answer list starts empty.', pic(), [['answer', '[]']]);
    for (const [r, c] of ops) {
      cur = [r, c];
      stack = [];
      t.emit('op', 4, `Operation: add land at (${S(r)}, ${S(c)}).`, pic(), [['r', r], ['c', c]]);
      const was = grid[r]?.[c] ?? 0;
      (grid[r] as number[])[c] = 1;
      t.emit('land', 5, was === 1 ? `(${S(r)}, ${S(c)}) is already land; it stays land.` : `(${S(r)}, ${S(c)}) is now land.`, pic(), []);
      seen = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
      t.emit('fresh', 6, 'Fresh seen flags: count every island again from scratch.', pic(), []);
      let count = 0;
      t.emit('count', 7, 'The island count starts at 0.', pic(), [['count', 0]]);
      for (let i = 0; i < rows; i++) {
        cur = null;
        t.emit('row', 8, `Scan row ${S(i)}.`, pic(), [['i', i]]);
        t.emit('col', 9, `Walk the ${S(cols)} cell(s) of row ${S(i)}.`, pic(), [['i', i]]);
        for (let j = 0; j < cols; j++) {
          cur = [i, j];
          const skip = grid[i]?.[j] === 0 || seen[i]?.[j] === true;
          t.emit('cell', 10, grid[i]?.[j] === 0 ? `(${S(i)}, ${S(j)}) is water.` : skip ? `(${S(i)}, ${S(j)}) already belongs to a counted island.` : `(${S(i)}, ${S(j)}) is unseen land: a new island starts here.`, pic(), [['i', i], ['j', j]]);
          if (skip) continue;
          count++;
          t.emit('count', 11, `Island number ${S(count)}.`, pic(), [['count', count]]);
          (seen[i] as boolean[])[j] = true;
          t.emit('seen', 12, `Mark (${S(i)}, ${S(j)}) as seen.`, pic(), []);
          stack = [[i, j]];
          t.emit('stack', 13, `Put (${S(i)}, ${S(j)}) on the stack.`, pic(), [['stack', S(stack.length)]]);
          while (stack.length > 0) {
            const [y, x] = stack.pop() as Cell;
            cur = [y, x];
            t.emit('pop', 15, `Pop (${S(y)}, ${S(x)}) and look at its neighbours.`, pic(), [['y', y], ['x', x]]);
            t.emit('dirs', 16, 'Its four side neighbours: down, up, right, left.', pic(), []);
            for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as Cell[]) {
              if (ny < 0 || nx < 0 || ny >= rows || nx >= cols) continue;
              const ok = grid[ny]?.[nx] === 1 && seen[ny]?.[nx] !== true;
              t.emit('nb', 17, ok ? `(${S(ny)}, ${S(nx)}) is unseen land: part of this island.` : `(${S(ny)}, ${S(nx)}) is ${grid[ny]?.[nx] === 1 ? 'already seen' : 'water'}: skip it.`, pic(), [['ny', ny], ['nx', nx]]);
              if (!ok) continue;
              (seen[ny] as boolean[])[nx] = true;
              t.emit('seen', 18, `Mark (${S(ny)}, ${S(nx)}) as seen.`, pic(), []);
              stack.push([ny, nx]);
              t.emit('push', 19, `Push (${S(ny)}, ${S(nx)}).`, pic(), [['stack', S(stack.length)]]);
            }
          }
          t.emit('done', 14, `The stack is empty: island ${S(count)} is fully flooded.`, pic(), [['count', count]]);
        }
      }
      cur = null;
      answer.push(count);
      t.emit('answer', 24, `After adding (${S(r)}, ${S(c)}) there are ${S(count)} island(s).`, pic(), [['answer', arr(answer)]]);
    }
    t.emit('return', 26, `The counts are ${arr(answer)}.`, pic(), [['answer', arr(answer)]]);
    return answer;
  },
};

export const islandsII: AlgorithmDef<IslandsIIIn, number[]> = {
  id: 'islands-ii',
  title: 'Number of islands II',
  source: credit(381, 'Number of islands II', 418, 'number-of-islands-ii'),
  family: 'graph',
  catalogueIds: ['t0381'],
  fields: [
    { name: 'rows', label: 'Rows', hint: `1 to ${S(ISL2_MAX_SIDE)}.` },
    { name: 'cols', label: 'Columns', hint: `1 to ${S(ISL2_MAX_SIDE)}.` },
    { name: 'ops', label: 'Add-land operations', hint: `Cells as "row col", like 0 2, separated by commas or new lines. Up to ${S(ISL2_MAX_OPS)}; a cell may repeat.`, multiline: true },
  ],
  limits: `Grid 1–${S(ISL2_MAX_SIDE)} × 1–${S(ISL2_MAX_SIDE)}, 1–${S(ISL2_MAX_OPS)} operations. (The original allows a 1000 × 1000 grid and 10⁴ operations; this size keeps every step of the recount visible.)`,
  parse(raw) {
    const rows = intValue(raw['rows'], 'rows', 1, ISL2_MAX_SIDE);
    if (!rows.ok) return rows;
    const cols = intValue(raw['cols'], 'cols', 1, ISL2_MAX_SIDE);
    if (!cols.ok) return cols;
    const ops = parseCells(raw['ops'], 'ops', rows.input, cols.input, ISL2_MAX_OPS);
    if (!ops.ok) return ops;
    return { ok: true, input: { rows: rows.input, cols: cols.input, ops: ops.input } };
  },
  optimalName: 'Union–find over cells: add one island, then join it with land neighbours',
  approaches: [isl2Brute],
  listing: `function solve({ rows, cols, ops }) {
  const parent = new Array(rows * cols).fill(-1);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const answer = [];
  let count = 0;
  for (const [r, c] of ops) {
    const id = r * cols + c;
    if (parent[id] === -1) {
      parent[id] = id;
      count++;
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (y < 0 || x < 0 || y >= rows || x >= cols || parent[y * cols + x] === -1) continue;
        const a = find(id), b = find(y * cols + x);
        if (a !== b) {
          parent[b] = a;
          count--;
        }
      }
    }
    answer.push(count);
  }
  return answer;
}`,
  syntaxLines: [17, 18, 19, 21, 23],
  notes: [
    isl2Fn,
    N(2, 'Gives every cell a parent slot, −1 meaning water.', 'Union–find needs one entry per cell; −1 also answers "is this land yet?".', 'Cell (r, c) is numbered r × cols + c, so one flat array covers the grid.', 'A separate land grid would work too; folding it into parent saves an array.', 'Flattening a 2-D grid into node numbers for a graph structure.'),
    N(3, 'Defines find, which returns the root cell of a land cell\'s island.', 'Two land cells are on the same island exactly when their roots are equal.', 'It climbs parent links recursively and points each visited cell straight at the root (path compression).', 'Without compression, long chains could make each find slow; union by size is the other usual speed-up.', 'The query half of every union–find.'),
    N(4, 'Starts the answer list empty.', 'One count is appended per operation.', 'An array literal.', 'Pre-sizing to ops.length works as well.', 'Collecting a running series of results.'),
    N(5, 'Starts the island count at zero.', 'The grid is all water, so there are no islands yet; the count is kept up to date from here on.', 'A let counter changed by +1 per new land cell and −1 per merge.', 'Recounting from scratch (the brute force) costs a full scan each time.', 'Maintaining a total incrementally instead of recomputing it.'),
    N(6, 'Takes the operations one at a time, in order.', 'Each count reflects exactly the land added so far.', 'Destructuring names the row r and column c.', 'Order matters: the answer is a history.', 'Processing a stream of updates online.'),
    N(7, 'Turns (r, c) into its cell number.', 'The parent array is flat, indexed by cell number.', 'Row-major numbering: r × cols + c.', 'A string key like "r,c" in a Map would also work but is slower.', 'Mapping 2-D coordinates to 1-D indices.'),
    N(8, 'Acts only if the cell is still water.', 'Adding land to a cell that is already land changes nothing, so the count stays as it is.', 'parent[id] === −1 means water.', 'Without this check a repeated cell would be counted as a new island.', 'Idempotent updates: applying the same change twice must not count twice.'),
    N(9, 'Makes the new land cell the root of its own island.', 'Before looking at neighbours, it is an island of one cell.', 'parent[id] = id marks a root.', 'Any other value would claim it already belongs somewhere.', 'Adding a new element to a disjoint-set structure.'),
    N(10, 'Adds one island for the new cell.', 'Until merged, the new cell is an island on its own.', 'The ++ operator on the count.', 'Each later merge takes one off again, so the total stays right.', 'Incrementing a component count when a node appears.'),
    N(11, 'Lists the four side neighbours of the new cell: down, up, right, left.', 'The new land can only connect through shared sides.', 'An array of four [row, col] pairs.', 'Diagonal neighbours do not connect islands in this problem.', 'Four-way moves on a grid.'),
    N(12, 'Skips neighbours that are off the grid or still water.', 'Only existing land can join the new cell\'s island.', 'Bounds checks first, so the parent lookup is only made for real cells; continue moves on.', 'Checking bounds after the lookup would read a wrong cell when x wraps past the row end.', 'Filtering neighbours in grid algorithms.'),
    N(13, 'Finds the roots of the new cell and of the land neighbour.', 'Only roots can be compared or linked.', 'Two find calls; each compresses its path.', 'Comparing the cells themselves would miss cells already joined through others.', 'The find half of a union.'),
    N(14, 'Checks whether they are on different islands.', 'If two neighbours are already the same island (reached the long way round), there is nothing to merge.', 'Compares the two roots.', 'Merging anyway would subtract one too many from the count.', 'Avoiding double-counting merges.'),
    N(15, 'Hangs the neighbour\'s island under the new cell\'s root.', 'The two islands are now one.', 'parent[b] = a links root to root.', 'Linking the smaller tree under the larger (union by size) keeps trees shallow; here path compression is enough.', 'The union step of every disjoint-set structure.'),
    N(16, 'Takes one island off the count.', 'Two islands became one.', 'The -- operator on the count.', 'This is why the count never needs a full rescan.', 'Decrementing a component count on a merge.'),
    isl2Push(20),
    isl2Return(22),
  ],
  complexity: { time: 'O(R × C + k × α(R × C))', space: 'O(R × C)', reason: 'The parent array has one slot per cell. Each operation looks at four neighbours and does a few finds, each almost O(1) with path compression (α is the very slow-growing inverse Ackermann function, together with union by size).' },
  run({ rows, cols, ops }, t) {
    const parent = new Array<number>(rows * cols).fill(-1);
    const find = (x: number): number => {
      const p = parent[x] ?? x;
      if (p === x) return x;
      const r = find(p);
      parent[x] = r;
      return r;
    };
    const rootOf = (x: number): number => {
      let y = x;
      while ((parent[y] ?? y) !== y) y = parent[y] ?? y;
      return y;
    };
    const answer: number[] = [];
    let cur: Cell | null = null;
    let look: Cell[] = [];
    const cells = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => r * cols + c));
    const pic = () =>
      cellViz(cells, {
        text: (v) => ((parent[Number(v)] ?? -1) === -1 ? '·' : S(rootOf(Number(v)))),
        tone: (v) => ((parent[Number(v)] ?? -1) === -1 ? 'off' : rootOf(Number(v)) === Number(v) ? 'done' : 'on'),
        current: cur,
        waiting: look,
        waitingLabel: 'neighbour being joined',
      });
    t.emit('init', 2, `${S(rows * cols)} cell slot(s), all −1: the grid is water. Land cells will show their island's root number.`, pic(), []);
    t.emit('find', 3, 'find(x) climbs to the root cell and points every cell on the way straight at it.', pic(), []);
    t.emit('init', 4, 'The answer list starts empty.', pic(), [['answer', '[]']]);
    let count = 0;
    t.emit('init', 5, 'No islands yet: count = 0.', pic(), [['count', 0]]);
    for (const [r, c] of ops) {
      cur = [r, c];
      look = [];
      t.emit('op', 6, `Operation: add land at (${S(r)}, ${S(c)}).`, pic(), [['r', r], ['c', c]]);
      const id = r * cols + c;
      t.emit('id', 7, `(${S(r)}, ${S(c)}) is cell number ${S(r)} × ${S(cols)} + ${S(c)} = ${S(id)}.`, pic(), [['id', id]]);
      const water = parent[id] === -1;
      t.emit('water', 8, water ? `Cell ${S(id)} is water, so this operation adds land.` : `Cell ${S(id)} is already land: the count stays ${S(count)}.`, pic(), [['parent[id]', parent[id] ?? -1]]);
      if (water) {
        parent[id] = id;
        t.emit('root', 9, `Cell ${S(id)} becomes the root of a one-cell island.`, pic(), [['parent[id]', id]]);
        count++;
        t.emit('count', 10, `A new island: count = ${S(count)}.`, pic(), [['count', count]]);
        t.emit('dirs', 11, 'Look at the four side neighbours: down, up, right, left.', pic(), []);
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Cell[]) {
          const off = y < 0 || x < 0 || y >= rows || x >= cols;
          const nb = y * cols + x;
          const skip = off || parent[nb] === -1;
          look = off ? [] : [[y, x]];
          t.emit('nb', 12, off ? `(${S(y)}, ${S(x)}) is off the grid.` : skip ? `(${S(y)}, ${S(x)}) is water: nothing to join.` : `(${S(y)}, ${S(x)}) is land: join the islands.`, pic(), [['y', y], ['x', x]]);
          if (skip) continue;
          const a = find(id);
          const b = find(nb);
          t.emit('find', 13, `Root of the new cell is ${S(a)}; root of the neighbour is ${S(b)}.`, pic(), [['a', a], ['b', b]]);
          t.emit('cmp', 14, a !== b ? 'Different roots: two islands touch here.' : 'Same root: they are already one island.', pic(), [['a !== b', a !== b]]);
          if (a === b) continue;
          parent[b] = a;
          t.emit('union', 15, `Hang root ${S(b)} under root ${S(a)}.`, pic(), [['parent[b]', a]]);
          count--;
          t.emit('count', 16, `Two islands became one: count = ${S(count)}.`, pic(), [['count', count]]);
        }
        look = [];
      }
      answer.push(count);
      t.emit('answer', 20, `After adding (${S(r)}, ${S(c)}) there are ${S(count)} island(s).`, pic(), [['answer', arr(answer)]]);
    }
    cur = null;
    t.emit('return', 22, `The counts are ${arr(answer)}.`, pic(), [['answer', arr(answer)]]);
    return answer;
  },
  oracle: islandsIIOracle,
  format: (o) => o.join(' '),
  teaching: {
    statement: 'A grid of rows × cols cells starts as all water. A list of operations turns cells into land, one at a time. After each operation, report how many islands there are; an island is a group of land cells joined through shared sides (not corners). If an operation names a cell that is already land, nothing changes and the count is reported again.',
    inputFormat: `rows and cols (1 to ${S(ISL2_MAX_SIDE)} each), then up to ${S(ISL2_MAX_OPS)} cells as "row col" pairs, like 0 2, separated by commas or new lines. Rows and columns are numbered from 0.`,
    outputFormat: 'One island count per operation, in order, separated by spaces.',
    intuition: 'Adding one land cell can only do two things: create a new island of one cell, or glue that cell to the islands beside it, which merges them. So keep the count running: +1 for the new cell, −1 for every distinct neighbouring island it joins. Union–find tells you quickly whether two land cells are already on the same island.',
    bruteForce: 'Apply each operation and recount all islands from scratch with a flood fill: O(R × C) per operation, O(k × R × C) in total. Correct but slow when there are many operations on a big grid.',
    optimal: 'Union–find over the cells, with −1 for water. A new land cell becomes its own root and adds one island; then for each land neighbour whose root differs, link the roots and subtract one. A cell that is already land is skipped. Each operation costs a few nearly-constant finds: O(k × α(R × C)) after O(R × C) setup.',
    edgeCases: ['The same cell is added twice: the count is reported again unchanged.', 'A cell that touches two or three islands at once merges them all, dropping the count by more than one.', 'Two neighbours of the new cell that are already one island must only be merged once.', 'Cells touching only at a corner stay separate islands.'],
    mistakes: ['Counting a repeated cell as a new island.', 'Subtracting one for every land neighbour, even when two of them are already the same island.', 'Joining diagonal neighbours.', 'Reading parent for a neighbour column that wrapped past the row end before checking the bounds.'],
    hints: ['When one cell turns to land, how many islands can it create at most? How many can it remove?', 'What would you need to know about two neighbouring land cells before merging them?', 'Can you number every cell so a disjoint-set structure can hold the whole grid?'],
    interview: 'Start from the brute force (recount each time), then say "online connectivity, so union–find". Explain the running count (+1, then −1 per merge of distinct roots), the 2-D to 1-D numbering, the repeated-cell case, and give O(k α(mn)).',
  },
  examples: [
    { name: 'Three islands become one', raw: { rows: '3', cols: '3', ops: '0 0, 2 2, 0 2, 0 1, 1 0, 1 1' }, why: 'Adding (0, 1) joins the islands on both sides of it, so the count drops from 3 to 2 at once. The last cell touches two cells that are already one island, so it merges only once. Answer 1 2 3 2 2 2.' },
    { name: 'A repeated cell', raw: { rows: '1', cols: '3', ops: '0 1, 0 1, 0 0' }, why: 'The second operation names land that already exists, so the count stays 1; the third cell joins it. Answer 1 1 1.' },
    { name: 'Single cell', raw: { rows: '1', cols: '1', ops: '0 0' }, why: 'The smallest grid: one operation, one island.' },
    { name: 'Corners do not touch', raw: { rows: '2', cols: '2', ops: '0 0, 1 1, 0 1' }, why: 'Diagonal cells stay apart (count 2) until (0, 1) touches both by a side. Answer 1 2 1.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 1, ISL2_MAX_SIDE);
    const cols = randInt(rand, 1, ISL2_MAX_SIDE);
    const k = randInt(rand, 1, ISL2_MAX_OPS);
    const ops: string[] = [];
    for (let i = 0; i < k; i++) {
      const prev = ops[ops.length - 1];
      ops.push(prev !== undefined && rand() < 0.1 ? prev : `${S(randInt(rand, 0, rows - 1))} ${S(randInt(rand, 0, cols - 1))}`);
    }
    return { rows: S(rows), cols: S(cols), ops: ops.join(', ') };
  },
};

// ───────────────────────────── 419 Making a large island ─────────────────────────────

interface IslandGridIn {
  readonly grid: number[][];
}

const BIG_MAX = 4;

/** Independent check: try "no flip" and every single flip, measuring every island breadth first each time. */
function largeIslandOracle({ grid }: IslandGridIn): number {
  const n = grid.length;
  const biggest = (g: number[][]) => {
    const seen = new Set<number>();
    let top = 0;
    for (let s = 0; s < n * n; s++) {
      if (g[Math.floor(s / n)]?.[s % n] !== 1 || seen.has(s)) continue;
      seen.add(s);
      const queue = [s];
      for (let q = 0; q < queue.length; q++) {
        const v = queue[q] ?? 0;
        const r = Math.floor(v / n);
        const c = v % n;
        for (const [y, x] of [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]] as const) {
          if (y >= 0 && y < n && x >= 0 && x < n && g[y]?.[x] === 1 && !seen.has(y * n + x)) {
            seen.add(y * n + x);
            queue.push(y * n + x);
          }
        }
      }
      top = Math.max(top, queue.length);
    }
    return top;
  };
  let best = biggest(grid);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r]?.[c] !== 0) continue;
      const g = grid.map((row) => [...row]);
      (g[r] as number[])[c] = 1;
      best = Math.max(best, biggest(g));
    }
  }
  return best;
}

const bigFn = N(1, 'Declares solve, which returns the size of the largest island possible after turning at most one 0 into a 1.', 'The playground and the tests call solve with the square grid.', 'Destructuring names grid, an n × n array of 0 (water) and 1 (land).', 'Only the size is returned, not which cell to flip.', 'What-if questions on a map: which single change helps most?');
const bigN = N(2, 'Reads the side length n of the square grid.', 'Every loop and every cell number below uses it.', 'grid.length is the number of rows, which equals the number of columns.', 'Reading grid[0].length separately would only matter for a rectangle.', 'Caching a size used many times.');

const bigBrute: Approach<IslandGridIn, number> = {
  key: 'brute',
  name: 'Flip each 0 in turn and measure its island with a flood fill',
  idea: 'Try every water cell: turn it into land, flood-fill from it to measure the island it now belongs to, and turn it back. The largest measurement wins. If the grid has no water at all, the whole grid is one island of n² cells. Each flood costs O(n²), and there are up to n² water cells: O(n⁴).',
  listing: `function solve({ grid }) {
  const n = grid.length;
  const islandSize = (sr, sc) => {
    const seen = new Set([sr * n + sc]);
    const stack = [[sr, sc]];
    while (stack.length > 0) {
      const [r, c] = stack.pop();
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (grid[y]?.[x] !== 1 || seen.has(y * n + x)) continue;
        seen.add(y * n + x);
        stack.push([y, x]);
      }
    }
    return seen.size;
  };
  let best = 0;
  let flipped = false;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 1) continue;
      flipped = true;
      grid[r][c] = 1;
      best = Math.max(best, islandSize(r, c));
      grid[r][c] = 0;
    }
  }
  return flipped ? best : n * n;
}`,
  syntaxLines: [12, 13, 15, 25, 26, 28],
  notes: [
    bigFn,
    bigN,
    N(3, 'Defines islandSize, which counts the land cells connected to (sr, sc).', 'After a flip, the island through the flipped cell is the one that may have grown.', 'An arrow function that floods from one cell with a stack and returns how many cells it reached.', 'Labelling every island once (the optimal approach) avoids flooding again for every flip.', 'Measuring the connected region around one point.'),
    N(4, 'Starts the seen set with the start cell\'s number.', 'Each cell must be counted once; the set\'s size will be the answer.', 'Cell (r, c) is numbered r × n + c so a Set of numbers can hold it.', 'A 2-D boolean array would work too; a Set gives the count for free.', 'Visited sets in a flood fill.'),
    N(5, 'Puts the start cell on the stack.', 'Cells on the stack still need their neighbours checked.', 'An array holding one [row, col] pair.', 'A queue (breadth first) reaches the same cells.', 'Iterative flood fill.'),
    N(6, 'Keeps flooding while a cell waits on the stack.', 'An empty stack means the whole island has been reached.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a flood fill.'),
    N(7, 'Takes the most recently pushed cell.', 'Its four neighbours are checked next.', 'pop removes the last pair; destructuring names its row r and column c.', 'shift would give breadth-first order; the count is the same.', 'Stack-based search.'),
    N(8, 'Lists its four side neighbours: down, up, right, left.', 'Land connects only through shared sides.', 'An array of four [row, col] pairs.', 'Diagonals are not connections in this problem.', 'Four-way grid moves.'),
    N(9, 'Skips neighbours that are off the grid, water, or already counted.', 'Only new land belongs to this island.', 'grid[y]?.[x] is undefined off the grid, so !== 1 rejects it; continue moves on.', 'Explicit bounds tests are longer but say the same.', 'Neighbour filtering in grid searches.'),
    N(10, 'Adds the neighbour to the seen set.', 'It is part of the island and must be counted exactly once.', 'Set.add with the cell number.', 'Marking at push time keeps duplicates off the stack.', 'Visited flags in a flood fill.'),
    N(11, 'Pushes the neighbour to explore beyond it.', 'The island may continue past it.', 'push appends the pair.', 'Recursing here is the recursive form of the same fill.', 'Growing a search frontier.'),
    N(14, 'Returns how many cells the flood reached.', 'That is the size of the island containing the start cell.', 'The Set\'s size property.', 'Keeping a separate counter would give the same number.', 'Reporting the size of a region.'),
    N(16, 'Starts the best size at zero.', 'Every flip\'s island size will be compared with it.', 'A let variable updated with Math.max.', 'Starting from the largest existing island is not needed: a flip next to it always does better.', 'Tracking a running maximum.'),
    N(17, 'Remembers whether any 0 was found to flip.', 'A grid with no water at all needs a different answer: the whole grid.', 'A flag set on the first water cell.', 'Counting the zeros up front would answer the same question.', 'Handling the "nothing to try" case separately.'),
    N(18, 'Walks the rows of the grid.','Every water cell is a candidate flip.', 'r runs from 0 to n − 1.', 'Only the water cells matter, but finding them needs a full scan.', 'Row-by-row grid scans.'),
    N(19, 'Walks the cells of row r.', 'Together with line 18 every cell is visited once.', 'c runs from 0 to n − 1.', 'Any scan order gives the same maximum.', 'Nested loops over a matrix.'),
    N(20, 'Skips land: only water can be flipped.', 'Flipping a 1 changes nothing.', 'continue moves to the next cell.', 'Testing the value first keeps the rest of the loop for real candidates.', 'Filtering candidates.'),
    N(21, 'Notes that at least one flip was possible.', 'The answer then comes from the flips, not from n².', 'Sets the flag to true.', 'Setting it repeatedly is harmless.', 'Recording that a case occurred.'),
    N(22, 'Turns the water cell into land for this trial.', 'The flood fill must see the grid as it would be after the flip.', 'Writes 1 into the cell; line 24 undoes it.', 'Copying the whole grid for each trial would also work but costs O(n²) more per flip.', 'Try-and-undo, as in backtracking.'),
    N(23, 'Measures the island through the flipped cell and keeps the larger size.', 'The flipped cell can only grow the island it now belongs to.', 'islandSize floods from (r, c); Math.max keeps the best so far.', 'Measuring every island after each flip would cost more and add nothing.', 'Evaluating one candidate and keeping the best.'),
    N(24, 'Turns the cell back into water.', 'Only one flip is allowed, so each trial must start from the original grid.', 'Writes 0 back into the cell.', 'Forgetting this would let flips pile up and overstate the answer.', 'Undoing a trial change.'),
    N(27, 'Returns the best flip, or n² when there was no water.', 'With no 0 to flip, the grid is already a single island of every cell.', 'A conditional expression on the flag.', 'Returning best alone would give 0 for an all-land grid.', 'Covering the "no candidates" case in the result.'),
  ],
  complexity: { time: 'O(n⁴)', space: 'O(n²)', reason: 'Up to n² water cells are tried, and each flood fill can visit all n² cells. The seen set and the stack hold at most n² cells.' },
  run({ grid }, t) {
    const n = grid.length;
    const g = grid.map((row) => [...row]);
    let seen = new Set<number>();
    let stack: Cell[] = [];
    let cur: Cell | null = null;
    const pic = () =>
      cellViz(g, {
        tone: (v, r, c) => (seen.has(r * n + c) ? 'done' : v === 1 ? 'on' : 'off'),
        current: cur,
        waiting: stack,
      });
    t.emit('n', 2, `The grid is ${S(n)} × ${S(n)}.`, pic(), [['n', n]]);
    t.emit('def', 3, 'islandSize(sr, sc) will flood from one cell and count its island.', pic(), []);
    let best = 0;
    t.emit('best', 16, 'No flip tried yet: best = 0.', pic(), [['best', 0]]);
    let flipped = false;
    t.emit('flag', 17, 'flipped = false until a water cell is found.', pic(), [['flipped', false]]);
    for (let r = 0; r < n; r++) {
      cur = null;
      t.emit('row', 18, `Scan row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('col', 19, `Walk the ${S(n)} cells of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < n; c++) {
        cur = [r, c];
        const land = g[r]?.[c] === 1;
        t.emit('cell', 20, land ? `(${S(r)}, ${S(c)}) is already land: nothing to flip.` : `(${S(r)}, ${S(c)}) is water: try flipping it.`, pic(), [['r', r], ['c', c]]);
        if (land) continue;
        flipped = true;
        t.emit('flag', 21, 'A flip is possible: flipped = true.', pic(), [['flipped', true]]);
        (g[r] as number[])[c] = 1;
        t.emit('flip', 22, `Turn (${S(r)}, ${S(c)}) into land for this trial.`, pic(), []);
        seen = new Set([r * n + c]);
        t.emit('seen', 4, `Flood from (${S(r)}, ${S(c)}): it is cell ${S(r * n + c)}, counted first.`, pic(), [['seen', S(seen.size)]]);
        stack = [[r, c]];
        t.emit('stack', 5, `Put (${S(r)}, ${S(c)}) on the stack.`, pic(), [['stack', S(stack.length)]]);
        while (stack.length > 0) {
          const [y0, x0] = stack.pop() as Cell;
          cur = [y0, x0];
          t.emit('pop', 7, `Pop (${S(y0)}, ${S(x0)}).`, pic(), [['r', y0], ['c', x0]]);
          const four = [[y0 + 1, x0], [y0 - 1, x0], [y0, x0 + 1], [y0, x0 - 1]] as Cell[];
          const verdict = four
            .filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n)
            .map(([y, x]) => `(${S(y)}, ${S(x)}) ${g[y]?.[x] !== 1 ? 'water' : seen.has(y * n + x) ? 'counted' : 'new land'}`);
          t.emit('dirs', 8, `Its side neighbours: ${verdict.join('; ')}. Only new land passes the next check.`, pic(), []);
          for (const [y, x] of four) {
            if (y < 0 || x < 0 || y >= n || x >= n) continue;
            const ok = g[y]?.[x] === 1 && !seen.has(y * n + x);
            if (!ok) continue;
            t.emit('nb', 9, `(${S(y)}, ${S(x)}) is land not yet counted: it joins this island.`, pic(), [['y', y], ['x', x]]);
            seen.add(y * n + x);
            t.emit('add', 10, `Count (${S(y)}, ${S(x)}): ${S(seen.size)} cell(s) so far.`, pic(), [['seen', S(seen.size)]]);
            stack.push([y, x]);
            t.emit('push', 11, `Push (${S(y)}, ${S(x)}).`, pic(), [['stack', S(stack.length)]]);
          }
        }
        cur = [r, c];
        t.emit('empty', 6, 'The stack is empty: the island is fully counted.', pic(), [['stack', '0']]);
        t.emit('size', 14, `The island through (${S(r)}, ${S(c)}) has ${S(seen.size)} cell(s).`, pic(), [['size', seen.size]]);
        best = Math.max(best, seen.size);
        t.emit('best', 23, `The best island size so far is ${S(best)}.`, pic(), [['best', best]]);
        (g[r] as number[])[c] = 0;
        seen = new Set();
        t.emit('undo', 24, `Turn (${S(r)}, ${S(c)}) back into water before the next trial.`, pic(), []);
      }
    }
    cur = null;
    const out = flipped ? best : n * n;
    t.emit('return', 27, flipped ? `The best single flip gives an island of ${S(out)}.` : `There was no water: the whole grid is one island of ${S(out)}.`, pic(), [['result', out]]);
    return out;
  },
};

export const makingLargeIsland: AlgorithmDef<IslandGridIn, number> = {
  id: 'making-large-island',
  title: 'Making a large island',
  source: credit(284, 'Making a large island', 419, 'making-a-large-island'),
  family: 'graph',
  catalogueIds: ['t0284'],
  fields: [{ name: 'grid', label: 'Grid', hint: `A square of 0 (water) and 1 (land), one row per line, 1 × 1 to ${S(BIG_MAX)} × ${S(BIG_MAX)}.`, multiline: true }],
  limits: `A square grid from 1 × 1 to ${S(BIG_MAX)} × ${S(BIG_MAX)} of 0s and 1s. (The original allows 500 × 500; this size keeps every flood of the brute force visible.)`,
  parse(raw) {
    const g = gridOf(raw['grid'], 'grid', { maxR: BIG_MAX, maxC: BIG_MAX, lo: 0, hi: 1 });
    if (!g.ok) return g;
    const rows = g.input.length;
    const cols = g.input[0]?.length ?? 0;
    if (rows !== cols) return err('grid', `The grid is ${S(rows)} × ${S(cols)}; it must be square (n × n), as in the original.`);
    return { ok: true, input: { grid: g.input } };
  },
  optimalName: 'Label every island once with its size, then score each 0 by its distinct neighbouring islands',
  approaches: [bigBrute],
  listing: `function solve({ grid }) {
  const n = grid.length;
  const label = grid.map((row) => row.map(() => 0));
  const size = [0];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 0 || label[r][c] > 0) continue;
      const id = size.length;
      label[r][c] = id;
      const stack = [[r, c]];
      let count = 0;
      while (stack.length > 0) {
        const [y, x] = stack.pop();
        count++;
        for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) {
          if (grid[ny]?.[nx] !== 1 || label[ny][nx] > 0) continue;
          label[ny][nx] = id;
          stack.push([ny, nx]);
        }
      }
      size.push(count);
    }
  }
  let best = Math.max(...size);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === 1) continue;
      const ids = new Set();
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (label[y]?.[x] > 0) ids.add(label[y][x]);
      }
      let total = 1;
      for (const id of ids) total += size[id];
      best = Math.max(best, total);
    }
  }
  return best;
}`,
  syntaxLines: [19, 20, 22, 23, 31, 35, 36, 38],
  notes: [
    bigFn,
    bigN,
    N(3, 'Creates a label grid of zeros, the same shape as the input.', 'Each land cell will get the number of the island it belongs to; 0 means water or not labelled yet.', 'Two nested maps copy the shape with every value 0.', 'Writing labels into the input grid itself would save memory but destroys the 0/1 data.', 'Connected-component labelling of an image.'),
    N(4, 'Starts the size list with a dummy entry for label 0.', 'Island labels start at 1, so size[id] can be read directly by label.', 'An array whose index 0 is a placeholder of size 0.', 'Starting labels at 2 (writing into the grid) is the other common trick.', 'Lookup tables indexed by an id.'),
    N(5, 'Walks the rows to find unlabelled land.', 'Every island must be labelled before any 0 can be scored.', 'r runs from 0 to n − 1.', 'Union–find over cells is the other way to group the land.', 'Row-by-row grid scans.'),
    N(6, 'Walks the cells of row r.', 'Together with line 5 every cell is visited once.', 'c runs from 0 to n − 1.', 'Any scan order labels the same islands.', 'Nested loops over a matrix.'),
    N(7, 'Skips water and land that already has a label.', 'Only unlabelled land starts a new island.', 'Two tests joined by ||; continue moves on.', 'Testing the label alone would wrongly start islands on water cells.', 'Finding the next start point of a flood fill.'),
    N(8, 'Picks the next island number.', 'The next free label is the current length of the size list.', 'size.length is 1 for the first island, 2 for the second, and so on.', 'A separate counter would do the same.', 'Assigning fresh ids.'),
    N(9, 'Labels the starting cell.', 'It must not start another island or be pushed again.', 'Writes the id into label[r][c].', 'Labelling at push time keeps each cell on the stack once.', 'Marking visited cells with a component id.'),
    N(10, 'Puts the starting cell on a stack.', 'Cells on the stack still need their neighbours checked.', 'An array holding one [row, col] pair.', 'A queue would label the same cells in a different order.', 'Iterative flood fill.'),
    N(11, 'Starts this island\'s cell count at zero.', 'Its size is needed later to score the flips.', 'A let counter, increased once per popped cell.', 'Counting labels afterwards would need another full scan.', 'Measuring a region while filling it.'),
    N(12, 'Keeps flooding while a cell waits on the stack.', 'An empty stack means the island is fully labelled.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a flood fill.'),
    N(13, 'Takes the most recently pushed cell.', 'Its neighbours are checked next.', 'pop removes the last pair; destructuring names its row y and column x.', 'shift would give breadth-first order.', 'Stack-based search.'),
    N(14, 'Counts the popped cell.', 'Every cell of the island is popped exactly once.', 'The ++ operator on count.', 'Counting at push time would give the same total.', 'Counting region members.'),
    N(15, 'Lists its four side neighbours.', 'Land connects only through shared sides.', 'An array of four [row, col] pairs.', 'Diagonals are not connections here.', 'Four-way grid moves.'),
    N(16, 'Skips neighbours that are off the grid, water, or already labelled.', 'Only unlabelled land belongs to this island and still needs work.', 'grid[ny]?.[nx] is undefined off the grid, so !== 1 rejects it; continue moves on.', 'Explicit bounds checks are longer but equivalent.', 'Neighbour filtering in grid searches.'),
    N(17, 'Labels the neighbour with this island\'s id.', 'It belongs to the same island.', 'Writes id into label[ny][nx].', 'Labelling now, not at pop time, keeps it off the stack twice.', 'Spreading a component id.'),
    N(18, 'Pushes the neighbour to explore beyond it.', 'The island may continue past it.', 'push appends the pair.', 'Recursing here is the recursive form.', 'Growing a search frontier.'),
    N(21, 'Stores the finished island\'s size under its id.', 'Scoring a flip needs the sizes of the islands it touches.', 'push puts count at index id, because id was size.length.', 'A Map from id to size would work the same.', 'Building a lookup table of region sizes.'),
    N(24, 'Starts best at the largest island as it is.', 'Flipping is optional ("at most one"); with no water this is already the answer.', 'Math.max over the spread size list (the dummy 0 included).', 'Returning n² when there is no water is the same thing for an all-land grid.', 'Seeding a maximum with the do-nothing option.'),
    N(25, 'Walks the rows again to score each 0.', 'Every water cell is a candidate flip.', 'r runs from 0 to n − 1.', 'Collecting water cells in the first pass would save this scan.', 'Second pass over a grid after preprocessing.'),
    N(26, 'Walks the cells of row r.', 'Together with line 25 every cell is visited once.', 'c runs from 0 to n − 1.', 'Any order gives the same maximum.', 'Nested loops over a matrix.'),
    N(27, 'Skips land: only water can be flipped.', 'A land cell is already counted in its island.', 'continue moves to the next cell.', 'Scoring land cells would double-count their island.', 'Filtering candidates.'),
    N(28, 'Starts an empty set of neighbouring island ids.', 'Two sides of the 0 may touch the same island; it must be added once.', 'A Set ignores repeated ids.', 'An array with an includes check would also work for four entries.', 'De-duplicating before summing.'),
    N(29, 'Looks at the four side neighbours of the 0.', 'Flipping it joins exactly the islands it touches.', 'An array of four [row, col] pairs.', 'Diagonal neighbours would not be joined by the flip.', 'Four-way grid moves.'),
    N(30, 'Records the island id of a land neighbour.', 'That island would merge with the flipped cell.', 'label[y]?.[x] is undefined off the grid, and undefined > 0 is false; water has label 0.', 'Adding sizes here directly would double-count an island seen from two sides.', 'Collecting distinct neighbours.'),
    N(32, 'Starts the total at 1 for the flipped cell itself.', 'The flipped cell becomes land and counts towards the merged island.', 'A let variable that line 33 adds to.', 'Starting at 0 is the classic off-by-one here.', 'Seeding a sum before adding parts to it.'),
    N(33, 'Adds the size of every distinct neighbouring island.', 'All of them join through the flipped cell into one island.', 'A for...of over the Set, reading size[id].', 'Summing without the Set would count one island twice when it touches two sides.', 'Summing over unique groups.'),
    N(34, 'Keeps the largest total seen so far.', 'The best flip is the one that builds the biggest island.', 'Math.max of best and total.', 'Remembering the cell as well would answer "which cell to flip".', 'Tracking a running maximum.'),
    N(37, 'Returns the largest island size reachable with at most one flip.', 'Every possible flip, and no flip at all, has been considered.', 'It returns the running maximum best.', 'Returning the label grid would be the start of a "which cell" answer.', 'Returning an optimum after scoring candidates.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'Labelling visits each cell a constant number of times, and each 0 is scored by looking at four neighbours. The label grid, the stack and the size list are O(n²).' },
  run({ grid }, t) {
    const n = grid.length;
    const label = grid.map((row) => row.map(() => 0));
    const size = [0];
    let stack: Cell[] = [];
    let cur: Cell | null = null;
    let near: Cell[] = [];
    const pic = () =>
      cellViz(grid, {
        text: (v, r, c) => (v === 0 ? '·' : (label[r]?.[c] ?? 0) > 0 ? `#${S(label[r]?.[c] ?? 0)}` : '1'),
        tone: (v, r, c) => (v === 0 ? 'off' : (label[r]?.[c] ?? 0) > 0 ? 'done' : 'on'),
        current: cur,
        waiting: stack.length > 0 ? stack : near,
        waitingLabel: stack.length > 0 ? 'waiting on the stack' : 'neighbouring islands',
      });
    t.emit('n', 2, `The grid is ${S(n)} × ${S(n)}.`, pic(), [['n', n]]);
    t.emit('label', 3, 'Make a label grid of zeros: nothing is labelled yet.', pic(), []);
    t.emit('size', 4, 'size = [0]: label 0 is a placeholder, islands will be #1, #2, ….', pic(), [['size', arr(size)]]);
    for (let r = 0; r < n; r++) {
      cur = null;
      t.emit('row', 5, `Scan row ${S(r)} for unlabelled land.`, pic(), [['r', r]]);
      t.emit('col', 6, `Walk the ${S(n)} cells of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < n; c++) {
        cur = [r, c];
        const skip = grid[r]?.[c] === 0 || (label[r]?.[c] ?? 0) > 0;
        t.emit('cell', 7, grid[r]?.[c] === 0 ? `(${S(r)}, ${S(c)}) is water.` : skip ? `(${S(r)}, ${S(c)}) already has label #${S(label[r]?.[c] ?? 0)}.` : `(${S(r)}, ${S(c)}) is unlabelled land: a new island.`, pic(), [['r', r], ['c', c]]);
        if (skip) continue;
        const id = size.length;
        t.emit('id', 8, `The new island gets label #${S(id)}.`, pic(), [['id', id]]);
        (label[r] as number[])[c] = id;
        t.emit('mark', 9, `Label (${S(r)}, ${S(c)}) as #${S(id)}.`, pic(), []);
        stack = [[r, c]];
        t.emit('stack', 10, `Put (${S(r)}, ${S(c)}) on the stack.`, pic(), [['stack', S(stack.length)]]);
        let count = 0;
        t.emit('count', 11, 'This island has 0 cells counted so far.', pic(), [['count', 0]]);
        while (stack.length > 0) {
          const [y, x] = stack.pop() as Cell;
          cur = [y, x];
          t.emit('pop', 13, `Pop (${S(y)}, ${S(x)}).`, pic(), [['y', y], ['x', x]]);
          count++;
          t.emit('count', 14, `Island #${S(id)} has ${S(count)} cell(s) so far.`, pic(), [['count', count]]);
          t.emit('dirs', 15, 'Check its four side neighbours.', pic(), []);
          for (const [ny, nx] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]] as Cell[]) {
            if (ny < 0 || nx < 0 || ny >= n || nx >= n) continue;
            const ok = grid[ny]?.[nx] === 1 && (label[ny]?.[nx] ?? 0) === 0;
            t.emit('nb', 16, ok ? `(${S(ny)}, ${S(nx)}) is unlabelled land on this island.` : `(${S(ny)}, ${S(nx)}) is ${grid[ny]?.[nx] === 1 ? 'already labelled' : 'water'}: skip it.`, pic(), [['ny', ny], ['nx', nx]]);
            if (!ok) continue;
            (label[ny] as number[])[nx] = id;
            t.emit('mark', 17, `Label (${S(ny)}, ${S(nx)}) as #${S(id)}.`, pic(), []);
            stack.push([ny, nx]);
            t.emit('push', 18, `Push (${S(ny)}, ${S(nx)}).`, pic(), [['stack', S(stack.length)]]);
          }
        }
        t.emit('empty', 12, `The stack is empty: island #${S(id)} is fully labelled.`, pic(), [['count', count]]);
        size.push(count);
        t.emit('store', 21, `size[${S(id)}] = ${S(count)}.`, pic(), [['size', arr(size)]]);
      }
    }
    let best = Math.max(...size);
    cur = null;
    t.emit('best', 24, `Without any flip the largest island has ${S(best)} cell(s).`, pic(), [['best', best]]);
    for (let r = 0; r < n; r++) {
      cur = null;
      t.emit('row', 25, `Score the water cells of row ${S(r)}.`, pic(), [['r', r]]);
      t.emit('col', 26, `Walk the ${S(n)} cells of row ${S(r)}.`, pic(), [['r', r]]);
      for (let c = 0; c < n; c++) {
        cur = [r, c];
        near = [];
        const land = grid[r]?.[c] === 1;
        t.emit('cell', 27, land ? `(${S(r)}, ${S(c)}) is land: not a flip candidate.` : `(${S(r)}, ${S(c)}) is water: what would flipping it join?`, pic(), [['r', r], ['c', c]]);
        if (land) continue;
        const ids = new Set<number>();
        t.emit('ids', 28, 'Start an empty set of neighbouring island labels.', pic(), [['ids', '{}']]);
        t.emit('dirs', 29, 'Look at its four side neighbours.', pic(), []);
        for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]] as Cell[]) {
          if (y < 0 || x < 0 || y >= n || x >= n) continue;
          const l = label[y]?.[x] ?? 0;
          if (l > 0) {
            near.push([y, x]);
            ids.add(l);
          }
          t.emit('nb', 30, l > 0 ? `(${S(y)}, ${S(x)}) is on island #${S(l)}${ids.size > 0 ? `; labels so far {${[...ids].join(', ')}}` : ''}.` : `(${S(y)}, ${S(x)}) is water.`, pic(), [['ids', `{${[...ids].join(', ')}}`]]);
        }
        let total = 1;
        t.emit('total', 32, 'total = 1 for the flipped cell itself.', pic(), [['total', 1]]);
        for (const id of ids) {
          total += size[id] ?? 0;
          t.emit('add', 33, `Add island #${S(id)} (${S(size[id] ?? 0)} cells): total = ${S(total)}.`, pic(), [['total', total]]);
        }
        if (ids.size === 0) t.emit('add', 33, 'No island touches this cell: it would be an island of 1.', pic(), [['total', total]]);
        best = Math.max(best, total);
        t.emit('best', 34, `The best island size so far is ${S(best)}.`, pic(), [['best', best]]);
      }
    }
    cur = null;
    near = [];
    t.emit('return', 37, `The largest island possible is ${S(best)}.`, pic(), [['result', best]]);
    return best;
  },
  oracle: largeIslandOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'You get an n × n grid of 0s (water) and 1s (land). Land cells that share a side form an island. You may change at most one 0 into a 1. Return the size of the largest island you can end up with.',
    inputFormat: `A square grid from 1 × 1 to ${S(BIG_MAX)} × ${S(BIG_MAX)}, one row per line, digits 0 and 1 (spaces between them are optional).`,
    outputFormat: 'One number: the size of the largest island after at most one flip.',
    intuition: 'A 0 that is flipped glues together every island it touches, plus itself. If you already know each island\'s size, scoring a 0 is just "1 + the sizes of its distinct neighbouring islands". The word distinct matters: the same island can touch the 0 from two sides.',
    bruteForce: 'For every 0, flip it, flood-fill from it to measure the island it joins, and flip it back. O(n²) flips times an O(n²) flood fill: O(n⁴). If there is no 0, the answer is n².',
    optimal: 'Label every island once with a flood fill (or union–find) and record its size. Then, for each 0, collect the labels of its up to four neighbours in a set, add their sizes plus 1, and keep the maximum. Start the maximum at the largest existing island so an all-land grid is handled. O(n²) time and space.',
    edgeCases: ['A grid with no 0 at all: the answer is n², no flip needed.', 'A grid with no 1 at all: any flip gives an island of 1.', 'One island touching the 0 from two sides must be counted once.', 'A 1 × 1 grid, either 0 or 1: the answer is 1.'],
    mistakes: ['Adding the same island twice when it touches the 0 on two sides.', 'Forgetting the +1 for the flipped cell itself.', 'Returning 0 for an all-land grid because no flip was tried.', 'Flipping more than one cell by not undoing the trial flip in the brute force.'],
    hints: ['If you flip one 0, which islands does the new land join?', 'Could you compute each island\'s size once and reuse it for every 0?', 'What goes wrong if two sides of the 0 touch the same island?'],
    interview: 'Explain the two passes: component labelling with sizes, then scoring each 0 with a set of distinct neighbour labels. Give O(n²). Mention the all-land case, the de-duplication, and that union–find with sizes works equally well.',
  },
  examples: [
    { name: 'One flip joins two islands', raw: { grid: '1100\n1011\n0010\n1000' }, why: 'Flipping (1, 1) touches island #1 from two sides and island #2 from one, so it joins 3 + 3 + 1 = 7 cells. Island #1 must be added only once.' },
    { name: 'All land', raw: { grid: '111\n111\n111' }, why: 'There is no 0 to flip, so the whole 3 × 3 grid, 9 cells, is already the answer.' },
    { name: 'Single water cell', raw: { grid: '0' }, why: 'The smallest grid: flipping the only cell gives an island of 1.' },
    { name: 'Bridge between two singles', raw: { grid: '010\n000\n010' }, why: 'Flipping the centre joins the two single cells above and below it: 1 + 1 + 1 = 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, BIG_MAX);
    const lean = rand();
    return { grid: randomGrid(rand, { minR: n, maxR: n, minC: n, maxC: n, values: [0, 1], weights: [1 - lean * 0.8, 0.2 + lean * 0.8] }) };
  },
};

// ───────────────────────────── 420 Most stones removed with same row or column ─────────────────────────────

interface StonesIn {
  readonly stones: Cell[];
}

const STONES_MAX = 8;
const STONE_COORD = 9;

/** Independent check: label propagation (each stone takes the smallest label among stones in its row or column) until nothing changes. */
function stonesOracle({ stones }: StonesIn): number {
  const n = stones.length;
  const label = stones.map((_, i) => i);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const a = stones[i] as Cell;
        const b = stones[j] as Cell;
        if ((a[0] === b[0] || a[1] === b[1]) && (label[j] ?? 0) < (label[i] ?? 0)) {
          label[i] = label[j] ?? 0;
          changed = true;
        }
      }
    }
  }
  return n - new Set(label).size;
}

const stoneFn = N(1, 'Declares solve, which returns the largest number of stones that can be removed.', 'The playground and the tests call solve with the stone positions.', 'Destructuring names stones, a list of [row, col] positions, no two the same.', 'Only the count is asked for, not the order of removals.', 'Counting how much of a structure can be dismantled while each step stays legal.');
const stoneReturn = (line: number, how: string) => N(line, 'Returns the number of stones minus the number of groups.', 'Every group can be removed down to one last stone, so each group keeps exactly one.', how, 'Simulating the removals one by one is never needed once the groups are known.', 'Turning a component count into the answer of a puzzle.');

const stoneEdges = (stones: ReadonlyArray<Cell>): Edge[] => {
  const out: Edge[] = [];
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i] as Cell;
      const b = stones[j] as Cell;
      if (a[0] === b[0] || a[1] === b[1]) out.push([i, j]);
    }
  }
  return out;
};
const stoneList = (stones: ReadonlyArray<Cell>) => stones.map(([r, c], i) => `${S(i)}=(${S(r)},${S(c)})`).join(' ');

const stoneBrute: Approach<StonesIn, number> = {
  key: 'brute',
  name: 'Depth-first search over stones, comparing every pair for a shared row or column',
  idea: 'Treat each stone as a node, joined to every stone in the same row or column. Each connected group can be removed down to a single stone, so the answer is n − (number of groups). Count the groups with a depth-first search; finding a stone\'s neighbours means comparing it with every other stone, so the search costs O(n²).',
  listing: `function solve({ stones }) {
  const n = stones.length;
  const seen = new Array(n).fill(false);
  let groups = 0;
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    groups++;
    seen[s] = true;
    const stack = [s];
    while (stack.length > 0) {
      const i = stack.pop();
      for (let j = 0; j < n; j++) {
        if (seen[j] || (stones[j][0] !== stones[i][0] && stones[j][1] !== stones[i][1])) continue;
        seen[j] = true;
        stack.push(j);
      }
    }
  }
  return n - groups;
}`,
  syntaxLines: [16, 17, 18, 20],
  notes: [
    stoneFn,
    N(2, 'Reads the number of stones.', 'The loops below run over stone indices 0 to n − 1.', 'The length of the stones array.', 'Reading the length inside every loop condition would work the same.', 'Caching a size used several times.'),
    N(3, 'Creates a "seen" flag per stone, all false.', 'Every stone must be put in exactly one group.', 'new Array(n).fill(false).', 'A Set of indices would work equally well.', 'Visited flags for a graph search.'),
    N(4, 'Starts the group count at zero.', 'The answer is n minus the number of groups.', 'A let counter increased once per new group.', 'Collecting the groups themselves is not needed; only their count matters.', 'Counting connected components.'),
    N(5, 'Tries every stone as the start of a new group.', 'Groups that are not linked to each other must each be found.', 's runs from 0 to n − 1.', 'Starting only from stone 0 would miss every other group.', 'The outer loop of a component count.'),
    N(6, 'Skips stones already placed in a group.', 'A seen stone was reached from an earlier start; it must not start a second group.', 'continue moves to the next s.', 'Without this check every stone would count as its own group.', 'Avoiding double-counting components.'),
    N(7, 'Counts a new group.', 'Stone s was not reachable from any earlier group.', 'The ++ operator on groups.', 'Counting after the search would be equivalent.', 'Counting components as they are discovered.'),
    N(8, 'Marks the starting stone as seen.', 'It must not be pushed again by its own neighbours.', 'Sets seen[s] to true.', 'Marking at push time keeps each stone on the stack once.', 'Visited flags in a search.'),
    N(9, 'Puts the starting stone on a stack.', 'Stones on the stack still need their neighbours found.', 'An array holding the index s.', 'A queue gives breadth-first order; the group is the same.', 'Iterative depth-first search.'),
    N(10, 'Keeps searching while a stone waits on the stack.', 'An empty stack means the whole group has been found.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a graph search.'),
    N(11, 'Takes the most recently pushed stone.', 'Its neighbours (same row or column) are found next.', 'pop removes and returns the last index.', 'shift would make it breadth first.', 'Stack-based search.'),
    N(12, 'Compares stone i with every stone j.', 'Neighbours are not stored anywhere; they must be found by comparing positions.', 'j runs over all n stones: this inner loop is why the search costs O(n²).', 'Indexing stones by row and by column (or the union–find on lines) removes the full scan.', 'Finding neighbours without an adjacency list.'),
    N(13, 'Skips stones already seen and stones sharing neither the row nor the column.', 'Only an unseen stone on the same row or the same column joins this group.', 'Two inequality tests joined by && mean "different row and different column"; continue moves on.', 'Building a full edge list first would cost the same O(n²) and more memory.', 'Neighbour tests by a shared attribute.'),
    N(14, 'Marks the stone as seen.', 'It belongs to this group and must not be pushed again.', 'Sets seen[j] to true.', 'Marking at push time keeps duplicates off the stack.', 'Visited flags in a search.'),
    N(15, 'Pushes the stone so its own row and column get explored.', 'The group may continue through it to more stones.', 'push appends the index.', 'Recursing here would be the recursive form.', 'Growing a search frontier.'),
    stoneReturn(19, 'Subtracts the group count from n.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each stone is popped once and compared with all n stones. The flags and the stack hold at most n entries.' },
  run({ stones }, t) {
    const n = stones.length;
    const edges = stoneEdges(stones);
    const seen = new Array<boolean>(n).fill(false);
    let stack: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () => graphViz(n, edges, { current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: stack, frontierLabel: 'Stack (top last)', edge });
    t.emit('n', 2, `${S(n)} stone(s): ${stoneList(stones)}. Lines join stones that share a row or column.`, pic(), [['n', n]]);
    t.emit('seen', 3, 'No stone is in a group yet.', pic(), [['seen', 'all false']]);
    let groups = 0;
    t.emit('groups', 4, 'groups = 0.', pic(), [['groups', 0]]);
    for (let s = 0; s < n; s++) {
      cur = s;
      edge = null;
      t.emit('start', 5, `Could stone ${S(s)} start a new group?`, pic(), [['s', s]]);
      t.emit('seen?', 6, seen[s] ? `Stone ${S(s)} is already in a group: skip it.` : `Stone ${S(s)} is in no group yet.`, pic(), [['seen[s]', seen[s] === true]]);
      if (seen[s]) continue;
      groups++;
      t.emit('groups', 7, `A new group: groups = ${S(groups)}.`, pic(), [['groups', groups]]);
      seen[s] = true;
      t.emit('mark', 8, `Mark stone ${S(s)} as seen.`, pic(), []);
      stack = [s];
      t.emit('stack', 9, `Put stone ${S(s)} on the stack.`, pic(), [['stack', arr(stack)]]);
      while (stack.length > 0) {
        const i = stack.pop() ?? 0;
        cur = i;
        edge = null;
        t.emit('pop', 11, `Pop stone ${S(i)} at (${S(stones[i]?.[0] ?? 0)}, ${S(stones[i]?.[1] ?? 0)}).`, pic(), [['i', i]]);
        t.emit('scan', 12, `Compare stone ${S(i)} with every stone.`, pic(), []);
        for (let j = 0; j < n; j++) {
          const a = stones[i] as Cell;
          const b = stones[j] as Cell;
          const shares = a[0] === b[0] || a[1] === b[1];
          edge = j !== i && shares ? [i, j] : null;
          const skip = seen[j] === true || !shares;
          t.emit('cmp', 13, seen[j] ? `Stone ${S(j)} is already seen.` : !shares ? `Stone ${S(j)} shares neither row nor column with stone ${S(i)}.` : `Stone ${S(j)} shares ${a[0] === b[0] ? `row ${S(a[0])}` : `column ${S(a[1])}`}: same group.`, pic(), [['j', j]]);
          if (skip) continue;
          seen[j] = true;
          t.emit('mark', 14, `Mark stone ${S(j)} as seen.`, pic(), []);
          stack.push(j);
          t.emit('push', 15, `Push stone ${S(j)}.`, pic(), [['stack', arr(stack)]]);
        }
      }
      edge = null;
      t.emit('empty', 10, `The stack is empty: group ${S(groups)} is complete.`, pic(), [['groups', groups]]);
    }
    cur = null;
    t.emit('return', 19, `${S(n)} stone(s) in ${S(groups)} group(s): ${S(n - groups)} can be removed.`, pic(), [['result', n - groups]]);
    return n - groups;
  },
};

export const mostStonesRemoved: AlgorithmDef<StonesIn, number> = {
  id: 'most-stones-removed',
  title: 'Most stones removed with same row or column',
  source: credit(365, 'Most stones removed with same row or column', 420, 'most-stones-removed-with-same-row-or-column'),
  family: 'graph',
  catalogueIds: ['t0365'],
  fields: [{ name: 'stones', label: 'Stones', hint: `Positions as "row col", like 2 5, separated by commas or new lines. 1 to ${S(STONES_MAX)} stones, rows and columns 0 to ${S(STONE_COORD)}, no two in the same place.`, multiline: true }],
  limits: `1–${S(STONES_MAX)} stones with rows and columns from 0 to ${S(STONE_COORD)}, all positions different. (The original allows 1000 stones with coordinates up to 10⁴; this size keeps every comparison visible.)`,
  parse(raw) {
    const p = parseCells(raw['stones'], 'stones', STONE_COORD + 1, STONE_COORD + 1, STONES_MAX);
    if (!p.ok) return p;
    const keys = p.input.map(([r, c]) => `${S(r)} ${S(c)}`);
    const dup = keys.find((k, i) => keys.indexOf(k) !== i);
    if (dup !== undefined) return err('stones', `Two stones are at ${dup}; every position may hold one stone.`);
    return { ok: true, input: { stones: p.input } };
  },
  optimalName: 'Union–find over rows and columns: each stone joins its row to its column',
  approaches: [stoneBrute],
  listing: `function solve({ stones }) {
  const parent = new Map();
  const find = (x) => {
    if (!parent.has(x)) parent.set(x, x);
    if (parent.get(x) !== x) parent.set(x, find(parent.get(x)));
    return parent.get(x);
  };
  for (const [r, c] of stones) {
    const a = find('r' + r), b = find('c' + c);
    if (a !== b) parent.set(a, b);
  }
  let groups = 0;
  for (const [key, p] of parent) {
    if (key === p) groups++;
  }
  return stones.length - groups;
}`,
  syntaxLines: [7, 11, 15, 17],
  notes: [
    stoneFn,
    N(2, 'Creates the parent map for union–find over lines, not stones.', 'A stone links its row to its column; stones on a shared line end up in one tree.', 'A Map keyed by strings like "r3" (row 3) and "c3" (column 3); a key is added the first time it is used.', 'Union–find over stone indices also works but needs the O(n²) pair comparison again.', 'Disjoint sets whose members appear only as they are mentioned.'),
    N(3, 'Defines find, which returns the root of a row or column key.', 'Two keys are connected exactly when their roots are equal.', 'An arrow function with three steps: create if new, compress the path, return the root.', 'An array with an offset for columns (col + 10001) is the usual alternative to string keys.', 'The query half of union–find.'),
    N(4, 'Adds a key the first time it is seen, as its own root.', 'Only rows and columns that hold a stone take part; the rest never appear.', 'Map.has then Map.set(x, x).', 'Pre-filling every possible row and column would also count empty lines as groups.', 'Lazily creating disjoint-set members.'),
    N(5, 'Points x straight at its root when x is not a root.', 'Path compression: later finds on x reach the root in one step.', 'Recursively finds the root of x\'s parent and stores it as x\'s parent.', 'Leaving the path as it is keeps the answer right but can make finds slower.', 'Path compression in union–find.'),
    N(6, 'Returns the root of x.', 'After line 5, x\'s parent is the root (or x itself).', 'It reads the stored parent with Map.get(x).', 'Returning x would be wrong for any non-root.', 'Answering the find query.'),
    N(8, 'Walks the stones.', 'Each stone ties its row and its column together.', 'Destructuring names the stone\'s row r and column c.', 'The stones\' order does not change the groups.', 'Processing each record once.'),
    N(9, 'Finds the roots of the stone\'s row and of its column.', 'The stone connects every stone on its row with every stone on its column.', 'The "r" and "c" prefixes keep row 3 and column 3 apart: they are different lines.', 'Using plain numbers for both would wrongly join row k with column k.', 'Mapping two kinds of item into one key space.'),
    N(10, 'Joins the row\'s tree and the column\'s tree if they differ.', 'After this, all stones on that row and that column share one root.', 'parent.set(a, b) hangs root a under root b; equal roots need nothing.', 'Union by size would keep trees shallower; path compression is enough here.', 'The union step of union–find.'),
    N(12, 'Starts the group count at zero.', 'Each remaining root is one group of connected stones.', 'A let counter that line 14 increases.', 'Counting roots is the same as counting the trees of the forest.', 'Counting components after all unions.'),
    N(13, 'Walks every row and column key that holds a stone.', 'Every group has exactly one root among them.', 'for...of over the Map gives [key, parent] pairs.', 'Walking the stones instead would need a Set of their roots.', 'Iterating a dictionary\'s entries.'),
    N(14, 'Counts the key if it is its own parent, that is, a root.', 'One root per group.', 'Compares key with its stored parent.', 'Calling find on each key and collecting a Set of roots gives the same count.', 'Counting the trees of a disjoint-set forest.'),
    stoneReturn(16, 'Subtracts the root count from stones.length.'),
  ],
  complexity: { time: 'O(n × α(n))', space: 'O(n)', reason: 'Each stone makes two finds and at most one union, each almost O(1) with path compression (α is the very slow-growing inverse Ackermann function, with union by size). The map holds at most 2n keys.' },
  run({ stones }, t) {
    const parent = new Map<string, string>();
    let hot: string | null = null;
    let found: boolean | null = null;
    let marks: Record<string, number> = {};
    const pic = (): Viz => hashViz(stones.map((_, i) => i), [...parent], { marks, highlight: Object.values(marks), hot, found });
    t.emit('init', 2, `The parent map starts empty. Stones: ${stoneList(stones)}.`, pic(), [['parent', '{}']]);
    t.emit('def', 3, 'find(x) adds x if new, shortens its path, and returns its root.', pic(), []);
    const find = (x: string): string => {
      hot = x;
      const isNew = !parent.has(x);
      if (isNew) parent.set(x, x);
      found = !isNew;
      t.emit('add', 4, isNew ? `${x} is new: it becomes its own root.` : `${x} is already in the map.`, pic(), [['x', x]]);
      const p = parent.get(x) ?? x;
      if (p !== x) {
        t.emit('climb', 5, `${x} points to ${p}, not to itself: find ${p}'s root first.`, pic(), [['x', x]]);
        const root = find(p);
        parent.set(x, root);
        hot = x;
        t.emit('compress', 5, `Point ${x} straight at the root ${root}.`, pic(), [['parent[x]', root]]);
      } else {
        t.emit('root', 5, `${x} is its own parent: it is a root.`, pic(), [['x', x]]);
      }
      const root = parent.get(x) ?? x;
      t.emit('return', 6, `find(${x}) = ${root}.`, pic(), [['root', root]]);
      return root;
    };
    for (const [k, [r, c]] of stones.entries()) {
      marks = { stone: k };
      hot = null;
      found = null;
      t.emit('stone', 8, `Stone ${S(k)} at row ${S(r)}, column ${S(c)}.`, pic(), [['r', r], ['c', c]]);
      const a = find(`r${S(r)}`);
      const b = find(`c${S(c)}`);
      t.emit('roots', 9, `Row r${S(r)} has root ${a}; column c${S(c)} has root ${b}.`, pic(), [['a', a], ['b', b]]);
      if (a !== b) parent.set(a, b);
      hot = a;
      found = null;
      t.emit('union', 10, a !== b ? `Different roots: hang ${a} under ${b}.` : `Same root ${a}: this row and column are already connected.`, pic(), [['parent', S(parent.size)]]);
    }
    marks = {};
    hot = null;
    let groups = 0;
    t.emit('groups', 12, 'Count the roots: groups = 0.', pic(), [['groups', 0]]);
    for (const [key, p] of parent) {
      hot = key;
      found = key === p;
      t.emit('entry', 13, `Key ${key} has parent ${p}.`, pic(), [['key', key]]);
      if (key === p) groups++;
      t.emit('root?', 14, key === p ? `${key} is a root: groups = ${S(groups)}.` : `${key} is not a root.`, pic(), [['groups', groups]]);
    }
    hot = null;
    found = null;
    const out = stones.length - groups;
    t.emit('return', 16, `${S(stones.length)} stone(s) in ${S(groups)} group(s): ${S(out)} can be removed.`, pic(), [['result', out]]);
    return out;
  },
  oracle: stonesOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'Stones sit at distinct grid positions. You may remove a stone if another stone that is still on the board shares its row or its column. Removing stones one at a time this way, what is the largest number you can remove?',
    inputFormat: `1 to ${S(STONES_MAX)} stones as "row col" pairs (0 to ${S(STONE_COORD)}), separated by commas or new lines; no two stones in the same place.`,
    outputFormat: 'One number: the most stones that can be removed.',
    intuition: 'Join two stones when they share a row or a column. Inside one connected group you can always remove stones from the far ends inwards until one stone is left, and no stone of a group can ever help another group. So the answer is the number of stones minus the number of groups.',
    bruteForce: 'Build the "shares a line" relation by comparing every pair of stones and count the groups with depth-first search: O(n²) time. Simulating removals directly is far worse, because the order of removals matters.',
    optimal: 'Union–find over the lines themselves: each stone unites its row ("r" + row) with its column ("c" + col). Stones on a common line end up under one root. Count the roots among the lines that were used; the answer is n − roots. Nearly O(n) time.',
    edgeCases: ['A single stone: nothing can be removed, the answer is 0.', 'No two stones share a line: every stone is its own group, the answer is 0.', 'A stone at row k and another at column k are not connected: row k and column k are different lines.', 'A long chain linked alternately by rows and columns is one group, removable down to one stone.'],
    mistakes: ['Using the same key for row k and column k, which links unrelated stones.', 'Trying to simulate removals greedily, where a bad order strands stones.', 'Counting roots over all possible rows and columns instead of only the ones holding stones.', 'Answering the number of groups instead of n minus it.'],
    hints: ['Which stones can never be removed, no matter what you do?', 'If two stones share a row, are they in the same "group"? What about a stone that shares a column with one of them?', 'Instead of joining stones to stones, could each stone join its row to its column?'],
    interview: 'Reduce it to connected components: answer = n − components. Offer DFS over pairs (O(n²)) and then union–find over rows and columns with distinct keys (nearly linear). Explain why every component can be cleared down to one stone (remove in reverse DFS order).',
  },
  examples: [
    { name: 'A chain plus a loner', raw: { stones: '0 0, 0 3, 2 3, 2 1, 4 4, 0 1' }, why: 'The first four stones and (0, 1) link through rows and columns into one group of 5; (4, 4) is alone. 6 − 2 = 4. The last stone finds its row and column already joined.' },
    { name: 'Single stone', raw: { stones: '3 7' }, why: 'The smallest case: one stone, one group, nothing to remove.' },
    { name: 'Row 2 is not column 2', raw: { stones: '1 2, 2 5' }, why: 'One stone is in column 2 and the other in row 2, which are different lines, so neither can be removed. A key without the r/c prefix would join them wrongly.' },
    { name: 'Nobody shares', raw: { stones: '0 0, 1 1, 2 2' }, why: 'Three stones on a diagonal: three groups, answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, STONES_MAX);
    const span = randInt(rand, 1, 4);
    const seen = new Set<string>();
    const out: string[] = [];
    const room = (span + 1) * (span + 1);
    while (out.length < Math.min(n, room)) {
      const k = `${S(randInt(rand, 0, span))} ${S(randInt(rand, 0, span) + (rand() < 0.2 ? 5 : 0))}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(k);
    }
    return { stones: out.join(', ') };
  },
};

// ───────────────────────────── 421 Kosaraju's algorithm (strongly connected components) ─────────────────────────────

const SCC_MAX_N = 7;
const SCC_MAX_E = 10;
const sccInput = graphInput({ maxN: SCC_MAX_N, maxEdges: SCC_MAX_E, directed: true });

/** Independent check: transitive closure by Floyd–Warshall, then count classes of mutually reachable nodes. */
function sccOracle({ n, edges }: GraphIn): number {
  const r = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
  for (const [u, v] of edges) (r[u] as boolean[])[v] = true;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (r[i]?.[k] && r[k]?.[j]) (r[i] as boolean[])[j] = true;
      }
    }
  }
  const classes = new Set<string>();
  for (let i = 0; i < n; i++) classes.add(Array.from({ length: n }, (_, j) => (r[i]?.[j] && r[j]?.[i] ? '1' : '0')).join(''));
  return classes.size;
}

const sccFn = N(1, 'Declares solve, which returns how many strongly connected components the directed graph has.', 'The playground and the tests call solve with the node count and the directed edge list.', 'Destructuring names n (nodes 0 to n − 1) and edges (the [u, v] arrows from u to v).', 'Only the count is returned, as in the original; the components themselves are a small extension.', 'Finding groups of mutually reachable states, pages or services in a directed network.');

const sccBrute: Approach<GraphIn, number> = {
  key: 'brute',
  name: 'Search from every node, then group nodes that reach each other both ways',
  idea: 'Two nodes are in the same strongly connected component exactly when each can reach the other. So run a search from every node to learn what it reaches (V searches of O(V + E)), then sweep the nodes: each node not yet placed starts a new component and takes every node it reaches that also reaches it back. O(V × (V + E)) time and O(V²) space.',
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const reach = [];
  for (let s = 0; s < n; s++) {
    const seen = new Array(n).fill(false);
    seen[s] = true;
    const stack = [s];
    while (stack.length > 0) {
      const u = stack.pop();
      for (const v of adj[u]) {
        if (seen[v]) continue;
        seen[v] = true;
        stack.push(v);
      }
    }
    reach.push(seen);
  }
  const done = new Array(n).fill(false);
  let count = 0;
  for (let u = 0; u < n; u++) {
    if (done[u]) continue;
    count++;
    for (let v = 0; v < n; v++) {
      if (reach[u][v] && reach[v][u]) done[v] = true;
    }
  }
  return count;
}`,
  syntaxLines: [15, 16, 18, 26, 27, 29],
  notes: [
    sccFn,
    N(2, 'Creates one empty list of outgoing neighbours per node.', 'Each search needs to know where the arrows from a node lead.', 'Array.from with a function makes n separate arrays; fill([]) would share one.', 'Scanning the edge list at every step of every search would cost O(E) per node.', 'Turning an edge list into adjacency lists.'),
    N(3, 'Records every arrow u → v in u\'s list only.', 'The graph is directed: v is reachable from u, not the other way round.', 'One for...of over the edges, pushing v onto adj[u].', 'Adding the reverse arrow would merge components that are not strongly connected.', 'Building directed adjacency lists.'),
    N(4, 'Starts the reachability table empty.', 'Row s will say which nodes the search from s reached.', 'An array that will hold one boolean row per node.', 'Storing only the components would need the both-ways test anyway.', 'Precomputing a reachability matrix.'),
    N(5, 'Runs one search from every node.', 'Each node\'s reach set is needed to test "both ways" later.', 's runs from 0 to n − 1.', 'Kosaraju\'s two passes replace these V searches with two.', 'All-sources reachability.'),
    N(6, 'Makes fresh "seen" flags for this search.', 'Each search starts clean and its flags become row s of the table.', 'new Array(n).fill(false).', 'Sharing flags between searches would lose the per-start answer.', 'Independent searches from each start.'),
    N(7, 'Marks the start as reached.', 'Every node reaches itself, which keeps it in its own component.', 'Sets seen[s] to true.', 'Leaving it false would make a lone node fail the both-ways test with itself.', 'Treating reachability as reflexive.'),
    N(8, 'Puts the start on the stack.', 'Nodes on the stack still need their arrows followed.', 'An array holding s.', 'A queue would reach the same set of nodes.', 'Iterative depth-first search.'),
    N(9, 'Keeps searching while a node waits on the stack.', 'An empty stack means everything reachable from s has been found.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a graph search.'),
    N(10, 'Takes the most recently pushed node.', 'Its outgoing arrows are followed next.', 'pop removes and returns the last element.', 'shift would make it breadth first.', 'Stack-based search.'),
    N(11, 'Walks the arrows leaving u.', 'Each one leads to a node that s can reach.', 'for...of over adj[u] in edge order.', 'Checking every node for an arrow from u would cost O(V) per node.', 'Expanding a node in a search.'),
    N(12, 'Skips nodes already reached.', 'They are already counted and their arrows are already queued.', 'continue moves to the next arrow.', 'Without it, a cycle would make the search loop forever.', 'Cycle-safe graph walks.'),
    N(13, 'Marks the node as reachable from s.', 'This is the fact the table records.', 'Sets seen[v] to true.', 'Marking at push time keeps each node on the stack once.', 'Visited flags in a search.'),
    N(14, 'Pushes the node to follow its arrows too.', 'Nodes reachable from v are reachable from s.', 'push appends v to the stack.', 'Recursing here would be the recursive form.', 'Growing a search frontier.'),
    N(17, 'Stores the finished flags as row s of the table.', 'reach[s][v] now answers "can s reach v?".', 'push appends the seen array.', 'Copying is not needed: a fresh array is made for every s.', 'Saving one row of a reachability matrix.'),
    N(19, 'Creates a "placed" flag per node.', 'Each node belongs to exactly one component.', 'new Array(n).fill(false).', 'Storing a component number per node would let you list the components too.', 'Assigning items to groups once.'),
    N(20, 'Starts the component count at zero.', 'Each unplaced node found next starts a new component.', 'A let counter increased by line 23.', 'Counting distinct reach-row pairs is another way to get the same number.', 'Counting components.'),
    N(21, 'Walks the nodes in order.', 'The first unplaced node of each component starts it.', 'u runs from 0 to n − 1.', 'Any order finds the same components.', 'Sweeping items to group them.'),
    N(22, 'Skips nodes already placed in a component.', 'Each component must be counted once.', 'continue moves to the next u.', 'Without it, every node would start its own component.', 'Avoiding double counting.'),
    N(23, 'Counts a new component.', 'Node u is in no component found so far.', 'The ++ operator on count.', 'Recording u as the component\'s leader would let you name it.', 'Counting components as they are found.'),
    N(24, 'Compares u with every node v.', 'Any node in u\'s component must be found and placed.', 'v runs from 0 to n − 1.', 'Only nodes u reaches can qualify, but the table lookup is O(1) anyway.', 'Pairwise comparison against one item.'),
    N(25, 'Places v in u\'s component if u reaches v and v reaches u.', 'Mutual reachability is exactly the definition of a strongly connected component.', 'Two table lookups joined by &&.', 'Testing only one direction would merge nodes that are merely downstream.', 'The core test of strong connectivity.'),
    N(28, 'Returns the number of components.', 'Every node has been placed in exactly one.', 'The count variable.', 'Returning the done flags would say nothing useful.', 'Reporting a component count.'),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V²)', reason: 'V searches of O(V + E) each fill a V × V reachability table; the sweep then makes O(V²) lookups.' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    let cur: number | null = null;
    let edge: Edge | null = null;
    let seen = new Array<boolean>(n).fill(false);
    let stack: number[] = [];
    const pic = (label = 'Stack (top last)') => graphViz(n, edges, { directed: true, current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: stack, frontierLabel: label, edge });
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s).`, pic(), []);
    for (const [u, v] of edges) {
      adj[u]?.push(v);
      edge = [u, v];
      t.emit('push', 3, `Arrow ${S(u)} → ${S(v)}: add ${S(v)} to node ${S(u)}'s list.`, pic(), [['adj', adj.map((l) => arr(l)).join(' ')]]);
    }
    edge = null;
    if (edges.length === 0) t.emit('push', 3, 'There are no arrows: every list stays empty.', pic(), []);
    const reach: boolean[][] = [];
    t.emit('reach', 4, 'The reachability table starts empty.', pic(), [['rows', 0]]);
    for (let s = 0; s < n; s++) {
      cur = s;
      stack = [];
      seen = new Array<boolean>(n).fill(false);
      t.emit('start', 5, `Which nodes can node ${S(s)} reach?`, pic(), [['s', s]]);
      t.emit('fresh', 6, `Fresh flags for the search from ${S(s)}.`, pic(), []);
      seen[s] = true;
      t.emit('self', 7, `Node ${S(s)} reaches itself.`, pic(), []);
      stack = [s];
      t.emit('stack', 8, `Put node ${S(s)} on the stack.`, pic(), [['stack', arr(stack)]]);
      while (stack.length > 0) {
        const u = stack.pop() ?? 0;
        cur = u;
        edge = null;
        t.emit('pop', 10, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        t.emit('arrows', 11, (adj[u] ?? []).length > 0 ? `Follow the arrows from ${S(u)} to ${(adj[u] ?? []).join(', ')}.` : `Node ${S(u)} has no outgoing arrows.`, pic(), []);
        for (const v of adj[u] ?? []) {
          edge = [u, v];
          t.emit('seen?', 12, seen[v] ? `Node ${S(v)} is already reached: skip it.` : `Node ${S(v)} is newly reached.`, pic(), [['v', v]]);
          if (seen[v]) continue;
          seen[v] = true;
          t.emit('mark', 13, `Node ${S(s)} can reach node ${S(v)}.`, pic(), []);
          stack.push(v);
          t.emit('push', 14, `Push node ${S(v)}.`, pic(), [['stack', arr(stack)]]);
        }
      }
      edge = null;
      cur = s;
      t.emit('empty', 9, `The stack is empty: node ${S(s)} reaches ${seen.flatMap((f, i) => (f ? [i] : [])).join(', ')}.`, pic(), []);
      reach.push(seen);
      t.emit('row', 17, `Store row ${S(s)} of the table.`, pic(), [['reach[s]', seen.map((f) => (f ? 1 : 0)).join('')]]);
    }
    const done = new Array<boolean>(n).fill(false);
    stack = [];
    seen = done;
    cur = null;
    t.emit('done', 19, 'No node is placed in a component yet.', pic(), []);
    let count = 0;
    t.emit('count', 20, 'count = 0 components so far.', pic(), [['count', 0]]);
    for (let u = 0; u < n; u++) {
      cur = u;
      t.emit('u', 21, `Look at node ${S(u)}.`, pic(), [['u', u]]);
      t.emit('done?', 22, done[u] ? `Node ${S(u)} is already in a component.` : `Node ${S(u)} is in no component yet.`, pic(), [['done[u]', done[u] === true]]);
      if (done[u]) continue;
      count++;
      t.emit('count', 23, `Component ${S(count)} starts with node ${S(u)}.`, pic(), [['count', count]]);
      t.emit('scan', 24, `Test every node against node ${S(u)}.`, pic(), []);
      for (let v = 0; v < n; v++) {
        const both = reach[u]?.[v] === true && reach[v]?.[u] === true;
        if (both) done[v] = true;
        t.emit('both', 25, both ? `${S(u)} and ${S(v)} reach each other: ${S(v)} joins component ${S(count)}.` : `${S(u)} and ${S(v)} do not reach each other both ways.`, pic(), [['v', v]]);
      }
    }
    cur = null;
    t.emit('return', 28, `There are ${S(count)} strongly connected component(s).`, pic(), [['result', count]]);
    return count;
  },
};

export const kosarajuScc: AlgorithmDef<GraphIn, number> = {
  id: 'kosaraju-scc',
  title: "Kosaraju's algorithm",
  source: credit(212, "Kosaraju's algorithm", 421, "kosaraju's-algorithm"),
  family: 'graph',
  catalogueIds: ['t0212'],
  ...sccInput,
  limits: `1–${S(SCC_MAX_N)} nodes, 0–${S(SCC_MAX_E)} directed (from-to) edges, no self-loops or repeated edges. (The original allows large graphs; this size keeps the brute force's V searches visible.)`,
  optimalName: "Kosaraju's algorithm: finish order on the graph, then searches on the reversed graph",
  approaches: [sccBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  const radj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    radj[v].push(u);
  }
  const seen = new Array(n).fill(false);
  const order = [];
  const dfs1 = (u) => {
    seen[u] = true;
    for (const v of adj[u]) if (!seen[v]) dfs1(v);
    order.push(u);
  };
  for (let u = 0; u < n; u++) if (!seen[u]) dfs1(u);
  seen.fill(false);
  const dfs2 = (u) => {
    seen[u] = true;
    for (const v of radj[u]) if (!seen[v]) dfs2(v);
  };
  let count = 0;
  while (order.length > 0) {
    const u = order.pop();
    if (seen[u]) continue;
    count++;
    dfs2(u);
  }
  return count;
}`,
  syntaxLines: [7, 14, 20, 27, 29],
  notes: [
    sccFn,
    N(2, 'Creates the outgoing lists of the graph.', 'The first pass walks the arrows forwards.', 'Array.from with a function makes n separate arrays.', 'An edge-list scan per node would cost O(E) each time.', 'Turning an edge list into adjacency lists.'),
    N(3, 'Creates the outgoing lists of the reversed graph.', 'The second pass walks every arrow backwards.', 'A second set of n empty arrays.', 'Reversing on the fly would need a scan of all edges per node.', 'Building the transpose of a directed graph.'),
    N(4, 'Walks every arrow once.', 'Each arrow goes into both lists, in opposite directions.', 'Destructuring names the tail u and the head v.', 'Two separate loops would do the same work twice.', 'Loading a graph and its transpose together.'),
    N(5, 'Records u → v in the forward lists.', 'Pass one follows arrows as given.', 'push v onto adj[u].', 'Typed order decides the order the first search visits.', 'Directed adjacency lists.'),
    N(6, 'Records v → u in the reversed lists.', 'Reversing every arrow keeps each strongly connected component intact but cuts the arrows between components the other way.', 'push u onto radj[v].', 'This reversal is the whole trick of Kosaraju\'s second pass.', 'Building a transposed graph.'),
    N(8, 'Creates the visited flags, shared by both passes.', 'Each pass must visit every node exactly once.', 'new Array(n).fill(false); line 16 clears it for pass two.', 'Two separate arrays would work too.', 'Visited flags in a depth-first search.'),
    N(9, 'Starts the finish order empty.', 'A node is appended when its search finishes; the last to finish is a node from a "source" component.', 'An array used as a stack later (pop takes the last finisher first).', 'Recording start times instead would not give the guarantee pass two needs.', 'Recording finish order, as in a DFS-based topological sort.'),
    N(10, 'Defines dfs1, the first-pass depth-first search.', 'It visits everything reachable and records each node when it finishes.', 'A recursive arrow function.', 'An explicit stack works too but is harder to get finish times right.', 'Depth-first search with post-order recording.'),
    N(11, 'Marks u as visited.', 'No node is visited twice in this pass.', 'Sets seen[u] to true.', 'Marking before recursing prevents loops through cycles.', 'Visited flags in DFS.'),
    N(12, 'Recurses into every unvisited node u points to.', 'Everything reachable from u must finish before u does.', 'for...of over adj[u], calling dfs1 when the neighbour is unvisited.', 'Visiting neighbours in edge order keeps the run predictable.', 'The recursive step of DFS.'),
    N(13, 'Appends u to the order when its search finishes.', 'Finish order is what pass two needs: the last finisher lies in a component with no arrows coming in from other components.', 'push after the loop, so after all descendants.', 'Pushing before the loop (pre-order) breaks the guarantee.', 'Post-order traversal.'),
    N(15, 'Starts dfs1 from every node not yet visited.', 'The graph may be in several pieces; every node needs a finish time.', 'u runs from 0 to n − 1; unvisited nodes start a new search.', 'Starting only from node 0 would miss nodes it cannot reach.', 'Covering every component of a graph.'),
    N(16, 'Clears the visited flags for the second pass.', 'Pass two visits every node again, on the reversed graph.', 'fill(false) resets the same array.', 'A new array would do the same.', 'Reusing a visited array.'),
    N(17, 'Defines dfs2, the second-pass search on the reversed graph.', 'Started from the right node, it visits exactly one strongly connected component.', 'A recursive arrow function over radj.', 'It needs no finish order: it only marks nodes.', 'Flood-filling one component.'),
    N(18, 'Marks u as visited in pass two.', 'Visited nodes already belong to a counted component.', 'Sets seen[u] to true.', 'Storing a component id here would label the components too.', 'Visited flags in DFS.'),
    N(19, 'Recurses into every unvisited node that points to u in the original graph.', 'In the reversed graph a search cannot leave the current component, because the arrows that led out of it now point in.', 'for...of over radj[u], calling dfs2 for unvisited ones.', 'Searching the original graph here would leak into other components.', 'Searching a transposed graph.'),
    N(21, 'Starts the component count at zero.', 'Each search started in pass two finds one new component.', 'A let counter that line 25 increases.', 'Collecting the nodes of each search would list the components.', 'Counting components.'),
    N(22, 'Processes nodes from the last finisher to the first.', 'Decreasing finish order makes every search in pass two start in a component whose other members are all still unvisited.', 'while the order stack is not empty.', 'Any other start order can let a search spill into a component not yet counted.', 'Using finish times to order a second pass.'),
    N(23, 'Takes the node that finished latest among those left.', 'It belongs to a component that no remaining component can reach in the reversed graph.', 'pop removes the last element.', 'Reversing the array and walking it forwards is the same.', 'Consuming a stack.'),
    N(24, 'Skips nodes already swallowed by an earlier component.', 'Each component is counted once.', 'continue jumps to the next node.', 'Without it, the same component would be counted again.', 'Avoiding double counting.'),
    N(25, 'Counts a new component.', 'Node u is in none of the components found so far.', 'The ++ operator on count.', 'Recording u as its leader would let you name the component.', 'Counting as you discover.'),
    N(26, 'Visits the whole component of u on the reversed graph.', 'After this, all of its nodes are marked and will be skipped.', 'A single call, dfs2(u).', 'This is where pass two does its work.', 'Flood-filling one group.'),
    N(28, 'Returns the number of strongly connected components.', 'Every node has been placed in exactly one.', 'The count variable.', 'Returning the leaders would show which components exist.', 'Reporting a component count.'),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'Building both adjacency lists reads each edge twice; each pass visits every node once and follows every arrow once. The lists, the flags, the order and the recursion depth are O(V + E).' },
  run({ n, edges }, t) {
    const adj: number[][] = Array.from({ length: n }, () => []);
    const radj: number[][] = Array.from({ length: n }, () => []);
    const rev: Edge[] = edges.map(([u, v]) => [v, u]);
    let pass = 1;
    const seen = new Array<boolean>(n).fill(false);
    const order: number[] = [];
    const comp = new Array<number | null>(n).fill(null);
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () =>
      pass === 1
        ? graphViz(n, edges, { directed: true, current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: order, frontierLabel: 'Finish order (last = latest)', dist: Array.from({ length: n }, (_, i) => (order.includes(i) ? order.indexOf(i) + 1 : null)), edge })
        : graphViz(n, rev, { directed: true, current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: order, frontierLabel: 'Finish order still to process', dist: comp, edge });
    t.emit('adj', 2, `Make ${S(n)} empty forward list(s).`, pic(), []);
    t.emit('radj', 3, `Make ${S(n)} empty reversed list(s).`, pic(), []);
    for (const [u, v] of edges) {
      edge = [u, v];
      t.emit('edge', 4, `Arrow ${S(u)} → ${S(v)}.`, pic(), [['u', u], ['v', v]]);
      adj[u]?.push(v);
      t.emit('fwd', 5, `Forward: add ${S(v)} to node ${S(u)}'s list.`, pic(), [['adj', adj.map((l) => arr(l)).join(' ')]]);
      radj[v]?.push(u);
      t.emit('rev', 6, `Reversed: add ${S(u)} to node ${S(v)}'s list.`, pic(), [['radj', radj.map((l) => arr(l)).join(' ')]]);
    }
    edge = null;
    if (edges.length === 0) t.emit('edge', 4, 'There are no arrows: both sets of lists stay empty.', pic(), []);
    t.emit('seen', 8, 'No node is visited yet.', pic(), []);
    t.emit('order', 9, 'The finish order starts empty.', pic(), [['order', '[]']]);
    t.emit('def', 10, 'dfs1 visits everything reachable and records each node as it finishes.', pic(), []);
    const dfs1 = (u: number) => {
      seen[u] = true;
      cur = u;
      t.emit('visit', 11, `Visit node ${S(u)}.`, pic(), [['u', u]]);
      for (const v of adj[u] ?? []) {
        edge = [u, v];
        cur = u;
        t.emit('arrow', 12, seen[v] ? `Arrow ${S(u)} → ${S(v)}: node ${S(v)} is already visited.` : `Arrow ${S(u)} → ${S(v)}: go deeper into node ${S(v)}.`, pic(), [['v', v]]);
        if (!seen[v]) dfs1(v);
      }
      edge = null;
      order.push(u);
      cur = u;
      t.emit('finish', 13, `Node ${S(u)} is finished: it is number ${S(order.length)} in the finish order.`, pic(), [['order', arr(order)]]);
    };
    for (let u = 0; u < n; u++) {
      cur = u;
      t.emit('start', 15, seen[u] ? `Node ${S(u)} was already visited.` : `Node ${S(u)} is unvisited: start dfs1 there.`, pic(), [['u', u]]);
      if (!seen[u]) dfs1(u);
    }
    pass = 2;
    seen.fill(false);
    cur = null;
    t.emit('clear', 16, `Pass one is done, finish order ${arr(order)}. Clear the flags; the picture now shows the reversed arrows.`, pic(), [['order', arr(order)]]);
    let count = 0;
    t.emit('def', 17, 'dfs2 marks everything it can reach along reversed arrows.', pic(), []);
    const dfs2 = (u: number) => {
      seen[u] = true;
      comp[u] = count;
      cur = u;
      t.emit('visit', 18, `Node ${S(u)} joins component ${S(count)}.`, pic(), [['u', u]]);
      for (const v of radj[u] ?? []) {
        edge = [u, v];
        cur = u;
        t.emit('arrow', 19, seen[v] ? `Reversed arrow ${S(u)} → ${S(v)}: node ${S(v)} is already placed.` : `Reversed arrow ${S(u)} → ${S(v)}: node ${S(v)} is in the same component.`, pic(), [['v', v]]);
        if (!seen[v]) dfs2(v);
      }
      edge = null;
    };
    t.emit('count', 21, 'count = 0 components so far.', pic(), [['count', 0]]);
    while (order.length > 0) {
      cur = null;
      t.emit('loop', 22, `${S(order.length)} node(s) left in the finish order.`, pic(), [['order', arr(order)]]);
      const u = order.pop() ?? 0;
      cur = u;
      t.emit('pop', 23, `Take node ${S(u)}, the latest finisher left.`, pic(), [['u', u]]);
      t.emit('seen?', 24, seen[u] ? `Node ${S(u)} already belongs to a component: skip it.` : `Node ${S(u)} is not placed yet.`, pic(), [['seen[u]', seen[u] === true]]);
      if (seen[u]) continue;
      count++;
      t.emit('count', 25, `A new component: count = ${S(count)}.`, pic(), [['count', count]]);
      t.emit('call', 26, `Run dfs2 from node ${S(u)} on the reversed graph.`, pic(), []);
      dfs2(u);
    }
    cur = null;
    t.emit('return', 28, `There are ${S(count)} strongly connected component(s).`, pic(), [['result', count]]);
    return count;
  },
  oracle: sccOracle,
  format: (o) => S(o),
  teaching: {
    statement: 'A directed graph has n nodes numbered 0 to n − 1. A strongly connected component is a largest group of nodes in which every node can reach every other node by following arrows. Count the strongly connected components.',
    inputFormat: `n (1 to ${S(SCC_MAX_N)}), then up to ${S(SCC_MAX_E)} directed edges as pairs like 0-1 (from-to). No self-loops or repeated edges.`,
    outputFormat: 'One number: how many strongly connected components the graph has.',
    intuition: 'Squash every component into a single node and the graph becomes acyclic. A depth-first search finishes the nodes of a "downstream" component before those of the component that points into it, so the very last node to finish sits in a component nobody else reaches. Reverse every arrow: from that node, a search now cannot leave its component, so it marks exactly that component. Repeat in decreasing finish order.',
    bruteForce: 'Search from every node to build a full reachability table, then group nodes that reach each other both ways. O(V × (V + E)) time and O(V²) space.',
    optimal: "Kosaraju's algorithm: (1) DFS the graph, pushing each node when it finishes; (2) reverse all arrows; (3) pop nodes in decreasing finish time and, for each unvisited one, run a DFS on the reversed graph: everything it reaches is one component. Two passes: O(V + E).",
    edgeCases: ['A graph with no arrows: every node is its own component, so the answer is n.', 'A single node: one component.', 'A chain a → b → c: three components, because no arrow leads back.', 'A graph in several disconnected pieces: pass one must start from every unvisited node.'],
    mistakes: ['Running the second pass on the original graph instead of the reversed one.', 'Recording a node when its search starts instead of when it finishes.', 'Processing the second pass in increasing finish order.', 'Starting pass one only from node 0 and missing unreachable nodes.'],
    hints: ['When can two nodes be put in the same group? What must hold in both directions?', 'In a depth-first search, which node finishes last, and what can you say about its component?', 'What happens to the arrows between components if you reverse every arrow?'],
    interview: "Define SCCs, give Kosaraju's three steps and O(V + E), and explain why decreasing finish time plus the reversed graph confines each second-pass search to one component. Mention Tarjan's one-pass algorithm with low-link values as the alternative.",
  },
  examples: [
    { name: 'A triangle, a pair and a feeder', raw: { n: '6', edges: '0-1, 1-2, 2-0, 2-3, 3-4, 4-3, 5-4' }, why: 'Nodes 0, 1 and 2 form a cycle; 3 and 4 point at each other; node 5 only points in. Three components.' },
    { name: 'Single node', raw: { n: '1', edges: '' }, why: 'The smallest graph: one node is one component.' },
    { name: 'One-way chain', raw: { n: '4', edges: '3-2, 2-1, 1-0' }, why: 'Every node reaches the ones after it, but nothing comes back, so each node is its own component: 4.' },
    { name: 'Separate pieces', raw: { n: '5', edges: '0-1, 1-0, 3-4, 4-3' }, why: 'Two two-node cycles and a lone node 2 that no arrow touches: 3 components, and pass one must restart twice.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: SCC_MAX_N, maxEdges: SCC_MAX_E, directed: true, density: 0.1 + rand() * 0.25 }),
};

// ───────────────────────────── 422 Bridges in a graph ─────────────────────────────

const CUT_MAX_N = 7;
const CUT_MAX_E = 9;
const cutBase = graphInput({ maxN: CUT_MAX_N, maxEdges: CUT_MAX_E, directed: false });
const cutLimits = `1–${S(CUT_MAX_N)} nodes, 0–${S(CUT_MAX_E)} undirected edges, no self-loops or repeated edges. The original promises one connected graph; here it may also come in several pieces, which every approach handles. (The original allows 10⁴ nodes and edges; this size keeps the brute force's repeated searches visible.)`;

/** Number of connected pieces of the graph, ignoring the edge at index `skipEdge` and the node `skipNode`, by repeated relabelling. */
function pieces(n: number, edges: ReadonlyArray<Edge>, skipEdge: number, skipNode: number): number {
  const label = Array.from({ length: n }, (_, i) => i);
  let changed = true;
  while (changed) {
    changed = false;
    edges.forEach(([u, v], i) => {
      if (i === skipEdge || u === skipNode || v === skipNode) return;
      const m = Math.min(label[u] ?? 0, label[v] ?? 0);
      if (label[u] !== m || label[v] !== m) {
        label[u] = m;
        label[v] = m;
        changed = true;
      }
    });
  }
  return new Set(label.filter((_, i) => i !== skipNode)).size;
}

const bridgeText = (bs: ReadonlyArray<ReadonlyArray<number>>) => (bs.length === 0 ? 'none' : bs.map(([a, b]) => `${S(a ?? 0)}-${S(b ?? 0)}`).join(', '));

const brFn = N(1, 'Declares solve, which returns every bridge of the undirected graph, sorted.', 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (nodes 0 to n − 1) and edges (the [u, v] pairs).', 'Each bridge is returned as [smaller, larger] so the answer has one fixed form.', 'Finding single points of failure in a network: links whose loss splits it.');
const edgeIdxNotes = [
  N(2, 'Creates one empty neighbour list per node.', 'The searches below walk from a node to its neighbours.', 'Array.from with a function makes n separate arrays.', 'fill([]) would share one array between all nodes.', 'Turning an edge list into adjacency lists.'),
  N(3, 'Walks the edges together with their index i.', 'Each list entry remembers which edge it came from, so one particular edge can be ignored or recognised later.', 'forEach passes the pair and its index; destructuring names the endpoints.', 'Remembering only the parent node fails when two nodes are joined by more than one edge.', 'Tagging edges with ids for later lookups.'),
  N(4, 'Adds [v, i] to u\'s list.', 'From u you can step to v along edge i.', 'push appends a two-item array.', 'Storing only v would lose the edge identity.', 'Edge-labelled adjacency lists.'),
  N(5, 'Adds [u, i] to v\'s list.', 'The graph is undirected: edge i can be walked both ways.', 'The mirror of the line above.', 'A directed version would leave this line out.', 'Two-way links such as roads or cables.'),
];
const brSort = (line: number) => N(line, 'Sorts the bridges by first node, then by second node.', 'The original accepts any order; Odyssey fixes one so every answer can be compared exactly.', 'The comparator subtracts first nodes and, when they tie (0 is falsy), second nodes.', 'Sorting the input edges first would not help: the search finds bridges in visiting order.', 'Producing stable, comparable output.');
const brReturn = (line: number) => N(line, 'Returns the sorted list of bridges.', 'Each one is an edge whose removal disconnects its two ends.', 'The bridges array, possibly empty.', 'An empty list means the graph has no single point of failure among its links.', 'Reporting critical links.');

const brBrute: Approach<GraphIn, number[][]> = {
  key: 'brute',
  name: 'Remove each edge in turn and test whether its ends are still connected',
  idea: 'An edge a-b is a bridge exactly when, without it, b can no longer be reached from a. So for every edge, run a search from a that refuses to use that one edge, and check whether b was reached. E searches of O(V + E) each: O(E × (V + E)).',
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([u, v], i) => {
    adj[u].push([v, i]);
    adj[v].push([u, i]);
  });
  const bridges = [];
  for (let k = 0; k < edges.length; k++) {
    const [a, b] = edges[k];
    const seen = new Array(n).fill(false);
    seen[a] = true;
    const stack = [a];
    while (stack.length > 0) {
      const u = stack.pop();
      for (const [v, i] of adj[u]) {
        if (i === k || seen[v]) continue;
        seen[v] = true;
        stack.push(v);
      }
    }
    if (!seen[b]) bridges.push(a < b ? [a, b] : [b, a]);
  }
  bridges.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return bridges;
}`,
  syntaxLines: [6, 19, 20, 22, 25],
  notes: [
    brFn,
    ...edgeIdxNotes,
    N(7, 'Starts the list of bridges empty.', 'Each edge that fails the test below is added.', 'An array literal.', 'Collecting edge indices and converting later would work too.', 'Collecting results.'),
    N(8, 'Tries every edge as the one to remove.', 'Any edge could be a bridge; each must be tested.', 'k runs over the edge indices.', 'Tarjan\'s method tests all edges in one search instead.', 'Testing every candidate separately.'),
    N(9, 'Names the two ends of edge k.', 'The question is whether b can still be reached from a without this edge.', 'Destructuring the pair edges[k].', 'Starting from b and looking for a is the same test.', 'Reading the endpoints of a link.'),
    N(10, 'Makes fresh "seen" flags for this search.', 'Every edge gets its own independent search.', 'new Array(n).fill(false), rebuilt for each edge: part of the repeated cost.', 'Reusing flags would mix up the results of different edges.', 'Independent searches.'),
    N(11, 'Marks a as reached.', 'The search starts there.', 'Sets seen[a] to true.', 'Marking at push time keeps each node on the stack once.', 'Visited flags in a search.'),
    N(12, 'Puts a on the stack.', 'Nodes on the stack still need their neighbours explored.', 'An array holding a.', 'A queue would reach the same nodes.', 'Iterative depth-first search.'),
    N(13, 'Keeps searching while a node waits on the stack.', 'An empty stack means everything reachable without edge k has been found.', 'The length is checked before each round.', 'Stopping as soon as b is reached would be a small speed-up.', 'The main loop of a graph search.'),
    N(14, 'Takes the most recently pushed node.', 'Its edges are explored next.', 'pop removes and returns the last element.', 'shift would make it breadth first.', 'Stack-based search.'),
    N(15, 'Walks u\'s neighbours along with the edge index used to reach each one.', 'The edge index is what lets the search refuse edge k.', 'Destructuring names the neighbour v and the edge i.', 'Comparing node pairs instead of indices also works when there are no parallel edges.', 'Expanding a node in a search.'),
    N(16, 'Skips the removed edge and nodes already reached.', 'Edge k is "cut" for this test; seen nodes need no second visit.', 'Two tests joined by ||; continue moves on.', 'Deleting edge k from the lists and restoring it later would cost more.', 'Searching a graph with one edge switched off.'),
    N(17, 'Marks v as reached.', 'It is connected to a without edge k.', 'Sets seen[v] to true.', 'Marking at push time keeps duplicates off the stack.', 'Visited flags in a search.'),
    N(18, 'Pushes v to explore its neighbours too.', 'More nodes may be reachable through it.', 'push appends v to the stack.', 'Recursing here would be the recursive form.', 'Growing a search frontier.'),
    N(21, 'Records edge k as a bridge if b was not reached.', 'Without the edge, a and b fell into different pieces: the edge was the only link.', 'The pair is written smaller node first so every bridge has one fixed form.', 'Counting components before and after would answer the same question more slowly.', 'Deciding criticality from a reachability test.'),
    brSort(23),
    brReturn(24),
  ],
  complexity: { time: 'O(E × (V + E))', space: 'O(V + E)', reason: 'Each of the E edges gets its own search, which can visit every node and every list entry. The lists hold 2E entries; flags and stack are O(V + E).' },
  run({ n, edges }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const bridges: number[][] = [];
    let seen = new Array<boolean>(n).fill(false);
    let stack: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    let cutK = -1;
    const pic = () =>
      graphViz(n, edges.filter((_, i) => i !== cutK), {
        current: cur,
        settled: seen.flatMap((f, i) => (f ? [i] : [])),
        frontier: stack,
        frontierLabel: cutK >= 0 ? `Stack, edge ${edgeText([edges[cutK] as Edge])} removed` : 'Stack',
        edge,
        treeEdges: bridges.map(([a, b]) => [a ?? 0, b ?? 0] as Edge),
      });
    const showAdj = () => adj.map((l) => arr(l.map(([v, i]) => `${S(v)}#${S(i)}`))).join(' ');
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s).`, pic(), []);
    edges.forEach(([u, v], i) => {
      edge = [u, v];
      t.emit('edge', 3, `Edge #${S(i)} joins ${S(u)} and ${S(v)}.`, pic(), [['i', i]]);
      adj[u]?.push([v, i]);
      t.emit('push', 4, `Add ${S(v)} (by edge #${S(i)}) to node ${S(u)}'s list.`, pic(), [['adj', showAdj()]]);
      adj[v]?.push([u, i]);
      t.emit('push', 5, `Add ${S(u)} (by edge #${S(i)}) to node ${S(v)}'s list.`, pic(), [['adj', showAdj()]]);
    });
    edge = null;
    if (edges.length === 0) t.emit('edge', 3, 'There are no edges: every list stays empty.', pic(), []);
    t.emit('init', 7, 'No bridges found yet.', pic(), [['bridges', '[]']]);
    for (let k = 0; k < edges.length; k++) {
      const [a, b] = edges[k] as Edge;
      cutK = k;
      cur = a;
      seen = new Array<boolean>(n).fill(false);
      stack = [];
      t.emit('try', 8, `Test edge #${S(k)}: pretend it is removed.`, pic(), [['k', k]]);
      t.emit('ends', 9, `Its ends are ${S(a)} and ${S(b)}. Can ${S(a)} still reach ${S(b)}?`, pic(), [['a', a], ['b', b]]);
      t.emit('fresh', 10, `Fresh flags for the search without edge #${S(k)}.`, pic(), []);
      seen[a] = true;
      t.emit('mark', 11, `Start at node ${S(a)}.`, pic(), []);
      stack = [a];
      t.emit('stack', 12, `Put node ${S(a)} on the stack.`, pic(), [['stack', arr(stack)]]);
      while (stack.length > 0) {
        const u = stack.pop() ?? 0;
        cur = u;
        edge = null;
        const entries = adj[u] ?? [];
        t.emit('pop', 14, `Pop node ${S(u)}.`, pic(), [['u', u]]);
        t.emit('nbrs', 15, entries.length > 0 ? `Its entries: ${entries.map(([v, i]) => `${S(v)} by #${S(i)}${i === k ? ' (removed)' : seen[v] ? ' (seen)' : ''}`).join(', ')}. Only the unmarked ones pass the next check.` : `Node ${S(u)} has no neighbours.`, pic(), []);
        for (const [v, i] of entries) {
          if (i === k || seen[v]) continue;
          edge = [u, v];
          t.emit('ok', 16, `Edge #${S(i)} is allowed and node ${S(v)} is new.`, pic(), [['v', v], ['i', i]]);
          seen[v] = true;
          t.emit('mark', 17, `Node ${S(v)} is reachable without edge #${S(k)}.`, pic(), []);
          stack.push(v);
          t.emit('push', 18, `Push node ${S(v)}.`, pic(), [['stack', arr(stack)]]);
        }
      }
      edge = null;
      cur = a;
      t.emit('empty', 13, `The stack is empty: the search from ${S(a)} is finished.`, pic(), []);
      if (!seen[b]) bridges.push(a < b ? [a, b] : [b, a]);
      t.emit('verdict', 21, seen[b] ? `Node ${S(b)} was still reached: edge ${S(a)}-${S(b)} is not a bridge.` : `Node ${S(b)} was cut off: edge ${S(a)}-${S(b)} is a bridge.`, pic(), [['bridges', bridgeText(bridges)]]);
    }
    cutK = -1;
    cur = null;
    seen = new Array<boolean>(n).fill(false);
    bridges.sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0));
    t.emit('sort', 23, `Sorted: ${bridgeText(bridges)}.`, pic(), [['bridges', bridgeText(bridges)]]);
    t.emit('return', 24, bridges.length > 0 ? `The bridges are ${bridgeText(bridges)}.` : 'The graph has no bridges.', pic(), [['result', bridgeText(bridges)]]);
    return bridges;
  },
};

export const bridgesInGraph: AlgorithmDef<GraphIn, number[][]> = {
  id: 'bridges',
  title: 'Bridges in a graph',
  source: credit(143, 'Bridges in graph', 422, 'bridges-in-graph'),
  family: 'graph',
  catalogueIds: ['t0143'],
  ...cutBase,
  limits: cutLimits,
  optimalName: "Tarjan's bridge-finding: one DFS with discovery times and low-links",
  approaches: [brBrute],
  listing: `function solve({ n, edges }) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([u, v], i) => {
    adj[u].push([v, i]);
    adj[v].push([u, i]);
  });
  const tin = new Array(n).fill(-1);
  const low = new Array(n).fill(0);
  const bridges = [];
  let timer = 0;
  const dfs = (u, parentEdge) => {
    tin[u] = low[u] = timer++;
    for (const [v, i] of adj[u]) {
      if (i === parentEdge) continue;
      if (tin[v] === -1) {
        dfs(v, i);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] > tin[u]) bridges.push(u < v ? [u, v] : [v, u]);
      } else {
        low[u] = Math.min(low[u], tin[v]);
      }
    }
  };
  for (let s = 0; s < n; s++) if (tin[s] === -1) dfs(s, -1);
  bridges.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return bridges;
}`,
  syntaxLines: [6, 19, 21, 22, 23, 27],
  notes: [
    brFn,
    ...edgeIdxNotes,
    N(7, 'Creates the discovery time of every node, −1 meaning not visited.', 'tin[u] is the moment the search first reaches u; it doubles as the visited flag.', 'new Array(n).fill(−1).', 'A separate visited array would also work; −1 folds it in.', 'Timestamps in depth-first search.'),
    N(8, 'Creates the low-link of every node.', 'low[u] will be the earliest discovery time reachable from u\'s subtree using at most one back edge.', 'new Array(n).fill(0); each value is set properly when the node is visited.', 'This one number per node replaces the brute force\'s repeated searches.', 'Low-link values in Tarjan-style algorithms.'),
    N(9, 'Starts the list of bridges empty.', 'Tree edges that fail the low-link test are added during the search.', 'An array literal.', 'Marking bridge edge indices instead would also work.', 'Collecting results.'),
    N(10, 'Starts the discovery clock at 0.', 'Each newly visited node takes the next time.', 'A let counter increased by timer++.', 'Depth alone is not enough: times must be unique.', 'A global counter for timestamps.'),
    N(11, 'Defines dfs, which visits u having arrived along edge parentEdge.', 'The edge used to arrive must not count as a way back up.', 'A recursive arrow function; −1 means "arrived from nowhere" for a start node.', 'Passing the parent node instead of the edge breaks when two nodes share two edges.', 'Depth-first search carrying the incoming edge.'),
    N(12, 'Stamps u with the next discovery time, and its low-link starts the same.', 'Before looking further, the earliest node u is known to reach is itself.', 'A chained assignment, then timer++ moves the clock on.', 'Starting low at ∞ would need an extra min with tin[u].', 'Initialising per-node DFS state.'),
    N(13, 'Walks every neighbour of u with its edge index.', 'Each neighbour is either a new child or an already-visited node.', 'Destructuring names the neighbour v and edge i.', 'Visiting neighbours in edge order keeps the run predictable.', 'Expanding a node in DFS.'),
    N(14, 'Ignores the edge u was entered by.', 'Walking straight back along it would look like a cycle and hide every bridge.', 'Compares the edge index with parentEdge; continue moves on.', 'Skipping by parent node also works when there are no parallel edges.', 'The classic undirected-DFS parent check.'),
    N(15, 'Checks whether v is unvisited.', 'An unvisited neighbour becomes a child in the search tree; a visited one is a back edge.', 'tin[v] === −1 means not visited yet.', 'The two branches handle the two kinds of edge differently.', 'Classifying edges during DFS.'),
    N(16, 'Visits the child v, arriving by edge i.', 'v\'s low-link is only known after its whole subtree has been searched.', 'A recursive call.', 'An explicit stack version must handle the "after the child returns" step by hand.', 'Recursing into a DFS subtree.'),
    N(17, 'Lets u inherit the child\'s low-link if it is smaller.', 'Anything the child\'s subtree can climb back to, u can reach too.', 'Math.min of the two low-links.', 'Taking tin[v] here instead would ignore the child\'s back edges.', 'Propagating values up a DFS tree.'),
    N(18, 'Records u-v as a bridge if v\'s subtree cannot climb to u or above.', 'low[v] > tin[u] means no back edge from the subtree reaches u or an earlier node, so u-v is its only link.', 'Strict >; the pair is written smaller node first.', 'Using ≥ is the articulation-point test, not the bridge test.', 'The bridge condition of Tarjan\'s algorithm.'),
    N(20, 'Uses a back edge to an already-visited node to lower u\'s low-link.', 'u can climb straight to v, which was discovered earlier.', 'Math.min with tin[v], the discovery time of v.', 'Using low[v] here is a common variant; tin[v] is the textbook form and always correct.', 'Recording a back edge in DFS.'),
    N(24, 'Starts a search from every node not yet visited.', 'The graph may come in several pieces; each needs its own search.', 'For each unvisited s, call dfs(s, −1).', 'With a promise of one connected graph, a single call from 0 would do.', 'Covering every component.'),
    brSort(25),
    brReturn(26),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'One depth-first search visits every node once and looks at every list entry once. The lists hold 2E entries; tin, low and the recursion depth are O(V). Sorting the bridges adds O(B log B) for B bridges.' },
  run({ n, edges }, t) {
    const adj: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
    const tin = new Array<number>(n).fill(-1);
    const low = new Array<number>(n).fill(0);
    const bridgesOut: number[][] = [];
    const path: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const tree: Edge[] = [];
    const pic = () =>
      graphViz(n, edges, {
        current: cur,
        settled: tin.flatMap((x, i) => (x >= 0 ? [i] : [])),
        frontier: path,
        frontierLabel: 'Call stack (deepest last)',
        dist: tin.map((x) => (x >= 0 ? x : null)),
        edge,
        treeEdges: bridgesOut.length > 0 ? bridgesOut.map(([a, b]) => [a ?? 0, b ?? 0] as Edge) : tree,
      });
    const vals = (): Array<[string, string | number | boolean]> => [['tin', arr(tin.map((x) => (x < 0 ? '-' : S(x))))], ['low', arr(low.map((x, i) => ((tin[i] ?? -1) < 0 ? '-' : S(x))))]];
    const showAdj = () => adj.map((l) => arr(l.map(([v, i]) => `${S(v)}#${S(i)}`))).join(' ');
    t.emit('adj', 2, `Make ${S(n)} empty neighbour list(s).`, pic(), []);
    edges.forEach(([u, v], i) => {
      edge = [u, v];
      t.emit('edge', 3, `Edge #${S(i)} joins ${S(u)} and ${S(v)}.`, pic(), [['i', i]]);
      adj[u]?.push([v, i]);
      t.emit('push', 4, `Add ${S(v)} (by edge #${S(i)}) to node ${S(u)}'s list.`, pic(), [['adj', showAdj()]]);
      adj[v]?.push([u, i]);
      t.emit('push', 5, `Add ${S(u)} (by edge #${S(i)}) to node ${S(v)}'s list.`, pic(), [['adj', showAdj()]]);
    });
    edge = null;
    if (edges.length === 0) t.emit('edge', 3, 'There are no edges: every list stays empty.', pic(), []);
    t.emit('tin', 7, 'Every discovery time starts at −1: nothing visited yet. The numbers on the nodes will be their times.', pic(), vals());
    t.emit('low', 8, 'Low-links get their real values when each node is visited.', pic(), vals());
    t.emit('init', 9, 'No bridges found yet.', pic(), [['bridges', '[]']]);
    let timer = 0;
    t.emit('timer', 10, 'The discovery clock starts at 0.', pic(), [['timer', 0]]);
    t.emit('def', 11, 'dfs(u, parentEdge) visits u, never walking back along the edge it came in by.', pic(), []);
    const dfs = (u: number, parentEdge: number) => {
      tin[u] = timer;
      low[u] = timer;
      timer++;
      path.push(u);
      cur = u;
      t.emit('stamp', 12, `Visit node ${S(u)}: tin = low = ${S(tin[u] ?? 0)}.`, pic(), vals());
      for (const [v, i] of adj[u] ?? []) {
        edge = [u, v];
        cur = u;
        t.emit('nb', 13, `Node ${S(u)} has neighbour ${S(v)} by edge #${S(i)}.`, pic(), [['v', v], ['i', i]]);
        if (i === parentEdge) {
          t.emit('parent', 14, `Edge #${S(i)} is the one we came in by: ignore it.`, pic(), [['parentEdge', parentEdge]]);
          continue;
        }
        const fresh = tin[v] === -1;
        t.emit('kind', 15, fresh ? `Node ${S(v)} is unvisited: it becomes a child of ${S(u)}.` : `Node ${S(v)} was visited at time ${S(tin[v] ?? 0)}: a back edge.`, pic(), [['tin[v]', tin[v] ?? -1]]);
        if (fresh) {
          tree.push([u, v]);
          t.emit('call', 16, `Go deeper: dfs(${S(v)}, #${S(i)}).`, pic(), []);
          dfs(v, i);
          edge = [u, v];
          cur = u;
          low[u] = Math.min(low[u] ?? 0, low[v] ?? 0);
          t.emit('lift', 17, `Back at ${S(u)}: low[${S(u)}] = min(itself, low[${S(v)}] = ${S(low[v] ?? 0)}) = ${S(low[u] ?? 0)}.`, pic(), vals());
          const isBridge = (low[v] ?? 0) > (tin[u] ?? 0);
          if (isBridge) bridgesOut.push(u < v ? [u, v] : [v, u]);
          t.emit('test', 18, isBridge ? `low[${S(v)}] = ${S(low[v] ?? 0)} > tin[${S(u)}] = ${S(tin[u] ?? 0)}: nothing below ${S(v)} climbs back, so ${S(u)}-${S(v)} is a bridge.` : `low[${S(v)}] = ${S(low[v] ?? 0)} ≤ tin[${S(u)}] = ${S(tin[u] ?? 0)}: the subtree has another way up, not a bridge.`, pic(), [['bridges', bridgeText(bridgesOut)]]);
        } else {
          low[u] = Math.min(low[u] ?? 0, tin[v] ?? 0);
          t.emit('back', 20, `Back edge: low[${S(u)}] = min(itself, tin[${S(v)}] = ${S(tin[v] ?? 0)}) = ${S(low[u] ?? 0)}.`, pic(), vals());
        }
      }
      edge = null;
      path.pop();
    };
    for (let s = 0; s < n; s++) {
      cur = s;
      edge = null;
      t.emit('start', 24, tin[s] === -1 ? `Node ${S(s)} is unvisited: start a search there.` : `Node ${S(s)} was already visited.`, pic(), [['s', s]]);
      if (tin[s] === -1) dfs(s, -1);
    }
    cur = null;
    edge = null;
    bridgesOut.sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0));
    t.emit('sort', 25, `Sorted: ${bridgeText(bridgesOut)}.`, pic(), [['bridges', bridgeText(bridgesOut)]]);
    t.emit('return', 26, bridgesOut.length > 0 ? `The bridges are ${bridgeText(bridgesOut)}.` : 'The graph has no bridges.', pic(), [['result', bridgeText(bridgesOut)]]);
    return bridgesOut;
  },
  oracle: ({ n, edges }) => {
    const whole = pieces(n, edges, -1, -1);
    const out: number[][] = [];
    edges.forEach(([u, v], i) => {
      if (pieces(n, edges, i, -1) > whole) out.push([Math.min(u, v), Math.max(u, v)]);
    });
    return out.sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0));
  },
  format: (o) => bridgeText(o),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1. A bridge is an edge whose removal leaves its two ends in different pieces of the graph. List every bridge.',
    inputFormat: `n (1 to ${S(CUT_MAX_N)}), then up to ${S(CUT_MAX_E)} undirected edges as pairs like 0-1. No self-loops or repeated edges.`,
    outputFormat: 'The bridges as a-b with a < b, sorted by a and then b, separated by commas; "none" if there are none. The original accepts any order; Odyssey fixes this one so answers can be compared exactly.',
    intuition: 'An edge is a bridge exactly when it lies on no cycle. In a depth-first search, a tree edge u-v lies on a cycle only if something in v\'s subtree has a back edge to u or above. Keep, for each node, the earliest discovery time its subtree can climb to (its low-link); if low[v] is still later than tin[u], nothing climbs past the edge, so it is a bridge.',
    bruteForce: 'For each edge, run a search from one end that is not allowed to use that edge, and see whether the other end is still reached. E searches of O(V + E): O(E × (V + E)).',
    optimal: "Tarjan's algorithm: one DFS that stamps each node with a discovery time tin and computes low = the smallest tin reachable from its subtree through one back edge. After returning from child v, set low[u] = min(low[u], low[v]) and report u-v if low[v] > tin[u]; for a back edge to v, set low[u] = min(low[u], tin[v]). Skip the edge you arrived by. O(V + E).",
    edgeCases: ['A tree (no cycles): every edge is a bridge.', 'A single cycle: no edge is a bridge.', 'No edges at all: there are no bridges.', 'A graph in several pieces: a search must start in every piece.'],
    mistakes: ['Using ≥ instead of > in the bridge test (≥ is the articulation-point rule).', 'Updating low[u] with low[v] for a back edge and then mixing it with the parent edge.', 'Not skipping the edge you arrived by, which makes every edge look like part of a cycle.', 'Returning bridges in a different orientation or order than asked.'],
    hints: ['Which edges can you remove without cutting anything? What do they have in common?', 'In a DFS tree, what kind of edge could give the subtree under v another way back up?', 'Could one number per node summarise how high its subtree can climb?'],
    interview: "Define bridges, mention the brute force (remove and test, O(E(V + E))), then explain Tarjan's tin/low and the strict low[v] > tin[u] test, O(V + E). Note the parent-edge skip and how it differs from the articulation-point condition.",
  },
  examples: [
    { name: 'Two cycles and a tail', raw: { n: '7', edges: '0-1, 1-2, 2-0, 1-3, 3-4, 4-5, 5-3, 6-2' }, why: 'The triangle 0-1-2 and the triangle 3-4-5 have no bridges inside them; the link 1-3 between them and the tail 6-2 (written 2-6) are bridges.' },
    { name: 'A path', raw: { n: '3', edges: '2-1, 1-0' }, why: 'A path is a tree, so every edge is a bridge; the answer is written smaller-first and sorted: 0-1, 1-2.' },
    { name: 'A square', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0' }, why: 'Every edge lies on the cycle, so removing any one still leaves the others connected: none.' },
    { name: 'A single node', raw: { n: '1', edges: '' }, why: 'The smallest graph has no edges and so no bridges.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: CUT_MAX_N, maxEdges: CUT_MAX_E, density: 0.2 + rand() * 0.35 }),
};

// ───────────────────────────── 423 Articulation points ─────────────────────────────

const apFn = N(1, 'Declares solve, which returns the articulation points in increasing order, or [-1] if there are none.', 'The playground and the tests call solve with the node count and the edge list.', 'Destructuring names n (nodes 0 to n − 1) and edges (the [u, v] pairs).', 'The original uses [-1] to mean "none", so Odyssey keeps that convention.', 'Finding single points of failure in a network: nodes whose loss splits it.');
const apReturn = (line: number) => N(line, 'Returns the articulation points, or [-1] when there are none.', 'The original marks "no articulation points" with a list holding only -1.', 'A conditional expression on the length of points.', 'Returning an empty list would be more natural but would not match the original.', 'Following an interface\'s convention for "nothing found".');

const apBrute: Approach<GraphIn, number[]> = {
  key: 'brute',
  name: 'Remove each node in turn and count the pieces',
  idea: 'A node is an articulation point exactly when deleting it (with its edges) leaves more pieces than the graph had before. So count the pieces once for the whole graph, then once more with each node left out. V + 1 counts of O(V + E) each: O(V × (V + E)).',
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const pieces = (skip) => {
    const seen = new Array(n).fill(false);
    let count = 0;
    for (let s = 0; s < n; s++) {
      if (s === skip || seen[s]) continue;
      count++;
      seen[s] = true;
      const stack = [s];
      while (stack.length > 0) {
        const u = stack.pop();
        for (const v of adj[u]) {
          if (v === skip || seen[v]) continue;
          seen[v] = true;
          stack.push(v);
        }
      }
    }
    return count;
  };
  const base = pieces(-1);
  const points = [];
  for (let x = 0; x < n; x++) {
    if (pieces(x) > base) points.push(x);
  }
  return points.length > 0 ? points : [-1];
}`,
  syntaxLines: [6, 21, 22, 23, 25, 30, 32],
  notes: [
    apFn,
    ...adjNotes(2),
    N(7, 'Defines pieces, which counts the connected pieces with node skip left out.', 'Comparing counts with and without a node is the definition of an articulation point.', 'An arrow function; skip = −1 means "leave nothing out".', 'Tarjan\'s low-link method decides every node in one search instead.', 'Counting connected components under a what-if change.'),
    N(8, 'Makes fresh "seen" flags for this count.', 'Each count is independent of the others.', 'new Array(n).fill(false), rebuilt on every call: part of the repeated cost.', 'Reusing flags would carry marks from a different removed node.', 'Independent searches.'),
    N(9, 'Starts the piece count at zero.', 'Each unseen node found next starts a new piece.', 'A let counter that line 12 increases.', 'Collecting the pieces themselves is not needed.', 'Counting components.'),
    N(10, 'Tries every node as the start of a new piece.', 'Pieces not linked to each other must each be found.', 's runs from 0 to n − 1.', 'Starting only from node 0 would miss other pieces.', 'The outer loop of a component count.'),
    N(11, 'Skips the removed node and nodes already in a piece.', 'The removed node does not exist in this what-if graph; seen nodes were already counted.', 'Two tests joined by ||; continue moves to the next s.', 'Counting the removed node as a piece of its own would make every node look important.', 'Leaving one item out of a search.'),
    N(12, 'Counts a new piece.', 'Node s was not reached from any earlier piece.', 'The ++ operator on count.', 'Counting after the search would be equivalent.', 'Counting components as they are found.'),
    N(13, 'Marks the start of the piece as seen.', 'It must not start another piece.', 'Sets seen[s] to true.', 'Marking at push time keeps each node on the stack once.', 'Visited flags in a search.'),
    N(14, 'Puts the start on a stack.', 'Nodes on the stack still need their neighbours explored.', 'An array holding s.', 'A queue would find the same piece.', 'Iterative depth-first search.'),
    N(15, 'Keeps searching while a node waits on the stack.', 'An empty stack means the whole piece has been found.', 'The length is checked before each round.', 'Recursion would use the call stack instead.', 'The main loop of a graph search.'),
    N(16, 'Takes the most recently pushed node.', 'Its neighbours are explored next.', 'pop removes and returns the last element.', 'shift would make it breadth first.', 'Stack-based search.'),
    N(17, 'Walks the neighbours of u.', 'Every neighbour is in the same piece, unless it is the removed node.', 'for...of over adj[u] in edge order.', 'Rebuilding the lists without the removed node would cost more.', 'Expanding a node in a search.'),
    N(18, 'Skips the removed node and nodes already seen.', 'The search must behave as if the removed node and its edges were gone.', 'Two tests joined by ||; continue moves on.', 'Testing only seen would let the search walk straight through the removed node.', 'Searching a graph with one node switched off.'),
    N(19, 'Marks the neighbour as seen.', 'It belongs to this piece.', 'Sets seen[v] to true.', 'Marking at push time keeps duplicates off the stack.', 'Visited flags in a search.'),
    N(20, 'Pushes the neighbour to explore beyond it.', 'The piece may continue through it.', 'push appends v to the stack.', 'Recursing here would be the recursive form.', 'Growing a search frontier.'),
    N(24, 'Returns the number of pieces.', 'The caller compares it with the count for the whole graph.', 'The count variable.', 'Returning the pieces themselves would cost more and is not needed.', 'Reporting a component count.'),
    N(26, 'Counts the pieces of the whole graph.', 'This is the baseline every removal is compared with; the graph may already be in several pieces.', 'pieces(−1) leaves no node out.', 'Assuming one piece would misjudge a graph that is already split.', 'Measuring before a what-if change.'),
    N(27, 'Starts the list of articulation points empty.', 'Nodes that pass the test are added in increasing order.', 'An array literal.', 'Because x rises, no sorting is needed later.', 'Collecting results.'),
    N(28, 'Tries removing each node x.', 'Any node could be an articulation point.', 'x runs from 0 to n − 1.', 'Tarjan\'s method decides all nodes in one search.', 'Testing every candidate separately.'),
    N(29, 'Adds x if removing it leaves more pieces than before.', 'More pieces means some nodes that were connected no longer are.', 'Compares pieces(x) with base and pushes x.', 'Removing a lone node gives fewer pieces, which correctly does not count.', 'The definition of an articulation point, tested directly.'),
    apReturn(31),
  ],
  complexity: { time: 'O(V × (V + E))', space: 'O(V + E)', reason: 'The pieces are counted V + 1 times and each count is a full search of O(V + E). The lists hold 2E entries; flags and stack are O(V).' },
  run({ n, edges }, t) {
    let skip = -1;
    let seen = new Array<boolean>(n).fill(false);
    let stack: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const points: number[] = [];
    const visible = () => (skip >= 0 ? edges.filter(([a, b]) => a !== skip && b !== skip) : edges);
    const pic = () => graphViz(n, visible(), { current: cur, settled: seen.flatMap((f, i) => (f ? [i] : [])), frontier: stack, frontierLabel: skip >= 0 ? `Stack, node ${S(skip)} removed` : 'Stack', edge });
    const adj = traceAdj(t, 2, n, edges, (_, e) => graphViz(n, edges, { edge: e }));
    t.emit('def', 7, 'pieces(skip) counts the connected pieces with node skip left out.', pic(), []);
    const count = (x: number, why: string): number => {
      skip = x;
      seen = new Array<boolean>(n).fill(false);
      stack = [];
      cur = null;
      t.emit('fresh', 8, why, pic(), [['skip', x]]);
      let c = 0;
      t.emit('count', 9, 'The piece count starts at 0.', pic(), [['count', 0]]);
      t.emit('scan', 10, 'Try every node as the start of a new piece.', pic(), []);
      for (let s = 0; s < n; s++) {
        cur = s;
        edge = null;
        const no = s === x || seen[s] === true;
        t.emit('start', 11, s === x ? `Node ${S(s)} is the removed node: skip it.` : seen[s] ? `Node ${S(s)} is already in a piece.` : `Node ${S(s)} starts a new piece.`, pic(), [['s', s]]);
        if (no) continue;
        c++;
        t.emit('count', 12, `Piece number ${S(c)}.`, pic(), [['count', c]]);
        seen[s] = true;
        t.emit('mark', 13, `Mark node ${S(s)} as seen.`, pic(), []);
        stack = [s];
        t.emit('stack', 14, `Put node ${S(s)} on the stack.`, pic(), [['stack', arr(stack)]]);
        while (stack.length > 0) {
          const u = stack.pop() ?? 0;
          cur = u;
          edge = null;
          t.emit('pop', 16, `Pop node ${S(u)}.`, pic(), [['u', u]]);
          const nb = adj[u] ?? [];
          t.emit('nbrs', 17, nb.length > 0 ? `Its neighbours: ${nb.map((v) => `${S(v)}${v === x ? ' (removed)' : seen[v] ? ' (seen)' : ''}`).join(', ')}. Only the unmarked ones pass the next check.` : `Node ${S(u)} has no neighbours.`, pic(), []);
          for (const v of nb) {
            if (v === x || seen[v]) continue;
            edge = [u, v];
            t.emit('ok', 18, `Node ${S(v)} is present and not seen yet.`, pic(), [['v', v]]);
            seen[v] = true;
            t.emit('mark', 19, `Mark node ${S(v)} as seen.`, pic(), []);
            stack.push(v);
            t.emit('push', 20, `Push node ${S(v)}.`, pic(), [['stack', arr(stack)]]);
          }
        }
        edge = null;
        t.emit('empty', 15, `The stack is empty: piece ${S(c)} is complete.`, pic(), [['count', c]]);
      }
      cur = null;
      t.emit('return', 24, x < 0 ? `The whole graph has ${S(c)} piece(s).` : `Without node ${S(x)} there are ${S(c)} piece(s).`, pic(), [['count', c]]);
      return c;
    };
    const base = count(-1, 'Count the pieces of the whole graph: no node is left out.');
    t.emit('base', 26, `base = ${S(base)} piece(s).`, pic(), [['base', base]]);
    t.emit('init', 27, 'No articulation points found yet.', pic(), [['points', '[]']]);
    for (let x = 0; x < n; x++) {
      skip = -1;
      seen = new Array<boolean>(n).fill(false);
      cur = x;
      t.emit('try', 28, `What happens if node ${S(x)} is removed?`, pic(), [['x', x]]);
      const c = count(x, `Count again with node ${S(x)} and its edges left out.`);
      if (c > base) points.push(x);
      cur = x;
      t.emit('test', 29, c > base ? `${S(c)} > ${S(base)}: removing node ${S(x)} splits the graph, so it is an articulation point.` : `${S(c)} ≤ ${S(base)}: removing node ${S(x)} splits nothing.`, pic(), [['points', arr(points)]]);
    }
    skip = -1;
    seen = new Array<boolean>(n).fill(false);
    cur = null;
    const out = points.length > 0 ? points : [-1];
    t.emit('return', 31, points.length > 0 ? `The articulation points are ${points.join(', ')}.` : 'There are no articulation points, so the answer is [-1].', pic(), [['result', arr(out)]]);
    return out;
  },
};

export const articulationPoints: AlgorithmDef<GraphIn, number[]> = {
  id: 'articulation-points',
  title: 'Articulation points',
  source: credit(948, 'Articulation point in graph', 423, 'articulation-point-in-graph'),
  family: 'graph',
  catalogueIds: ['t0948'],
  ...cutBase,
  limits: cutLimits,
  optimalName: "Tarjan's articulation points: one DFS with discovery times, low-links and a root rule",
  approaches: [apBrute],
  listing: `function solve({ n, edges }) {
${ADJ_LINES}
  const tin = new Array(n).fill(-1);
  const low = new Array(n).fill(0);
  const cut = new Array(n).fill(false);
  let timer = 0;
  const dfs = (u, parent) => {
    tin[u] = low[u] = timer++;
    let children = 0;
    for (const v of adj[u]) {
      if (v === parent) continue;
      if (tin[v] === -1) {
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] >= tin[u] && parent !== -1) cut[u] = true;
        children++;
      } else {
        low[u] = Math.min(low[u], tin[v]);
      }
    }
    if (parent === -1 && children > 1) cut[u] = true;
  };
  for (let s = 0; s < n; s++) if (tin[s] === -1) dfs(s, -1);
  const points = [];
  for (let u = 0; u < n; u++) if (cut[u]) points.push(u);
  return points.length > 0 ? points : [-1];
}`,
  syntaxLines: [6, 21, 23, 24, 26, 31],
  notes: [
    apFn,
    ...adjNotes(2),
    N(7, 'Creates the discovery time of every node, −1 meaning not visited.', 'tin[u] is when the search first reaches u; it doubles as the visited flag.', 'new Array(n).fill(−1).', 'A separate visited array would also work.', 'Timestamps in depth-first search.'),
    N(8, 'Creates the low-link of every node.', 'low[u] will be the earliest discovery time u\'s subtree can climb to with one back edge.', 'new Array(n).fill(0); each value is set properly on the visit.', 'This one number per node replaces the brute force\'s repeated counts.', 'Low-link values in Tarjan-style algorithms.'),
    N(9, 'Creates an "is articulation point" flag per node.', 'A node may be found to qualify through several children; a flag records it once.', 'new Array(n).fill(false).', 'Pushing into a list directly could add the same node twice.', 'Marking results without duplicates.'),
    N(10, 'Starts the discovery clock at 0.', 'Each newly visited node takes the next time.', 'A let counter increased by timer++.', 'Times must be unique; depth alone would not do.', 'A global counter for timestamps.'),
    N(11, 'Defines dfs, which visits u having come from node parent.', 'The step straight back to the parent must not count as a way up.', 'A recursive arrow function; −1 marks the root of a search.', 'With no repeated edges, the parent node identifies the incoming edge.', 'Depth-first search carrying the parent.'),
    N(12, 'Stamps u with the next discovery time, and its low-link starts the same.', 'Before exploring, the earliest node u is known to reach is itself.', 'A chained assignment, then timer++ moves the clock on.', 'Starting low at ∞ would need an extra min with tin[u].', 'Initialising per-node DFS state.'),
    N(13, 'Starts u\'s count of search-tree children at zero.', 'The root of a search is an articulation point only if it has two or more children.', 'A let counter local to this call.', 'Counting neighbours instead would be wrong: a neighbour reached through another child is not a child.', 'Counting subtrees in a DFS tree.'),
    N(14, 'Walks the neighbours of u.', 'Each one is either the parent, a new child, or an earlier node (a back edge).', 'for...of over adj[u] in edge order.', 'Visiting in edge order keeps the run predictable.', 'Expanding a node in DFS.'),
    N(15, 'Ignores the parent.', 'Walking straight back to it is not a second route upwards.', 'Compares v with parent; continue moves on.', 'Without it every tree edge would look like a back edge and hide every articulation point.', 'The classic undirected-DFS parent check.'),
    N(16, 'Checks whether v is unvisited.', 'Unvisited means v becomes a child; visited means u-v is a back edge.', 'tin[v] === −1 means not visited yet.', 'The two branches update low[u] differently.', 'Classifying edges during DFS.'),
    N(17, 'Visits the child v with u as its parent.', 'v\'s low-link is known only after its subtree is done.', 'A recursive call.', 'An explicit-stack version must handle the after-child step by hand.', 'Recursing into a DFS subtree.'),
    N(18, 'Lets u inherit the child\'s low-link if it is smaller.', 'Whatever the child\'s subtree can climb to, u can reach too.', 'Math.min of the two low-links.', 'Using tin[v] here would ignore the child\'s back edges.', 'Propagating values up a DFS tree.'),
    N(19, 'Marks u (not a root) if v\'s subtree cannot climb above u.', 'low[v] ≥ tin[u] means every route from that subtree upwards passes through u, so removing u cuts it off.', 'Uses ≥ (reaching u itself is not enough) and excludes the root, which has its own rule.', 'The bridge test uses > on the edge; this test is on the node.', 'The articulation-point condition of Tarjan\'s algorithm.'),
    N(20, 'Counts v as a child of u.', 'The root rule on line 25 needs the number of children.', 'The ++ operator on children.', 'Counting only for the root would save nothing worth the extra test.', 'Counting subtrees.'),
    N(22, 'Uses a back edge to an earlier node to lower u\'s low-link.', 'u can reach v, discovered earlier, without going through its parent.', 'Math.min with tin[v].', 'Using low[v] here can wrongly lower values across an articulation point; tin[v] is the safe form.', 'Recording a back edge in DFS.'),
    N(25, 'Marks a search root if it has more than one child.', 'Children of the root have no other way to reach each other: each subtree hangs only from the root.', 'Both tests joined by &&.', 'Applying line 19 to the root would mark every root with any child.', 'The special case for the root of a DFS tree.'),
    N(27, 'Starts a search from every node not yet visited.', 'The graph may come in several pieces; each needs its own root.', 'For each unvisited s, call dfs(s, −1).', 'With one connected graph a single call from 0 would do.', 'Covering every component.'),
    N(28, 'Starts the result list empty.', 'Flagged nodes are copied in increasing order.', 'An array literal.', 'Collecting during the search would give visiting order, which then needs sorting.', 'Collecting results.'),
    N(29, 'Adds every flagged node, from 0 upwards.', 'Walking nodes in order gives the sorted answer the original asks for.', 'A loop with a one-line if and push.', 'Filtering the index list with cut would do the same.', 'Turning flags into a sorted list.'),
    apReturn(30),
  ],
  complexity: { time: 'O(V + E)', space: 'O(V + E)', reason: 'One depth-first search visits every node once and each list entry once. The lists hold 2E entries; tin, low, cut and the recursion depth are O(V).' },
  run({ n, edges }, t) {
    const tin = new Array<number>(n).fill(-1);
    const low = new Array<number>(n).fill(0);
    const cut = new Array<boolean>(n).fill(false);
    const path: number[] = [];
    let cur: number | null = null;
    let edge: Edge | null = null;
    const pic = () =>
      graphViz(n, edges, {
        current: cur,
        settled: cut.flatMap((f, i) => (f ? [i] : [])),
        frontier: path,
        frontierLabel: 'Call stack (deepest last)',
        dist: tin.map((x) => (x >= 0 ? x : null)),
        edge,
      });
    const vals = (): Array<[string, string | number | boolean]> => [['tin', arr(tin.map((x) => (x < 0 ? '-' : S(x))))], ['low', arr(low.map((x, i) => ((tin[i] ?? -1) < 0 ? '-' : S(x))))]];
    const adj = traceAdj(t, 2, n, edges, (_, e) => graphViz(n, edges, { edge: e }));
    t.emit('tin', 7, 'Every discovery time starts at −1: nothing visited yet. The numbers on the nodes will be their times.', pic(), vals());
    t.emit('low', 8, 'Low-links get their real values when each node is visited.', pic(), vals());
    t.emit('cut', 9, 'No node is flagged yet; flagged nodes will be drawn as settled.', pic(), []);
    let timer = 0;
    t.emit('timer', 10, 'The discovery clock starts at 0.', pic(), [['timer', 0]]);
    t.emit('def', 11, 'dfs(u, parent) visits u and works out its low-link and whether it is an articulation point.', pic(), []);
    const dfs = (u: number, parent: number) => {
      tin[u] = timer;
      low[u] = timer;
      timer++;
      path.push(u);
      cur = u;
      edge = null;
      t.emit('stamp', 12, `Visit node ${S(u)}${parent === -1 ? ' (root of a search)' : ` from ${S(parent)}`}: tin = low = ${S(tin[u] ?? 0)}.`, pic(), vals());
      let children = 0;
      t.emit('children', 13, `Node ${S(u)} has no children yet.`, pic(), [['children', 0]]);
      for (const v of adj[u] ?? []) {
        edge = [u, v];
        cur = u;
        t.emit('nb', 14, `Node ${S(u)} has neighbour ${S(v)}.`, pic(), [['v', v]]);
        if (v === parent) {
          t.emit('parent', 15, `Node ${S(v)} is the parent: ignore this edge.`, pic(), [['parent', parent]]);
          continue;
        }
        const fresh = tin[v] === -1;
        t.emit('kind', 16, fresh ? `Node ${S(v)} is unvisited: it becomes a child of ${S(u)}.` : `Node ${S(v)} was visited at time ${S(tin[v] ?? 0)}: a back edge.`, pic(), [['tin[v]', tin[v] ?? -1]]);
        if (fresh) {
          t.emit('call', 17, `Go deeper: dfs(${S(v)}, ${S(u)}).`, pic(), []);
          dfs(v, u);
          edge = [u, v];
          cur = u;
          low[u] = Math.min(low[u] ?? 0, low[v] ?? 0);
          t.emit('lift', 18, `Back at ${S(u)}: low[${S(u)}] = min(itself, low[${S(v)}] = ${S(low[v] ?? 0)}) = ${S(low[u] ?? 0)}.`, pic(), vals());
          const blocks = (low[v] ?? 0) >= (tin[u] ?? 0);
          if (blocks && parent !== -1) cut[u] = true;
          t.emit('test', 19, parent === -1 ? `Node ${S(u)} is a root; the root rule decides it after the loop.` : blocks ? `low[${S(v)}] = ${S(low[v] ?? 0)} ≥ tin[${S(u)}] = ${S(tin[u] ?? 0)}: ${S(v)}'s subtree can only go up through ${S(u)}, so ${S(u)} is an articulation point.` : `low[${S(v)}] = ${S(low[v] ?? 0)} < tin[${S(u)}] = ${S(tin[u] ?? 0)}: ${S(v)}'s subtree has a way around ${S(u)}.`, pic(), [['cut[u]', cut[u] === true]]);
          children++;
          t.emit('children', 20, `Node ${S(u)} now has ${S(children)} child(ren).`, pic(), [['children', children]]);
        } else {
          low[u] = Math.min(low[u] ?? 0, tin[v] ?? 0);
          t.emit('back', 22, `Back edge: low[${S(u)}] = min(itself, tin[${S(v)}] = ${S(tin[v] ?? 0)}) = ${S(low[u] ?? 0)}.`, pic(), vals());
        }
      }
      edge = null;
      cur = u;
      const rootCut = parent === -1 && children > 1;
      if (rootCut) cut[u] = true;
      t.emit('root', 25, parent !== -1 ? `Node ${S(u)} is not a root, so the root rule does not apply.` : rootCut ? `Root ${S(u)} has ${S(children)} children that only meet through it: it is an articulation point.` : `Root ${S(u)} has ${S(children)} child: removing it splits nothing.`, pic(), [['cut[u]', cut[u] === true]]);
      path.pop();
    };
    for (let s = 0; s < n; s++) {
      cur = s;
      edge = null;
      t.emit('start', 27, tin[s] === -1 ? `Node ${S(s)} is unvisited: start a search there.` : `Node ${S(s)} was already visited.`, pic(), [['s', s]]);
      if (tin[s] === -1) dfs(s, -1);
    }
    cur = null;
    edge = null;
    const points: number[] = [];
    t.emit('init', 28, 'Collect the flagged nodes in order.', pic(), [['points', '[]']]);
    for (let u = 0; u < n; u++) {
      if (cut[u]) points.push(u);
      cur = u;
      t.emit('collect', 29, cut[u] ? `Node ${S(u)} is flagged: add it.` : `Node ${S(u)} is not flagged.`, pic(), [['points', arr(points)]]);
    }
    cur = null;
    const out = points.length > 0 ? points : [-1];
    t.emit('return', 30, points.length > 0 ? `The articulation points are ${points.join(', ')}.` : 'There are no articulation points, so the answer is [-1].', pic(), [['result', arr(out)]]);
    return out;
  },
  oracle: ({ n, edges }) => {
    const whole = pieces(n, edges, -1, -1);
    const out: number[] = [];
    for (let x = 0; x < n; x++) if (pieces(n, edges, -1, x) > whole) out.push(x);
    return out.length > 0 ? out : [-1];
  },
  format: (o) => o.join(' '),
  teaching: {
    statement: 'An undirected graph has n nodes numbered 0 to n − 1. An articulation point is a node whose removal, together with its edges, splits the graph into more pieces than before. List all articulation points in increasing order; if there are none, return a list holding only -1.',
    inputFormat: `n (1 to ${S(CUT_MAX_N)}), then up to ${S(CUT_MAX_E)} undirected edges as pairs like 0-1. No self-loops or repeated edges.`,
    outputFormat: 'The articulation points in increasing order, separated by spaces, or -1 if there are none (the original\'s convention).',
    intuition: 'In a depth-first search tree, a non-root node u is critical when some child\'s subtree has no back edge climbing above u: every route out of that subtree runs through u. The low-link (earliest discovery time a subtree can reach) answers that for all nodes in one search. The root is special: it is critical exactly when it has two or more children, because those subtrees can only meet through it.',
    bruteForce: 'Count the pieces of the graph, then remove each node in turn and count again; a node whose removal raises the count is an articulation point. V + 1 searches: O(V × (V + E)).',
    optimal: "Tarjan's algorithm: one DFS computing tin (discovery time) and low (lowest tin reachable from the subtree with one back edge). After returning from child v, low[u] = min(low[u], low[v]); if u is not a root and low[v] ≥ tin[u], u is an articulation point. A back edge sets low[u] = min(low[u], tin[v]). A root is one exactly when it has more than one DFS child. O(V + E).",
    edgeCases: ['No articulation points (a cycle, a single node, or no edges): return [-1].', 'The root of the search with several children is an articulation point; with one child it is not.', 'A node can qualify through several children; it must be listed once.', 'A graph already in several pieces: removing an isolated node does not count as a split.'],
    mistakes: ['Applying the low[v] ≥ tin[u] test to the root instead of the children rule.', 'Using > (the bridge test) instead of ≥.', 'Counting neighbours of the root instead of its DFS children.', 'Returning an empty list instead of [-1] when there are none, or forgetting to sort.'],
    hints: ['If you delete one node, which other nodes could lose their connection?', 'In a DFS tree, what would let a child\'s subtree avoid going through its parent?', 'Why is the root different from every other node in the DFS tree?'],
    interview: "Define articulation points, mention the remove-and-count brute force, then explain tin/low, the ≥ condition for non-roots and the two-children rule for the root. Give O(V + E) and contrast with the bridge condition (low[v] > tin[u] on edges).",
  },
  examples: [
    { name: 'Bow tie with a tail', raw: { n: '6', edges: '0-1, 1-2, 2-0, 2-3, 3-4, 4-2, 5-4' }, why: 'Two triangles meet at node 2, and node 5 hangs from node 4. Removing 2 or 4 splits the graph: answer 2 4. The search root 0 has one child, so it is not one.' },
    { name: 'A star', raw: { n: '4', edges: '0-1, 0-2, 0-3' }, why: 'Node 0 is the search root with three children that meet only through it, so it is the one articulation point: 0.' },
    { name: 'A square', raw: { n: '4', edges: '0-1, 1-2, 2-3, 3-0' }, why: 'Every node lies on the cycle, so removing any one leaves the rest connected: -1.' },
    { name: 'A single node', raw: { n: '1', edges: '' }, why: 'The smallest graph has nothing to split: -1.' },
  ],
  generate: (rand) => randomGraph(rand, { maxN: CUT_MAX_N, maxEdges: CUT_MAX_E, density: 0.2 + rand() * 0.35 }),
};
