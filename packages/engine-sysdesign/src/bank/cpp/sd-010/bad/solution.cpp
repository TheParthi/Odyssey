// Planted bug: an alias target is not normalised (case and trailing dot kept).
// sd-010 CNAME chains: follow aliases to an address, stopping on a loop, a missing name or too many hops.
#include <map>
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

// DNS names compare case-insensitively, and "example.com." equals "example.com".
static std::string normalise(const std::string& name) {
  size_t start = name.find_first_not_of(" \t\r\n");
  size_t end = name.find_last_not_of(" \t\r\n");
  std::string n = start == std::string::npos ? "" : name.substr(start, end - start + 1);
  for (char& c : n)
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
  if (!n.empty() && n.back() == '.') n.pop_back();
  return n;
}

static Value resolution(const Value& chain, const Value& address, const Value& error) {
  return odyssey::obj({{"chain", chain}, {"address", address}, {"error", error}});
}

Value solve(const Value& input) {
  const Value& hops = odyssey::at(input, "maxHops");
  if (!odyssey::isWhole(hops) || odyssey::num(hops) < 0) odyssey::refuse("maxHops must be a whole number ≥ 0");
  long long maxHops = odyssey::integer(hops);
  std::map<std::string, const Value*> table;
  for (const Value& r : odyssey::items(odyssey::at(input, "records"))) {
    std::string key = normalise(odyssey::str(odyssey::at(r, "name")));
    if (table.count(key) != 0) odyssey::refuse(key + " has more than one record; a CNAME must be the only record for its name");
    table[key] = &r;
  }
  Value chain = odyssey::list();
  std::set<std::string> seen;
  std::string name = normalise(odyssey::str(odyssey::at(input, "query")));
  while (true) {
    if (seen.count(name) != 0) {
      chain.items.push_back(odyssey::text(name));
      return resolution(chain, odyssey::null_value(), odyssey::text("loop"));
    }
    seen.insert(name);
    chain.items.push_back(odyssey::text(name));
    auto it = table.find(name);
    if (it == table.end()) return resolution(chain, odyssey::null_value(), odyssey::text("missing"));
    const Value& record = *it->second;
    if (odyssey::str(odyssey::at(record, "type")) == "A") return resolution(chain, odyssey::text(odyssey::str(odyssey::at(record, "address"))), odyssey::null_value());
    if (static_cast<long long>(chain.items.size()) > maxHops) return resolution(chain, odyssey::null_value(), odyssey::text("too-many-hops"));
    name = odyssey::str(odyssey::at(record, "target"));
  }
}
