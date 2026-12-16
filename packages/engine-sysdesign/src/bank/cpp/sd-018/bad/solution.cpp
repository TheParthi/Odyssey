// Planted bug: alpha weights the old estimate instead of the new sample.
// sd-018 Smoothed latency: EWMA per backend; a pick takes the lowest estimate (first wins ties).
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double alpha = odyssey::num(odyssey::at(input, "alpha"));
  if (!(alpha > 0 && alpha <= 1)) odyssey::refuse("alpha must be in (0, 1]");
  std::vector<std::string> backends;
  for (const Value& b : odyssey::items(odyssey::at(input, "backends"))) backends.push_back(odyssey::str(b));
  if (backends.empty()) odyssey::refuse("Give at least one backend");
  double initial = odyssey::num(odyssey::at(input, "initialMs"));
  std::map<std::string, double> estimate;
  for (const auto& b : backends) estimate[b] = initial;
  Value picks = odyssey::list();
  for (const Value& op : odyssey::items(odyssey::at(input, "ops"))) {
    if (odyssey::str(odyssey::at(op, "op")) == "observe") {
      const std::string& backend = odyssey::str(odyssey::at(op, "backend"));
      auto it = estimate.find(backend);
      if (it == estimate.end()) odyssey::refuse("Unknown backend " + backend);
      double ms = odyssey::num(odyssey::at(op, "ms"));
      if (!(ms >= 0)) odyssey::refuse("Latency must not be negative");
      it->second = (1 - alpha) * ms + alpha * it->second;
    } else {
      std::string best = backends[0];
      for (const auto& b : backends)
        if (estimate[b] < estimate[best]) best = b;
      picks.items.push_back(odyssey::text(best));
    }
  }
  Value finals = odyssey::obj();
  for (const auto& b : backends) odyssey::set(finals, b, odyssey::num_value(estimate[b]));
  return odyssey::obj({{"picks", picks}, {"finalEstimates", finals}});
}
