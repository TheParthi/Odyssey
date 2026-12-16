// Planted bug: a call that answers after the deadline is still used live.
// sd-112 Partial BFF response: optional parts fall back or go missing; a failed required part makes the whole response 503.
#include <algorithm>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double deadline = odyssey::num(odyssey::at(input, "deadline"));
  if (!(deadline > 0)) odyssey::refuse("deadline must be positive");
  long long status = 200;
  Value parts = odyssey::list();
  Value degraded = odyssey::list();
  double maxLatency = 0;
  for (const Value& c : odyssey::items(odyssey::at(input, "calls"))) {
    const std::string& name = odyssey::str(odyssey::at(c, "name"));
    double latency = odyssey::num(odyssey::at(c, "latency"));
    if (!(latency >= 0)) odyssey::refuse(name + ": latency must be ≥ 0");
    bool live = odyssey::boolean(odyssey::at(c, "ok"));
    const char* source = live ? "live" : odyssey::boolean(odyssey::at(c, "hasFallback")) ? "fallback" : "missing";
    if (!live && odyssey::boolean(odyssey::at(c, "required"))) status = 503;
    parts.items.push_back(odyssey::obj({{"name", odyssey::text(name)}, {"source", odyssey::text(source)}}));
    if (!live) degraded.items.push_back(odyssey::text(name));
    maxLatency = std::max(maxLatency, latency);
  }
  return odyssey::obj({{"status", odyssey::integer_value(status)}, {"parts", parts}, {"degraded", degraded}, {"latency", odyssey::num_value(std::min(deadline, maxLatency))}});
}
