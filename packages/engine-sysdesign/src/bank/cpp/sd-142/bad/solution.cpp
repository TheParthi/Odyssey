// Planted bug: calls within the same service are counted as edges too.
// sd-142 Service dependency map from spans: count caller→callee calls and errors across service boundaries; spans with a missing parent are orphans.
#include <map>
#include <utility>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& spans = odyssey::items(odyssey::at(input, "spans"));
  std::map<std::string, const Value*> byId;
  for (const Value& s : spans) {
    const std::string& id = odyssey::str(odyssey::at(s, "id"));
    if (byId.count(id)) odyssey::refuse("Duplicate span id " + id);
    byId[id] = &s;
  }
  std::map<std::string, std::pair<long long, long long>> edges;
  long long orphans = 0;
  for (const Value& s : spans) {
    const Value* parent = s.get("parent");
    if (parent == nullptr) continue;
    auto it = byId.find(odyssey::str(*parent));
    if (it == byId.end()) {
      orphans++;
      continue;
    }
    const std::string& from = odyssey::str(odyssey::at(*it->second, "service"));
    const std::string& to = odyssey::str(odyssey::at(s, "service"));
    auto& e = edges[from + "->" + to];
    e.first++;
    const Value* error = s.get("error");
    if (error != nullptr && error->kind == Value::Bool && error->b) e.second++;
  }
  Value list = odyssey::list();
  for (const auto& kv : edges) list.items.push_back(odyssey::text(kv.first + " calls=" + std::to_string(kv.second.first) + " errors=" + std::to_string(kv.second.second)));
  return odyssey::obj({{"edges", list}, {"orphans", odyssey::integer_value(orphans)}});
}
