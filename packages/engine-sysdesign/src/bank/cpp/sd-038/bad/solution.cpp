// Planted bug: the binary search finds the first event at or after the cursor, so the cursor's own event is sent again.
// sd-038 Long-poll cursor: binary search for the first event after the cursor, return up to `limit`.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static size_t firstAfter(const std::vector<Value>& log, double cursor) {
  size_t lo = 0, hi = log.size();
  while (lo < hi) {
    size_t mid = (lo + hi) / 2;
    if (odyssey::num(log[mid]) < cursor) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

Value solve(const Value& input) {
  const auto& log = odyssey::items(odyssey::at(input, "log"));
  for (size_t i = 1; i < log.size(); i++)
    if (odyssey::num(log[i]) <= odyssey::num(log[i - 1])) odyssey::refuse("log must be strictly increasing");
  Value out = odyssey::list();
  for (const Value& p : odyssey::items(odyssey::at(input, "polls"))) {
    const Value& limitRaw = odyssey::at(p, "limit");
    if (!odyssey::isWhole(limitRaw) || odyssey::num(limitRaw) < 1) odyssey::refuse("limit must be a whole number ≥ 1");
    double limit = odyssey::num(limitRaw);
    const Value& cursor = odyssey::at(p, "cursor");
    size_t from = firstAfter(log, odyssey::num(cursor));
    Value events = odyssey::list();
    for (size_t i = from; i < log.size() && static_cast<double>(i - from) < limit; i++) events.items.push_back(log[i]);
    bool wait = events.items.empty();
    Value next = wait ? cursor : events.items.back();
    out.items.push_back(odyssey::obj({{"events", events}, {"nextCursor", next}, {"wouldWait", odyssey::boolean_value(wait)}}));
  }
  return out;
}
