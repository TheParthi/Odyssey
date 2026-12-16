// Planted bug: a request exactly one window old still counts (< instead of <=).
// sd-029 Sliding-log rate limiter: allow when fewer than `limit` requests in (at - window, at].
#include <cmath>
#include <deque>
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& limitRaw = odyssey::at(input, "limit");
  double w = odyssey::num(odyssey::at(input, "windowSeconds"));
  if (!odyssey::isWhole(limitRaw) || odyssey::num(limitRaw) < 1 || !(w > 0)) odyssey::refuse("limit must be a whole number ≥ 1 and windowSeconds positive");
  double limit = odyssey::num(limitRaw);
  std::map<std::string, std::deque<double>> logs;
  double last = -INFINITY;
  Value out = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    const std::string& client = odyssey::str(odyssey::at(r, "client"));
    double at = odyssey::num(odyssey::at(r, "at"));
    if (at < last) odyssey::refuse("Requests must be in time order");
    last = at;
    auto& log = logs[client];
    while (!log.empty() && log.front() < at - w) log.pop_front();
    bool allowed = static_cast<double>(log.size()) < limit;
    if (allowed) log.push_back(at);
    out.items.push_back(odyssey::boolean_value(allowed));
  }
  return out;
}
