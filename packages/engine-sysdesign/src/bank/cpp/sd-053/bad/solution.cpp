// Planted bug: transactions still active at snapshot time are treated as committed when their status says committed.
// sd-053 MVCC visibility: a version is visible when its creator is seen committed (or is me) and its deleter is not.
#include <set>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

struct Snapshot {
  const Value& status;
  double xmax;
  std::set<double> active;

  bool seenCommitted(const Value& raw) const {
    double x = odyssey::num(raw);
    std::string key = odyssey::toJson(raw);
    const Value* s = status.get(key);
    if (s == nullptr) odyssey::refuse("Unknown transaction " + key);
    return odyssey::str(*s) == "committed" && x < xmax;
  }
};

Value solve(const Value& input) {
  const Value& snapshot = odyssey::at(input, "snapshot");
  Snapshot s{odyssey::at(input, "status"), odyssey::num(odyssey::at(snapshot, "xmax")), {}};
  for (const Value& a : odyssey::items(odyssey::at(snapshot, "active"))) s.active.insert(odyssey::num(a));
  double me = odyssey::num(odyssey::at(input, "me"));
  Value out = odyssey::list();
  for (const Value& v : odyssey::items(odyssey::at(input, "versions"))) {
    const Value& xmin = odyssey::at(v, "xmin");
    bool created = odyssey::num(xmin) == me || s.seenCommitted(xmin);
    const Value* xmax = v.get("xmax");
    bool deleted = xmax != nullptr && (odyssey::num(*xmax) == me || s.seenCommitted(*xmax));
    if (created && !deleted) out.items.push_back(odyssey::text(odyssey::str(odyssey::at(v, "id"))));
  }
  return out;
}
