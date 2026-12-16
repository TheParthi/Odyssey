// Planted bug: a successful call does not reset the consecutive-failure count.
// sd-114 Circuit breaker: open after threshold consecutive failures, reject until the cooldown, then allow one trial call.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& thRaw = odyssey::at(input, "threshold");
  double cooldown = odyssey::num(odyssey::at(input, "cooldown"));
  if (!odyssey::isWhole(thRaw) || odyssey::num(thRaw) < 1 || !(cooldown > 0)) odyssey::refuse("threshold must be ≥ 1 and cooldown > 0");
  long long threshold = odyssey::integer(thRaw);
  std::string state = "closed";
  long long failures = 0;
  double openedAt = 0;
  Value results = odyssey::list();
  Value states = odyssey::list();
  for (const Value& c : odyssey::items(odyssey::at(input, "calls"))) {
    double t = odyssey::num(odyssey::at(c, "t"));
    bool ok = odyssey::boolean(odyssey::at(c, "ok"));
    if (state == "open" && t >= openedAt + cooldown) state = "half-open";
    if (state == "open") results.items.push_back(odyssey::text("reject"));
    else {
      results.items.push_back(odyssey::text("pass"));
      if (state == "half-open") {
        if (ok) {
          state = "closed";
          failures = 0;
        } else {
          state = "open";
          openedAt = t;
        }
      } else {
        failures = ok ? failures : failures + 1;
        if (failures >= threshold) {
          state = "open";
          openedAt = t;
        }
      }
    }
    states.items.push_back(odyssey::text(state));
  }
  return odyssey::obj({{"results", results}, {"states", states}});
}
