// Planted bug: a tie goes to the second sample instead of the lower-numbered server.
// sd-020 Power of two choices: send each request to the less loaded of two sampled servers.
#include <algorithm>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static Value asList(const std::vector<long long>& xs) {
  Value out = odyssey::list();
  for (long long x : xs) out.items.push_back(odyssey::integer_value(x));
  return out;
}

Value solve(const Value& input) {
  const Value& s = odyssey::at(input, "servers");
  if (!odyssey::isWhole(s) || odyssey::num(s) < 1) odyssey::refuse("servers must be ≥ 1");
  long long servers = odyssey::integer(s);
  std::vector<long long> loads(static_cast<size_t>(servers), 0), single(static_cast<size_t>(servers), 0);
  for (const Value& pick : odyssey::items(odyssey::at(input, "picks"))) {
    const auto& ab = odyssey::items(pick);
    for (const Value& x : ab)
      if (!odyssey::isWhole(x) || odyssey::num(x) < 0 || odyssey::num(x) >= static_cast<double>(servers))
        odyssey::refuse("Pick (" + odyssey::toJson(ab[0]) + ", " + odyssey::toJson(ab[1]) + ") is out of range");
    size_t a = static_cast<size_t>(odyssey::integer(ab[0])), b = static_cast<size_t>(odyssey::integer(ab[1]));
    size_t choice = loads[b] <= loads[a] ? b : a;
    loads[choice]++;
    single[a]++;
  }
  return odyssey::obj({{"loads", asList(loads)},
                       {"maxLoad", odyssey::integer_value(*std::max_element(loads.begin(), loads.end()))},
                       {"singleChoiceLoads", asList(single)},
                       {"singleChoiceMax", odyssey::integer_value(*std::max_element(single.begin(), single.end()))}});
}
