// Planted bug: the slowest allowed repair is reported in hours, not converted to minutes.
// sd-003 Recovery targets: availability = MTBF / (MTBF + MTTR), and what MTTR or MTBF a target needs.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double mtbf = odyssey::num(odyssey::at(input, "mtbfHours"));
  double mttr = odyssey::num(odyssey::at(input, "currentMttrHours"));
  double target = odyssey::num(odyssey::at(input, "targetAvailability"));
  if (!(mtbf > 0) || !(mttr >= 0)) odyssey::refuse("MTBF must be positive and MTTR not negative");
  if (!(target > 0 && target < 1)) odyssey::refuse("Target availability must be strictly between 0 and 1");
  double current = mtbf / (mtbf + mttr);
  double maxMttrHours = (mtbf * (1 - target)) / target;
  double requiredMtbfHours = (mttr * target) / (1 - target);
  return odyssey::obj({
      {"currentAvailability", odyssey::num_value(current)},
      {"meetsTarget", odyssey::boolean_value(current >= target)},
      {"maxMttrMinutes", odyssey::num_value(maxMttrHours)},
      {"requiredMtbfHours", odyssey::num_value(requiredMtbfHours)},
  });
}
