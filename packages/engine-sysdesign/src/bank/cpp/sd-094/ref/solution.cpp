// sd-094 Outbox relay: pick pending rows, oldest commit first, ties by id, at most limit.
#include <algorithm>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& limitRaw = odyssey::at(input, "limit");
  if (!odyssey::isWhole(limitRaw) || odyssey::num(limitRaw) < 1) odyssey::refuse("limit must be a whole number ≥ 1");
  long long limit = odyssey::integer(limitRaw);
  std::vector<const Value*> pending;
  for (const Value& r : odyssey::items(odyssey::at(input, "rows")))
    if (odyssey::str(odyssey::at(r, "status")) == "pending") pending.push_back(&r);
  std::stable_sort(pending.begin(), pending.end(), [](const Value* a, const Value* b) {
    double x = odyssey::num(odyssey::at(*a, "at"));
    double y = odyssey::num(odyssey::at(*b, "at"));
    if (x != y) return x < y;
    return odyssey::str(odyssey::at(*a, "id")) < odyssey::str(odyssey::at(*b, "id"));
  });
  Value batch = odyssey::list();
  for (size_t i = 0; i < pending.size() && static_cast<long long>(i) < limit; i++) batch.items.push_back(odyssey::at(*pending[i], "id"));
  return batch;
}
