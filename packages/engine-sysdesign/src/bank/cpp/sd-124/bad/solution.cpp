// Planted bug: an entry is kept until strictly after its expiry, so an id seen again exactly at expiry is called a duplicate.
// sd-124 Stream de-duplication with a TTL: remember each id until it expires; state size is bounded by the TTL.
#include <algorithm>
#include <cmath>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double ttl = odyssey::num(odyssey::at(input, "ttl"));
  if (!(ttl > 0)) odyssey::refuse("ttl must be positive");
  std::map<std::string, double> seen;
  long long maxState = 0;
  double lastT = -INFINITY;
  Value results = odyssey::list();
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    const std::string& id = odyssey::str(odyssey::at(e, "id"));
    double t = odyssey::num(odyssey::at(e, "t"));
    if (t < lastT) odyssey::refuse("Events must be in time order");
    lastT = t;
    for (auto it = seen.begin(); it != seen.end();) {
      if (it->second < t) it = seen.erase(it);
      else ++it;
    }
    bool dup = seen.count(id) > 0;
    if (!dup) seen[id] = t + ttl;
    maxState = std::max(maxState, static_cast<long long>(seen.size()));
    results.items.push_back(odyssey::text(dup ? "dup" : "new"));
  }
  return odyssey::obj({{"results", results}, {"maxState", odyssey::integer_value(maxState)}});
}
