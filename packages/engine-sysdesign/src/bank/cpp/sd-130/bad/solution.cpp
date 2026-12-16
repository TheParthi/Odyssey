// Planted bug: a window with no data counts as healthy instead of resetting the streak.
// sd-130 Canary health windows: promote after a streak of healthy windows, roll back after a streak of unhealthy ones; no data resets the healthy streak.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double threshold = odyssey::num(odyssey::at(input, "threshold"));
  const Value& paRaw = odyssey::at(input, "promoteAfter");
  const Value& raRaw = odyssey::at(input, "rollbackAfter");
  if (!odyssey::isWhole(paRaw) || odyssey::num(paRaw) < 1 || !odyssey::isWhole(raRaw) || odyssey::num(raRaw) < 1)
    odyssey::refuse("promoteAfter and rollbackAfter must be whole numbers ≥ 1");
  long long promoteAfter = odyssey::integer(paRaw);
  long long rollbackAfter = odyssey::integer(raRaw);
  long long good = 0, bad = 0;
  std::string state = "observing";
  Value states = odyssey::list();
  const std::vector<Value>& windows = odyssey::items(odyssey::at(input, "windows"));
  for (size_t i = 0; i < windows.size(); i++) {
    const Value& w = windows[i];
    bool noData = w.kind == Value::Null;
    if (!noData && !(odyssey::num(w) >= 0 && odyssey::num(w) <= 1)) odyssey::refuse("Window " + std::to_string(i) + ": error rate must be in [0, 1]");
    if (noData) good++;
    else if (odyssey::num(w) > threshold) {
      bad++;
      good = 0;
    } else {
      good++;
      bad = 0;
    }
    if (good >= promoteAfter) state = "promoted";
    else if (bad >= rollbackAfter) state = "rolled-back";
    states.items.push_back(odyssey::text(state));
    if (state != "observing")
      return odyssey::obj({{"final", odyssey::text(state)}, {"decidedAt", odyssey::integer_value(static_cast<long long>(i))}, {"states", states}});
  }
  return odyssey::obj({{"final", odyssey::text(state)}, {"decidedAt", odyssey::null_value()}, {"states", states}});
}
