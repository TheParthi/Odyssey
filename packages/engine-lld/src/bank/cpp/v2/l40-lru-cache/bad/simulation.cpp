// Planted bug: among keys used equally often, the LFU victim is the most recently used one instead of the least recently used.
// LRU Cache (lld-40): the reference design in C++.
// A map from key to entry, and an eviction policy that keeps its own doubly linked list.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

class ListNode {
 public:
  std::string key;
  ListNode* prev = nullptr;
  ListNode* next = nullptr;
  explicit ListNode(std::string k) : key(std::move(k)) {}
  // Splices this node out of whatever list holds it.
  void unlink() {
    if (prev != nullptr) prev->next = next;
    if (next != nullptr) next->prev = prev;
    prev = nullptr;
    next = nullptr;
  }
};

// Doubly linked list with sentinels: every operation is O(1). Head side = most recent.
class DoublyLinkedList {
 public:
  ListNode head{"<head>"};
  ListNode tail{"<tail>"};
  DoublyLinkedList() {
    head.next = &tail;
    tail.prev = &head;
  }
  DoublyLinkedList(const DoublyLinkedList&) = delete;
  DoublyLinkedList& operator=(const DoublyLinkedList&) = delete;
  void addFront(ListNode* n) {
    n->prev = &head;
    n->next = head.next;
    if (head.next != nullptr) head.next->prev = n;
    head.next = n;
  }
  void remove(ListNode* n) { n->unlink(); }
  ListNode* last() {
    ListNode* n = tail.prev;
    return n == &head ? nullptr : n;
  }
  std::vector<std::string> keys() const {
    std::vector<std::string> out;
    for (const ListNode* n = head.next; n != nullptr && n != &tail; n = n->next) out.push_back(n->key);
    return out;
  }
};

class EvictionPolicy {
 public:
  virtual ~EvictionPolicy() = default;
  virtual std::string name() const = 0;
  virtual void inserted(const std::string& key) = 0;
  virtual void removed(const std::string& key) = 0;
  virtual void accessed(const std::string& key) = 0;
  // The key to evict next; false when there is none.
  virtual bool victim(std::string& key) = 0;
  virtual std::vector<std::string> order() const = 0;
};

// Shared bookkeeping: a list ordered newest-first and a map from key to node.
class ListPolicy : public EvictionPolicy {
 public:
  DoublyLinkedList list;
  std::unordered_map<std::string, std::unique_ptr<ListNode>> nodes;
  void inserted(const std::string& key) override {
    auto n = std::make_unique<ListNode>(key);
    list.addFront(n.get());
    nodes[key] = std::move(n);
  }
  void removed(const std::string& key) override {
    auto it = nodes.find(key);
    if (it == nodes.end()) return;
    list.remove(it->second.get());
    nodes.erase(it);
  }
  bool victim(std::string& key) override {
    ListNode* n = list.last();
    if (n == nullptr) return false;
    key = n->key;
    return true;
  }
  std::vector<std::string> order() const override { return list.keys(); }
};

class LruPolicy : public ListPolicy {
 public:
  std::string name() const override { return "LRU"; }
  // Using a key makes it the most recent: move its node to the front.
  void accessed(const std::string& key) override {
    auto it = nodes.find(key);
    if (it == nodes.end()) return;
    list.remove(it->second.get());
    list.addFront(it->second.get());
  }
};

class FifoPolicy : public ListPolicy {
 public:
  std::string name() const override { return "FIFO"; }
  void accessed(const std::string&) override {
    // Insertion order only: reads and updates do not change who leaves first.
  }
};

// Least frequently used: each key counts its uses; the victim has the lowest count, and among
// equal counts the least recently used (the list is still kept newest-first).
class LfuPolicy : public ListPolicy {
  std::unordered_map<std::string, long long> uses;

 public:
  std::string name() const override { return "LFU"; }
  void inserted(const std::string& key) override {
    ListPolicy::inserted(key);
    uses[key] = 1;
  }
  void removed(const std::string& key) override {
    ListPolicy::removed(key);
    uses.erase(key);
  }
  void accessed(const std::string& key) override {
    auto it = nodes.find(key);
    if (it == nodes.end()) return;
    uses[key] += 1;
    list.remove(it->second.get());
    list.addFront(it->second.get());
  }
  bool victim(std::string& key) override {
    std::vector<std::string> keys = list.keys();
    bool found = false;
    for (auto k = keys.begin(); k != keys.end(); ++k) {
      if (!found || uses.at(*k) < uses.at(key)) {
        key = *k;
        found = true;
      }
    }
    return found;
  }
  std::vector<std::string> order() const override {
    std::vector<std::string> keys = list.keys();
    std::stable_sort(keys.begin(), keys.end(), [this](const std::string& a, const std::string& b) { return uses.at(a) > uses.at(b); });
    return keys;
  }
};

const long long NEVER = -1;

class Entry {
 public:
  std::string value;
  long long expiresAt;  // NEVER when it does not expire
  Entry(std::string v, long long e) : value(std::move(v)), expiresAt(e) {}
  bool expired(long long at) const { return expiresAt != NEVER && at >= expiresAt; }
};

class Cache {
 public:
  long long capacity;
  std::unique_ptr<EvictionPolicy> policy;
  std::vector<std::pair<std::string, Entry>> entries;
  long long hits = 0, misses = 0, evictions = 0, clock = 0;

  Cache(long long cap, bool capWhole, std::unique_ptr<EvictionPolicy> p) : capacity(cap), policy(std::move(p)) {
    if (!capWhole || capacity < 1) odyssey::refuse("Capacity must be at least 1");
  }

  Entry* find(const std::string& key) {
    for (auto& e : entries) if (e.first == key) return &e.second;
    return nullptr;
  }

  std::string get(const std::string& key, long long at, bool atWhole) {
    advance(at, atWhole);
    Entry* e = find(key);
    if (e == nullptr) {
      misses += 1;
      return "get " + key + " → miss";
    }
    // Expiry is lazy: an entry is removed when someone reads it after its time.
    if (e->expired(at)) {
      drop(key);
      misses += 1;
      return "get " + key + " → miss (expired)";
    }
    hits += 1;
    policy->accessed(key);
    return "get " + key + " → " + e->value;
  }

  // hasTtl false means no time-to-live.
  std::string put(const std::string& key, const std::string& value, long long at, bool atWhole, bool hasTtl, long long ttl, bool ttlWhole) {
    advance(at, atWhole);
    if (hasTtl && (!ttlWhole || ttl < 1)) odyssey::refuse("TTL must be a positive whole number");
    long long expiresAt = hasTtl ? at + ttl : NEVER;
    if (Entry* existing = find(key)) {
      existing->value = value;
      existing->expiresAt = expiresAt;
      policy->accessed(key);
      return "put " + key + "=" + value + " (updated)";
    }
    std::string note;
    if (static_cast<long long>(entries.size()) >= capacity) {
      std::string victim;
      if (policy->victim(victim)) {
        drop(victim);
        evictions += 1;
        note = " (evicted " + victim + ")";
      }
    }
    entries.emplace_back(key, Entry(value, expiresAt));
    policy->inserted(key);
    return "put " + key + "=" + value + note;
  }

  std::string stats() const {
    std::vector<std::string> keys = policy->order();
    return "hits " + to_string(hits) + ", misses " + to_string(misses) + ", evictions " + to_string(evictions) + ", size " + to_string(keys.size()) + (!keys.empty() ? ": " + join(keys, ", ") : "");
  }

  void drop(const std::string& key) {
    for (size_t i = 0; i < entries.size(); i++) {
      if (entries[i].first == key) {
        entries.erase(entries.begin() + static_cast<long>(i));
        break;
      }
    }
    policy->removed(key);
  }
  void advance(long long at, bool atWhole) {
    if (!atWhole || at < clock) odyssey::refuse("Time must not go backwards");
    clock = at;
  }
};

static bool wholeNumber(const odyssey::Op& o, const char* key) {
  const odyssey::Value* v = o.raw(key);
  return v != nullptr && v->kind == odyssey::Value::Int;
}

// A value as JavaScript's template string would print it (whole numbers without ".0").
static std::string text(const odyssey::Op& o, const char* key) {
  const odyssey::Value* v = o.raw(key);
  if (v != nullptr && v->kind == odyssey::Value::Real) {
    if (v->d == std::rint(v->d) && std::fabs(v->d) < 1e15) return to_string(static_cast<long long>(v->d));
    char buf[32];
    std::snprintf(buf, sizeof buf, "%.17g", v->d);
    for (int p = 1; p <= 17; p++) {
      std::snprintf(buf, sizeof buf, "%.*g", p, v->d);
      if (std::strtod(buf, nullptr) == v->d) break;
    }
    return buf;
  }
  return o.str(key);
}

static Cache& need(std::unique_ptr<Cache>& c) {
  if (c == nullptr) odyssey::refuse("Configure the cache first");
  return *c;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<Cache> cache;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "config") {
      std::unique_ptr<EvictionPolicy> policy;
      std::string kind = o.has("policy") ? o.str("policy") : "undefined";
      if (kind == "lru") policy = std::make_unique<LruPolicy>();
      else if (kind == "fifo") policy = std::make_unique<FifoPolicy>();
      else if (kind == "lfu") policy = std::make_unique<LfuPolicy>();
      else odyssey::refuse("Unknown policy " + kind);
      std::string name = policy->name();
      bool whole = wholeNumber(o, "capacity");
      cache = std::make_unique<Cache>(whole ? o.num("capacity") : 0, whole, std::move(policy));
      out.push_back(name + " cache, capacity " + to_string(cache->capacity));
    } else if (o.op == "put") {
      Cache& c = need(cache);
      bool atWhole = wholeNumber(o, "at");
      bool hasTtl = o.has("ttl");
      bool ttlWhole = hasTtl && wholeNumber(o, "ttl");
      out.push_back(c.put(o.str("key"), text(o, "value"), atWhole ? o.num("at") : 0, atWhole, hasTtl, ttlWhole ? o.num("ttl") : 0, ttlWhole));
    } else if (o.op == "get") {
      Cache& c = need(cache);
      bool atWhole = wholeNumber(o, "at");
      out.push_back(c.get(o.str("key"), atWhole ? o.num("at") : 0, atWhole));
    } else if (o.op == "stats") out.push_back(need(cache).stats());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
