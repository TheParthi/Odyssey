// Planted bug: an event with the same version as the cache is applied again (< instead of <=).
// sd-044 Versioned invalidation: apply an event only when newer than the cached version; invalidation leaves a tombstone.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  Value cache = odyssey::obj();
  Value applied = odyssey::list();
  const auto& events = odyssey::items(input);
  for (size_t i = 0; i < events.size(); i++) {
    const Value& e = events[i];
    const Value& version = odyssey::at(e, "version");
    if (!odyssey::isWhole(version) || odyssey::num(version) < 0) odyssey::refuse("Event " + std::to_string(i) + ": version must be a whole number ≥ 0");
    const std::string& key = odyssey::str(odyssey::at(e, "key"));
    const Value* current = cache.get(key);
    if (current != nullptr && odyssey::num(version) < odyssey::num(odyssey::at(*current, "version"))) {
      applied.items.push_back(odyssey::boolean_value(false));
      continue;
    }
    bool isSet = odyssey::str(odyssey::at(e, "type")) == "set";
    Value value = isSet ? odyssey::text(odyssey::str(odyssey::at(e, "value"))) : odyssey::null_value();
    odyssey::set(cache, key, odyssey::obj({{"value", value}, {"version", version}}));
    applied.items.push_back(odyssey::boolean_value(true));
  }
  return odyssey::obj({{"applied", applied}, {"cache", cache}});
}
