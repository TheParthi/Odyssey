// Planted bug: instances that are still starting are left out of the surge total.
// sd-132 Rolling deployment audit: after every event, available ≥ replicas − maxUnavailable and total ≤ replicas + maxSurge.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  long long replicas = odyssey::integer(odyssey::at(input, "replicas"));
  long long minAvailable = replicas - odyssey::integer(odyssey::at(input, "maxUnavailable"));
  long long maxTotal = replicas + odyssey::integer(odyssey::at(input, "maxSurge"));
  long long old = replicas, starting = 0, ready = 0;
  Value violations = odyssey::list();
  const std::vector<Value>& trace = odyssey::items(odyssey::at(input, "trace"));
  for (size_t i = 0; i < trace.size(); i++) {
    const std::string& ev = odyssey::str(trace[i]);
    std::string n = std::to_string(i + 1);
    if (ev == "start") starting++;
    else if (ev == "ready" || ev == "crash") {
      if (starting == 0) odyssey::refuse("Event " + n + " " + ev + ": no new instance is starting");
      starting--;
      if (ev == "ready") ready++;
    } else {
      if (old == 0) odyssey::refuse("Event " + n + " stop: no old instance left");
      old--;
    }
    long long available = old + ready;
    long long total = old + ready;
    if (available < minAvailable) violations.items.push_back(odyssey::text("event " + n + " " + ev + ": available " + std::to_string(available) + " < " + std::to_string(minAvailable)));
    if (total > maxTotal) violations.items.push_back(odyssey::text("event " + n + " " + ev + ": total " + std::to_string(total) + " > " + std::to_string(maxTotal)));
  }
  return odyssey::obj({{"violations", violations}, {"complete", odyssey::boolean_value(old == 0 && ready == replicas && starting == 0)}});
}
