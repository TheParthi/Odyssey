// Planted bug: a transaction with missing outcomes is classified by the outcomes it has.
// sd-097 Transaction audit: classify each transaction as committed, aborted, mixed (atomicity broken) or incomplete.
#include <algorithm>
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<const Value*> txns;
  std::map<std::string, std::map<std::string, std::string>> outcomes;
  for (const Value& t : odyssey::items(odyssey::at(input, "txns"))) {
    txns.push_back(&t);
    outcomes[odyssey::str(odyssey::at(t, "id"))].clear();
  }
  for (const Value& r : odyssey::items(odyssey::at(input, "records"))) {
    const std::string& txn = odyssey::str(odyssey::at(r, "txn"));
    const std::string& participant = odyssey::str(odyssey::at(r, "participant"));
    const std::string& outcome = odyssey::str(odyssey::at(r, "outcome"));
    auto it = outcomes.find(txn);
    if (it == outcomes.end()) odyssey::refuse("Record for unknown transaction " + txn);
    auto prev = it->second.find(participant);
    if (prev != it->second.end() && prev->second != outcome) odyssey::refuse("Conflicting records for " + txn + "/" + participant);
    it->second[participant] = outcome;
  }
  std::stable_sort(txns.begin(), txns.end(), [](const Value* a, const Value* b) { return odyssey::str(odyssey::at(*a, "id")) < odyssey::str(odyssey::at(*b, "id")); });
  std::map<std::string, Value> buckets;
  for (const char* k : {"committed", "aborted", "mixed", "incomplete"}) buckets[k] = odyssey::list();
  for (const Value* t : txns) {
    const std::string& id = odyssey::str(odyssey::at(*t, "id"));
    const auto& m = outcomes[id];
    std::set<std::string> seen;
    int missing = 0;
    for (const Value& p : odyssey::items(odyssey::at(*t, "participants"))) {
      auto o = m.find(odyssey::str(p));
      if (o == m.end()) missing++;
      else seen.insert(o->second);
    }
    std::string cls = seen.size() > 1 ? "mixed" : seen.count("commit") ? "committed" : "aborted";
    buckets[cls].items.push_back(odyssey::text(id));
  }
  return odyssey::obj({{"committed", buckets["committed"]}, {"aborted", buckets["aborted"]}, {"mixed", buckets["mixed"]}, {"incomplete", buckets["incomplete"]}});
}
