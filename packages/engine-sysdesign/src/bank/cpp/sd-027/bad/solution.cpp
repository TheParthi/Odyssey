// Planted bug: wasted work counts the whole late hop, not just the part after the deadline.
// sd-027 gRPC deadlines: with propagation a hop that receives an expired call refuses; without, late work is wasted.
#include <algorithm>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double deadline = odyssey::num(odyssey::at(input, "budgetMs"));
  if (!(deadline > 0)) odyssey::refuse("budgetMs must be positive");
  bool propagate = odyssey::boolean(odyssey::at(input, "propagate"));
  double now = 0, wasted = 0;
  for (const Value& h : odyssey::items(odyssey::at(input, "hops"))) {
    const std::string& service = odyssey::str(odyssey::at(h, "service"));
    double network = odyssey::num(odyssey::at(h, "networkMs"));
    double work = odyssey::num(odyssey::at(h, "workMs"));
    if (!(network >= 0) || !(work >= 0)) odyssey::refuse(service + ": times must not be negative");
    now += network;
    if (propagate && now >= deadline)
      return odyssey::obj({{"status", odyssey::text("DEADLINE_EXCEEDED")}, {"stoppedAt", odyssey::text(service)}, {"wastedWorkMs", odyssey::num_value(wasted)}});
    double start = now;
    now += work;
    wasted += std::max(0.0, now > deadline ? now - start : 0.0);
  }
  return odyssey::obj({{"status", odyssey::text(now <= deadline ? "OK" : "DEADLINE_EXCEEDED")}, {"stoppedAt", odyssey::null_value()}, {"wastedWorkMs", odyssey::num_value(wasted)}});
}
