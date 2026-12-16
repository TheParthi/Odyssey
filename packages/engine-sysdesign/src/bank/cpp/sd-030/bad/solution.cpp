// Planted bug: refilled tokens are not capped at the bucket capacity.
// sd-030 Token bucket: refill by elapsed time (capped at capacity), allow when enough tokens for the cost.
#include <algorithm>
#include <optional>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double capacity = odyssey::num(odyssey::at(input, "capacity"));
  double rate = odyssey::num(odyssey::at(input, "refillPerSecond"));
  if (!(capacity > 0) || !(rate >= 0)) odyssey::refuse("capacity must be positive and refillPerSecond not negative");
  double tokens = capacity;
  std::optional<double> lastAt;
  Value out = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    double at = odyssey::num(odyssey::at(r, "at"));
    double cost = odyssey::num(odyssey::at(r, "cost"));
    if (lastAt && at < *lastAt) odyssey::refuse("Requests must be in time order");
    if (!(cost > 0)) odyssey::refuse("cost must be positive");
    if (lastAt) tokens = tokens + (at - *lastAt) * rate;
    lastAt = at;
    bool allowed = tokens >= cost;
    if (allowed) tokens -= cost;
    out.items.push_back(odyssey::boolean_value(allowed));
  }
  return out;
}
