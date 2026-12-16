// sd-058 Run-length encoding: consecutive equal values (same type) collapse into [value, count].
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static bool isNumber(const Value& v) { return v.kind == Value::Int || v.kind == Value::Real; }

// JS ===: strings equal as text, numbers equal as numbers, never a string and a number.
static bool same(const Value& a, const Value& b) {
  if (a.kind == Value::Str && b.kind == Value::Str) return a.s == b.s;
  if (isNumber(a) && isNumber(b)) return odyssey::num(a) == odyssey::num(b);
  return false;
}

Value solve(const Value& input) {
  const auto& values = odyssey::items(odyssey::at(input, "values"));
  std::vector<std::pair<Value, long long>> runs;
  for (const Value& v : values) {
    if (!runs.empty() && same(runs.back().first, v)) runs.back().second++;
    else runs.push_back({v, 1});
  }
  Value out = odyssey::list();
  for (auto& r : runs) out.items.push_back(odyssey::list({r.first, odyssey::integer_value(r.second)}));
  double perRun = runs.empty() ? 0 : static_cast<double>(values.size()) / static_cast<double>(runs.size());
  return odyssey::obj({{"runs", out}, {"valuesPerRun", odyssey::num_value(perRun)}});
}
