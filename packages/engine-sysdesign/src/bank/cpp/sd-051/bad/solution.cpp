// Planted bug: undo runs oldest first instead of newest first.
// sd-051 WAL recovery: committed transactions are winners; still-active ones are losers, undone newest first.
#include <algorithm>
#include <cmath>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::map<std::string, std::string> state;  // sorted by txn, which is the order the output needs
  std::map<std::string, std::vector<const Value*>> updates;
  double last = -INFINITY;
  for (const Value& r : odyssey::items(odyssey::at(input, "log"))) {
    const Value& lsnRaw = odyssey::at(r, "lsn");
    double lsn = odyssey::num(lsnRaw);
    if (lsn <= last) odyssey::refuse("LSNs must increase");
    last = lsn;
    const std::string& txn = odyssey::str(odyssey::at(r, "txn"));
    const std::string& type = odyssey::str(odyssey::at(r, "type"));
    if (type == "begin") {
      state[txn] = "active";
      continue;
    }
    auto it = state.find(txn);
    if (it == state.end() || it->second != "active") odyssey::refuse(txn + ": " + type + " at LSN " + odyssey::toJson(lsnRaw) + " without an active transaction");
    if (type == "update") updates[txn].push_back(&lsnRaw);
    else it->second = type == "commit" ? "committed" : "aborted";
  }
  Value winners = odyssey::list(), losers = odyssey::list();
  std::vector<const Value*> undo;
  for (auto& [txn, s] : state) {
    if (s == "committed") winners.items.push_back(odyssey::text(txn));
    if (s == "active") {
      losers.items.push_back(odyssey::text(txn));
      for (const Value* l : updates[txn]) undo.push_back(l);
    }
  }
  std::stable_sort(undo.begin(), undo.end(), [](const Value* a, const Value* b) { return odyssey::num(*a) < odyssey::num(*b); });
  Value undoOut = odyssey::list();
  for (const Value* l : undo) undoOut.items.push_back(*l);
  return odyssey::obj({{"winners", winners}, {"losers", losers}, {"undo", undoOut}});
}
