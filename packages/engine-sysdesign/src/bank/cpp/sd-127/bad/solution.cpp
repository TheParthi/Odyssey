// Planted bug: the tolerance is added as an absolute rate instead of a relative increase.
// sd-127 Canary analysis: promote if the canary error rate is within tolerance of the baseline, roll back if above, wait if too few requests.
#include "odyssey.hpp"

using odyssey::Value;

namespace {
void check(const std::string& name, const Value& s) {
  const Value& req = odyssey::at(s, "requests");
  const Value& err = odyssey::at(s, "errors");
  if (!odyssey::isWhole(req) || !odyssey::isWhole(err) || odyssey::num(err) < 0 || odyssey::num(err) > odyssey::num(req))
    odyssey::refuse(name + ": errors must be between 0 and requests");
}
}  // namespace

Value solve(const Value& input) {
  const Value& baseline = odyssey::at(input, "baseline");
  const Value& canary = odyssey::at(input, "canary");
  check("baseline", baseline);
  check("canary", canary);
  double bReq = odyssey::num(odyssey::at(baseline, "requests"));
  double cReq = odyssey::num(odyssey::at(canary, "requests"));
  if (bReq == 0) odyssey::refuse("baseline needs traffic to compare against");
  double tolerance = odyssey::num(odyssey::at(input, "tolerance"));
  if (!(tolerance >= 0)) odyssey::refuse("tolerance must be ≥ 0");
  double baselineRate = odyssey::num(odyssey::at(baseline, "errors")) / bReq;
  double canaryRate = cReq == 0 ? 0 : odyssey::num(odyssey::at(canary, "errors")) / cReq;
  double limit = baselineRate + tolerance;
  const char* decision = cReq < odyssey::num(odyssey::at(input, "minRequests")) ? "wait" : canaryRate <= limit ? "promote" : "rollback";
  return odyssey::obj({{"baselineRate", odyssey::num_value(baselineRate)}, {"canaryRate", odyssey::num_value(canaryRate)}, {"limit", odyssey::num_value(limit)}, {"decision", odyssey::text(decision)}});
}
