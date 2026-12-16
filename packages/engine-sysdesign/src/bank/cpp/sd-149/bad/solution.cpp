// Planted bug: conflicts are recorded in one direction only, so granting the second role first slips through.
// sd-149 Separation of duty: refuse a grant that would give a user two conflicting roles.
#include <map>
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::map<std::string, std::set<std::string>> conflictsOf;
  for (const Value& raw : odyssey::items(odyssey::at(input, "conflicts"))) {
    const std::string& a = odyssey::str(odyssey::items(raw).at(0));
    const std::string& b = odyssey::str(odyssey::items(raw).at(1));
    if (a == b) odyssey::refuse("A role cannot conflict with itself (" + a + ")");
    conflictsOf[a].insert(b);
  }
  std::map<std::string, std::set<std::string>> held;
  Value results = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    const std::string& role = odyssey::str(odyssey::at(r, "role"));
    std::set<std::string>& roles = held[odyssey::str(odyssey::at(r, "user"))];
    std::string res;
    if (odyssey::str(odyssey::at(r, "action")) == "revoke") res = roles.erase(role) > 0 ? "revoked" : "noop";
    else if (roles.count(role)) res = "noop";
    else {
      bool clash = false;
      for (const std::string& x : roles) if (conflictsOf[role].count(x)) clash = true;
      if (clash) res = "rejected";
      else {
        roles.insert(role);
        res = "granted";
      }
    }
    results.items.push_back(odyssey::text(res));
  }
  Value fin = odyssey::list();
  for (const auto& kv : held) {
    if (kv.second.empty()) continue;
    Value rs = odyssey::list();
    for (const std::string& x : kv.second) rs.items.push_back(odyssey::text(x));
    fin.items.push_back(odyssey::list({odyssey::text(kv.first), rs}));
  }
  return odyssey::obj({{"results", results}, {"final", fin}});
}
