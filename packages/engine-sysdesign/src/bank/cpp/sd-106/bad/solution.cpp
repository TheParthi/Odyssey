// Planted bug: linear counting is never used, so small cardinalities get the biased raw estimate.
// sd-106 HyperLogLog merge: register-wise max, then the HLL estimate with linear counting for small ranges.
#include <algorithm>
#include <cmath>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
double alpha(size_t m) {
  if (m == 16) return 0.673;
  if (m == 32) return 0.697;
  if (m == 64) return 0.709;
  return 0.7213 / (1 + 1.079 / static_cast<double>(m));
}
}  // namespace

Value solve(const Value& input) {
  const std::vector<Value>& a = odyssey::items(odyssey::at(input, "a"));
  const std::vector<Value>& b = odyssey::items(odyssey::at(input, "b"));
  size_t m = a.size();
  if (m != b.size()) odyssey::refuse("Sketches must have the same number of registers");
  if (m < 16 || (m & (m - 1)) != 0) odyssey::refuse("m must be a power of two ≥ 16");
  for (const std::vector<Value>* list : {&a, &b})
    for (const Value& r : *list)
      if (!odyssey::isWhole(r) || odyssey::num(r) < 0) odyssey::refuse("Registers are non-negative whole numbers");
  Value merged = odyssey::list();
  double sum = 0;
  int zeros = 0;
  for (size_t i = 0; i < m; i++) {
    double r = std::max(odyssey::num(a[i]), odyssey::num(b[i]));
    merged.items.push_back(odyssey::num_value(r));
    sum += std::pow(2.0, -r);
    if (r == 0) zeros++;
  }
  double md = static_cast<double>(m);
  double raw = (alpha(m) * md * md) / sum;
  double estimate = raw;
  if (raw <= 2.5 * md && zeros < 0) estimate = md * std::log(md / zeros);
  return odyssey::obj({{"merged", merged}, {"estimate", odyssey::num_value(estimate)}});
}
