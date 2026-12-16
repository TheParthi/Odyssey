// Planted bug: a fatal failure is retried like a retryable one instead of dead-lettered at once.
// sd-035 Retry outcomes: retry retryable failures up to maxAttempts; a fatal failure dead-letters at once.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

static Value result(const std::string& id, const std::string& outcome, long long used) {
  return odyssey::obj({{"id", odyssey::text(id)}, {"outcome", odyssey::text(outcome)}, {"attemptsUsed", odyssey::integer_value(used)}});
}

static Value outcomeOf(const std::string& id, const std::vector<Value>& attempts, long long max) {
  for (long long i = 0; i < max; i++) {
    if (i >= static_cast<long long>(attempts.size())) odyssey::refuse(id + ": the scenario gives no result for attempt " + std::to_string(i + 1));
    const std::string& r = odyssey::str(attempts[static_cast<size_t>(i)]);
    if (r == "ok") return result(id, i == 0 ? "succeeded" : "succeeded-after-retry", i + 1);
  }
  return result(id, "dead-lettered-exhausted", max);
}

Value solve(const Value& input) {
  const Value& maxRaw = odyssey::at(input, "maxAttempts");
  if (!odyssey::isWhole(maxRaw) || odyssey::num(maxRaw) < 1) odyssey::refuse("maxAttempts must be a whole number ≥ 1");
  long long max = odyssey::integer(maxRaw);
  Value out = odyssey::list();
  for (const Value& m : odyssey::items(odyssey::at(input, "messages")))
    out.items.push_back(outcomeOf(odyssey::str(odyssey::at(m, "id")), odyssey::items(odyssey::at(m, "attempts")), max));
  return out;
}
