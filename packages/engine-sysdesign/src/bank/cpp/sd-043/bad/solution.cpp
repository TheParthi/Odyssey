// Planted bug: the backoff is not capped, so it keeps doubling past cap.
// sd-043 Webhook retries: capped exponential backoff with equal jitter, then dead-letter.
#include <algorithm>
#include <cmath>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double base = odyssey::num(odyssey::at(input, "base"));
  double cap = odyssey::num(odyssey::at(input, "cap"));
  const Value& maxRaw = odyssey::at(input, "maxAttempts");
  if (!(base > 0) || !(cap >= base) || !odyssey::isWhole(maxRaw) || odyssey::num(maxRaw) < 1) odyssey::refuse("Need base > 0, cap ≥ base and maxAttempts ≥ 1");
  long long maxAttempts = odyssey::integer(maxRaw);
  const auto& outcomes = odyssey::items(odyssey::at(input, "outcomes"));
  const auto& jitter = odyssey::items(odyssey::at(input, "jitter"));
  Value attempts = odyssey::list();
  double at = odyssey::num(odyssey::at(input, "start"));
  for (long long n = 1; n <= maxAttempts; n++) {
    if (n - 1 >= static_cast<long long>(outcomes.size())) odyssey::refuse("No outcome given for attempt " + std::to_string(n));
    bool ok = odyssey::boolean(outcomes[static_cast<size_t>(n - 1)]);
    attempts.items.push_back(odyssey::obj({{"n", odyssey::integer_value(n)}, {"at", odyssey::num_value(at)}, {"ok", odyssey::boolean_value(ok)}}));
    if (ok) return odyssey::obj({{"attempts", attempts}, {"outcome", odyssey::text("delivered")}});
    if (n == maxAttempts) break;
    double j = n - 1 < static_cast<long long>(jitter.size()) ? odyssey::num(jitter[static_cast<size_t>(n - 1)]) : NAN;
    if (!(j >= 0 && j <= 1)) odyssey::refuse("jitter for retry " + std::to_string(n) + " must be in [0, 1]");
    double d = base * std::pow(2.0, static_cast<double>(n - 1));
    at += std::floor(d / 2 + j * (d / 2));
  }
  return odyssey::obj({{"attempts", attempts}, {"outcome", odyssey::text("dead-lettered")}});
}
