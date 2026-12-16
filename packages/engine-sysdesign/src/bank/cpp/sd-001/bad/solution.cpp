// Planted bug: a parallel group uses the series rule (multiplies availabilities instead of unavailabilities).
// sd-001 Calculate System Availability: series multiply availabilities, parallel multiply unavailabilities.
#include "odyssey.hpp"

static double availabilityOf(const odyssey::Value& block) {
  const std::string& name = odyssey::str(odyssey::at(block, "name"));
  const std::string& kind = odyssey::str(odyssey::at(block, "kind"));
  if (kind == "component") {
    const odyssey::Value* raw = block.get("availability");
    double a = raw != nullptr && (raw->kind == odyssey::Value::Int || raw->kind == odyssey::Value::Real) ? odyssey::num(*raw) : -1;
    if (!(a >= 0 && a <= 1)) odyssey::refuse(name + ": availability must be between 0 and 1");
    return a;
  }
  const std::vector<odyssey::Value>& parts = odyssey::items(odyssey::at(block, "parts"));
  if (parts.empty()) odyssey::refuse(name + ": a group needs at least one part");
  double up = 1;
  double down = 1;
  for (const odyssey::Value& part : parts) {
    double a = availabilityOf(part);
    up *= a;
    down *= 1 - a;
  }
  return up;
}

odyssey::Value solve(const odyssey::Value& input) { return odyssey::num_value(availabilityOf(input)); }
