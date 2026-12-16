// Planted bug: the ceiling divides by the parallel share instead of the serial share.
// sd-004 Amdahl's Law: speedup = 1 / (serial + parallel / n), capped at 1 / serial.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double p = odyssey::num(odyssey::at(input, "parallelFraction"));
  if (!(p >= 0 && p <= 1)) odyssey::refuse("parallelFraction must be between 0 and 1");
  const std::vector<Value>& workers = odyssey::items(odyssey::at(input, "workers"));
  if (workers.empty()) odyssey::refuse("Give at least one worker count");
  double serial = 1 - p;
  Value speedups = odyssey::list();
  for (const Value& w : workers) {
    if (!odyssey::isWhole(w) || odyssey::num(w) < 1) odyssey::refuse("Worker count " + odyssey::toJson(w) + " must be a whole number of at least 1");
    long long n = odyssey::integer(w);
    double speedup = 1 / (serial + p / static_cast<double>(n));
    speedups.items.push_back(odyssey::obj({{"workers", odyssey::integer_value(n)}, {"speedup", odyssey::num_value(speedup)}, {"efficiency", odyssey::num_value(speedup / static_cast<double>(n))}}));
  }
  return odyssey::obj({{"speedups", speedups}, {"ceiling", serial == 0 ? odyssey::null_value() : odyssey::num_value(1 / p)}});
}
