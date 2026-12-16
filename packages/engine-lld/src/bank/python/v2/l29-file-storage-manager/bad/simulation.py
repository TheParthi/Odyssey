# Planted bug: dropped versions are removed from the file but their chunks are never released, so storage leaks.
# File Storage Manager (lld-29): the reference design in Python.
from abc import ABC, abstractmethod
from dataclasses import dataclass

CHUNK = 4
KEEP_VERSIONS = 10
MISSING = object()  # a field the script left out (JavaScript's undefined)


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def js_str(v):
    if v is MISSING:
        return "undefined"
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v)


def locale_key(s):
    return (s.casefold(), s.swapcase())


class Node(ABC):
    """Composite: folders and files share a name, a parent and a path."""

    def __init__(self, name):
        self.parent = None
        self.name = name

    def path(self):
        return "" if self.parent is None else f"{self.parent.path()}/{self.name}"

    def owner(self):
        """The first path segment names the owner: /ana/... belongs to ana."""
        parts = self.path().split("/")
        return parts[1] if len(parts) > 1 else ""

    @abstractmethod
    def label(self): ...


class Folder(Node):
    def __init__(self, name):
        super().__init__(name)
        self.children = {}

    def add(self, n):
        n.parent = self
        self.children[n.name] = n

    def label(self):
        return f"{self.name}/"

    def size(self):
        """Total size of the current version of every file below this folder."""
        total = 0
        for c in self.children.values():
            if isinstance(c, Folder):
                total += c.size()
            elif isinstance(c, FileNode):
                cur = c.current()
                total += cur.size if cur is not None else 0
        return total


@dataclass
class Version:
    number: int
    chunks: list
    size: int

    def content(self):
        return "".join(self.chunks)


class FileNode(Node):
    def __init__(self, name):
        super().__init__(name)
        self.versions = []
        self.numbered = 0  # version numbers keep counting after old versions are dropped

    def current(self):
        return self.versions[-1] if self.versions else None

    def version(self, number):
        if not is_int(number):
            return None
        return next((v for v in self.versions if v.number == number), None)

    def trim(self, keep):
        """Drops the oldest versions beyond keep and returns them, so their chunks can be released."""
        if len(self.versions) <= keep:
            return []
        dropped = self.versions[:len(self.versions) - keep]
        del self.versions[:len(self.versions) - keep]
        return dropped

    def label(self):
        return f"{self.name} (v{self.numbered})"


class ChunkStore:
    """Content-addressed chunks with reference counts: identical chunks are stored once."""

    def __init__(self):
        self.refs = {}

    def put(self, chunks):
        fresh = 0
        for c in chunks:
            n = self.refs.get(c, 0)
            if n == 0:
                fresh += len(c)
            self.refs[c] = n + 1
        return fresh

    def release(self, chunks):
        freed = 0
        for c in chunks:
            n = self.refs.get(c, 0) - 1
            if n <= 0:
                self.refs.pop(c, None)
                freed += len(c)
            else:
                self.refs[c] = n
        return freed

    @staticmethod
    def split(content):
        return [content[i:i + CHUNK] for i in range(0, len(content), CHUNK)]


class AccessControl:
    def __init__(self):
        self.grants = {}

    def grant(self, node, user, role):
        self.grants.setdefault(node, {})[user] = role

    def can(self, user, node, need):
        """Grants are inherited: the strongest grant on the node or any ancestor counts."""
        if node.owner() == user:
            return True
        best = None
        n = node
        while n is not None:
            r = self.grants.get(n, {}).get(user)
            if r == "edit":
                best = "edit"
            elif r == "view" and best is None:
                best = "view"
            n = n.parent
        return best is not None if need == "read" else best == "edit"


class StorageService:
    def __init__(self):
        self.root = Folder("")
        self.store = ChunkStore()
        self.acl = AccessControl()
        self.quotas = {}

    def set_quota(self, user, bytes_):
        if not is_int(bytes_) or bytes_ < 0:
            raise ValueError("Quota must be a whole number of bytes")
        self.quotas[user] = int(bytes_)
        return f"{user} quota {int(bytes_)} bytes"

    def mkdir(self, user, path):
        parent, name = self.locate(path)
        if name in parent.children:
            raise ValueError(f"Already exists: {path}")
        if not self.acl.can(user, parent, "write"):
            return f"refused: {user} cannot write {parent.path()}"
        parent.add(Folder(name))
        return f"created {path}"

    def upload(self, user, path, content):
        parent, name = self.locate(path)
        existing = parent.children.get(name)
        if isinstance(existing, Folder):
            raise ValueError(f"{path} is a folder")
        target = existing if existing is not None else parent
        if not self.acl.can(user, target, "write"):
            return f"refused: {user} cannot write {target.path()}"
        file = existing if isinstance(existing, FileNode) else FileNode(name)
        return self.add_version(file, parent, ChunkStore.split(content), len(content), "")

    def read(self, user, path, version):
        file = self.file(path)
        if not self.acl.can(user, file, "read"):
            return f"refused: {user} cannot read {path}"
        v = file.current() if version is MISSING else file.version(version)
        if v is None:
            return f"refused: {path} has no version {js_str(version)}"
        return f"{path} v{v.number}: {v.content()}"

    def restore(self, user, path, version):
        file = self.file(path)
        if not self.acl.can(user, file, "write"):
            return f"refused: {user} cannot write {path}"
        v = file.version(version)
        if v is None:
            return f"refused: {path} has no version {js_str(version)}"
        # Restoring never copies bytes: the new version points at the same chunks.
        parent = file.parent if file.parent is not None else self.root
        return self.add_version(file, parent, v.chunks, v.size, f" = v{js_str(version)}")

    def share(self, user, path, other, role):
        node = self.node(path)
        if node.owner() != user:
            return f"refused: only {node.owner()} can share {path}"
        self.acl.grant(node, other, role)
        return f"{other} can {role} {path}"

    def delete(self, user, path):
        node = self.node(path)
        if not self.acl.can(user, node, "write"):
            return f"refused: {user} cannot write {path}"
        if isinstance(node, Folder):
            if node.children:
                return f"refused: {path} is not empty"
            if node.parent is not None:
                node.parent.children.pop(node.name, None)
            return f"deleted {path}"
        file = node
        freed = 0
        for v in file.versions:
            freed += self.store.release(v.chunks)
        if file.parent is not None:
            file.parent.children.pop(file.name, None)
        n = len(file.versions)
        return f"deleted {path} ({n} version{'' if n == 1 else 's'}, freed {freed} bytes)"

    def ls(self, user, path):
        node = self.node(path)
        if not isinstance(node, Folder):
            raise ValueError(f"{path} is not a folder")
        if not self.acl.can(user, node, "read"):
            return f"refused: {user} cannot read {path}"
        items = [c.label() for c in sorted(node.children.values(), key=lambda c: locale_key(c.name))]
        return f"{path}: {'empty' if not items else ', '.join(items)}"

    def add_version(self, file, parent, chunks, size, note):
        owner = parent.owner()
        limit = self.quotas.get(owner)
        home = self.root.children.get(owner)
        cur = file.current()
        usage = (home.size() if isinstance(home, Folder) else 0) - (cur.size if cur is not None else 0) + size
        # Quota is charged to the folder's owner, whoever uploads.
        if limit is not None and usage > limit:
            return f"refused: {owner}'s quota of {limit} bytes would be exceeded ({usage})"
        fresh = self.store.put(chunks)
        if file.parent is None:
            parent.add(file)
        file.numbered += 1
        file.versions.append(Version(file.numbered, chunks, size))
        file.trim(KEEP_VERSIONS)
        return f"{file.path()} v{file.numbered}{note} ({size} bytes, {fresh} new stored)"

    def segments(self, path):
        if not path.startswith("/"):
            raise ValueError(f"Paths must start with /: {path}")
        parts = [p for p in path.split("/") if p != ""]
        if not parts:
            raise ValueError("The root cannot be used directly")
        # Each user's top folder exists implicitly.
        top = parts[0]
        if top not in self.root.children:
            self.root.add(Folder(top))
        return parts

    def locate(self, path):
        parts = self.segments(path)
        if len(parts) < 2:
            raise ValueError(f"Already exists: {path}")
        parent = self.walk(parts[:-1])
        if not isinstance(parent, Folder):
            raise ValueError(f"No folder {parent.path()}")
        return parent, parts[-1]

    def node(self, path):
        return self.walk(self.segments(path))

    def file(self, path):
        n = self.node(path)
        if not isinstance(n, FileNode):
            raise ValueError(f"No such file {path}")
        return n

    def walk(self, parts):
        n = self.root
        for p in parts:
            nxt = n.children.get(p) if isinstance(n, Folder) else None
            if nxt is None:
                raise ValueError(f"No folder {n.path()}/{p}")
            n = nxt
        return n


def simulate(ops):
    s = StorageService()
    out = []
    for o in ops:
        op = o.get("op")
        if op == "mkdir":
            out.append(s.mkdir(o.get("user"), o.get("path")))
        elif op == "upload":
            out.append(s.upload(o.get("user"), o.get("path"), o.get("content")))
        elif op == "read":
            out.append(s.read(o.get("user"), o.get("path"), o.get("version", MISSING)))
        elif op == "restore":
            out.append(s.restore(o.get("user"), o.get("path"), o.get("version", MISSING)))
        elif op == "share":
            out.append(s.share(o.get("user"), o.get("path"), o.get("with"), o.get("role")))
        elif op == "delete":
            out.append(s.delete(o.get("user"), o.get("path")))
        elif op == "ls":
            out.append(s.ls(o.get("user"), o.get("path")))
        elif op == "quota":
            out.append(s.set_quota(o.get("user"), o.get("bytes")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
