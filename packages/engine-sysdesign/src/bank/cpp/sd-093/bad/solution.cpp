// Planted bug: a crashed coordinator is treated as an abort instead of leaving yes-voters blocked.
// sd-093 Two-phase commit: commit only if everyone votes yes; a crashed coordinator leaves yes-voters blocked.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& votes = odyssey::items(odyssey::at(input, "votes"));
  if (votes.empty()) odyssey::refuse("A transaction needs at least one participant");
  Value yes = odyssey::list();
  for (const Value& v : votes)
    if (odyssey::str(odyssey::at(v, "vote")) == "yes") yes.items.push_back(odyssey::at(v, "participant"));
  if (odyssey::boolean(odyssey::at(input, "coordinatorCrashed"))) return odyssey::obj({{"decision", odyssey::text("abort")}, {"blocked", odyssey::list()}});
  return odyssey::obj({{"decision", odyssey::text(yes.items.size() == votes.size() ? "commit" : "abort")}, {"blocked", odyssey::list()}});
}
