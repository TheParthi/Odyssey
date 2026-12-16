// Planted bug: a later field resolved as often as the heaviest one replaces it (>= instead of >), so ties go to the last path.
// sd-026 GraphQL cost: each field costs how many times it resolves; lists multiply their children by `first`.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

struct Walk {
  double cost = 0;
  std::string heaviestPath;
  double heaviestCost = -1;

  void visit(const Value& nodes, double multiplier, const std::string& prefix, int depth) {
    if (depth > 20) odyssey::refuse("Query nested deeper than 20 levels");
    for (const Value& n : odyssey::items(nodes)) {
      const std::string& field = odyssey::str(odyssey::at(n, "field"));
      const Value* first = n.get("first");
      if (first != nullptr && (!odyssey::isWhole(*first) || odyssey::num(*first) < 0)) odyssey::refuse(field + ": first must be a whole number ≥ 0");
      std::string path = prefix.empty() ? field : prefix + "." + field;
      cost += multiplier;
      if (multiplier >= heaviestCost) {
        heaviestCost = multiplier;
        heaviestPath = path;
      }
      const Value* children = n.get("children");
      if (children != nullptr) visit(*children, multiplier * (first == nullptr ? 1 : odyssey::num(*first)), path, depth + 1);
    }
  }
};

Value solve(const Value& input) {
  double maxCost = odyssey::num(odyssey::at(input, "maxCost"));
  if (!(maxCost > 0)) odyssey::refuse("maxCost must be positive");
  Walk w;
  w.visit(odyssey::at(input, "query"), 1, "", 0);
  return odyssey::obj({{"cost", odyssey::num_value(w.cost)}, {"allowed", odyssey::boolean_value(w.cost <= maxCost)}, {"heaviestPath", odyssey::text(w.heaviestPath)}});
}
