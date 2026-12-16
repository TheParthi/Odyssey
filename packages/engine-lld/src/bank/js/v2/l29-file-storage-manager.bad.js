// Planted bug: dropped versions are removed from the file but their chunks are never released, so storage leaks.
// File Storage Manager (lld-29), v2: requirement change "Limit versions to the last 10."
// After addVersion, versions beyond the last 10 are dropped and their chunks released. Version numbers keep counting.

const CHUNK = 4;
const KEEP_VERSIONS = 10;

/** Composite: folders and files share a name, a parent and a path. */
class Node {
  constructor(name) {
    this.parent = null;
    this.name = name;
  }
  path() {
    return this.parent === null ? '' : `${this.parent.path()}/${this.name}`;
  }
  /** The first path segment names the owner: /ana/... belongs to ana. */
  owner() {
    return this.path().split('/')[1] ?? '';
  }
}

class Folder extends Node {
  constructor(...args) {
    super(...args);
    this.children = new Map();
  }
  add(n) {
    n.parent = this;
    this.children.set(n.name, n);
  }
  label() {
    return `${this.name}/`;
  }
  /** Total size of the current version of every file below this folder. */
  size() {
    let total = 0;
    for (const c of this.children.values()) total += c instanceof Folder ? c.size() : c instanceof FileNode ? c.current()?.size ?? 0 : 0;
    return total;
  }
}

class Version {
  constructor(number, chunks, size) {
    this.number = number;
    this.chunks = chunks;
    this.size = size;
  }
  content() {
    return this.chunks.join('');
  }
}

class FileNode extends Node {
  constructor(...args) {
    super(...args);
    this.versions = [];
    this.numbered = 0;
  }
  current() {
    return this.versions[this.versions.length - 1];
  }
  version(n) {
    return this.versions.find((v) => v.number === n);
  }
  /** Drops the oldest versions beyond `keep` and returns them, so their chunks can be released. */
  trim(keep) {
    return this.versions.length > keep ? this.versions.splice(0, this.versions.length - keep) : [];
  }
  label() {
    return `${this.name} (v${this.numbered})`;
  }
}

/** Content-addressed chunks with reference counts: identical chunks are stored once. */
class ChunkStore {
  constructor() {
    this.refs = new Map();
  }
  put(chunks) {
    let fresh = 0;
    for (const c of chunks) {
      const n = this.refs.get(c) ?? 0;
      if (n === 0) fresh += c.length;
      this.refs.set(c, n + 1);
    }
    return fresh;
  }
  release(chunks) {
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
  static split(content) {
    const out = [];
    for (let i = 0; i < content.length; i += CHUNK) out.push(content.slice(i, i + CHUNK));
    return out;
  }
}

class AccessControl {
  constructor() {
    this.grants = new Map();
  }
  grant(node, user, role) {
    const m = this.grants.get(node) ?? new Map();
    m.set(user, role);
    this.grants.set(node, m);
  }
  /** Grants are inherited: the strongest grant on the node or any ancestor counts. */
  can(user, node, need) {
    if (node.owner() === user) return true;
    let best = null;
    for (let n = node; n !== null; n = n.parent) {
      const r = this.grants.get(n)?.get(user);
      if (r === 'edit') best = 'edit';
      else if (r === 'view' && best === null) best = 'view';
    }
    return need === 'read' ? best !== null : best === 'edit';
  }
}

class StorageService {
  constructor() {
    this.root = new Folder('');
    this.store = new ChunkStore();
    this.acl = new AccessControl();
    this.quotas = new Map();
  }
  setQuota(user, bytes) {
    if (!Number.isInteger(bytes) || bytes < 0) throw new Error('Quota must be a whole number of bytes');
    this.quotas.set(user, bytes);
    return `${user} quota ${bytes} bytes`;
  }
  mkdir(user, path) {
    const { parent, name } = this.locate(path);
    if (parent.children.has(name)) throw new Error(`Already exists: ${path}`);
    if (!this.acl.can(user, parent, 'write')) return `refused: ${user} cannot write ${parent.path()}`;
    parent.add(new Folder(name));
    return `created ${path}`;
  }
  upload(user, path, content) {
    const { parent, name } = this.locate(path);
    const existing = parent.children.get(name);
    if (existing instanceof Folder) throw new Error(`${path} is a folder`);
    const target = existing ?? parent;
    if (!this.acl.can(user, target, 'write')) return `refused: ${user} cannot write ${target.path()}`;
    const file = existing instanceof FileNode ? existing : new FileNode(name);
    return this.addVersion(file, parent, ChunkStore.split(content), content.length, '');
  }
  read(user, path, version) {
    const file = this.file(path);
    if (!this.acl.can(user, file, 'read')) return `refused: ${user} cannot read ${path}`;
    const v = version === undefined ? file.current() : file.version(version);
    if (v === undefined) return `refused: ${path} has no version ${version}`;
    return `${path} v${v.number}: ${v.content()}`;
  }
  restore(user, path, version) {
    const file = this.file(path);
    if (!this.acl.can(user, file, 'write')) return `refused: ${user} cannot write ${path}`;
    const v = file.version(version);
    if (v === undefined) return `refused: ${path} has no version ${version}`;
    // Restoring never copies bytes: the new version points at the same chunks.
    return this.addVersion(file, file.parent ?? this.root, v.chunks, v.size, ` = v${version}`);
  }
  share(user, path, other, role) {
    const node = this.node(path);
    if (node.owner() !== user) return `refused: only ${node.owner()} can share ${path}`;
    this.acl.grant(node, other, role);
    return `${other} can ${role} ${path}`;
  }
  delete(user, path) {
    const node = this.node(path);
    if (!this.acl.can(user, node, 'write')) return `refused: ${user} cannot write ${path}`;
    if (node instanceof Folder) {
      if (node.children.size > 0) return `refused: ${path} is not empty`;
      node.parent?.children.delete(node.name);
      return `deleted ${path}`;
    }
    const file = node;
    let freed = 0;
    for (const v of file.versions) freed += this.store.release(v.chunks);
    file.parent?.children.delete(file.name);
    const n = file.versions.length;
    return `deleted ${path} (${n} version${n === 1 ? '' : 's'}, freed ${freed} bytes)`;
  }
  ls(user, path) {
    const node = this.node(path);
    if (!(node instanceof Folder)) throw new Error(`${path} is not a folder`);
    if (!this.acl.can(user, node, 'read')) return `refused: ${user} cannot read ${path}`;
    const items = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name)).map((c) => c.label());
    return `${path}: ${items.length === 0 ? 'empty' : items.join(', ')}`;
  }
  addVersion(file, parent, chunks, size, note) {
    const owner = parent.owner();
    const limit = this.quotas.get(owner);
    const home = this.root.children.get(owner);
    const usage = (home instanceof Folder ? home.size() : 0) - (file.current()?.size ?? 0) + size;
    // Quota is charged to the folder's owner, whoever uploads.
    if (limit !== undefined && usage > limit) return `refused: ${owner}'s quota of ${limit} bytes would be exceeded (${usage})`;
    const fresh = this.store.put(chunks);
    if (file.parent === null) parent.add(file);
    file.numbered += 1;
    file.versions.push(new Version(file.numbered, chunks, size));
    file.trim(KEEP_VERSIONS);
    return `${file.path()} v${file.numbered}${note} (${size} bytes, ${fresh} new stored)`;
  }
  segments(path) {
    if (!path.startsWith('/')) throw new Error(`Paths must start with /: ${path}`);
    const parts = path.split('/').filter((p) => p !== '');
    if (parts.length === 0) throw new Error('The root cannot be used directly');
    // Each user's top folder exists implicitly.
    const top = parts[0] ?? '';
    if (!this.root.children.has(top)) this.root.add(new Folder(top));
    return parts;
  }
  locate(path) {
    const parts = this.segments(path);
    if (parts.length < 2) throw new Error(`Already exists: ${path}`);
    const parent = this.walk(parts.slice(0, -1));
    if (!(parent instanceof Folder)) throw new Error(`No folder ${parent.path()}`);
    return { parent, name: parts[parts.length - 1] ?? '' };
  }
  node(path) {
    return this.walk(this.segments(path));
  }
  file(path) {
    const n = this.node(path);
    if (!(n instanceof FileNode)) throw new Error(`No such file ${path}`);
    return n;
  }
  walk(parts) {
    let n = this.root;
    for (const p of parts) {
      const next = n instanceof Folder ? n.children.get(p) : undefined;
      if (next === undefined) throw new Error(`No folder ${n.path()}/${p}`);
      n = next;
    }
    return n;
  }
}

function simulate(ops) {
  const s = new StorageService();
  return ops.map((o) => {
    switch (o.op) {
      case 'mkdir': return s.mkdir(o.user, o.path);
      case 'upload': return s.upload(o.user, o.path, o.content);
      case 'read': return s.read(o.user, o.path, o.version);
      case 'restore': return s.restore(o.user, o.path, o.version);
      case 'share': return s.share(o.user, o.path, o.with, o.role);
      case 'delete': return s.delete(o.user, o.path);
      case 'ls': return s.ls(o.user, o.path);
      case 'quota': return s.setQuota(o.user, o.bytes);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
