import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Op = [string, string, string];
type Result = string[] | string | null;

interface In {
  readonly ops: Op[];
}

const header = solveNote(
  'creates one file system, runs every operation in order and returns what each call answered (null for mkdir and add, which answer nothing)',
  'ops, a list of [command, path, text] triples',
  'solve stands in for the caller of the class: it builds the object once and calls one method per line of input.',
  'Design questions where a judge calls methods in sequence, here modelling folders and files like a real disk.',
);

const NAME = /^[a-z]{1,4}$/;

function parsePath(p: string, k: number): Parsed<string[]> {
  if (p === '/') return { ok: true, input: [] };
  if (!p.startsWith('/') || p.endsWith('/')) return err('ops', `Line ${S(k)}: "${p}" must start with / and must not end with / (only the root is "/").`);
  const parts = p.slice(1).split('/');
  if (parts.length > 3) return err('ops', `Line ${S(k)}: "${p}" is deeper than 3 levels.`);
  for (const part of parts) if (!NAME.test(part)) return err('ops', `Line ${S(k)}: "${part}" in "${p}" should be 1 to 4 lowercase letters.`);
  return { ok: true, input: parts };
}

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line: ls /path, mkdir /path, add /path text or read /path.');
  if (lines.length > 8) return err('ops', `${S(lines.length)} operations is over the limit of 8.`);
  const kind = new Map<string, 'dir' | 'file'>([['/', 'dir']]);
  const out: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const k = i + 1;
    const w = line.split(/\s+/);
    const cmd = w[0] ?? '';
    const path = w[1] ?? '';
    if (!['ls', 'mkdir', 'add', 'read'].includes(cmd)) return err('ops', `Line ${S(k)}: "${cmd}" is not a command. Use ls, mkdir, add or read.`);
    if (w.length !== (cmd === 'add' ? 3 : 2)) return err('ops', `Line ${S(k)}: ${cmd} takes ${cmd === 'add' ? 'a path and a text' : 'one path'}.`);
    const pp = parsePath(path, k);
    if (!pp.ok) return pp;
    const parts = pp.input;
    const text = cmd === 'add' ? (w[2] ?? '') : '';
    if (cmd === 'add' && !/^[a-z]{1,5}$/.test(text)) return err('ops', `Line ${S(k)}: the text "${text}" should be 1 to 5 lowercase letters.`);
    if (cmd === 'ls' && !kind.has(path)) return err('ops', `Line ${S(k)}: "${path}" does not exist yet, so it cannot be listed.`);
    if (cmd === 'read' && kind.get(path) !== 'file') return err('ops', `Line ${S(k)}: "${path}" is not a file, so it cannot be read.`);
    if (cmd === 'mkdir') {
      if (parts.length === 0) return err('ops', `Line ${S(k)}: the root "/" always exists; give a folder path.`);
      for (let d = 1; d <= parts.length; d++) {
        const sub = '/' + parts.slice(0, d).join('/');
        if (kind.get(sub) === 'file') return err('ops', `Line ${S(k)}: "${sub}" is a file, so no folder can be made inside it.`);
        kind.set(sub, 'dir');
      }
    }
    if (cmd === 'add') {
      if (parts.length === 0) return err('ops', `Line ${S(k)}: "/" is the root folder, not a file.`);
      const parent = parts.length === 1 ? '/' : '/' + parts.slice(0, -1).join('/');
      if (kind.get(parent) !== 'dir') return err('ops', `Line ${S(k)}: the folder "${parent}" must exist first (make it with mkdir).`);
      if (kind.get(path) === 'dir') return err('ops', `Line ${S(k)}: "${path}" is a folder, not a file.`);
      kind.set(path, 'file');
    }
    out.push([cmd, path, text]);
  }
  return { ok: true, input: out };
}

const fmt = (o: ReadonlyArray<Result>): string => JSON.stringify(o);

/** The folder tree drawn with the trie picture: one node per folder or file, files marked as ends. */
function treePic(v: Readonly<Record<string, unknown>>): Viz {
  const kids = (v['this.kids'] ?? v['fs.kids']) as Array<Record<string, number>> | undefined;
  const content = (v['this.content'] ?? v['fs.content']) as Array<string | null> | undefined;
  const nodes: Array<{ id: number; ch: string; parent: number | null; end: number; prefix: number }> = [{ id: 0, ch: '/', parent: null, end: 0, prefix: 0 }];
  if (Array.isArray(kids)) {
    kids.forEach((k, parent) => {
      for (const [name, id] of Object.entries(k)) nodes.push({ id, ch: name, parent, end: content?.[id] !== null && content?.[id] !== undefined ? 1 : 0, prefix: 0 });
    });
  }
  nodes.sort((a, b) => a.id - b.id);
  const at = typeof v['node'] === 'number' && nodes.some((x) => x.id === v['node']) ? v['node'] : null;
  const path: number[] = [];
  for (let x: number | null = at; x !== null; x = nodes.find((y) => y.id === x)?.parent ?? null) path.unshift(x);
  const files = Array.isArray(content) ? nodes.filter((x) => typeof content[x.id] === 'string').map((x) => `${x.ch}: "${String(content[x.id])}"`) : [];
  return { kind: 'trie', nodes, path, word: typeof v['path'] === 'string' ? v['path'] : '', at, answers: files };
}

function tablePic(v: Readonly<Record<string, unknown>>): Viz {
  const dirs = Array.isArray(v['dirs']) ? (v['dirs'] as string[]) : v['dirs'] instanceof Set ? [...(v['dirs'] as Set<string>)] : [];
  const filesRaw = v['files'];
  const files: Array<[string, string]> = filesRaw instanceof Map ? [...(filesRaw as Map<string, string>)] : filesRaw !== null && typeof filesRaw === 'object' ? Object.entries(filesRaw as Record<string, string>) : [];
  const table: Array<[string, string]> = [...dirs.map((d): [string, string] => [d, 'folder']), ...files.map(([p, c]): [string, string] => [p, `file "${c}"`])];
  const hot = typeof v['p'] === 'string' ? v['p'] : typeof v['path'] === 'string' ? v['path'] : null;
  return hashViz([], table, null, hot);
}

interface Folder {
  kids: Map<string, Folder>;
  file: string | null;
}

export const designInMemoryFileSystem = problem<In, Result[]>({
  id: 'design-in-memory-file-system',
  title: 'Design In-Memory File System',
  source: restCredit(242, 'Design In-Memory File System', [
    page('TakeUForward practice page: "Design In-Memory File System"', 'https://takeuforward.org/practice/dsa/design-in-memory-file-system'),
    doocs(588, 'Design In-Memory File System'),
    leetcode('design-in-memory-file-system', 588, 'Design In-Memory File System'),
  ]),
  family: 'trie',
  catalogueIds: ['t0242'],
  fields: [
    { name: 'ops', label: 'Operations', hint: 'One per line: ls /path, mkdir /path, add /path text (append text to a file), read /path. Names are 1–4 lowercase letters; paths start with / and are at most 3 levels deep.', multiline: true },
  ],
  limits: '1–8 operations; names of 1–4 lowercase letters, at most 3 levels deep; added text 1–5 lowercase letters. Every operation must be valid when it runs: ls on a path that exists, read on a file, add inside an existing folder, mkdir never through a file. (The original allows hundreds of calls and long names; this size keeps every step readable.)',
  parse(raw): Parsed<In> {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  oracle({ ops }) {
    const root: Folder = { kids: new Map(), file: null };
    const find = (path: string, make: boolean): Folder => {
      let at = root;
      for (const name of path.split('/').filter((x) => x !== '')) {
        let next = at.kids.get(name);
        if (next === undefined) {
          next = { kids: new Map(), file: null };
          if (make) at.kids.set(name, next);
        }
        at = next;
      }
      return at;
    };
    return ops.map(([cmd, path, text]): Result => {
      if (cmd === 'mkdir') {
        find(path, true);
        return null;
      }
      if (cmd === 'add') {
        const f = find(path, true);
        f.file = (f.file ?? '') + text;
        return null;
      }
      const f = find(path, false);
      if (cmd === 'read') return f.file ?? '';
      if (f.file !== null) return [path.split('/').pop() ?? ''];
      return [...f.kids.keys()].sort();
    });
  },
  format: (o) => fmt(o),
  pic: (v) => treePic(v),
  brute: {
    name: 'One flat table of full paths',
    idea: 'Keep every folder path in a set and every file path in a map from path to content. mkdir adds each folder along the path, add appends to the map, read looks the path up. ls must scan every stored path to find those that sit directly inside the folder, then sort them.',
    watch: ['op', 'path', 'text', 'p', 'names', 'dirs', 'files', 'out'],
    pic: (v) => tablePic(v),
    listing: `function solve({ ops }) {
  const dirs = new Set(['/']);
  const files = new Map();
  const out = [];
  for (const [op, path, text] of ops) {
    if (op === 'mkdir') {
      const parts = path.split('/');
      for (let k = 2; k <= parts.length; k++) {
        dirs.add(parts.slice(0, k).join('/'));
      }
      out.push(null);
    } else if (op === 'add') {
      files.set(path, (files.get(path) ?? '') + text);
      out.push(null);
    } else if (op === 'read') {
      out.push(files.get(path));
    } else if (files.has(path)) {
      out.push([path.slice(path.lastIndexOf('/') + 1)]);
    } else {
      const prefix = path === '/' ? '/' : path + '/';
      const names = [];
      for (const p of [...dirs, ...files.keys()]) {
        if (p.length > prefix.length && p.startsWith(prefix) && !p.slice(prefix.length).includes('/')) {
          names.push(p.slice(prefix.length));
        }
      }
      out.push(names.sort());
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the set of folder paths, holding only the root.', 'The root folder "/" exists before any call.', 'A Set of full path strings such as "/a/b".', 'A tree of folders is what the trie version builds instead.', 'Storing a hierarchy as a flat list of keys.'),
      N(3, 'Creates the map from file path to file content.', 'read and add need a file\'s text by its full path.', 'A Map keyed by the full path string.', 'A plain object would work too, but a Map keeps insertion order clearly.', 'Key-value storage of leaf data.'),
      N(4, 'Creates the list of answers, one per operation.', 'The caller compares each call\'s answer, including the nulls.', 'An empty array that grows with push.', 'Printing answers would lose them for comparison.', 'Collecting results of a sequence of calls.'),
      N(5, 'Takes the next operation: command, path and text.', 'Operations must run in the order given; each sees the effect of the earlier ones.', 'Destructures each [op, path, text] triple; text is empty except for add.', 'An index loop over ops works the same.', 'Replaying a list of operations.'),
      N(6, 'Checks whether the command is mkdir.', 'Each command has its own handling, chosen in this if chain.', 'A plain string comparison.', 'A switch would do the same, but listings here use if chains.', 'Dispatching on a command name.'),
      N(7, 'Splits the path at every slash.', 'Each folder along the path must exist afterwards, not just the last one.', '"/a/b".split("/") gives ["", "a", "b"]; the empty first part comes from the leading slash.', 'Splitting once and looping avoids rebuilding the string from scratch.', 'Breaking a path into its levels.'),
      N(8, 'Picks how many parts make the next folder path.', 'k = 2 is the first folder below the root, the last k is the full path.', 'k runs from 2 up to the number of parts.', 'Starting at 1 would add the empty string, not a real path.', 'Visiting every ancestor of a path.'),
      N(9, 'Adds the folder made of the first k parts.', 'mkdir also creates any missing parent folders.', 'Joins the first k parts with slashes; a Set ignores a folder already there.', 'Checking has() first would change nothing, as Set.add ignores repeats.', 'Creating all ancestors of a path.'),
      N(11, 'Records null: mkdir answers nothing.', 'Every operation gets a slot in the answers, so positions line up with the calls.', 'Pushes null onto the answers list.', 'Skipping it would shift every later answer.', 'Recording a void call.'),
      N(12, 'Handles add: append text to a file.', 'add creates the file if it is new, otherwise extends it.', 'Taken when the command is add.', 'Splitting create and append into two branches would repeat code.', 'Dispatching on a command name.'),
      N(13, 'Appends the text to the file\'s content.', 'A new file starts empty, so appending to "" creates it.', 'files.get(path) ?? "" gives the old text or an empty string; the sum is stored back.', 'An if (files.has(path)) would do the same in more lines.', 'Create-or-append in one statement.'),
      N(14, 'Records null: add answers nothing.', 'Positions of answers must match positions of calls.', 'Pushes null onto the answers list.', 'Skipping it would shift every later answer.', 'Recording a void call.'),
      N(15, 'Handles the read command.', 'read returns the whole content of an existing file.', 'Taken when the command is read.', 'Every read path is a file, as the input rules guarantee.', 'Dispatching on a command name.'),
      N(16, 'Records the file\'s content as the answer.', 'read is the only call that answers with text.', 'Looks the path up in the files map.', 'Nothing else is needed; the map holds the full text.', 'A direct lookup by key.'),
      N(17, 'Handles ls on a path that is a file.', 'Listing a file gives just that file\'s own name.', 'Taken when the remaining command is ls and the path is in the files map.', 'Checking for folders first would also work, since a path is never both.', 'Special-casing a leaf in a listing.'),
      N(18, 'Records a list holding only the file\'s name.', 'The name is the part after the last slash.', 'slice from just after lastIndexOf("/").', 'Returning the full path would not match what ls promises.', 'Taking the last component of a path.'),
      N(20, 'Builds the prefix every direct child path starts with.', 'Children of "/a" look like "/a/x"; children of the root look like "/x".', 'The root already ends in a slash; any other folder gets one added.', 'Without the slash, "/ab" would wrongly look like a child of "/a".', 'Prefix tests on path strings.'),
      N(21, 'Creates the list of names found inside the folder.', 'ls answers with the names, not the full paths.', 'An empty array to fill during the scan.', 'Filtering into a new array in one line is the same work.', 'Collecting matches of a scan.'),
      N(22, 'Takes the next stored path, folder or file.', 'With a flat table, the only way to find children is to look at every path.', 'Spreads the folder set and the file paths into one array to loop over.', 'This full scan is exactly what the trie avoids.', 'A linear scan over all keys.'),
      N(23, 'Checks that p is directly inside the folder.', 'It must be longer than the prefix, start with it, and have no further slash after it.', 'Three conditions joined with &&; the last rules out grandchildren like "/a/b/c" for "/a".', 'Splitting p and comparing levels would be slower and longer.', 'Picking direct children out of flat paths.'),
      N(24, 'Records the child\'s name.', 'The name is the part of p after the prefix.', 'slice(prefix.length) drops the folder part.', 'Storing p whole would give full paths instead of names.', 'Turning a path into a name.'),
      N(27, 'Records the names in sorted order.', 'ls promises names in dictionary order, and the scan order is insertion order.', 'sort with no comparator orders strings alphabetically.', 'Keeping the set sorted at all times would cost on every insert.', 'Sorting a result before returning it.'),
      N(30, 'Returns every operation\'s answer.', 'The caller checks the whole sequence of answers.', 'out has one entry per operation.', 'Returning only the last answer would hide the others.', 'The end of a replay.'),
    ],
    complexity: { time: 'O(P·L) per ls', space: 'O(P·L)', reason: 'mkdir, add and read touch only the path (length L), but every ls scans all P stored paths and compares strings of length L. All P paths are stored as full strings.' },
  },
  optimal: {
    name: 'A trie of folder names',
    idea: 'Store the disk as a tree: each node is a folder or a file, and its children are kept by name, exactly like a trie whose letters are whole names. Every call walks the path one name at a time, so its cost depends on the path, not on how many files exist; ls only sorts the one folder\'s children.',
    watch: ['op', 'path', 'text', 'name', 'node', 'out', 'fs.kids', 'fs.content', 'this.kids', 'this.content'],
    listing: `function solve({ ops }) {
  const fs = new FileSystem();
  const out = [];
  for (const [op, path, text] of ops) {
    if (op === 'ls') {
      out.push(fs.ls(path));
    } else if (op === 'mkdir') {
      fs.mkdir(path);
      out.push(null);
    } else if (op === 'add') {
      fs.addContentToFile(path, text);
      out.push(null);
    } else {
      out.push(fs.readContentFromFile(path));
    }
  }
  return out;
}
class FileSystem {
  constructor() {
    this.kids = [{}];
    this.content = [null];
  }
  walk(path) {
    const parts = path.split('/').filter((p) => p.length > 0);
    let node = 0;
    for (const name of parts) {
      if (this.kids[node][name] === undefined) {
        this.kids[node][name] = this.kids.length;
        this.kids.push({});
        this.content.push(null);
      }
      node = this.kids[node][name];
    }
    return node;
  }
  ls(path) {
    const node = this.walk(path);
    if (this.content[node] !== null) {
      return [path.slice(path.lastIndexOf('/') + 1)];
    }
    return Object.keys(this.kids[node]).sort();
  }
  mkdir(path) {
    this.walk(path);
  }
  addContentToFile(path, text) {
    const node = this.walk(path);
    if (this.content[node] === null) {
      this.content[node] = '';
    }
    this.content[node] += text;
  }
  readContentFromFile(path) {
    return this.content[this.walk(path)];
  }
}`,
    notes: [
      header,
      N(2, 'Creates the file system object.', 'All operations act on one shared disk, as the judge would do.', 'new FileSystem() runs the constructor further down.', 'Plain arrays without a class would hide the design part of the task.', 'Driving a design class from a list of operations.'),
      N(3, 'Creates the list of answers, one per operation.', 'The caller compares every call\'s answer, including the nulls.', 'An empty array that grows with push.', 'Printing answers would lose them for comparison.', 'Collecting results of a sequence of calls.'),
      N(4, 'Takes the next operation: command, path and text.', 'Operations run in order; each sees what earlier ones did.', 'Destructures each [op, path, text] triple; text is empty except for add.', 'An index loop over ops works the same.', 'Replaying a list of operations.'),
      N(5, 'Checks whether the command is ls.', 'Each command calls a different method.', 'A plain string comparison starting an if chain.', 'A map from command to method would also work.', 'Dispatching on a command name.'),
      N(6, 'Calls ls and records the list it returns.', 'ls is one of the two calls that answer with data.', 'The returned array goes straight into out.', 'Copying it first is unnecessary, as ls builds a new array.', 'Recording a call\'s result.'),
      N(7, 'Handles the mkdir command.', 'mkdir creates a folder and any missing parents.', 'Taken when the command is mkdir.', 'The order of the branches does not matter; each command is tested once.', 'Dispatching on a command name.'),
      N(8, 'Calls mkdir on the path.', 'The folders must exist before later calls use them.', 'mkdir returns nothing.', 'Nothing else is needed for this command.', 'Calling a void method.'),
      N(9, 'Records null for mkdir.', 'Every call gets an answer slot, so positions line up.', 'Pushes null onto the answers list.', 'Skipping it would shift every later answer.', 'Recording a void call.'),
      N(10, 'Handles the add command.', 'add appends text to a file, creating the file if needed.', 'Taken when the command is add.', 'A separate create command is not part of the interface.', 'Dispatching on a command name.'),
      N(11, 'Calls addContentToFile with the path and the text.', 'The file\'s content must change before later reads.', 'The method returns nothing.', 'Nothing else is needed for this command.', 'Calling a void method.'),
      N(12, 'Records null for add.', 'Positions of answers must match positions of calls.', 'Pushes null onto the answers list.', 'Skipping it would shift every later answer.', 'Recording a void call.'),
      N(14, 'Calls readContentFromFile and records the text.', 'The remaining command is read, which answers with the file\'s content.', 'The returned string goes into out.', 'Testing op === "read" again is unnecessary; it is the only command left.', 'Recording a call\'s result.'),
      N(17, 'Returns every operation\'s answer.', 'The caller checks the whole sequence.', 'out has one entry per operation.', 'Returning only the last answer would hide the others.', 'The end of a replay.'),
      N(19, 'Declares the FileSystem class.', 'The problem asks for an object that keeps the disk between calls.', 'A constructor, a shared walk helper and the four interface methods.', 'A closure over two arrays would work too, but a class matches the interface asked for.', 'Design problems with state kept across calls.'),
      N(20, 'Starts the constructor.', 'The root folder must exist before the first call.', 'Runs once, when new FileSystem() is called.', 'Creating the root lazily would add a check to every call.', 'Setting up an object\'s state.'),
      N(21, 'Creates the tree with only the root, node 0.', 'kids[x] maps a child\'s name to its node number.', 'An array of plain objects; a node is its index.', 'Node objects with a children map work too, but numbered nodes are easier to show.', 'A trie keyed by whole names.'),
      N(22, 'Marks the root as a folder.', 'content[x] is null for a folder and a string for a file.', 'An array kept the same length as kids.', 'A separate isFile flag plus a content field is the same idea split in two.', 'One array telling folders from files.'),
      N(24, 'Starts walk, which finds (or makes) the node for a path.', 'All four methods need to reach a path\'s node, so the walk is written once.', 'Returns the node number at the end of the path.', 'Writing the loop in each method would repeat it four times.', 'A shared helper for path lookups.'),
      N(25, 'Splits the path into its names.', 'The tree has one level per name.', 'split("/") then filter drops the empty pieces from the leading slash (and the root\'s "/").', 'A regular expression split does the same with more to read.', 'Breaking a path into levels.'),
      N(26, 'Starts at the root.', 'Every path is absolute, measured from "/".', 'node = 0 is the root.', 'Keeping a current-folder pointer would be needed only for relative paths.', 'Starting a trie walk.'),
      N(27, 'Takes the next name along the path.', 'The walk goes one level down per name.', 'A for…of loop over parts; the root path has none, so the loop is skipped.', 'An index loop works the same.', 'Walking a path level by level.'),
      N(28, 'Checks whether this folder has no child with that name.', 'mkdir and add may name folders or files that do not exist yet.', 'undefined means the name is new here.', 'Names are 1–4 lowercase letters, so they cannot collide with built-in object keys.', 'Insert-if-missing in a trie.'),
      N(29, 'Links the name to a new node number.', 'The new node takes the next free index.', 'this.kids.length is the index the next push will use.', 'Pushing first and using length - 1 is equivalent.', 'Allocating a node by index.'),
      N(30, 'Creates the new node with no children.', 'Later names may be placed below it.', 'Pushes an empty object.', 'A Map per node also works.', 'Growing a flat tree.'),
      N(31, 'Marks the new node as a folder for now.', 'add turns its last node into a file afterwards; mkdir leaves it a folder.', 'Pushes null onto content.', 'Deciding file or folder here would need to know the caller.', 'Keeping parallel arrays in step.'),
      N(33, 'Steps down to the child with that name.', 'The next name is looked up inside this folder.', 'Reads the child number from kids[node].', 'Nothing else moves the cursor.', 'Walking one level down a trie.'),
      N(35, 'Returns the node at the end of the path.', 'Callers read or change that node.', 'node is the last name\'s node, or 0 for the root.', 'Returning the parent instead would suit only add.', 'Ending a trie walk.'),
      N(37, 'Starts ls for a path.', 'ls answers with a file\'s own name or a folder\'s sorted contents.', 'Receives the path from solve.', 'Splitting it into two methods would change the interface.', 'A method that answers a question.'),
      N(38, 'Finds the path\'s node.', 'The node tells whether the path is a file or a folder.', 'Calls walk; every ls path exists, so nothing new is created.', 'A separate find-only walk would add code without changing the result here.', 'Looking up a node by path.'),
      N(39, 'Checks whether the node is a file.', 'Listing a file gives only that file\'s name.', 'A file\'s content is a string, never null.', 'A separate type array would hold the same fact.', 'Special-casing a leaf.'),
      N(40, 'Returns the file\'s own name in a list.', 'The name is the part after the last slash.', 'slice from just after lastIndexOf("/").', 'Returning the whole path would not match ls\'s promise.', 'Taking the last component of a path.'),
      N(42, 'Returns the folder\'s child names, sorted.', 'Only this folder\'s children are read, not every path on the disk.', 'Object.keys lists the names; sort puts them in dictionary order.', 'Keeping children sorted on every insert would make ls cheaper but inserts dearer.', 'Listing one node\'s children in order.'),
      N(44, 'Starts mkdir for a path.', 'The folder and any missing parents must exist afterwards.', 'Receives the path from solve.', 'Nothing more than a walk is needed.', 'A method that changes state.'),
      N(45, 'Walks the path, creating missing folders.', 'walk already makes any missing node as a folder.', 'The returned node is not needed.', 'A separate create loop would repeat walk.', 'Reusing a helper for its side effect.'),
      N(47, 'Starts addContentToFile for a path and some text.', 'It creates the file if new, then appends the text.', 'Receives the path and the text from solve.', 'The interface keeps create and append in one call.', 'A method that changes state.'),
      N(48, 'Finds or creates the file\'s node.', 'A new file needs a node; an existing one is found.', 'Calls walk; the parent folder already exists.', 'Walking to the parent and adding by hand would repeat walk.', 'Looking up a node by path.'),
      N(49, 'Checks whether the node is still marked as a folder.', 'A brand new node starts as a folder and must become an empty file first.', 'content[node] === null means not a file yet.', 'Using ?? "" when appending would do the same in one line.', 'Turning a fresh node into a file.'),
      N(50, 'Turns the node into an empty file.', 'Appending to null would give the text "null…".', 'Sets content[node] to the empty string.', 'Setting it straight to text would need an else for appends.', 'Initialising before appending.'),
      N(52, 'Appends the text to the file.', 'Repeated adds extend the same file.', '+= joins the old content and the new text.', 'Replacing the content would lose earlier adds.', 'Appending to a stored string.'),
      N(54, 'Starts readContentFromFile for a path.', 'read answers with all the text stored in that file so far.', 'Receives the path from solve; every read path is an existing file.', 'Returning a copy is unnecessary, as strings cannot be changed.', 'A method that only answers a question.'),
      N(55, 'Returns the content stored at the file\'s node.', 'The node found by walk holds the file\'s full text.', 'walk finds the node; content[node] is its string.', 'Keeping a separate path-to-content map would duplicate the tree.', 'Looking up data at a trie node.'),
    ],
    complexity: { time: 'O(L + k log k) per call', space: 'O(N + C)', reason: 'Each call walks the path\'s L characters once; ls also sorts the k children of one folder. The tree has one node per folder or file (N) plus the stored content (C).' },
  },
  teaching: {
    statement: 'Build a small file system in memory. It starts with only the root folder "/". It supports four calls: ls(path) lists a folder\'s direct contents in dictionary order, or gives just the file\'s name if the path is a file; mkdir(path) creates a folder and any missing parent folders; addContentToFile(path, text) creates the file if needed and appends the text; readContentFromFile(path) returns the file\'s whole text. Run a list of calls in order and report what each one answered.',
    inputFormat: 'ops: one call per line — "ls /path", "mkdir /path", "add /path text" or "read /path". Paths start with "/" and do not end with "/" (only the root is "/").',
    outputFormat: 'A list with one entry per call: a sorted list of names for ls, the text for read, and null for mkdir and add.',
    intuition: 'A path is a sequence of names, just as a word is a sequence of letters. Store folders as a trie whose edges are names: every call walks its own path and never looks at the rest of the disk.',
    bruteForce: 'Keep every folder path in a set and every file in a map from full path to text. Most calls are lookups, but ls must scan every stored path to find the direct children, then sort them.',
    optimal: 'Keep a tree of nodes with children by name and content for files. Each call walks its path once; ls sorts only the children of one folder.',
    edgeCases: ['ls on the root of an empty disk returns an empty list.', 'ls on a file returns a list holding just the file\'s name.', 'mkdir on a deep path creates every missing folder along the way.', 'Repeated add calls on one file append; read returns everything added so far.'],
    mistakes: ['Overwriting a file\'s content on add instead of appending.', 'Testing children with startsWith("/a") without the trailing slash, which wrongly includes "/ab".', 'Forgetting to sort the names that ls returns.'],
    hints: ['What do a path made of names and a word made of letters have in common?', 'How can one node tell whether it is a folder or a file?', 'Which call is expensive in a flat table of paths, and why?'],
    interview: 'Clarify what ls does on a file and whether add appends. Sketch the node: children by name plus optional content. Mention that a sorted map (TreeMap) for children makes ls output sorted without a sort.',
  },
  examples: [
    { name: 'Folder with a file and a subfolder', raw: { ops: 'mkdir /docs/old\nadd /docs/memo hi\nadd /docs/memo yo\nls /docs\nread /docs/memo\nls /docs/memo\nls /' }, why: 'mkdir makes two levels at once, the second add appends to an existing file, and ls is called on a folder, a file and the root.' },
    { name: 'Empty root', raw: { ops: 'ls /\nmkdir /a\nls /' }, why: 'ls on the root of an empty disk answers an empty list; after mkdir it lists one name.' },
    { name: 'Deep folders and a file at the root', raw: { ops: 'add /x ab\nread /x\nmkdir /y/z/w\nadd /x cd\nread /x\nls /y' }, why: 'A file directly in the root, a three-level mkdir, and a read before and after appending.' },
    { name: 'Names are sorted', raw: { ops: 'mkdir /pear\nmkdir /fig\nadd /kiwi a\nmkdir /apl\nls /' }, why: 'Children were created out of order; ls must return them in dictionary order.' },
  ],
  generate(rand) {
    const names = ['a', 'b', 'c', 'ab'];
    const kind = new Map<string, 'dir' | 'file'>([['/', 'dir']]);
    const lines: string[] = [];
    const pick = <T,>(xs: ReadonlyArray<T>): T => xs[randInt(rand, 0, xs.length - 1)] as T;
    const count = randInt(rand, 1, 8);
    for (let k = 0; k < count; k++) {
      const dirs = [...kind].filter(([, t]) => t === 'dir').map(([p]) => p);
      const files = [...kind].filter(([, t]) => t === 'file').map(([p]) => p);
      const r = rand();
      const child = (parent: string): string => (parent === '/' ? '/' : parent + '/') + pick(names);
      if (r < 0.3) {
        let p = pick(dirs);
        const depth = randInt(rand, 1, 2);
        for (let d = 0; d < depth && p.split('/').length <= 3; d++) p = child(p);
        if (p === '/' || kind.get(p) === 'file' || p.split('/').length > 4) continue;
        let ok = true;
        const parts = p.slice(1).split('/');
        for (let d = 1; d <= parts.length; d++) if (kind.get('/' + parts.slice(0, d).join('/')) === 'file') ok = false;
        if (!ok) continue;
        for (let d = 1; d <= parts.length; d++) kind.set('/' + parts.slice(0, d).join('/'), 'dir');
        lines.push(`mkdir ${p}`);
      } else if (r < 0.6) {
        const p = files.length > 0 && rand() < 0.3 ? pick(files) : child(pick(dirs.filter((d) => d.split('/').length <= 3)));
        if (kind.get(p) === 'dir') continue;
        kind.set(p, 'file');
        lines.push(`add ${p} ${pick(['x', 'yz', 'ab', 'q'])}`);
      } else if (r < 0.75 && files.length > 0) {
        lines.push(`read ${pick(files)}`);
      } else {
        lines.push(`ls ${pick([...kind.keys()])}`);
      }
    }
    if (lines.length === 0) lines.push('ls /');
    return { ops: lines.join('\n') };
  },
});
