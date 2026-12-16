// Planted bug: a missing column is skipped instead of ending the usable prefix.
// sd-059 Composite index prefix: equality columns extend the usable prefix; a gap or a range ends it.
#include <algorithm>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& cols = odyssey::items(odyssey::at(input, "indexColumns"));
  const Value& predicates = odyssey::at(input, "predicates");
  std::set<std::string> unique;
  for (const Value& c : cols) unique.insert(odyssey::str(c));
  if (unique.size() != cols.size()) odyssey::refuse("An index cannot list a column twice");
  std::set<std::string> used;
  Value usable = odyssey::list();
  for (const Value& c : cols) {
    const std::string& col = odyssey::str(c);
    const Value* p = predicates.get(col);
    if (p == nullptr) continue;
    usable.items.push_back(odyssey::text(col));
    used.insert(col);
    if (odyssey::str(*p) == "range") break;
  }
  std::vector<std::string> after;
  for (const auto& [col, p] : predicates.fields)
    if (used.count(col) == 0) after.push_back(col);
  std::sort(after.begin(), after.end());
  Value afterOut = odyssey::list();
  for (const auto& c : after) afterOut.items.push_back(odyssey::text(c));
  bool useful = !usable.items.empty();
  return odyssey::obj({{"usable", usable}, {"filteredAfter", afterOut}, {"indexUseful", odyssey::boolean_value(useful)}});
}
