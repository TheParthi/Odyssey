// sd-019 Weighted least requests: each start goes to the lowest active/weight (first wins ties).
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& raw = odyssey::items(odyssey::at(input, "backends"));
  if (raw.empty()) odyssey::refuse("Give at least one backend");
  std::vector<std::string> names;
  std::vector<double> weights;
  for (const Value& b : raw) {
    const std::string& name = odyssey::str(odyssey::at(b, "name"));
    double w = odyssey::num(odyssey::at(b, "weight"));
    if (!(w > 0)) odyssey::refuse(name + ": weight must be positive");
    names.push_back(name);
    weights.push_back(w);
  }
  std::map<std::string, long long> active;
  for (const auto& n : names) active[n] = 0;
  std::map<std::string, std::string> where;
  Value out = odyssey::list();
  for (const Value& op : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& id = odyssey::str(odyssey::at(op, "id"));
    if (odyssey::str(odyssey::at(op, "op")) == "end") {
      auto it = where.find(id);
      if (it == where.end()) odyssey::refuse(id + " ended but is not running");
      active[it->second]--;
      where.erase(it);
      continue;
    }
    if (where.count(id) != 0) odyssey::refuse(id + " is already running");
    size_t best = 0;
    for (size_t i = 0; i < names.size(); i++)
      if (static_cast<double>(active[names[i]]) / weights[i] < static_cast<double>(active[names[best]]) / weights[best]) best = i;
    active[names[best]]++;
    where[id] = names[best];
    out.items.push_back(odyssey::obj({{"id", odyssey::text(id)}, {"backend", odyssey::text(names[best])}}));
  }
  return out;
}
