// Planted bug: a switch is allowed as soon as green is deployed, without a passing health check.
// sd-129 Blue-green cutover audit: replay the procedure and flag each step taken out of order.
#include <algorithm>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  static const std::vector<std::string> known{"deploy-green", "health-ok", "health-fail", "switch", "smoke-ok", "smoke-fail", "rollback", "retire-blue"};
  std::string green = "none", live = "blue", smoke = "unknown";
  Value violations = odyssey::list();
  const std::vector<Value>& events = odyssey::items(odyssey::at(input, "events"));
  for (size_t index = 0; index < events.size(); index++) {
    const std::string& e = odyssey::str(events[index]);
    if (std::find(known.begin(), known.end(), e) == known.end()) odyssey::refuse("Unknown event " + e);
    const char* reason = nullptr;
    if (e == "deploy-green") green = "deployed";
    else if (e == "health-ok" || e == "health-fail") {
      if (green != "deployed") reason = "nothing deployed to check";
      else green = e == "health-ok" ? "ready" : "failed";
    } else if (e == "switch") {
      if (green == "none") reason = "green is not ready";
      else if (live != "blue") reason = "green is already live";
      else {
        live = "green";
        smoke = "unknown";
      }
    } else if (e == "smoke-ok" || e == "smoke-fail") {
      if (live != "green") reason = "smoke tests run against live green";
      else smoke = e == "smoke-ok" ? "ok" : "fail";
    } else if (e == "rollback") {
      if (live != "green") reason = "blue is already live";
      else live = "blue";
    } else if (live != "green" || smoke != "ok") reason = "green smoke test has not passed";
    if (reason != nullptr)
      violations.items.push_back(odyssey::obj({{"index", odyssey::integer_value(static_cast<long long>(index))}, {"event", odyssey::text(e)}, {"reason", odyssey::text(reason)}}));
  }
  return odyssey::obj({{"valid", odyssey::boolean_value(violations.items.empty())}, {"live", odyssey::text(live)}, {"violations", violations}});
}
