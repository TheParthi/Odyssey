// Planted bug: the mean load ignores idle reducers, so skew and hot keys are judged against too high a mean.
// sd-121 Reducer skew: hash-partition keys to reducers, measure max/mean load, and name the hot keys above the mean.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
uint32_t fnv1a(const std::string& s) {
  uint32_t h = 0x811c9dc5u;
  for (unsigned char c : s) {
    h ^= c;
    h *= 0x01000193u;
  }
  return h;
}
}  // namespace

Value solve(const Value& input) {
  const Value& rRaw = odyssey::at(input, "reducers");
  if (!odyssey::isWhole(rRaw) || odyssey::num(rRaw) < 1) odyssey::refuse("Need at least one reducer");
  size_t reducers = static_cast<size_t>(odyssey::integer(rRaw));
  const Value& counts = odyssey::at(input, "counts");
  std::vector<double> loads(reducers, 0);
  double total = 0;
  for (const auto& f : counts.fields) {
    double n = odyssey::num(f.second);
    loads[fnv1a(f.first) % reducers] += n;
    total += n;
  }
  int busy = 0;
  for (double l : loads) if (l > 0) busy++;
  double mean = total / std::max(1, busy);
  size_t maxReducer = 0;
  for (size_t i = 1; i < reducers; i++) if (loads[i] > loads[maxReducer]) maxReducer = i;
  double max = loads[maxReducer];
  std::vector<std::string> hot;
  for (const auto& f : counts.fields) if (odyssey::num(f.second) > mean) hot.push_back(f.first);
  std::sort(hot.begin(), hot.end());
  Value loadList = odyssey::list();
  for (double l : loads) loadList.items.push_back(odyssey::num_value(l));
  Value hotKeys = odyssey::list();
  for (const std::string& k : hot) hotKeys.items.push_back(odyssey::text(k));
  return odyssey::obj({{"loads", loadList},
                       {"maxReducer", odyssey::integer_value(static_cast<long long>(maxReducer))},
                       {"skew", odyssey::num_value(mean == 0 ? 1 : std::floor(max / mean * 100 + 0.5) / 100)},
                       {"hotKeys", hotKeys}});
}
