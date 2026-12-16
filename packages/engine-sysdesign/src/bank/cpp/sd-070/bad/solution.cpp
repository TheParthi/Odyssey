// Planted bug: the capacity check opens a new shard when a load exactly reaches the cap (>= instead of >), so the binary search overshoots the minimum max load.
// sd-070 Range shards: binary search the smallest max load, then cut greedily (leaving one range per remaining shard).
#include <algorithm>
#include <cmath>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static bool fits(const std::vector<double>& w, double cap, double k) {
  double used = 1, sum = 0;
  for (double x : w) {
    if (sum + x >= cap) {
      used++;
      sum = x;
    } else {
      sum += x;
    }
  }
  return used <= k;
}

Value solve(const Value& input) {
  std::vector<double> w;
  for (const Value& x : odyssey::items(odyssey::at(input, "weights"))) w.push_back(odyssey::num(x));
  const Value& kRaw = odyssey::at(input, "shards");
  if (!odyssey::isWhole(kRaw) || odyssey::num(kRaw) < 1 || odyssey::num(kRaw) > static_cast<double>(w.size())) odyssey::refuse("Shard count must be between 1 and the number of ranges");
  double k = odyssey::num(kRaw);
  for (double x : w)
    if (x < 0) odyssey::refuse("Loads must be non-negative");
  double lo = -INFINITY, hi = 0;
  for (double x : w) {
    lo = std::max(lo, x);
    hi += x;
  }
  while (lo < hi) {
    double mid = std::floor((lo + hi) / 2);
    if (fits(w, mid, k)) hi = mid;
    else lo = mid + 1;
  }
  Value starts = odyssey::list(), loads = odyssey::list();
  double sum = 0;
  for (size_t i = 0; i < w.size(); i++) {
    bool mustCut = static_cast<double>(w.size() - i) == k - static_cast<double>(starts.items.size());
    if (starts.items.empty() || sum + w[i] > lo || mustCut) {
      if (!starts.items.empty()) loads.items.push_back(odyssey::num_value(sum));
      starts.items.push_back(odyssey::integer_value(static_cast<long long>(i)));
      sum = 0;
    }
    sum += w[i];
  }
  loads.items.push_back(odyssey::num_value(sum));
  return odyssey::obj({{"maxLoad", odyssey::num_value(lo)}, {"starts", starts}, {"loads", loads}});
}
