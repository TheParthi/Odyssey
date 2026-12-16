// Planted bug: waiting exactly the timeout counts as a timeout (>= instead of >).
// sd-060 Connection pool: take the earliest-free connection; time out if the wait would exceed the limit.
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& sizeRaw = odyssey::at(input, "poolSize");
  double timeout = odyssey::num(odyssey::at(input, "acquireTimeoutMs"));
  if (!odyssey::isWhole(sizeRaw) || odyssey::num(sizeRaw) < 1 || !(timeout >= 0)) odyssey::refuse("poolSize must be ≥ 1 and acquireTimeoutMs ≥ 0");
  std::vector<double> freeAt(static_cast<size_t>(odyssey::integer(sizeRaw)), -INFINITY);
  double last = -INFINITY;
  Value out = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    const std::string& id = odyssey::str(odyssey::at(r, "id"));
    double at = odyssey::num(odyssey::at(r, "at"));
    if (at < last) odyssey::refuse("Requests must be in arrival order");
    last = at;
    double hold = odyssey::num(odyssey::at(r, "holdMs"));
    if (!(hold > 0)) odyssey::refuse(id + ": holdMs must be positive");
    size_t slot = 0;
    for (size_t i = 1; i < freeAt.size(); i++)
      if (freeAt[i] < freeAt[slot]) slot = i;
    double start = std::max(at, freeAt[slot]);
    double waited = start - at;
    if (waited >= timeout) {
      out.items.push_back(odyssey::obj({{"id", odyssey::text(id)}, {"status", odyssey::text("timeout")}, {"waitedMs", odyssey::num_value(timeout)}}));
      continue;
    }
    freeAt[slot] = start + hold;
    out.items.push_back(odyssey::obj({{"id", odyssey::text(id)}, {"status", odyssey::text("ok")}, {"waitedMs", odyssey::num_value(waited)}}));
  }
  return out;
}
