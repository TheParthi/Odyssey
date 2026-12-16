// Planted bug: keys already loaded in an earlier tick are fetched again even with the cache on.
// sd-025 DataLoader batching: per tick, dedupe keys, skip cached ones, split into batches of maxBatchSize.
#include <algorithm>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& size = odyssey::at(input, "maxBatchSize");
  if (!odyssey::isWhole(size) || odyssey::num(size) < 1) odyssey::refuse("maxBatchSize must be a whole number ≥ 1");
  size_t max = static_cast<size_t>(odyssey::integer(size));
  bool cache = odyssey::boolean(odyssey::at(input, "cache"));
  std::set<std::string> known;
  Value batches = odyssey::list();
  long long requested = 0;
  for (const Value& t : odyssey::items(odyssey::at(input, "ticks"))) {
    const auto& tick = odyssey::items(t);
    requested += static_cast<long long>(tick.size());
    std::vector<std::string> pending;
    for (const Value& k : tick) {
      const std::string& key = odyssey::str(k);
      if (std::find(pending.begin(), pending.end(), key) == pending.end()) pending.push_back(key);
    }
    for (size_t i = 0; i < pending.size(); i += max) {
      Value batch = odyssey::list();
      for (size_t j = i; j < std::min(pending.size(), i + max); j++) batch.items.push_back(odyssey::text(pending[j]));
      batches.items.push_back(batch);
    }
    if (cache) known.insert(pending.begin(), pending.end());
  }
  return odyssey::obj({{"batches", batches}, {"requested", odyssey::integer_value(requested)}});
}
