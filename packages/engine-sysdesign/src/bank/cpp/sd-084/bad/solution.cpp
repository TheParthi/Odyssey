// Planted bug: replicas holding the newest version are also sent for read repair.
// sd-084 Quorum read: newest of the first R responses wins; older ones among them need read repair.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  for (const char* k : {"n", "w", "r"}) {
    const Value& v = odyssey::at(input, k);
    if (!odyssey::isWhole(v) || odyssey::num(v) < 1) odyssey::refuse(std::string(k) + " must be a whole number ≥ 1");
  }
  long long n = odyssey::integer(odyssey::at(input, "n"));
  long long w = odyssey::integer(odyssey::at(input, "w"));
  long long r = odyssey::integer(odyssey::at(input, "r"));
  if (w > n || r > n) odyssey::refuse("w and r cannot exceed n");
  bool overlap = r + w > n;
  const std::vector<Value>& responses = odyssey::items(odyssey::at(input, "responses"));
  if (static_cast<long long>(responses.size()) < r)
    return odyssey::obj({{"ok", odyssey::boolean_value(false)}, {"value", odyssey::null_value()}, {"version", odyssey::null_value()},
                         {"repair", odyssey::list()}, {"overlapGuaranteed", odyssey::boolean_value(overlap)}});
  const Value* best = &responses[0];
  for (long long i = 0; i < r; i++)
    if (odyssey::num(odyssey::at(responses[i], "version")) > odyssey::num(odyssey::at(*best, "version"))) best = &responses[i];
  double newest = odyssey::num(odyssey::at(*best, "version"));
  Value repair = odyssey::list();
  for (long long i = 0; i < r; i++)
    if (odyssey::num(odyssey::at(responses[i], "version")) <= newest) repair.items.push_back(odyssey::at(responses[i], "replica"));
  return odyssey::obj({{"ok", odyssey::boolean_value(true)}, {"value", odyssey::at(*best, "value")}, {"version", odyssey::num_value(newest)},
                       {"repair", repair}, {"overlapGuaranteed", odyssey::boolean_value(overlap)}});
}
