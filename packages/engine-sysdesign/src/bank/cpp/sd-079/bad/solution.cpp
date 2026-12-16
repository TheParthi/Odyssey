// Planted bug: a write with the same token as the highest is rejected (<= instead of <), so the lock holder cannot write twice.
// sd-079 Fencing tokens: the storage rejects any write whose token is below the highest it has seen.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  Value highest = odyssey::null_value();
  Value value = odyssey::null_value();
  Value results = odyssey::list();
  for (const Value& w : odyssey::items(odyssey::at(input, "writes"))) {
    const Value& token = odyssey::at(w, "token");
    if (!odyssey::isWhole(token) || odyssey::num(token) < 0) odyssey::refuse(odyssey::str(odyssey::at(w, "client")) + ": token must be a non-negative whole number");
    if (highest.kind != Value::Null && odyssey::num(token) <= odyssey::num(highest)) {
      results.items.push_back(odyssey::text("rejected"));
      continue;
    }
    highest = token;
    value = odyssey::text(odyssey::str(odyssey::at(w, "value")));
    results.items.push_back(odyssey::text("accepted"));
  }
  return odyssey::obj({{"results", results}, {"value", value}, {"highestToken", highest}});
}
