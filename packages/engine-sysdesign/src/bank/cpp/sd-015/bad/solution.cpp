// Planted bug: prefixes match as raw strings, not whole path segments (/api matches /apix).
// sd-015 Reverse proxy routes: the host's own routes (else '*'), longest segment-matching prefix wins.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

static bool prefixMatches(const std::string& prefix, const std::string& path) {
  if (prefix == "/") return true;
  return path.starts_with(prefix);
}

Value solve(const Value& input) {
  const auto& routes = odyssey::items(odyssey::at(input, "routes"));
  const Value& request = odyssey::at(input, "request");
  const std::string& host = odyssey::str(odyssey::at(request, "host"));
  const std::string& path = odyssey::str(odyssey::at(request, "path"));
  for (const Value& r : routes) {
    const std::string& prefix = odyssey::str(odyssey::at(r, "prefix"));
    if (!prefix.starts_with("/") || (prefix.size() > 1 && prefix.ends_with("/"))) odyssey::refuse("Bad prefix " + prefix + ": must start with / and not end with / (except \"/\")");
  }
  bool exact = false;
  for (const Value& r : routes)
    if (odyssey::str(odyssey::at(r, "host")) == host) exact = true;
  long best = -1;
  for (size_t i = 0; i < routes.size(); i++) {
    const std::string& h = odyssey::str(odyssey::at(routes[i], "host"));
    const std::string& prefix = odyssey::str(odyssey::at(routes[i], "prefix"));
    bool hostOk = exact ? h == host : h == "*";
    if (!hostOk || !prefixMatches(prefix, path)) continue;
    if (best < 0 || prefix.size() > odyssey::str(odyssey::at(routes[best], "prefix")).size()) best = static_cast<long>(i);
  }
  if (best < 0) return odyssey::obj({{"upstream", odyssey::null_value()}, {"route", odyssey::null_value()}});
  return odyssey::obj({{"upstream", odyssey::text(odyssey::str(odyssey::at(routes[best], "upstream")))}, {"route", odyssey::integer_value(best)}});
}
