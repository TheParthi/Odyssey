// Planted bug: a slot whose call ends exactly now is still counted as busy.
// sd-113 Bulkhead admission: each pool has its own concurrency limit, so one slow dependency cannot take every slot.
#include <cmath>
#include <map>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& pools = odyssey::at(input, "pools");
  std::map<std::string, std::vector<double>> active;
  std::map<std::string, long long> rejectedCount;
  for (const auto& f : pools.fields) {
    active[f.first];
    rejectedCount[f.first] = 0;
  }
  double lastT = -INFINITY;
  Value results = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    double t = odyssey::num(odyssey::at(r, "t"));
    const std::string& pool = odyssey::str(odyssey::at(r, "pool"));
    if (t < lastT) odyssey::refuse("Requests must be in time order");
    lastT = t;
    auto it = active.find(pool);
    if (it == active.end()) odyssey::refuse("Unknown pool " + pool);
    double max = odyssey::num(odyssey::at(pools, pool));
    std::vector<double> still;
    for (double e : it->second) if (e >= t) still.push_back(e);
    if (static_cast<double>(still.size()) < max) {
      still.push_back(t + odyssey::num(odyssey::at(r, "duration")));
      results.items.push_back(odyssey::text("admitted"));
    } else {
      rejectedCount[pool]++;
      results.items.push_back(odyssey::text("rejected"));
    }
    it->second = still;
  }
  Value rejected = odyssey::obj();
  for (const auto& f : pools.fields) odyssey::set(rejected, f.first, odyssey::integer_value(rejectedCount[f.first]));
  return odyssey::obj({{"results", results}, {"rejected", rejected}});
}
