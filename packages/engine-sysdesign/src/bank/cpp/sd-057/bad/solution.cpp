// Planted bug: every committed transaction is replayed, whatever its commit time (the target is ignored).
// sd-057 Point-in-time recovery: replay from the base backup only transactions committed at or before the target.
#include <map>
#include <set>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double prev = odyssey::num(odyssey::at(input, "baseLsn"));
  double target = odyssey::num(odyssey::at(input, "target"));
  const auto& wal = odyssey::items(odyssey::at(input, "wal"));
  std::map<std::string, double> commitTime;
  for (const Value& r : wal) {
    double lsn = odyssey::num(odyssey::at(r, "lsn"));
    if (lsn <= prev) odyssey::refuse("WAL records must have increasing LSNs after the base backup");
    prev = lsn;
    if (odyssey::str(odyssey::at(r, "type")) == "commit") commitTime[odyssey::str(odyssey::at(r, "txn"))] = odyssey::num(odyssey::at(r, "time"));
  }
  std::map<std::string, Value> state;
  for (const Value& kv : odyssey::items(odyssey::at(input, "base"))) state[odyssey::str(odyssey::items(kv)[0])] = odyssey::items(kv)[1];
  std::set<std::string> applied;
  for (const Value& r : wal) {
    const std::string& type = odyssey::str(odyssey::at(r, "type"));
    const std::string& txn = odyssey::str(odyssey::at(r, "txn"));
    auto at = commitTime.find(txn);
    if (type == "commit" || at == commitTime.end()) continue;
    if (type == "set") state[odyssey::str(odyssey::at(r, "key"))] = odyssey::at(r, "value");
    else state.erase(odyssey::str(odyssey::at(r, "key")));
    applied.insert(txn);
  }
  Value stateOut = odyssey::list(), appliedOut = odyssey::list();
  for (auto& [k, v] : state) stateOut.items.push_back(odyssey::list({odyssey::text(k), v}));
  for (const auto& t : applied) appliedOut.items.push_back(odyssey::text(t));
  return odyssey::obj({{"state", stateOut}, {"applied", appliedOut}});
}
