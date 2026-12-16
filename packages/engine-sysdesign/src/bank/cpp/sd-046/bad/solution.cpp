// Planted bug: the middle key is copied into the right half as well as promoted (a B+tree leaf rule applied to a B-tree).
// sd-046 B-tree leaf split: insert in order; on overflow promote the middle key and split around it.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& keys = odyssey::items(odyssey::at(input, "keys"));
  const Value& maxRaw = odyssey::at(input, "maxKeys");
  const Value& insert = odyssey::at(input, "insert");
  double x = odyssey::num(insert);
  if (!odyssey::isWhole(maxRaw) || odyssey::num(maxRaw) < 2) odyssey::refuse("maxKeys must be a whole number ≥ 2");
  double maxKeys = odyssey::num(maxRaw);
  if (static_cast<double>(keys.size()) > maxKeys) odyssey::refuse("The leaf already holds more keys than allowed");
  for (size_t i = 1; i < keys.size(); i++)
    if (odyssey::num(keys[i]) <= odyssey::num(keys[i - 1])) odyssey::refuse("keys must be sorted ascending without duplicates");
  for (const Value& k : keys)
    if (odyssey::num(k) == x) odyssey::refuse(odyssey::toJson(insert) + " is already in the leaf");
  size_t lo = 0, hi = keys.size();
  while (lo < hi) {
    size_t mid = (lo + hi) / 2;
    if (odyssey::num(keys[mid]) < x) lo = mid + 1;
    else hi = mid;
  }
  std::vector<Value> all(keys.begin(), keys.end());
  all.insert(all.begin() + static_cast<long>(lo), insert);
  if (static_cast<double>(all.size()) <= maxKeys) return odyssey::obj({{"split", odyssey::boolean_value(false)}, {"node", odyssey::list(all)}});
  size_t mid = all.size() / 2;
  return odyssey::obj({{"split", odyssey::boolean_value(true)},
                       {"left", odyssey::list(std::vector<Value>(all.begin(), all.begin() + static_cast<long>(mid)))},
                       {"promoted", all[mid]},
                       {"right", odyssey::list(std::vector<Value>(all.begin() + static_cast<long>(mid), all.end()))}});
}
