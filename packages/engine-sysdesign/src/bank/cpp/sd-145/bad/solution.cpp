// Planted bug: fire-and-forget children (ending after their parent) are followed too.
// sd-145 Trace critical path: from the root, repeatedly follow the awaited child that finished last (ties: longer, then by name).
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
double field(const Value* s, const char* k) { return odyssey::num(odyssey::at(*s, k)); }
// later end first, then longer duration, then name
bool before(const Value* a, const Value* b) {
  double ae = field(a, "end"), be = field(b, "end");
  if (ae != be) return ae > be;
  double ad = ae - field(a, "start"), bd = be - field(b, "start");
  if (ad != bd) return ad > bd;
  return odyssey::str(odyssey::at(*a, "name")) < odyssey::str(odyssey::at(*b, "name"));
}
}  // namespace

Value solve(const Value& input) {
  std::vector<const Value*> roots;
  std::map<std::string, std::vector<const Value*>> children;
  for (const Value& s : odyssey::items(odyssey::at(input, "spans"))) {
    const Value* parent = s.get("parent");
    if (parent == nullptr) roots.push_back(&s);
    else children[odyssey::str(*parent)].push_back(&s);
  }
  if (roots.size() != 1) odyssey::refuse("A trace needs exactly one root span");
  std::map<std::string, const Value*> byId;
  for (const Value& s : odyssey::items(odyssey::at(input, "spans"))) byId[odyssey::str(odyssey::at(s, "id"))] = &s;
  for (const Value& s : odyssey::items(odyssey::at(input, "spans"))) {
    std::set<std::string> seen;
    const Value* x = &s;
    while (x != nullptr && x->get("parent") != nullptr) {
      if (!seen.insert(odyssey::str(odyssey::at(*x, "id"))).second) odyssey::refuse("Cycle in span parents");
      auto it = byId.find(odyssey::str(*x->get("parent")));
      x = it == byId.end() ? nullptr : it->second;
    }
  }
  Value path = odyssey::list();
  std::set<std::string> visited;
  const Value* cur = roots[0];
  while (cur != nullptr) {
    const std::string& id = odyssey::str(odyssey::at(*cur, "id"));
    if (!visited.insert(id).second) odyssey::refuse("Cycle in span parents");
    path.items.push_back(odyssey::text(odyssey::str(odyssey::at(*cur, "name"))));
    double parentEnd = field(cur, "end");
    const Value* next = nullptr;
    for (const Value* c : children[id])
      if ((next == nullptr || before(c, next))) next = c;
    cur = next;
  }
  return path;
}
