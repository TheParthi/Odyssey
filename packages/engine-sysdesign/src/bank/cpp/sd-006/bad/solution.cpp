// Planted bug: a stage's limit ignores calls per request (raw capacity is used as the limit).
// sd-006 Capacity bottlenecks: each stage's load, utilisation and limit; the lowest limit is the bottleneck.
#include <cfloat>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& raw = odyssey::items(odyssey::at(input, "stages"));
  if (raw.empty()) odyssey::refuse("Give at least one stage");
  double offered = odyssey::num(odyssey::at(input, "offeredRps"));
  if (!(offered >= 0)) odyssey::refuse("offeredRps must not be negative");
  Value stages = odyssey::list();
  Value overloaded = odyssey::list();
  std::string bottleneck;
  double worst = 0;
  bool first = true;
  for (const Value& s : raw) {
    const std::string& name = odyssey::str(odyssey::at(s, "name"));
    double capacity = odyssey::num(odyssey::at(s, "capacityRps"));
    double calls = odyssey::num(odyssey::at(s, "callsPerRequest"));
    if (!(capacity > 0) || !(calls >= 0)) odyssey::refuse(name + ": capacity must be positive and calls per request not negative");
    double load = offered * calls;
    double limit = capacity;
    double utilisation = load / capacity;
    stages.items.push_back(odyssey::obj({{"name", odyssey::text(name)}, {"loadRps", odyssey::num_value(load)}, {"utilisation", odyssey::num_value(utilisation)}, {"limitRps", odyssey::num_value(limit)}}));
    if (first || limit < worst) {
      bottleneck = name;
      worst = limit;
      first = false;
    }
    if (utilisation > 1) overloaded.items.push_back(odyssey::text(name));
  }
  return odyssey::obj({{"stages", stages}, {"bottleneck", odyssey::text(bottleneck)}, {"maxSustainableRps", odyssey::num_value(worst)}, {"overloaded", overloaded}});
}
