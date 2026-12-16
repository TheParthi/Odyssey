// Planted bug: after reuse is detected, the newest token in the family is still accepted (revocation not enforced).
// sd-034 Refresh token rotation: each token works once; presenting a used one revokes the whole family.
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::string& initial = odyssey::str(odyssey::at(input, "initial"));
  if (initial.empty()) odyssey::refuse("initial token must not be empty");
  std::map<std::string, bool> used{{initial, false}};
  bool revoked = false;
  long long counter = 2;
  Value results = odyssey::list();
  for (const Value& v : odyssey::items(odyssey::at(input, "presented"))) {
    const std::string& t = odyssey::str(v);
    std::string r;
    auto it = used.find(t);
    if (it == used.end()) {
      r = "rejected";
    } else if (it->second) {
      revoked = true;
      r = "reuse-detected";
    } else {
      it->second = true;
      std::string fresh = "r" + std::to_string(counter++);
      used[fresh] = false;
      r = "issued:" + fresh;
    }
    results.items.push_back(odyssey::text(r));
  }
  return odyssey::obj({{"results", results}, {"familyRevoked", odyssey::boolean_value(revoked)}});
}
