// Planted bug: the backoff delay is never capped at maxDelay.
// sd-099 Outbox retries: capped exponential backoff, then the dead-letter queue after maxAttempts.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string js(double d) {
  if (d == 0) return "0";
  char b[40];
  if (d == std::floor(d) && std::fabs(d) < 1e21) { std::snprintf(b, sizeof b, "%.0f", d); return b; }
  for (int p = 1; p <= 17; p++) { std::snprintf(b, sizeof b, "%.*g", p, d); if (std::strtod(b, nullptr) == d) break; }
  return b;
}
}  // namespace

Value solve(const Value& input) {
  const Value& maRaw = odyssey::at(input, "maxAttempts");
  if (!odyssey::isWhole(maRaw) || odyssey::num(maRaw) < 1) odyssey::refuse("maxAttempts must be a positive integer");
  long long maxAttempts = odyssey::integer(maRaw);
  double base = odyssey::num(odyssey::at(input, "base"));
  double maxDelay = odyssey::num(odyssey::at(input, "maxDelay"));
  if (!(base > 0) || maxDelay < base) odyssey::refuse("Need 0 < base ≤ maxDelay");
  Value out = odyssey::list();
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    const std::vector<Value>& results = odyssey::items(odyssey::at(e, "results"));
    double t = odyssey::num(odyssey::at(e, "at"));
    for (long long attempt = 1;; attempt++) {
      bool ok = attempt - 1 >= static_cast<long long>(results.size()) || odyssey::str(results[attempt - 1]) == "ok";
      if (ok) {
        out.items.push_back(odyssey::text("published@" + js(t) + " after " + std::to_string(attempt)));
        break;
      }
      if (attempt == maxAttempts) {
        out.items.push_back(odyssey::text("dead-letter@" + js(t) + " after " + std::to_string(attempt)));
        break;
      }
      t += base * std::pow(2.0, static_cast<double>(attempt - 1));
    }
  }
  return out;
}
