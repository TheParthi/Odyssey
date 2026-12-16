// Planted bug: a timeout while prepared aborts, as in two-phase commit.
// sd-095 Three-phase commit participant: a timeout after preCommit commits, any earlier timeout aborts.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::string& vote = odyssey::str(odyssey::at(input, "vote"));
  std::string s = "init";
  Value history = odyssey::list({odyssey::text(s)});
  for (const Value& raw : odyssey::items(odyssey::at(input, "messages"))) {
    const std::string& m = odyssey::str(raw);
    if (s == "committed" || s == "aborted") continue;
    std::string next;
    if (m == "abort") next = "aborted";
    else if (m == "timeout") next = "aborted";
    else if (s == "init" && m == "canCommit") next = vote == "yes" ? "waiting" : "aborted";
    else if (s == "waiting" && m == "preCommit") next = "prepared";
    else if (s == "prepared" && m == "doCommit") next = "committed";
    else odyssey::refuse("Unexpected " + m + " in state " + s);
    s = next;
    history.items.push_back(odyssey::text(s));
  }
  return odyssey::obj({{"final", odyssey::text(s)}, {"history", history}});
}
