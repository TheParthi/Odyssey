// Planted bug: compensations run in the order the steps ran instead of in reverse.
// sd-100 Saga compensation: undo the steps before the failed one in reverse order, skipping steps that cannot be undone.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
int rank(const std::string& status) { return status == "done" ? 0 : status == "failed" ? 1 : 2; }
}  // namespace

Value solve(const Value& input) {
  const std::vector<Value>& steps = odyssey::items(odyssey::at(input, "steps"));
  for (size_t i = 1; i < steps.size(); i++) {
    const std::string& status = odyssey::str(odyssey::at(steps[i], "status"));
    const std::string& prev = odyssey::str(odyssey::at(steps[i - 1], "status"));
    if (rank(status) < rank(prev) || (status == "failed" && prev == "failed"))
      odyssey::refuse("Step " + odyssey::str(odyssey::at(steps[i], "name")) + " cannot be " + status + " after a " + prev + " step");
  }
  long long failedAt = -1;
  for (size_t i = 0; i < steps.size(); i++)
    if (odyssey::str(odyssey::at(steps[i], "status")) == "failed") { failedAt = static_cast<long long>(i); break; }
  if (failedAt < 0) return odyssey::obj({{"outcome", odyssey::text("committed")}, {"plan", odyssey::list()}});
  Value plan = odyssey::list();
  for (long long i = 0; i < failedAt; i++) {
    const Value* c = steps[i].get("compensate");
    if (c != nullptr) plan.items.push_back(*c);
  }
  return odyssey::obj({{"outcome", odyssey::text("compensated")}, {"plan", plan}});
}
