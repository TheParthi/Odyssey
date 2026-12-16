// Planted bug: a counter reset is counted as a negative increase instead of a restart from zero.
// sd-141 Counter rate with resets: a drop in a monotonic counter means it restarted from zero, so its new value counts in full.
#include <cmath>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& samples = odyssey::items(odyssey::at(input, "samples"));
  auto time = [&](size_t i) { return odyssey::num(odyssey::items(samples[i]).at(0)); };
  auto value = [&](size_t i) { return odyssey::num(odyssey::items(samples[i]).at(1)); };
  double increase = 0;
  long long resets = 0;
  for (size_t i = 1; i < samples.size(); i++) {
    if (time(i) <= time(i - 1)) odyssey::refuse("Sample times must increase");
    if (value(i) < value(i - 1)) {
      resets++;
    }
    increase += value(i) - value(i - 1);
  }
  double span = samples.empty() ? 0 : time(samples.size() - 1) - time(0);
  double rate = span == 0 ? 0 : std::floor(increase / span * 1000 + 0.5) / 1000;
  return odyssey::obj({{"increase", odyssey::num_value(increase)}, {"rate", odyssey::num_value(rate)}, {"resets", odyssey::integer_value(resets)}});
}
