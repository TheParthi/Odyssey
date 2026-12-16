// Planted bug: the pending start time is reset on every breaching sample, so the condition never "holds" long enough.
// sd-135 Alert with a for-duration: inactive → pending when the value crosses the threshold, firing once it has held for forDuration.
#include <cmath>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double forDuration = odyssey::num(odyssey::at(input, "forDuration"));
  if (!(forDuration >= 0)) odyssey::refuse("forDuration must be ≥ 0");
  double threshold = odyssey::num(odyssey::at(input, "threshold"));
  std::string state = "inactive";
  double since = 0;
  double lastT = -INFINITY;
  Value firedAt = odyssey::list();
  Value states = odyssey::list();
  for (const Value& s : odyssey::items(odyssey::at(input, "samples"))) {
    double t = odyssey::num(odyssey::at(s, "t"));
    double value = odyssey::num(odyssey::at(s, "value"));
    if (t <= lastT) odyssey::refuse("Samples must have increasing times");
    lastT = t;
    if (value <= threshold) state = "inactive";
    else {
      if (state == "inactive") state = "pending";
      if (state == "pending") since = t;
      if (state == "pending" && t - since >= forDuration) {
        state = "firing";
        firedAt.items.push_back(odyssey::at(s, "t"));
      }
    }
    states.items.push_back(odyssey::text(state));
  }
  return odyssey::obj({{"states", states}, {"firedAt", firedAt}});
}
