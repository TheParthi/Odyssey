// Planted bug: the cost counts only the final result size, not every intermediate result.
// sd-069 Join order: branch and bound over left-deep orders without cross products; cost = sum of intermediate sizes.
#include <algorithm>
#include <cmath>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Search {
  std::vector<std::string> names;
  const Value& tables;
  const std::vector<Value>& joins;
  std::optional<std::vector<std::string>> bestOrder;
  double bestCost = 0;

  std::optional<double> sel(const std::string& x, const std::string& y) const {
    for (const Value& j : joins) {
      const std::string& a = odyssey::str(odyssey::at(j, "a"));
      const std::string& b = odyssey::str(odyssey::at(j, "b"));
      if ((a == x && b == y) || (a == y && b == x)) return odyssey::num(odyssey::at(j, "sel"));
    }
    return std::nullopt;
  }

  void walk(std::vector<std::string>& order, double size, double cost) {
    if (bestOrder && cost >= bestCost) return;
    if (order.size() == names.size()) {
      bestOrder = order;
      bestCost = cost;
      return;
    }
    for (const auto& t : names) {
      if (std::find(order.begin(), order.end(), t) != order.end()) continue;
      double card = odyssey::num(odyssey::at(tables, t));
      if (order.empty()) {
        order.push_back(t);
        walk(order, card, 0);
        order.pop_back();
        continue;
      }
      double rows = size * card;
      bool any = false;
      for (const auto& o : order)
        if (auto s = sel(o, t)) {
          rows *= *s;
          any = true;
        }
      if (!any) continue;
      order.push_back(t);
      walk(order, rows, rows);
      order.pop_back();
    }
  }
};

Value solve(const Value& input) {
  const Value& tables = odyssey::at(input, "tables");
  Search s{{}, tables, odyssey::items(odyssey::at(input, "joins")), std::nullopt, 0};
  for (const auto& f : tables.fields) s.names.push_back(f.first);
  std::sort(s.names.begin(), s.names.end());
  std::vector<std::string> order;
  s.walk(order, 0, 0);
  if (!s.bestOrder) odyssey::refuse("No join order exists without a cross product");
  Value orderOut = odyssey::list();
  for (const auto& t : *s.bestOrder) orderOut.items.push_back(odyssey::text(t));
  return odyssey::obj({{"order", orderOut}, {"cost", odyssey::num_value(std::floor(s.bestCost + 0.5))}});
}
