// Planted bug: replica counts are added instead of taking the maximum, so a state delivered twice is counted twice.
// sd-080 G-counter merge: take the per-replica maximum; the value is the sum.
#include <algorithm>
#include <map>
#include <string>
#include <tuple>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& a = odyssey::at(input, "a");
  const Value& b = odyssey::at(input, "b");
  std::map<std::string, long long> ma, mb;
  for (auto [side, src, dst] : {std::make_tuple("a", &a, &ma), std::make_tuple("b", &b, &mb)}) {
    for (const auto& [k, v] : src->fields) {
      if (!odyssey::isWhole(v) || odyssey::num(v) < 0) odyssey::refuse(std::string(side) + "." + k + ": counts must be non-negative whole numbers");
      (*dst)[k] = odyssey::integer(v);
    }
  }
  std::map<std::string, long long> merged;
  for (auto& [k, v] : ma) merged[k] = v;
  for (auto& [k, v] : mb) merged[k] = (merged.count(k) ? merged[k] : 0) + v;
  Value out = odyssey::obj();
  long long value = 0;
  for (auto& [k, v] : merged) {
    odyssey::set(out, k, odyssey::integer_value(v));
    value += v;
  }
  return odyssey::obj({{"merged", out}, {"value", odyssey::integer_value(value)}});
}
