// Planted bug: a resolved event is sent even when the alert was not firing.
// sd-134 Alert de-duplication: notify on firing, repeat only after repeatInterval, notify resolved once; suppress the rest.
#include <cmath>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
struct State {
  bool firing = false;
  double last = -INFINITY;
};
}  // namespace

Value solve(const Value& input) {
  double repeatInterval = odyssey::num(odyssey::at(input, "repeatInterval"));
  if (!(repeatInterval > 0)) odyssey::refuse("repeatInterval must be positive");
  std::map<std::string, State> states;
  Value notifications = odyssey::list();
  long long suppressed = 0;
  double lastT = -INFINITY;
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    double t = odyssey::num(odyssey::at(e, "t"));
    const std::string& key = odyssey::str(odyssey::at(e, "key"));
    if (t < lastT) odyssey::refuse("Events must be in time order");
    lastT = t;
    State& s = states[key];
    const char* kind = nullptr;
    if (odyssey::str(odyssey::at(e, "state")) == "firing") {
      if (!s.firing) kind = "firing";
      else if (t - s.last >= repeatInterval) kind = "repeat";
      if (kind != nullptr) {
        s.firing = true;
        s.last = t;
      }
    } else {
      kind = "resolved";
      s.firing = false;
    }
    if (kind == nullptr) suppressed++;
    else notifications.items.push_back(odyssey::obj({{"t", odyssey::at(e, "t")}, {"key", odyssey::text(key)}, {"kind", odyssey::text(kind)}}));
  }
  return odyssey::obj({{"notifications", notifications}, {"suppressed", odyssey::integer_value(suppressed)}});
}
