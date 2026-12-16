// Planted bug: the estimate takes the maximum over the rows instead of the minimum.
// sd-104 Count-min sketch: one counter per row per key; the estimate is the minimum over the rows.
#include <algorithm>
#include <climits>
#include <cmath>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& widthRaw = odyssey::at(input, "width");
  if (!odyssey::isWhole(widthRaw) || odyssey::num(widthRaw) < 1) odyssey::refuse("width must be a whole number ≥ 1");
  double width = odyssey::num(widthRaw);
  const std::vector<Value>& rows = odyssey::items(odyssey::at(input, "rows"));
  if (rows.empty()) odyssey::refuse("At least one hash row is needed");
  const std::vector<Value>& stream = odyssey::items(odyssey::at(input, "stream"));
  const std::vector<Value>& queries = odyssey::items(odyssey::at(input, "queries"));
  for (const std::vector<Value>* list : {&stream, &queries})
    for (const Value& k : *list)
      if (!odyssey::isWhole(k) || odyssey::num(k) < 0) odyssey::refuse("Keys must be non-negative whole numbers");
  auto col = [&](size_t i, double key) {
    double a = odyssey::num(odyssey::at(rows[i], "a"));
    double b = odyssey::num(odyssey::at(rows[i], "b"));
    return static_cast<size_t>(std::fmod(std::fmod(a * key + b, 97.0), width));
  };
  std::vector<std::vector<long long>> table(rows.size(), std::vector<long long>(static_cast<size_t>(width), 0));
  for (const Value& k : stream)
    for (size_t i = 0; i < rows.size(); i++) table[i][col(i, odyssey::num(k))]++;
  Value estimates = odyssey::list();
  for (const Value& k : queries) {
    long long est = 0;
    for (size_t i = 0; i < rows.size(); i++) est = std::min(est, table[i][col(i, odyssey::num(k))]);
    estimates.items.push_back(odyssey::integer_value(est));
  }
  Value tableOut = odyssey::list();
  for (const auto& row : table) {
    Value r = odyssey::list();
    for (long long x : row) r.items.push_back(odyssey::integer_value(x));
    tableOut.items.push_back(r);
  }
  return odyssey::obj({{"estimates", estimates}, {"table", tableOut}});
}
