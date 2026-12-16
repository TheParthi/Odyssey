// Planted bug: the cursor compares createdAt only, so rows sharing the cursor's timestamp are skipped.
// sd-064 Keyset pagination: binary search for the first row after the cursor (createdAt desc, id desc).
#include <algorithm>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

// a comes after b in (createdAt desc, id desc) order.
static bool comesAfter(const Value& a, const Value& b) {
  double ac = odyssey::num(odyssey::at(a, "createdAt")), bc = odyssey::num(odyssey::at(b, "createdAt"));
  return ac < bc;
}

Value solve(const Value& input) {
  const Value& limitRaw = odyssey::at(input, "limit");
  if (!odyssey::isWhole(limitRaw) || odyssey::num(limitRaw) < 1) odyssey::refuse("limit must be a whole number ≥ 1");
  double limit = odyssey::num(limitRaw);
  const auto& rows = odyssey::items(odyssey::at(input, "rows"));
  for (size_t i = 1; i < rows.size(); i++)
    if (!comesAfter(rows[i], rows[i - 1])) odyssey::refuse("rows must be sorted by (createdAt desc, id desc) with no duplicates");
  size_t lo = 0;
  if (const Value* after = input.get("after")) {
    size_t hi = rows.size();
    while (lo < hi) {
      size_t mid = (lo + hi) / 2;
      if (!comesAfter(rows[mid], *after)) lo = mid + 1;
      else hi = mid;
    }
  }
  size_t end = static_cast<size_t>(std::min(static_cast<double>(rows.size()), static_cast<double>(lo) + limit));
  Value page = odyssey::list();
  for (size_t i = lo; i < end; i++) page.items.push_back(odyssey::at(rows[i], "id"));
  Value next = odyssey::null_value();
  if (!page.items.empty() && static_cast<double>(lo) + limit < static_cast<double>(rows.size()))
    next = odyssey::obj({{"createdAt", odyssey::at(rows[end - 1], "createdAt")}, {"id", odyssey::at(rows[end - 1], "id")}});
  return odyssey::obj({{"page", page}, {"nextCursor", next}});
}
