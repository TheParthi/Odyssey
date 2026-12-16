// Planted bug: a prepare with the same number as the promise is promised again (>= instead of >).
// sd-092 Paxos acceptor: promise only higher numbers, accept at or above the promise, and lose it all on a non-durable restart.
#include <optional>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  bool durable = odyssey::boolean(odyssey::at(input, "durable"));
  long long promised = 0;
  long long acceptedN = 0;
  std::optional<std::string> acceptedV;
  Value results = odyssey::list();
  for (const Value& m : odyssey::items(odyssey::at(input, "msgs"))) {
    const std::string& type = odyssey::str(odyssey::at(m, "type"));
    std::string out;
    if (type == "restart") {
      if (!durable) {
        promised = 0;
        acceptedV.reset();
        out = "restarted (state lost)";
      } else out = "restarted";
    } else {
      const Value& nRaw = odyssey::at(m, "n");
      if (!odyssey::isWhole(nRaw) || odyssey::num(nRaw) < 1) odyssey::refuse("Proposal numbers must be positive integers");
      long long n = odyssey::integer(nRaw);
      if (type == "prepare") {
        if (n >= promised) {
          promised = n;
          out = "promise " + std::to_string(n) + ", " + (acceptedV ? "prior " + std::to_string(acceptedN) + ":" + *acceptedV : std::string("none"));
        } else out = "nack (promised " + std::to_string(promised) + ")";
      } else if (n >= promised) {
        promised = n;
        acceptedN = n;
        acceptedV = odyssey::str(odyssey::at(m, "v"));
        out = "accepted " + std::to_string(n) + ":" + *acceptedV;
      } else out = "nack (promised " + std::to_string(promised) + ")";
    }
    results.items.push_back(odyssey::text(out));
  }
  return results;
}
