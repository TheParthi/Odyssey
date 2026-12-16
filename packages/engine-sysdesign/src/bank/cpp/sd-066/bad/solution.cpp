// Planted bug: range partitioning rounds the shard index instead of flooring it.
// sd-066 Resharding moves: compare each key's shard before and after, under modulo or range partitioning.
#include <cmath>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& fromRaw = odyssey::at(input, "from");
  const Value& toRaw = odyssey::at(input, "to");
  if (!odyssey::isWhole(fromRaw) || !odyssey::isWhole(toRaw) || odyssey::num(fromRaw) < 1 || odyssey::num(toRaw) < 1) odyssey::refuse("Shard counts must be positive integers");
  double from = odyssey::num(fromRaw), to = odyssey::num(toRaw);
  double space = input.get("space") ? odyssey::num(*input.get("space")) : 0;
  const std::string& scheme = odyssey::str(odyssey::at(input, "scheme"));
  bool modulo = scheme == "modulo";
  if (scheme == "range" && space < 1) odyssey::refuse("Range partitioning needs a key space");
  auto shardOf = [&](const Value& raw, double n) {
    double k = odyssey::num(raw);
    if (modulo) return std::fmod(k, n);
    if (k < 0 || k >= space) odyssey::refuse("Key " + odyssey::toJson(raw) + " is outside the key space");
    return std::round((k * n) / space);
  };
  const auto& keys = odyssey::items(odyssey::at(input, "keys"));
  Value moved = odyssey::list();
  for (const Value& k : keys)
    if (shardOf(k, from) != shardOf(k, to)) moved.items.push_back(k);
  double fraction = keys.empty() ? 0 : static_cast<double>(moved.items.size()) / static_cast<double>(keys.size());
  long long count = static_cast<long long>(moved.items.size());
  return odyssey::obj({{"moved", odyssey::integer_value(count)}, {"fraction", odyssey::num_value(fraction)}, {"movedKeys", moved}});
}
