// Planted bug: the running candidate check compares against phi of the whole stream instead of the part seen so far.
// sd-109 Heavy hitters with a count-min sketch: keep keys whose estimate reaches phi of the stream so far, then re-check at the end.
#include <algorithm>
#include <climits>
#include <cmath>
#include <set>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& widthRaw = odyssey::at(input, "width");
  const std::vector<Value>& rows = odyssey::items(odyssey::at(input, "rows"));
  if (!odyssey::isWhole(widthRaw) || odyssey::num(widthRaw) < 1 || rows.empty()) odyssey::refuse("width ≥ 1 and at least one row are required");
  double phi = odyssey::num(odyssey::at(input, "phi"));
  if (!(phi > 0 && phi <= 1)) odyssey::refuse("phi must be in (0, 1]");
  double width = odyssey::num(widthRaw);
  std::vector<double> a, b;
  for (const Value& r : rows) {
    a.push_back(odyssey::num(odyssey::at(r, "a")));
    b.push_back(odyssey::num(odyssey::at(r, "b")));
  }
  std::vector<std::vector<long long>> table(rows.size(), std::vector<long long>(static_cast<size_t>(width), 0));
  auto col = [&](size_t i, double key) { return static_cast<size_t>(std::fmod(std::fmod(a[i] * key + b[i], 97.0), width)); };
  auto est = [&](double key) {
    long long m = LLONG_MAX;
    for (size_t i = 0; i < rows.size(); i++) m = std::min(m, table[i][col(i, key)]);
    return m;
  };
  std::vector<long long> candidates;
  std::set<long long> isCandidate;
  long long seen = 0;
  for (const Value& k : odyssey::items(odyssey::at(input, "stream"))) {
    if (!odyssey::isWhole(k) || odyssey::num(k) < 0) odyssey::refuse("Keys must be non-negative whole numbers");
    long long key = odyssey::integer(k);
    for (size_t i = 0; i < rows.size(); i++) table[i][col(i, static_cast<double>(key))]++;
    seen++;
    if (est(static_cast<double>(key)) >= phi * static_cast<double>(odyssey::items(odyssey::at(input, "stream")).size()) && isCandidate.insert(key).second) candidates.push_back(key);
  }
  double threshold = phi * static_cast<double>(seen);
  std::vector<std::pair<long long, long long>> hitters;
  for (long long key : candidates) {
    long long e = est(static_cast<double>(key));
    if (e >= threshold) hitters.push_back({key, e});
  }
  std::stable_sort(hitters.begin(), hitters.end(), [](const auto& x, const auto& y) { return x.second != y.second ? x.second > y.second : x.first < y.first; });
  Value list = odyssey::list();
  for (const auto& h : hitters) list.items.push_back(odyssey::obj({{"key", odyssey::integer_value(h.first)}, {"estimate", odyssey::integer_value(h.second)}}));
  return odyssey::obj({{"threshold", odyssey::num_value(threshold)}, {"hitters", list}});
}
