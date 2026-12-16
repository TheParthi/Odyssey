// Planted bug: roundsToAll counts the starting state as a round (off by one).
// sd-081 Gossip spread: each round every informed node tells node (i + 2^r mod n) mod n.
#include <cmath>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const Value& nRaw = odyssey::at(input, "n");
  if (!odyssey::isWhole(nRaw) || odyssey::num(nRaw) < 1) odyssey::refuse("n must be a whole number ≥ 1");
  double n = odyssey::num(nRaw);
  std::set<double> down;
  for (const Value& d : odyssey::items(odyssey::at(input, "down"))) down.insert(odyssey::num(d));
  const Value& startRaw = odyssey::at(input, "start");
  if (!odyssey::isWhole(startRaw) || odyssey::num(startRaw) < 0 || odyssey::num(startRaw) >= n || down.count(odyssey::num(startRaw)))
    odyssey::refuse("start must be a live node in 0 … n − 1");
  double start = odyssey::num(startRaw);
  double maxRounds = odyssey::num(odyssey::at(input, "maxRounds"));
  int downInRange = 0;
  for (double d : down) if (d >= 0 && d < n) downInRange++;
  double live = n - downInRange;
  std::vector<double> informed{start};
  std::set<double> known{start};
  Value perRound = odyssey::list({odyssey::integer_value(1)});
  for (int r = 0; r < maxRounds && static_cast<double>(informed.size()) < live; r++) {
    double offset = std::fmod(std::pow(2.0, r), n);
    std::vector<double> snapshot = informed;
    for (double i : snapshot) {
      double peer = std::fmod(i + offset, n);
      if (!down.count(peer) && known.insert(peer).second) informed.push_back(peer);
    }
    perRound.items.push_back(odyssey::integer_value(static_cast<long long>(informed.size())));
  }
  bool all = static_cast<double>(informed.size()) == live;
  return odyssey::obj({{"roundsToAll", all ? odyssey::integer_value(static_cast<long long>(perRound.items.size())) : odyssey::null_value()},
                       {"informedPerRound", perRound}});
}
