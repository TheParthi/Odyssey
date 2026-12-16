// Planted bug: slow traces are ranked fastest first.
// sd-144 Tail sampling: keep all errors, then slow traces (slowest first), then a hash-sampled share of the rest, up to a limit.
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
const std::string& id(const Value* t) { return odyssey::str(odyssey::at(*t, "id")); }
bool byId(const Value* a, const Value* b) { return id(a) < id(b); }
}  // namespace

Value solve(const Value& input) {
  double percent = odyssey::num(odyssey::at(input, "percent"));
  double limit = odyssey::num(odyssey::at(input, "limit"));
  if (!(percent >= 0 && percent <= 100) || limit < 0) odyssey::refuse("percent must be 0–100 and limit non-negative");
  double slowMs = odyssey::num(odyssey::at(input, "slowMs"));
  std::vector<const Value*> errors, slow, sampled;
  for (const Value& t : odyssey::items(odyssey::at(input, "traces"))) {
    double ms = odyssey::num(odyssey::at(t, "ms"));
    if (odyssey::boolean(odyssey::at(t, "error"))) errors.push_back(&t);
    else if (ms >= slowMs) slow.push_back(&t);
    else if (fnv1a(id(&t)) % 100 < percent) sampled.push_back(&t);
  }
  std::stable_sort(errors.begin(), errors.end(), byId);
  std::stable_sort(slow.begin(), slow.end(), [](const Value* a, const Value* b) {
    double x = odyssey::num(odyssey::at(*a, "ms"));
    double y = odyssey::num(odyssey::at(*b, "ms"));
    return x != y ? x < y : byId(a, b);
  });
  std::stable_sort(sampled.begin(), sampled.end(), byId);
  std::vector<std::string> ranked;
  for (const Value* t : errors) ranked.push_back(id(t) + " (error)");
  for (const Value* t : slow) ranked.push_back(id(t) + " (slow)");
  for (const Value* t : sampled) ranked.push_back(id(t) + " (sampled)");
  size_t keep = static_cast<size_t>(std::min(static_cast<double>(ranked.size()), std::floor(limit)));
  Value out = odyssey::list();
  for (size_t i = 0; i < keep; i++) out.items.push_back(odyssey::text(ranked[i]));
  return out;
}
