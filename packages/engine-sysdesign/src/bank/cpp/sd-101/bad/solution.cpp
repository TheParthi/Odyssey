// Planted bug: the completed steps are undone in the order they ran, not in reverse.
// sd-101 Saga with retries: each step gets maxAttempts tries; when one runs out, undo the completed steps in reverse.
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  Value log = odyssey::list();
  std::vector<std::string> done;
  for (const Value& s : odyssey::items(odyssey::at(input, "steps"))) {
    const std::string& name = odyssey::str(odyssey::at(s, "name"));
    const Value& maRaw = odyssey::at(s, "maxAttempts");
    if (!odyssey::isWhole(maRaw) || odyssey::num(maRaw) < 1) odyssey::refuse(name + ": maxAttempts must be a positive integer");
    long long maxAttempts = odyssey::integer(maRaw);
    const std::vector<Value>& results = odyssey::items(odyssey::at(s, "results"));
    bool ok = false;
    for (long long a = 1; a <= maxAttempts && !ok; a++) {
      ok = a - 1 >= static_cast<long long>(results.size()) || odyssey::str(results[a - 1]) == "ok";
      log.items.push_back(odyssey::text(name + "#" + std::to_string(a) + " " + (ok ? "ok" : "fail")));
    }
    if (!ok) {
      for (auto it = done.begin(); it != done.end(); ++it) log.items.push_back(odyssey::text("undo " + *it));
      return odyssey::obj({{"log", log}, {"outcome", odyssey::text("compensated")}});
    }
    done.push_back(name);
  }
  return odyssey::obj({{"log", log}, {"outcome", odyssey::text("committed")}});
}
