// Planted bug: a rejected request still consumes quota on the levels below the full one (check and consume in one pass).
// sd-033 Hierarchical quotas: a request counts against its key and every ancestor; any full level rejects it.
#include <algorithm>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& nodes = odyssey::items(odyssey::at(input, "nodes"));
  std::map<std::string, const Value*> byId;
  for (const Value& n : nodes) byId[odyssey::str(odyssey::at(n, "id"))] = &n;
  if (byId.size() != nodes.size()) odyssey::refuse("Node ids must be unique");
  std::map<std::string, long long> used;
  for (auto& [id, n] : byId) used[id] = 0;
  Value results = odyssey::list();
  for (const Value& k : odyssey::items(odyssey::at(input, "requests"))) {
    const std::string& key = odyssey::str(k);
    std::vector<const Value*> chain;
    auto it = byId.find(key);
    if (it == byId.end()) odyssey::refuse("Unknown key " + key);
    const Value* cur = it->second;
    while (cur != nullptr) {
      if (std::find(chain.begin(), chain.end(), cur) != chain.end()) odyssey::refuse("Quota tree has a cycle");
      chain.push_back(cur);
      const Value* parent = cur->get("parent");
      if (parent == nullptr) break;
      auto p = byId.find(odyssey::str(*parent));
      if (p == byId.end()) odyssey::refuse("Unknown parent " + odyssey::str(*parent));
      cur = p->second;
    }
    std::string full;
    bool rejected = false;
    for (const Value* n : chain) {
      const std::string& id = odyssey::str(odyssey::at(*n, "id"));
      if (static_cast<double>(used[id]) >= odyssey::num(odyssey::at(*n, "limit"))) {
        full = id;
        rejected = true;
        break;
      }
      used[id]++;
    }
    if (rejected) {
      results.items.push_back(odyssey::text("rejected:" + full));
      continue;
    }
    results.items.push_back(odyssey::text("ok"));
  }
  Value usage = odyssey::list();
  for (auto& [id, n] : used) usage.items.push_back(odyssey::list({odyssey::text(id), odyssey::integer_value(n)}));
  return odyssey::obj({{"results", results}, {"usage", usage}});
}
