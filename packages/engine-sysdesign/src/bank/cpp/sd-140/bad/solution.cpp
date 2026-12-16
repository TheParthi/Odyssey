// Planted bug: the label dropped is the one that leaves the most series, not the fewest.
// sd-140 Label cardinality budget: greedily drop the label whose removal leaves the fewest series until under budget.
#include <algorithm>
#include <climits>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& budgetRaw = odyssey::at(input, "budget");
  if (!odyssey::isWhole(budgetRaw) || odyssey::num(budgetRaw) < 1) odyssey::refuse("Budget must be a positive integer");
  long long budget = odyssey::integer(budgetRaw);
  const std::vector<Value>& samples = odyssey::items(odyssey::at(input, "samples"));
  std::set<std::string> labelSet;
  for (const Value& s : samples) for (const auto& f : s.fields) labelSet.insert(f.first);
  auto series = [&](const std::vector<std::string>& labels) {
    std::set<std::string> distinct;
    for (const Value& s : samples) {
      std::string key;
      for (size_t i = 0; i < labels.size(); i++) {
        if (i > 0) key += ',';
        const Value* v = s.get(labels[i]);
        key += labels[i] + "=" + (v == nullptr || v->kind == Value::Null ? std::string() : odyssey::str(*v));
      }
      distinct.insert(key);
    }
    return static_cast<long long>(distinct.size());
  };
  std::vector<std::string> kept(labelSet.begin(), labelSet.end());
  long long before = series(kept);
  Value dropped = odyssey::list();
  long long now = before;
  while (now > budget && !kept.empty()) {
    std::string best = kept[0];
    long long bestCount = LLONG_MAX;
    for (const std::string& l : kept) {
      std::vector<std::string> rest;
      for (const std::string& k : kept) if (k != l) rest.push_back(k);
      long long count = series(rest);
      if (bestCount == LLONG_MAX || count > bestCount) {
        best = l;
        bestCount = count;
      }
    }
    kept.erase(std::find(kept.begin(), kept.end(), best));
    dropped.items.push_back(odyssey::text(best));
    now = bestCount;
  }
  return odyssey::obj({{"before", odyssey::integer_value(before)}, {"after", odyssey::integer_value(now)}, {"dropped", dropped}});
}
