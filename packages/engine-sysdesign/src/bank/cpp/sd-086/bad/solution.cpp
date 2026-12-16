// Planted bug: joint consensus only checks the new configuration's majority.
// sd-086 Joint consensus: during a membership change a decision needs a majority of the old AND the new configuration.
#include <algorithm>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::vector<std::string> strings(const Value& v) {
  std::vector<std::string> out;
  for (const Value& x : odyssey::items(v)) out.push_back(odyssey::str(x));
  return out;
}
int count(const std::vector<std::string>& cfg, const std::vector<std::string>& votes) {
  int n = 0;
  for (const std::string& v : votes) if (std::find(cfg.begin(), cfg.end(), v) != cfg.end()) n++;
  return n;
}
bool majority(const std::vector<std::string>& cfg, const std::vector<std::string>& votes) { return count(cfg, votes) > cfg.size() / 2.0; }
}  // namespace

Value solve(const Value& input) {
  std::vector<std::string> old = strings(odyssey::at(input, "old"));
  std::vector<std::string> votes = strings(odyssey::at(input, "votes"));
  if (old.empty()) odyssey::refuse("The old configuration needs at least one server");
  if (std::set<std::string>(votes.begin(), votes.end()).size() != votes.size()) odyssey::refuse("Each server votes at most once");
  Value oldVotes = odyssey::integer_value(count(old, votes));
  const Value* nextRaw = input.get("next");
  if (nextRaw == nullptr)
    return odyssey::obj({{"oldVotes", oldVotes}, {"newVotes", odyssey::null_value()}, {"quorum", odyssey::boolean_value(majority(old, votes))}});
  std::vector<std::string> next = strings(*nextRaw);
  return odyssey::obj({{"oldVotes", oldVotes},
                       {"newVotes", odyssey::integer_value(count(next, votes))},
                       {"quorum", odyssey::boolean_value(majority(next, votes))}});
}
