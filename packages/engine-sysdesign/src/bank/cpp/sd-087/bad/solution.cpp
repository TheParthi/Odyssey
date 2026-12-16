// Planted bug: nodes present only in clock b are ignored.
// sd-087 Compare vector clocks: before, after, equal or concurrent (missing entries count as 0).
#include "odyssey.hpp"

using odyssey::Value;

namespace {
double entry(const Value& clock, const std::string& node) {
  const Value* v = clock.get(node);
  return v == nullptr ? 0 : odyssey::num(*v);
}
}  // namespace

Value solve(const Value& input) {
  const Value& a = odyssey::at(input, "a");
  const Value& b = odyssey::at(input, "b");
  for (const Value* c : {&a, &b})
    for (const auto& f : c->fields)
      if (!odyssey::isWhole(f.second) || odyssey::num(f.second) < 0) odyssey::refuse("Counters must be non-negative integers");
  bool aLess = false;
  bool bLess = false;
  for (const Value* c : {&a})
    for (const auto& f : c->fields) {
      double x = entry(a, f.first);
      double y = entry(b, f.first);
      if (x < y) aLess = true;
      if (y < x) bLess = true;
    }
  return odyssey::text(aLess && bLess ? "concurrent" : aLess ? "before" : bLess ? "after" : "equal");
}
