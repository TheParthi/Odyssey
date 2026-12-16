// Planted bug: switching clients to a credential is not checked against what the server accepts, so the outage goes unreported.
// sd-150 Zero-downtime credential rotation: create, accept, switch use, stop accepting the old one, then delete; flag outages.
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string outage(const std::string& v, const std::set<std::string>& accepted) {
  std::string list;
  for (const std::string& a : accepted) list += (list.empty() ? "" : ", ") + a;
  return "OUTAGE: clients present " + v + ", server accepts [" + list + "]";
}
}  // namespace

Value solve(const Value& input) {
  std::string inUse = odyssey::str(odyssey::at(input, "current"));
  std::set<std::string> exists{inUse};
  std::set<std::string> accepted{inUse};
  Value log = odyssey::list();
  for (const Value& step : odyssey::items(odyssey::at(input, "plan"))) {
    const std::string& op = odyssey::str(odyssey::at(step, "op"));
    const std::string& v = odyssey::str(odyssey::at(step, "v"));
    std::string out;
    if (op == "create") {
      exists.insert(v);
      out = "ok";
    } else if (!exists.count(v)) out = "rejected: " + v + " does not exist";
    else if (op == "accept") {
      accepted.insert(v);
      out = "ok";
    } else if (op == "use") {
      inUse = v;
      out = "ok";
    } else if (op == "unaccept") {
      accepted.erase(v);
      out = v == inUse ? outage(v, accepted) : "ok";
    } else if (op == "delete") {
      if (accepted.count(v) || inUse == v) out = "rejected: " + v + " still in use";
      else {
        exists.erase(v);
        out = "ok";
      }
    } else odyssey::refuse("Unknown step " + op);
    log.items.push_back(odyssey::text(out));
  }
  Value acc = odyssey::list();
  for (const std::string& a : accepted) acc.items.push_back(odyssey::text(a));
  return odyssey::obj({{"log", log}, {"accepted", acc}, {"inUse", odyssey::text(inUse)}});
}
