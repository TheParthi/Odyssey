// Planted bug: the event at exactly the applied LSN is re-applied instead of skipped (< instead of <=).
// sd-120 CDC into a materialized view: apply change events in LSN order, skipping those already reflected (idempotent replay).
#include <cmath>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::map<std::string, Value> view;
  for (const Value& pair : odyssey::items(odyssey::at(input, "view"))) view[odyssey::str(odyssey::items(pair).at(0))] = odyssey::items(pair).at(1);
  double applied = odyssey::num(odyssey::at(input, "appliedLsn"));
  long long skipped = 0;
  double prev = -INFINITY;
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    double lsn = odyssey::num(odyssey::at(e, "lsn"));
    if (lsn <= prev) odyssey::refuse("Events must arrive in increasing LSN order");
    prev = lsn;
    if (lsn < applied) {
      skipped++;
      continue;
    }
    const std::string& key = odyssey::str(odyssey::at(e, "key"));
    if (odyssey::str(odyssey::at(e, "op")) == "delete") view.erase(key);
    else {
      const Value* v = e.get("value");
      view[key] = v == nullptr || v->kind == Value::Null ? odyssey::integer_value(0) : *v;
    }
    applied = lsn;
  }
  Value rows = odyssey::list();
  for (const auto& kv : view) rows.items.push_back(odyssey::list({odyssey::text(kv.first), kv.second}));
  return odyssey::obj({{"view", rows}, {"appliedLsn", odyssey::num_value(applied)}, {"skipped", odyssey::integer_value(skipped)}});
}
