// Planted bug: the bucket hashes only the user, so every flag shares the same users.
// sd-128 Sticky feature-flag buckets: hash flag:user to a bucket 0–99; raising the rollout only adds users, never removes them.
#include <algorithm>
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
}  // namespace

Value solve(const Value& input) {
  double before = odyssey::num(odyssey::at(input, "rolloutBefore"));
  double after = odyssey::num(odyssey::at(input, "rolloutAfter"));
  for (double p : {before, after}) if (!(p >= 0 && p <= 100)) odyssey::refuse("rollout must be a percentage 0 … 100");
  const std::string& flag = odyssey::str(odyssey::at(input, "flag"));
  Value buckets = odyssey::list();
  std::vector<std::string> onBefore, onAfter;
  for (const Value& u : odyssey::items(odyssey::at(input, "users"))) {
    const std::string& user = odyssey::str(u);
    uint32_t bucket = fnv1a(user) % 100;
    buckets.items.push_back(odyssey::obj({{"user", odyssey::text(user)}, {"bucket", odyssey::integer_value(bucket)}}));
    if (bucket < before) onBefore.push_back(user);
    if (bucket < after) onAfter.push_back(user);
  }
  Value b = odyssey::list(), a = odyssey::list(), off = odyssey::list();
  for (const std::string& u : onBefore) {
    b.items.push_back(odyssey::text(u));
    if (std::find(onAfter.begin(), onAfter.end(), u) == onAfter.end()) off.items.push_back(odyssey::text(u));
  }
  for (const std::string& u : onAfter) a.items.push_back(odyssey::text(u));
  return odyssey::obj({{"buckets", buckets}, {"onBefore", b}, {"onAfter", a}, {"turnedOff", off}});
}
