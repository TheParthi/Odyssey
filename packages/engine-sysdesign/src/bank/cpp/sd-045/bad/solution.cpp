// Planted bug: an entry is still served at exactly its expiry time (<= instead of <).
// sd-045 Coalescing cache misses: concurrent misses for a key wait on the one fetch in flight.
#include <cmath>
#include <map>
#include <string>
#include <utility>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double fetchMs = odyssey::num(odyssey::at(input, "fetchMs"));
  double ttlMs = odyssey::num(odyssey::at(input, "ttlMs"));
  if (!(fetchMs > 0) || !(ttlMs > 0)) odyssey::refuse("fetchMs and ttlMs must be positive");
  bool coalesce = odyssey::boolean(odyssey::at(input, "coalesce"));
  std::map<std::string, std::pair<double, double>> state;  // readyAt, expiresAt
  long long fetches = 0;
  double last = -INFINITY;
  Value results = odyssey::list();
  for (const Value& g : odyssey::items(odyssey::at(input, "gets"))) {
    double at = odyssey::num(odyssey::at(g, "at"));
    if (at < last) odyssey::refuse("gets must be in time order");
    last = at;
    const std::string& key = odyssey::str(odyssey::at(g, "key"));
    auto it = state.find(key);
    if (it != state.end() && at >= it->second.first && at <= it->second.second) {
      results.items.push_back(odyssey::text("hit"));
    } else if (it != state.end() && at < it->second.first && coalesce) {
      results.items.push_back(odyssey::text("miss-wait"));
    } else {
      fetches++;
      double readyAt = at + fetchMs;
      state[key] = {readyAt, readyAt + ttlMs};
      results.items.push_back(odyssey::text("miss-fetch"));
    }
  }
  return odyssey::obj({{"results", results}, {"backendFetches", odyssey::integer_value(fetches)}});
}
