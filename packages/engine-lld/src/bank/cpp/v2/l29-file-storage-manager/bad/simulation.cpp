// Planted bug: dropped versions are removed from the file but their chunks are never released, so storage leaks.
// File Storage Manager (lld-29): the reference design in C++.
#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdio>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const size_t CHUNK = 4;
const size_t KEEP_VERSIONS = 10;

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

class Folder;

// Composite: folders and files share a name, a parent and a path.
class Node {
 public:
  Folder* parent = nullptr;
  std::string name;
  explicit Node(std::string n) : name(std::move(n)) {}
  virtual ~Node() = default;
  virtual bool isFolder() const = 0;
  virtual std::string label() const = 0;
  std::string path() const;
  // The first path segment names the owner: /ana/... belongs to ana.
  std::string owner() const {
    std::string p = path();
    if (p.empty()) return "";
    size_t next = p.find('/', 1);
    return next == std::string::npos ? p.substr(1) : p.substr(1, next - 1);
  }
};

struct Version {
  long long number;
  std::vector<std::string> chunks;
  long long size;
  std::string content() const { return join(chunks, ""); }
};

class FileNode : public Node {
 public:
  std::vector<Version> versions;
  long long numbered = 0;  // version numbers keep counting after old versions are dropped
  explicit FileNode(std::string n) : Node(std::move(n)) {}
  // The version with this number, or none if it was never made or has been dropped.
  const Version* version(long long number) const {
    for (const auto& v : versions)
      if (v.number == number) return &v;
    return nullptr;
  }
  // Drops the oldest versions beyond keep and returns them, so their chunks can be released.
  std::vector<Version> trim(size_t keep) {
    std::vector<Version> dropped;
    if (versions.size() > keep) {
      auto end = versions.begin() + static_cast<long>(versions.size() - keep);
      dropped.assign(versions.begin(), end);
      versions.erase(versions.begin(), end);
    }
    return dropped;
  }
  bool isFolder() const override { return false; }
  const Version* current() const { return versions.empty() ? nullptr : &versions.back(); }
  std::string label() const override { return name + " (v" + to_string(numbered) + ")"; }
};

class Folder : public Node {
 public:
  // Children in insertion order (names are unique).
  std::vector<Node*> children;
  explicit Folder(std::string n) : Node(std::move(n)) {}
  bool isFolder() const override { return true; }
  Node* child(const std::string& n) const {
    for (Node* c : children) if (c->name == n) return c;
    return nullptr;
  }
  void add(Node* n) {
    n->parent = this;
    for (Node*& c : children) if (c->name == n->name) { c = n; return; }
    children.push_back(n);
  }
  void remove(const std::string& n) {
    children.erase(std::remove_if(children.begin(), children.end(), [&](Node* c) { return c->name == n; }), children.end());
  }
  std::string label() const override { return name + "/"; }
  // Total size of the current version of every file below this folder.
  long long size() const {
    long long total = 0;
    for (Node* c : children) {
      if (c->isFolder()) total += static_cast<Folder*>(c)->size();
      else {
        const Version* v = static_cast<FileNode*>(c)->current();
        total += v == nullptr ? 0 : v->size;
      }
    }
    return total;
  }
};

std::string Node::path() const { return parent == nullptr ? "" : parent->path() + "/" + name; }

// Content-addressed chunks with reference counts: identical chunks are stored once.
class ChunkStore {
 public:
  long long put(const std::vector<std::string>& chunks) {
    long long fresh = 0;
    for (const auto& c : chunks) {
      long long n = refsOf(c);
      if (n == 0) fresh += static_cast<long long>(c.size());
      refs[c] = n + 1;
    }
    return fresh;
  }
  long long release(const std::vector<std::string>& chunks) {
    long long freed = 0;
    for (const auto& c : chunks) {
      long long n = refsOf(c) - 1;
      if (n <= 0) {
        refs.erase(c);
        freed += static_cast<long long>(c.size());
      } else refs[c] = n;
    }
    return freed;
  }
  static std::vector<std::string> split(const std::string& content) {
    std::vector<std::string> out;
    for (size_t i = 0; i < content.size(); i += CHUNK) out.push_back(content.substr(i, CHUNK));
    return out;
  }

 private:
  std::map<std::string, long long> refs;
  long long refsOf(const std::string& c) const {
    auto it = refs.find(c);
    return it == refs.end() ? 0 : it->second;
  }
};

class AccessControl {
 public:
  void grant(const Node* node, const std::string& user, const std::string& role) { grants[node][user] = role; }
  // Grants are inherited: the strongest grant on the node or any ancestor counts.
  bool can(const std::string& user, const Node* node, const std::string& need) const {
    if (node->owner() == user) return true;
    std::string best;
    for (const Node* n = node; n != nullptr; n = n->parent) {
      std::string r;
      auto g = grants.find(n);
      if (g != grants.end()) {
        auto u = g->second.find(user);
        if (u != g->second.end()) r = u->second;
      }
      if (r == "edit") best = "edit";
      else if (r == "view" && best.empty()) best = "view";
    }
    return need == "read" ? !best.empty() : best == "edit";
  }

 private:
  // Nodes are never freed (see StorageService::arena), so an address always names one node.
  std::map<const Node*, std::map<std::string, std::string>> grants;
};

// Close to JS localeCompare for plain names: case-insensitive first, then lower case before upper case.
bool localeLess(const std::string& a, const std::string& b) {
  std::string la = a, lb = b;
  for (char& c : la) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  for (char& c : lb) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  if (la != lb) return la < lb;
  for (size_t i = 0; i < std::min(a.size(), b.size()); i++)
    if (a[i] != b[i]) return std::islower(static_cast<unsigned char>(a[i])) != 0;
  return false;
}

struct Location {
  Folder* parent;
  std::string name;
};

class StorageService {
 public:
  StorageService() { root = make<Folder>(""); }

  std::string setQuota(const std::string& user, long long bytes, bool whole) {
    if (!whole || bytes < 0) odyssey::refuse("Quota must be a whole number of bytes");
    quotas[user] = bytes;
    return user + " quota " + to_string(bytes) + " bytes";
  }

  std::string mkdir(const std::string& user, const std::string& path) {
    Location loc = locate(path);
    if (loc.parent->child(loc.name) != nullptr) odyssey::refuse("Already exists: " + path);
    if (!acl.can(user, loc.parent, "write")) return "refused: " + user + " cannot write " + loc.parent->path();
    loc.parent->add(make<Folder>(loc.name));
    return "created " + path;
  }

  std::string upload(const std::string& user, const std::string& path, const std::string& content) {
    Location loc = locate(path);
    Node* existing = loc.parent->child(loc.name);
    if (existing != nullptr && existing->isFolder()) odyssey::refuse(path + " is a folder");
    Node* target = existing != nullptr ? existing : loc.parent;
    if (!acl.can(user, target, "write")) return "refused: " + user + " cannot write " + target->path();
    FileNode* file = existing != nullptr ? static_cast<FileNode*>(existing) : make<FileNode>(loc.name);
    return addVersion(file, loc.parent, ChunkStore::split(content), static_cast<long long>(content.size()), "");
  }

  // version: the 1-based index (nullopt when missing or not whole); text: how JS prints it (nullopt when missing).
  std::string read(const std::string& user, const std::string& path, std::optional<long long> version, const std::optional<std::string>& text) {
    FileNode* file = fileAt(path);
    if (!acl.can(user, file, "read")) return "refused: " + user + " cannot read " + path;
    const Version* v = !text ? file->current() : at(file, version);
    if (v == nullptr) return "refused: " + path + " has no version " + *text;
    return path + " v" + to_string(v->number) + ": " + v->content();
  }

  std::string restore(const std::string& user, const std::string& path, std::optional<long long> version, const std::string& text) {
    FileNode* file = fileAt(path);
    if (!acl.can(user, file, "write")) return "refused: " + user + " cannot write " + path;
    const Version* v = at(file, version);
    if (v == nullptr) return "refused: " + path + " has no version " + text;
    // Restoring never copies bytes: the new version points at the same chunks.
    std::vector<std::string> chunks = v->chunks;
    long long size = v->size;
    return addVersion(file, file->parent != nullptr ? file->parent : root, chunks, size, " = v" + text);
  }

  std::string share(const std::string& user, const std::string& path, const std::string& other, const std::string& role) {
    Node* n = node(path);
    if (n->owner() != user) return "refused: only " + n->owner() + " can share " + path;
    acl.grant(n, other, role);
    return other + " can " + role + " " + path;
  }

  std::string remove(const std::string& user, const std::string& path) {
    Node* n = node(path);
    if (!acl.can(user, n, "write")) return "refused: " + user + " cannot write " + path;
    if (n->isFolder()) {
      if (!static_cast<Folder*>(n)->children.empty()) return "refused: " + path + " is not empty";
      if (n->parent != nullptr) n->parent->remove(n->name);
      return "deleted " + path;
    }
    FileNode* file = static_cast<FileNode*>(n);
    long long freed = 0;
    for (const auto& v : file->versions) freed += store.release(v.chunks);
    if (file->parent != nullptr) file->parent->remove(file->name);
    size_t count = file->versions.size();
    return "deleted " + path + " (" + to_string(count) + " version" + (count == 1 ? "" : "s") + ", freed " + to_string(freed) + " bytes)";
  }

  std::string ls(const std::string& user, const std::string& path) {
    Node* n = node(path);
    if (!n->isFolder()) odyssey::refuse(path + " is not a folder");
    if (!acl.can(user, n, "read")) return "refused: " + user + " cannot read " + path;
    std::vector<Node*> items = static_cast<Folder*>(n)->children;
    std::stable_sort(items.begin(), items.end(), [](Node* a, Node* b) { return localeLess(a->name, b->name); });
    std::vector<std::string> labels;
    for (Node* c : items) labels.push_back(c->label());
    return path + ": " + (labels.empty() ? "empty" : join(labels, ", "));
  }

 private:
  std::vector<std::unique_ptr<Node>> arena;  // every node ever made; deleted nodes stay allocated
  Folder* root;
  ChunkStore store;
  AccessControl acl;
  std::map<std::string, long long> quotas;

  template <typename T>
  T* make(const std::string& name) {
    auto p = std::make_unique<T>(name);
    T* raw = p.get();
    arena.push_back(std::move(p));
    return raw;
  }

  static const Version* at(const FileNode* file, std::optional<long long> version) {
    if (!version) return nullptr;
    return file->version(*version);
  }

  std::string addVersion(FileNode* file, Folder* parent, const std::vector<std::string>& chunks, long long size, const std::string& note) {
    std::string owner = parent->owner();
    auto limit = quotas.find(owner);
    Node* home = root->child(owner);
    const Version* cur = file->current();
    long long usage = (home != nullptr && home->isFolder() ? static_cast<Folder*>(home)->size() : 0) - (cur == nullptr ? 0 : cur->size) + size;
    // Quota is charged to the folder's owner, whoever uploads.
    if (limit != quotas.end() && usage > limit->second)
      return "refused: " + owner + "'s quota of " + to_string(limit->second) + " bytes would be exceeded (" + to_string(usage) + ")";
    long long fresh = store.put(chunks);
    if (file->parent == nullptr) parent->add(file);
    file->numbered += 1;
    file->versions.push_back(Version{file->numbered, chunks, size});
    file->trim(KEEP_VERSIONS);
    return file->path() + " v" + to_string(file->numbered) + note + " (" + to_string(size) + " bytes, " + to_string(fresh) + " new stored)";
  }

  std::vector<std::string> segments(const std::string& path) {
    if (path.empty() || path[0] != '/') odyssey::refuse("Paths must start with /: " + path);
    std::vector<std::string> parts;
    std::string cur;
    for (char c : path) {
      if (c == '/') {
        if (!cur.empty()) parts.push_back(cur);
        cur.clear();
      } else cur += c;
    }
    if (!cur.empty()) parts.push_back(cur);
    if (parts.empty()) odyssey::refuse("The root cannot be used directly");
    // Each user's top folder exists implicitly.
    if (root->child(parts[0]) == nullptr) root->add(make<Folder>(parts[0]));
    return parts;
  }

  Location locate(const std::string& path) {
    std::vector<std::string> parts = segments(path);
    if (parts.size() < 2) odyssey::refuse("Already exists: " + path);
    std::string last = parts.back();
    parts.pop_back();
    Node* parent = walk(parts);
    if (!parent->isFolder()) odyssey::refuse("No folder " + parent->path());
    return Location{static_cast<Folder*>(parent), last};
  }

  Node* node(const std::string& path) { return walk(segments(path)); }

  FileNode* fileAt(const std::string& path) {
    Node* n = node(path);
    if (n->isFolder()) odyssey::refuse("No such file " + path);
    return static_cast<FileNode*>(n);
  }

  Node* walk(const std::vector<std::string>& parts) {
    Node* n = root;
    for (const auto& p : parts) {
      Node* next = n->isFolder() ? static_cast<Folder*>(n)->child(p) : nullptr;
      if (next == nullptr) odyssey::refuse("No folder " + n->path() + "/" + p);
      n = next;
    }
    return n;
  }
};

// The version the way JavaScript prints it.
std::string jsNumber(const odyssey::Op& o, const std::string& key) {
  if (o.isWhole(key)) return to_string(o.num(key));
  double d = o.dbl(key);
  if (std::isfinite(d) && d == std::rint(d)) return to_string(static_cast<long long>(d));
  char buf[32];
  std::snprintf(buf, sizeof buf, "%.17g", d);
  for (int prec = 1; prec <= 17; prec++) {
    std::snprintf(buf, sizeof buf, "%.*g", prec, d);
    if (std::strtod(buf, nullptr) == d) break;
  }
  return buf;
}

std::optional<long long> versionIndex(const odyssey::Op& o) {
  if (!o.has("version")) return std::nullopt;
  double d = o.dbl("version");
  if (std::isfinite(d) && d == std::rint(d)) return static_cast<long long>(d);
  return std::nullopt;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  StorageService s;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "mkdir") out.push_back(s.mkdir(o.str("user"), o.str("path")));
    else if (o.op == "upload") out.push_back(s.upload(o.str("user"), o.str("path"), o.str("content")));
    else if (o.op == "read") {
      std::optional<std::string> text;
      if (o.has("version")) text = jsNumber(o, "version");
      out.push_back(s.read(o.str("user"), o.str("path"), versionIndex(o), text));
    } else if (o.op == "restore") out.push_back(s.restore(o.str("user"), o.str("path"), versionIndex(o), o.has("version") ? jsNumber(o, "version") : "undefined"));
    else if (o.op == "share") out.push_back(s.share(o.str("user"), o.str("path"), o.str("with"), o.str("role")));
    else if (o.op == "delete") out.push_back(s.remove(o.str("user"), o.str("path")));
    else if (o.op == "ls") out.push_back(s.ls(o.str("user"), o.str("path")));
    else if (o.op == "quota") out.push_back(s.setQuota(o.str("user"), o.num("bytes"), o.isWhole("bytes")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
