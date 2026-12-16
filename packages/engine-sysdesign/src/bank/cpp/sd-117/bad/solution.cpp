// Planted bug: the first matching route wins instead of the longest, so a more specific route is ignored.
// sd-117 Sticky strangler-fig routing: the longest matching route prefix sets the rollout percent; a user's hash bucket decides new or legacy.
#include <cstdint>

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
bool matches(const std::string& path, const std::string& prefix) {
  if (path.compare(0, prefix.size(), prefix) != 0) return false;
  if (path.size() == prefix.size()) return true;
  char next = path[prefix.size()];
  return next == '/' || next == '?';
}
}  // namespace

Value solve(const Value& input) {
  const Value& routes = odyssey::at(input, "routes");
  for (const auto& r : routes.fields) {
    double pct = odyssey::num(r.second);
    if (!(pct >= 0 && pct <= 100)) odyssey::refuse("Rollout for " + r.first + " must be 0–100");
  }
  Value out = odyssey::list();
  for (const Value& req : odyssey::items(odyssey::at(input, "requests"))) {
    const std::string& user = odyssey::str(odyssey::at(req, "user"));
    const std::string& path = odyssey::str(odyssey::at(req, "path"));
    const std::pair<std::string, Value>* best = nullptr;
    for (const auto& r : routes.fields)
      if (matches(path, r.first) && best == nullptr) best = &r;
    double pct = best == nullptr ? 0 : odyssey::num(best->second);
    uint32_t bucket = fnv1a(user) % 100;
    out.items.push_back(odyssey::text(std::string(bucket < pct ? "new" : "legacy") + " (bucket " + std::to_string(bucket) + ")"));
  }
  return out;
}
