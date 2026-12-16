// Planted bug: read-write conflicts are ignored: only write-write pairs add an edge.
// sd-056 Conflict serializability: build the precedence graph, topologically sort (smallest name first).
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& ops = odyssey::items(odyssey::at(input, "ops"));
  std::vector<std::string> txns;
  std::set<std::string> edgeNames;
  std::vector<std::pair<std::string, std::string>> edges;
  for (size_t i = 0; i < ops.size(); i++) {
    const std::string& aop = odyssey::str(odyssey::at(ops[i], "op"));
    if (aop != "r" && aop != "w") odyssey::refuse("Unknown operation " + aop);
    const std::string& atx = odyssey::str(odyssey::at(ops[i], "txn"));
    if (std::find(txns.begin(), txns.end(), atx) == txns.end()) txns.push_back(atx);
    for (size_t k = i + 1; k < ops.size(); k++) {
      const std::string& btx = odyssey::str(odyssey::at(ops[k], "txn"));
      if (btx != atx && odyssey::str(odyssey::at(ops[k], "item")) == odyssey::str(odyssey::at(ops[i], "item")) && (aop == "w" && odyssey::str(odyssey::at(ops[k], "op")) == "w"))
        if (edgeNames.insert(atx + "->" + btx).second) edges.push_back({atx, btx});
    }
  }
  std::map<std::string, int> indeg;
  for (const auto& t : txns) indeg[t] = 0;
  for (const auto& e : edges) indeg[e.second]++;
  std::vector<std::string> ready, order;
  for (const auto& t : txns)
    if (indeg[t] == 0) ready.push_back(t);
  std::sort(ready.begin(), ready.end());
  while (!ready.empty()) {
    std::string t = ready.front();
    ready.erase(ready.begin());
    order.push_back(t);
    for (const auto& e : edges) {
      if (e.first != t) continue;
      if (--indeg[e.second] == 0) {
        ready.push_back(e.second);
        std::sort(ready.begin(), ready.end());
      }
    }
  }
  bool serializable = order.size() == txns.size();
  Value edgeList = odyssey::list();
  for (const auto& e : edgeNames) edgeList.items.push_back(odyssey::text(e));
  Value orderValue = odyssey::null_value();
  if (serializable) {
    orderValue = odyssey::list();
    for (const auto& t : order) orderValue.items.push_back(odyssey::text(t));
  }
  return odyssey::obj({{"edges", edgeList}, {"serializable", odyssey::boolean_value(serializable)}, {"order", orderValue}});
}
