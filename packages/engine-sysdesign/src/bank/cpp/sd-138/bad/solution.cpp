// Planted bug: the drain is applied before new lines are accepted, so the buffer frees room too early.
// sd-138 Log shipper back-pressure: a bounded buffer drained per tick; drop-new loses overflow, block keeps it as an application backlog.
#include <algorithm>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& capRaw = odyssey::at(input, "capacity");
  const Value& drainRaw = odyssey::at(input, "drain");
  if (!odyssey::isWhole(capRaw) || odyssey::num(capRaw) < 1 || !odyssey::isWhole(drainRaw) || odyssey::num(drainRaw) < 0) odyssey::refuse("capacity ≥ 1 and drain ≥ 0 are required");
  const Value& policy = odyssey::at(input, "policy");
  if (policy.kind != Value::Str || (policy.s != "drop-new" && policy.s != "block")) odyssey::refuse("Unknown policy");
  bool drop = policy.s == "drop-new";
  long long capacity = odyssey::integer(capRaw);
  long long drain = odyssey::integer(drainRaw);
  long long buffer = 0, backlog = 0, dropped = 0, maxBuffer = 0;
  Value perTick = odyssey::list();
  for (const Value& raw : odyssey::items(odyssey::at(input, "produced"))) {
    if (!odyssey::isWhole(raw) || odyssey::num(raw) < 0) odyssey::refuse("Produced counts must be whole numbers ≥ 0");
    long long offered = odyssey::integer(raw) + backlog;
    buffer -= std::min(buffer, drain);
    long long accepted = std::min(offered, capacity - buffer);
    if (drop) {
      dropped += offered - accepted;
      backlog = 0;
    } else backlog = offered - accepted;
    buffer += accepted;
    maxBuffer = std::max(maxBuffer, buffer);
    perTick.items.push_back(odyssey::integer_value(buffer));
  }
  return odyssey::obj({{"perTick", perTick}, {"maxBuffer", odyssey::integer_value(maxBuffer)}, {"dropped", odyssey::integer_value(dropped)}, {"backlog", odyssey::integer_value(backlog)}});
}
