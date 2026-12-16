import { lldCredit, t, type LldProblem } from '../types.js';

export type Role = 'view' | 'edit';

export type FileOp =
  | { readonly op: 'mkdir'; readonly user: string; readonly path: string }
  | { readonly op: 'upload'; readonly user: string; readonly path: string; readonly content: string }
  | { readonly op: 'read'; readonly user: string; readonly path: string; readonly version?: number }
  | { readonly op: 'restore'; readonly user: string; readonly path: string; readonly version: number }
  | { readonly op: 'share'; readonly user: string; readonly path: string; readonly with: string; readonly role: Role }
  | { readonly op: 'delete'; readonly user: string; readonly path: string }
  | { readonly op: 'ls'; readonly user: string; readonly path: string }
  | { readonly op: 'quota'; readonly user: string; readonly bytes: number };

const CHUNK = 4;

/** Composite: folders and files share a name, a parent and a path. */
abstract class Node {
  parent: Folder | null = null;
  constructor(readonly name: string) {}
  path(): string {
    return this.parent === null ? '' : `${this.parent.path()}/${this.name}`;
  }
  /** The first path segment names the owner: /ana/... belongs to ana. */
  owner(): string {
    return this.path().split('/')[1] ?? '';
  }
  abstract label(): string;
}

class Folder extends Node {
  readonly children = new Map<string, Node>();
  add(n: Node): void {
    n.parent = this;
    this.children.set(n.name, n);
  }
  label(): string {
    return `${this.name}/`;
  }
  /** Total size of the current version of every file below this folder. */
  size(): number {
    let total = 0;
    for (const c of this.children.values()) total += c instanceof Folder ? c.size() : c instanceof FileNode ? c.current()?.size ?? 0 : 0;
    return total;
  }
}

class Version {
  constructor(readonly number: number, readonly chunks: ReadonlyArray<string>, readonly size: number) {}
  content(): string {
    return this.chunks.join('');
  }
}

class FileNode extends Node {
  readonly versions: Version[] = [];
  current(): Version | undefined {
    return this.versions[this.versions.length - 1];
  }
  label(): string {
    return `${this.name} (v${String(this.versions.length)})`;
  }
}

/** Content-addressed chunks with reference counts: identical chunks are stored once. */
class ChunkStore {
  private readonly refs = new Map<string, number>();
  put(chunks: ReadonlyArray<string>): number {
    let fresh = 0;
    for (const c of chunks) {
      const n = this.refs.get(c) ?? 0;
      if (n === 0) fresh += c.length;
      this.refs.set(c, n + 1);
    }
    return fresh;
  }
  release(chunks: ReadonlyArray<string>): number {
    let freed = 0;
    for (const c of chunks) {
      const n = (this.refs.get(c) ?? 0) - 1;
      if (n <= 0) {
        this.refs.delete(c);
        freed += c.length;
      } else this.refs.set(c, n);
    }
    return freed;
  }
  static split(content: string): string[] {
    const out: string[] = [];
    for (let i = 0; i < content.length; i += CHUNK) out.push(content.slice(i, i + CHUNK));
    return out;
  }
}

class AccessControl {
  private readonly grants = new Map<Node, Map<string, Role>>();
  grant(node: Node, user: string, role: Role): void {
    const m = this.grants.get(node) ?? new Map<string, Role>();
    m.set(user, role);
    this.grants.set(node, m);
  }
  /** Grants are inherited: the strongest grant on the node or any ancestor counts. */
  can(user: string, node: Node, need: 'read' | 'write'): boolean {
    if (node.owner() === user) return true;
    let best: Role | null = null;
    for (let n: Node | null = node; n !== null; n = n.parent) {
      const r = this.grants.get(n)?.get(user);
      if (r === 'edit') best = 'edit';
      else if (r === 'view' && best === null) best = 'view';
    }
    return need === 'read' ? best !== null : best === 'edit';
  }
}

class StorageService {
  private readonly root = new Folder('');
  private readonly store = new ChunkStore();
  private readonly acl = new AccessControl();
  private readonly quotas = new Map<string, number>();

  setQuota(user: string, bytes: number): string {
    if (!Number.isInteger(bytes) || bytes < 0) throw new Error('Quota must be a whole number of bytes');
    this.quotas.set(user, bytes);
    return `${user} quota ${String(bytes)} bytes`;
  }

  mkdir(user: string, path: string): string {
    const { parent, name } = this.locate(path);
    if (parent.children.has(name)) throw new Error(`Already exists: ${path}`);
    if (!this.acl.can(user, parent, 'write')) return `refused: ${user} cannot write ${parent.path()}`;
    parent.add(new Folder(name));
    return `created ${path}`;
  }

  upload(user: string, path: string, content: string): string {
    const { parent, name } = this.locate(path);
    const existing = parent.children.get(name);
    if (existing instanceof Folder) throw new Error(`${path} is a folder`);
    const target: Node = existing ?? parent;
    if (!this.acl.can(user, target, 'write')) return `refused: ${user} cannot write ${target.path()}`;
    const file = existing instanceof FileNode ? existing : new FileNode(name);
    return this.addVersion(file, parent, ChunkStore.split(content), content.length, '');
  }

  read(user: string, path: string, version: number | undefined): string {
    const file = this.file(path);
    if (!this.acl.can(user, file, 'read')) return `refused: ${user} cannot read ${path}`;
    const v = version === undefined ? file.current() : file.versions[version - 1];
    if (v === undefined) return `refused: ${path} has no version ${String(version)}`;
    return `${path} v${String(v.number)}: ${v.content()}`;
  }

  restore(user: string, path: string, version: number): string {
    const file = this.file(path);
    if (!this.acl.can(user, file, 'write')) return `refused: ${user} cannot write ${path}`;
    const v = file.versions[version - 1];
    if (v === undefined) return `refused: ${path} has no version ${String(version)}`;
    // Restoring never copies bytes: the new version points at the same chunks.
    return this.addVersion(file, file.parent ?? this.root, v.chunks, v.size, ` = v${String(version)}`);
  }

  share(user: string, path: string, other: string, role: Role): string {
    const node = this.node(path);
    if (node.owner() !== user) return `refused: only ${node.owner()} can share ${path}`;
    this.acl.grant(node, other, role);
    return `${other} can ${role} ${path}`;
  }

  delete(user: string, path: string): string {
    const node = this.node(path);
    if (!this.acl.can(user, node, 'write')) return `refused: ${user} cannot write ${path}`;
    if (node instanceof Folder) {
      if (node.children.size > 0) return `refused: ${path} is not empty`;
      node.parent?.children.delete(node.name);
      return `deleted ${path}`;
    }
    const file = node as FileNode;
    let freed = 0;
    for (const v of file.versions) freed += this.store.release(v.chunks);
    file.parent?.children.delete(file.name);
    const n = file.versions.length;
    return `deleted ${path} (${String(n)} version${n === 1 ? '' : 's'}, freed ${String(freed)} bytes)`;
  }

  ls(user: string, path: string): string {
    const node = this.node(path);
    if (!(node instanceof Folder)) throw new Error(`${path} is not a folder`);
    if (!this.acl.can(user, node, 'read')) return `refused: ${user} cannot read ${path}`;
    const items = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name)).map((c) => c.label());
    return `${path}: ${items.length === 0 ? 'empty' : items.join(', ')}`;
  }

  private addVersion(file: FileNode, parent: Folder, chunks: ReadonlyArray<string>, size: number, note: string): string {
    const owner = parent.owner();
    const limit = this.quotas.get(owner);
    const home = this.root.children.get(owner);
    const usage = (home instanceof Folder ? home.size() : 0) - (file.current()?.size ?? 0) + size;
    // Quota is charged to the folder's owner, whoever uploads.
    if (limit !== undefined && usage > limit) return `refused: ${owner}'s quota of ${String(limit)} bytes would be exceeded (${String(usage)})`;
    const fresh = this.store.put(chunks);
    if (file.parent === null) parent.add(file);
    file.versions.push(new Version(file.versions.length + 1, chunks, size));
    return `${file.path()} v${String(file.versions.length)}${note} (${String(size)} bytes, ${String(fresh)} new stored)`;
  }

  private segments(path: string): string[] {
    if (!path.startsWith('/')) throw new Error(`Paths must start with /: ${path}`);
    const parts = path.split('/').filter((p) => p !== '');
    if (parts.length === 0) throw new Error('The root cannot be used directly');
    // Each user's top folder exists implicitly.
    const top = parts[0] ?? '';
    if (!this.root.children.has(top)) this.root.add(new Folder(top));
    return parts;
  }
  private locate(path: string): { parent: Folder; name: string } {
    const parts = this.segments(path);
    if (parts.length < 2) throw new Error(`Already exists: ${path}`);
    const parent = this.walk(parts.slice(0, -1));
    if (!(parent instanceof Folder)) throw new Error(`No folder ${parent.path()}`);
    return { parent, name: parts[parts.length - 1] ?? '' };
  }
  private node(path: string): Node {
    return this.walk(this.segments(path));
  }
  private file(path: string): FileNode {
    const n = this.node(path);
    if (!(n instanceof FileNode)) throw new Error(`No such file ${path}`);
    return n;
  }
  private walk(parts: ReadonlyArray<string>): Node {
    let n: Node = this.root;
    for (const p of parts) {
      const next: Node | undefined = n instanceof Folder ? n.children.get(p) : undefined;
      if (next === undefined) throw new Error(`No folder ${n.path()}/${p}`);
      n = next;
    }
    return n;
  }
}

function simulate(ops: ReadonlyArray<FileOp>): string[] {
  const s = new StorageService();
  return ops.map((o) => {
    switch (o.op) {
      case 'mkdir':
        return s.mkdir(o.user, o.path);
      case 'upload':
        return s.upload(o.user, o.path, o.content);
      case 'read':
        return s.read(o.user, o.path, o.version);
      case 'restore':
        return s.restore(o.user, o.path, o.version);
      case 'share':
        return s.share(o.user, o.path, o.with, o.role);
      case 'delete':
        return s.delete(o.user, o.path);
      case 'ls':
        return s.ls(o.user, o.path);
      case 'quota':
        return s.setQuota(o.user, o.bytes);
    }
  });
}

const source = { number: 29, title: 'File Storage Manager', level: 'Advanced', origin: 'owner-brief' } as const;
const mkdir = (user: string, path: string): FileOp => ({ op: 'mkdir', user, path });
const upload = (user: string, path: string, content: string): FileOp => ({ op: 'upload', user, path, content });
const read = (user: string, path: string): FileOp => ({ op: 'read', user, path });
const share = (user: string, path: string, w: string, role: Role): FileOp => ({ op: 'share', user, path, with: w, role });

export const l29: LldProblem<ReadonlyArray<FileOp>, string[]> = {
  id: 'lld-29',
  source,
  credit: lldCredit(source, [{ label: 'techinterview.org — LLD file storage', url: 'https://www.techinterview.org/post/3233467091/lld-file-storage/' }]),
  statement:
    'Design the storage layer of a cloud drive: users keep folders and files under their own top folder; every upload creates a new version, and old versions can be read or restored. File content is split into chunks stored once by content (deduplicated, reference-counted). Owners share folders or files with view or edit rights, inherited by everything below. Each owner has a quota on the current size of their files, charged to the owner even when someone else uploads.',
  functional: [
    'Create folders; upload files (new file or new version).',
    'Read the latest or a given version; restore an old version as a new one.',
    'Store content in 4-character chunks, deduplicated across all files.',
    'Share a path with view or edit; rights inherit downwards; only the owner shares.',
    'Delete files (freeing chunks no one else uses) and empty folders.',
    'List a folder; enforce per-owner quotas.',
  ],
  nonFunctional: ['Restoring or re-uploading identical content stores no new bytes.', 'Permission checks happen on every operation.', 'Composite structure: folders and files treated alike where possible.'],
  clarifying: [
    { question: 'What does the quota count?', assumption: 'The current version of each file (not history, not deduplication savings).' },
    { question: 'Who is charged when an editor uploads?', assumption: 'The owner of the top folder.' },
    { question: 'Can a viewer list a folder?', assumption: 'Yes; viewing covers read and list.' },
    { question: 'Can non-empty folders be deleted?', assumption: 'No; delete contents first.' },
  ],
  entities: [
    { name: 'StorageService', responsibility: 'Facade: paths, permissions, quotas, versions, deletion.' },
    { name: 'Node', responsibility: 'Common part of files and folders: name, parent, path, owner.' },
    { name: 'Folder', responsibility: 'Holds children; computes size.' },
    { name: 'FileNode', responsibility: 'Holds versions.' },
    { name: 'Version', responsibility: 'Chunk list and size of one revision.' },
    { name: 'ChunkStore', responsibility: 'Reference-counted content-addressed chunks.' },
    { name: 'AccessControl', responsibility: 'Grants per node; inherited permission check.' },
  ],
  relationships: [
    { from: 'Folder', to: 'Node', kind: 'inheritance', multiplicity: '', why: 'A folder is a node.' },
    { from: 'FileNode', to: 'Node', kind: 'inheritance', multiplicity: '', why: 'A file is a node.' },
    { from: 'Folder', to: 'Node', kind: 'composition', multiplicity: '1 → 0..* children', why: 'The tree (Composite).' },
    { from: 'FileNode', to: 'Version', kind: 'composition', multiplicity: '1 → 1..*', why: 'Revision history.' },
    { from: 'Version', to: 'ChunkStore', kind: 'dependency', multiplicity: '', why: 'Chunks are shared, not owned.' },
    { from: 'StorageService', to: 'ChunkStore', kind: 'composition', multiplicity: '1 → 1', why: 'One store for all users.' },
    { from: 'StorageService', to: 'AccessControl', kind: 'composition', multiplicity: '1 → 1', why: 'Checks every operation.' },
    { from: 'StorageService', to: 'Folder', kind: 'composition', multiplicity: '1 → 1 root', why: 'The tree root.' },
  ],
  model: {
    types: [
      t('svc', 'StorageService', 'class', ['mkdir:files', 'upload:files', 'read:files', 'restore:files', 'share:files', 'delete:files', 'ls:files', '-addVersion:files'], [['root', 'folder'], ['store', 'chunks'], ['acl', 'acl']]),
      t('node', 'Node', 'abstract', ['path:tree', 'owner:tree', 'label:tree'], [['parent', null]]),
      t('folder', 'Folder', 'class', ['add:tree', 'size:tree', 'label:tree'], [['children', 'node']], ['node']),
      t('file', 'FileNode', 'class', ['current:versions', 'label:versions'], [['versions', 'ver']], ['node']),
      t('ver', 'Version', 'class', ['content:versions']),
      t('chunks', 'ChunkStore', 'class', ['put:storage', 'release:storage', 'split:storage']),
      t('acl', 'AccessControl', 'class', ['grant:access', 'can:access'], [['grants', 'node']]),
    ],
  },
  patterns: [
    { name: 'Composite', where: 'Node / Folder / FileNode', why: 'Paths, owners, permissions and listing work on any node; size recurses through folders.' },
    { name: 'Flyweight (content addressing)', where: 'ChunkStore', why: 'Identical chunks across files and versions are stored once and shared by reference count.' },
    { name: 'Facade', where: 'StorageService', why: 'One entry point that applies permissions and quotas consistently.' },
  ],
  simulate,
  code: [
    { src: 'return this.path().split(\'/\')[1] ?? \'\';', what: 'Ownership from the path.', why: 'Every top folder belongs to one user.', how: 'Shares never change ownership.' },
    { src: 'if (n === 0) fresh += c.length;', what: 'Only never-seen chunks cost storage.', why: 'Deduplication.', how: 'Reference count from 0 to 1 means new bytes.' },
    { src: '/** Grants are inherited: the strongest grant on the node or any ancestor counts. */', what: 'Inherited permissions.', why: 'Sharing a folder shares everything inside, including later files.', how: 'Walk up the parents.' },
    { src: '// Restoring never copies bytes: the new version points at the same chunks.', what: 'Cheap restore.', why: 'Old content is already stored.', how: 'Chunk references go up; new bytes stay 0.' },
    { src: '// Quota is charged to the folder\'s owner, whoever uploads.', what: 'Quota by owner.', why: 'An editor should not be able to fill someone else’s space for free — or be charged for it.', how: 'Usage is the owner’s current sizes with this file replaced.' },
  ],
  sample: [mkdir('ana', '/ana/docs'), upload('ana', '/ana/docs/a.txt', 'abcdabcdxy')],
  cases: [
    {
      name: 'versions, deduplication, restore, listing',
      kind: 'example',
      input: [mkdir('ana', '/ana/docs'), upload('ana', '/ana/docs/a.txt', 'abcdabcdxy'), upload('ana', '/ana/docs/a.txt', 'abcdxyzw'), read('ana', '/ana/docs/a.txt'), { op: 'restore', user: 'ana', path: '/ana/docs/a.txt', version: 1 }, { op: 'ls', user: 'ana', path: '/ana/docs' }, { op: 'read', user: 'ana', path: '/ana/docs/a.txt', version: 2 }],
      expected: [
        'created /ana/docs',
        '/ana/docs/a.txt v1 (10 bytes, 6 new stored)',
        '/ana/docs/a.txt v2 (8 bytes, 4 new stored)',
        '/ana/docs/a.txt v2: abcdxyzw',
        '/ana/docs/a.txt v3 = v1 (10 bytes, 0 new stored)',
        '/ana/docs: a.txt (v3)',
        '/ana/docs/a.txt v2: abcdxyzw',
      ],
      why: '“abcd” repeats inside v1 and again in v2, so only “xy” and then “xyzw” are new; restoring v1 stores nothing.',
    },
    {
      name: 'inherited sharing and owner quota',
      kind: 'edge',
      input: [{ op: 'quota', user: 'ana', bytes: 20 }, mkdir('ana', '/ana/team'), share('ana', '/ana/team', 'bo', 'edit'), mkdir('bo', '/ana/team/plans'), upload('bo', '/ana/team/plans/p.txt', '123456789012'), upload('bo', '/ana/team/plans/q.txt', '1234567890'), upload('bo', '/ana/team/plans/q.txt', '12345678'), share('ana', '/ana/team', 'cy', 'view'), read('cy', '/ana/team/plans/q.txt')],
      expected: [
        'ana quota 20 bytes',
        'created /ana/team',
        'bo can edit /ana/team',
        'created /ana/team/plans',
        '/ana/team/plans/p.txt v1 (12 bytes, 12 new stored)',
        "refused: ana's quota of 20 bytes would be exceeded (22)",
        '/ana/team/plans/q.txt v1 (8 bytes, 0 new stored)',
        'cy can view /ana/team',
        '/ana/team/plans/q.txt v1: 12345678',
      ],
      why: 'bo’s rights on /ana/team cover the new subfolder; ana is charged for bo’s files; q.txt reuses p.txt’s chunks; cy’s view right reaches files created later.',
    },
    {
      name: 'no rights, view is not edit, only owners share, delete frees chunks',
      kind: 'failure',
      input: [mkdir('ana', '/ana/x'), upload('ana', '/ana/x/f.txt', 'aaaa'), upload('bo', '/ana/x/g.txt', 'bb'), read('bo', '/ana/x/f.txt'), share('ana', '/ana/x', 'bo', 'view'), { op: 'delete', user: 'bo', path: '/ana/x/f.txt' }, share('bo', '/ana/x', 'cy', 'edit'), { op: 'restore', user: 'ana', path: '/ana/x/f.txt', version: 4 }, { op: 'delete', user: 'ana', path: '/ana/x/f.txt' }, { op: 'ls', user: 'ana', path: '/ana/x' }],
      expected: [
        'created /ana/x',
        '/ana/x/f.txt v1 (4 bytes, 4 new stored)',
        'refused: bo cannot write /ana/x',
        'refused: bo cannot read /ana/x/f.txt',
        'bo can view /ana/x',
        'refused: bo cannot write /ana/x/f.txt',
        'refused: only ana can share /ana/x',
        'refused: /ana/x/f.txt has no version 4',
        'deleted /ana/x/f.txt (1 version, freed 4 bytes)',
        '/ana/x: empty',
      ],
      why: 'Every refusal changes nothing; deleting the only reference frees the chunk.',
    },
  ],
  invalid: [
    { name: 'relative path', input: [mkdir('ana', 'ana/docs')], error: 'Paths must start with /', why: 'Ambiguous location.' },
    { name: 'missing parent', input: [upload('ana', '/ana/zz/a.txt', 'x')], error: 'No folder /ana/zz', why: 'Parents are not created implicitly below the top folder.' },
    { name: 'upload onto a folder', input: [mkdir('ana', '/ana/d'), upload('ana', '/ana/d', 'x')], error: 'is a folder', why: 'A path is either a file or a folder.' },
  ],
  edgeCases: ['Uploading identical content again (new version, 0 new bytes).', 'Deleting a file whose chunks are shared with another file (frees nothing).', 'A grant on a file and a different grant on its folder (strongest wins).', 'An empty file (no chunks).'],
  extensions: ['Trash with restore and auto-purge.', 'Moving and renaming nodes (paths derived, so grants follow the node).', 'Content hashing with real hashes and variable-size chunks.', 'Sync clients: per-device cursor over a change log.'],
  alternatives: [
    { name: 'Whole-file storage per version', tradeoff: 'Simple; storage grows with every small edit.' },
    { name: 'Explicit ACL on every node (no inheritance)', tradeoff: 'Fast checks; sharing a folder must copy grants to every descendant and future file.' },
  ],
  tradeoffs: [
    { decision: 'Quota basis', chose: 'Logical size of current versions', gaveUp: 'Charging for history or crediting deduplication.' },
    { decision: 'Permission check', chose: 'Walk ancestors each time', gaveUp: 'O(1) checks (would need caching and invalidation).' },
  ],
  hints: [
    'Which operations should work the same for a file and a folder?',
    'Two users upload the same photo. How many copies should exist on disk?',
    'A Node tree (Composite), files with versions of chunk lists, a reference-counted chunk store, inherited grants, and a quota charged to the path owner.',
  ],
  rubric: [
    { dimension: 'Structure', weak: 'Flat file list.', solid: 'Tree.', strong: 'Composite with shared node behaviour.' },
    { dimension: 'Storage', weak: 'Copies per version.', solid: 'Versions.', strong: 'Deduplicated chunks with reference counts and correct freeing.' },
    { dimension: 'Access', weak: 'None.', solid: 'Per-node grants.', strong: 'Inherited grants; owner-only sharing; view vs edit.' },
    { dimension: 'Quota', weak: 'None.', solid: 'Per uploader.', strong: 'Per owner, replacement-aware.' },
  ],
  requirementChanges: [
    { change: 'Keep deleted files for 30 days.', impact: 'Delete becomes move-to-trash.', response: 'A Trash folder per user; chunks released only on purge.' },
    { change: 'Limit versions to the last 10.', impact: 'Old versions must be dropped.', response: 'After addVersion, release chunks of versions beyond 10.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Empty store. Upload “abcdabcd” then a different file “abcdefgh”. Total new bytes stored?', options: ['8', '12', '16'], answer: 0, why: '“abcd” (4) then “efgh” (4).' },
    { competency: 'conceptual', prompt: 'Why must delete use reference counts rather than removing the file’s chunks?', answer: 'Other files or versions may share the same chunks; removing them would corrupt those files.', why: 'Deduplication means shared ownership.' },
  ],
};
