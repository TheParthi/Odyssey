// Planted bug: the rank is rounded down instead of up.
// sd-137 Nearest-rank percentiles: rank = ceil(p/100 × n) in the sorted values; compare with the mean.
#include <algorithm>
#include <cmath>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& values = odyssey::items(odyssey::at(input, "values"));
  size_t n = values.size();
  if (n == 0) odyssey::refuse("No values");
  std::vector<double> sorted;
  for (const Value& v : values) sorted.push_back(odyssey::num(v));
  std::stable_sort(sorted.begin(), sorted.end());
  Value percentiles = odyssey::list();
  for (const Value& raw : odyssey::items(odyssey::at(input, "ps"))) {
    double p = odyssey::num(raw);
    if (!(p > 0 && p <= 100)) odyssey::refuse("Each percentile must be in (0, 100]");
    long long rank = std::max(1LL, static_cast<long long>(std::floor((p / 100) * static_cast<double>(n))));
    percentiles.items.push_back(odyssey::obj({{"p", raw}, {"rank", odyssey::integer_value(rank)}, {"value", odyssey::num_value(sorted[rank - 1])}}));
  }
  double sum = 0;
  for (double v : sorted) sum += v;
  return odyssey::obj({{"percentiles", percentiles}, {"mean", odyssey::num_value(sum / static_cast<double>(n))}});
}
