// Planted bug: ORDER BY is matched against the index from its first column, not after the equality prefix.
// sd-068 Composite index plan: seek prefix, residual filters, covering, and whether ORDER BY needs a sort.
#include <algorithm>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<std::string> strings(const Value& raw) {
  std::vector<std::string> out;
  for (const Value& v : odyssey::items(raw)) out.push_back(odyssey::str(v));
  return out;
}

static bool contains(const std::vector<std::string>& xs, const std::string& x) { return std::find(xs.begin(), xs.end(), x) != xs.end(); }

Value solve(const Value& input) {
  auto index = strings(odyssey::at(input, "index"));
  if (index.empty()) odyssey::refuse("Index needs at least one column");
  std::vector<std::string> whereCols;
  std::map<std::string, std::string> pred;
  for (const Value& w : odyssey::items(odyssey::at(input, "where"))) {
    whereCols.push_back(odyssey::str(odyssey::at(w, "col")));
    pred[whereCols.back()] = odyssey::str(odyssey::at(w, "op"));
  }
  auto orderBy = strings(odyssey::at(input, "orderBy"));
  std::vector<std::string> used;
  size_t equalities = 0;
  for (const auto& col : index) {
    auto it = pred.find(col);
    if (it == pred.end()) break;
    used.push_back(col);
    if (it->second == "range") break;
    equalities++;
  }
  Value usedOut = odyssey::list(), residual = odyssey::list();
  for (const auto& c : used) usedOut.items.push_back(odyssey::text(c));
  for (const auto& c : whereCols)
    if (!contains(used, c)) residual.items.push_back(odyssey::text(c));
  bool covering = true;
  for (const auto& c : strings(odyssey::at(input, "select"))) covering = covering && contains(index, c);
  for (const auto& c : whereCols) covering = covering && contains(index, c);
  for (const auto& c : orderBy) covering = covering && contains(index, c);
  bool sortAvoided = orderBy.empty();
  if (!sortAvoided && !used.empty()) {
    sortAvoided = true;
    for (size_t i = 0; i < orderBy.size(); i++)
      if (i >= index.size() || index[i] != orderBy[i]) sortAvoided = false;
  }
  return odyssey::obj({{"access", odyssey::text(used.empty() ? "full-scan" : "seek")},
                       {"used", usedOut},
                       {"residual", residual},
                       {"covering", odyssey::boolean_value(covering)},
                       {"sortAvoided", odyssey::boolean_value(sortAvoided)}});
}
