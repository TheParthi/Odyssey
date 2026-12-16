// Planted bug: the median bucket needs strictly more than half the observations (> instead of >=).
// sd-136 Aggregate cumulative histograms: add bucket counts across instances (same bounds), derive per-bucket counts and the median bucket.
#include <cmath>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& instances = odyssey::items(odyssey::at(input, "instances"));
  if (instances.empty()) odyssey::refuse("At least one instance is needed");
  const std::vector<Value>& first = odyssey::items(instances[0]);
  size_t n = first.size();
  std::vector<double> bounds;
  for (const Value& b : first) bounds.push_back(odyssey::num(odyssey::at(b, "le")));
  if (n == 0 || bounds[n - 1] != INFINITY) odyssey::refuse("The last bucket must be le = +Inf");
  std::vector<double> sums(n, 0);
  for (size_t k = 0; k < instances.size(); k++) {
    const std::vector<Value>& inst = odyssey::items(instances[k]);
    bool same = inst.size() == n;
    for (size_t i = 0; same && i < n; i++) if (odyssey::num(odyssey::at(inst[i], "le")) != bounds[i]) same = false;
    if (!same) odyssey::refuse("Instance " + std::to_string(k) + " has different bucket boundaries");
    double prev = 0;
    for (size_t i = 0; i < n; i++) {
      double count = odyssey::num(odyssey::at(inst[i], "count"));
      if (i > 0 && count < prev) odyssey::refuse("Instance " + std::to_string(k) + ": buckets must be cumulative");
      prev = count;
      sums[i] += count;
    }
  }
  double total = sums[n - 1];
  Value cumulative = odyssey::list();
  Value perBucket = odyssey::list();
  double p50 = INFINITY;
  bool found = false;
  for (size_t i = 0; i < n; i++) {
    cumulative.items.push_back(odyssey::obj({{"le", odyssey::num_value(bounds[i])}, {"count", odyssey::num_value(sums[i])}}));
    perBucket.items.push_back(odyssey::num_value(sums[i] - (i == 0 ? 0 : sums[i - 1])));
    if (!found && sums[i] > total / 2) {
      found = true;
      p50 = bounds[i];
    }
  }
  return odyssey::obj({{"cumulative", cumulative}, {"perBucket", perBucket}, {"total", odyssey::num_value(total)}, {"p50Bucket", odyssey::num_value(p50)}});
}
