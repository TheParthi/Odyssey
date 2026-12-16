// Planted bug: matched rules are reported 1-based.
// sd-131 Ordered feature-flag rules: the first rule whose condition matches decides; a rollout rule that misses falls through.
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
bool contains(const Value& list, const std::string& v) {
  for (const Value& x : odyssey::items(list)) if (x.kind == Value::Str && x.s == v) return true;
  return false;
}
}  // namespace

Value solve(const Value& input) {
  const std::vector<Value>& rules = odyssey::items(odyssey::at(input, "rules"));
  for (const Value& r : rules)
    if (odyssey::has(r, "rollout")) {
      double p = odyssey::num(odyssey::at(r, "rollout"));
      if (!(p >= 0 && p <= 100)) odyssey::refuse("Rollout must be 0–100");
    }
  const std::string& flag = odyssey::str(odyssey::at(input, "flag"));
  const std::string& fallback = odyssey::str(odyssey::at(input, "fallback"));
  Value out = odyssey::list();
  for (const Value& u : odyssey::items(odyssey::at(input, "users"))) {
    const std::string& id = odyssey::str(odyssey::at(u, "id"));
    const Value& attrs = odyssey::at(u, "attrs");
    std::string result;
    for (size_t i = 0; i < rules.size() && result.empty(); i++) {
      const Value& r = rules[i];
      const Value* when = r.get("when");
      if (when != nullptr) {
        const Value* value = attrs.get(odyssey::str(odyssey::at(*when, "attr")));
        if (value == nullptr || value->kind != Value::Str || !contains(odyssey::at(*when, "in"), value->s)) continue;
      }
      if (odyssey::has(r, "serve")) result = odyssey::str(odyssey::at(r, "serve")) + " (rule " + std::to_string(i + 1) + ")";
      else if (fnv1a(flag + ":" + id) % 100 < odyssey::num(odyssey::at(r, "rollout"))) result = "on (rule " + std::to_string(i + 1) + ")";
    }
    out.items.push_back(odyssey::text(result.empty() ? fallback + " (default)" : result));
  }
  return out;
}
