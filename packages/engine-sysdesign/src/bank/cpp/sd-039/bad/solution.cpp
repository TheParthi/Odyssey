// Planted bug: equal priorities fall straight to FIFO order, skipping the earlier-due tie-break.
// sd-039 Delayed priority queue: a poll takes the highest-priority available item, then earliest due, then FIFO.
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Item {
  std::string id;
  double priority, availableAt;
  long long seq;
};

static bool before(const Item& a, const Item& b) {
  if (a.priority != b.priority) return a.priority > b.priority;
  return a.seq < b.seq;
}

Value solve(const Value& input) {
  std::vector<Item> items;
  std::set<std::string> ids;
  Value out = odyssey::list();
  long long seq = 0;
  for (const Value& o : odyssey::items(input)) {
    if (odyssey::str(odyssey::at(o, "op")) == "enqueue") {
      const std::string& id = odyssey::str(odyssey::at(o, "id"));
      if (ids.count(id) != 0) odyssey::refuse("Duplicate message id " + id);
      const Value& priority = odyssey::at(o, "priority");
      if (!odyssey::isWhole(priority)) odyssey::refuse(id + ": priority must be a whole number");
      ids.insert(id);
      items.push_back({id, odyssey::num(priority), odyssey::num(odyssey::at(o, "availableAt")), seq++});
      continue;
    }
    double at = odyssey::num(odyssey::at(o, "at"));
    long best = -1;
    for (size_t k = 0; k < items.size(); k++)
      if (items[k].availableAt <= at && (best < 0 || before(items[k], items[static_cast<size_t>(best)]))) best = static_cast<long>(k);
    if (best < 0) {
      out.items.push_back(odyssey::null_value());
    } else {
      out.items.push_back(odyssey::text(items[static_cast<size_t>(best)].id));
      items.erase(items.begin() + best);
    }
  }
  return out;
}
