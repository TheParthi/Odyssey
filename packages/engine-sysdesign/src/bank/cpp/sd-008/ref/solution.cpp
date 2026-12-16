// sd-008 Failure domains: which host, rack or zone takes down every replica of a service.
#include <algorithm>
#include <map>
#include <set>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& hosts = odyssey::items(odyssey::at(input, "hosts"));
  std::map<std::string, const Value*> byName;
  for (const Value& h : hosts) byName[odyssey::str(odyssey::at(h, "name"))] = &h;
  if (byName.size() != hosts.size()) odyssey::refuse("Two hosts share a name");
  const std::vector<Value>& services = odyssey::items(odyssey::at(input, "services"));
  for (const Value& s : services) {
    const std::string& name = odyssey::str(odyssey::at(s, "name"));
    const std::vector<Value>& on = odyssey::items(odyssey::at(s, "hosts"));
    if (on.empty()) odyssey::refuse(name + " has no replicas");
    for (const Value& h : on)
      if (byName.count(odyssey::str(h)) == 0) odyssey::refuse(name + " runs on unknown host " + odyssey::str(h));
  }
  Value found = odyssey::list();
  for (const std::string kind : {"host", "rack", "zone"}) {
    const std::string field = kind == "host" ? "name" : kind;
    std::set<std::string> domains;  // sorted, like the reference's sort()
    for (const Value& h : hosts) domains.insert(odyssey::str(odyssey::at(h, field)));
    for (const std::string& domain : domains) {
      std::vector<std::string> takesDown;
      for (const Value& s : services) {
        bool all = true;
        for (const Value& h : odyssey::items(odyssey::at(s, "hosts")))
          if (odyssey::str(odyssey::at(*byName[odyssey::str(h)], field)) != domain) all = false;
        if (all) takesDown.push_back(odyssey::str(odyssey::at(s, "name")));
      }
      std::stable_sort(takesDown.begin(), takesDown.end());
      if (takesDown.empty()) continue;
      Value names = odyssey::list();
      for (const std::string& t : takesDown) names.items.push_back(odyssey::text(t));
      found.items.push_back(odyssey::obj({{"kind", odyssey::text(kind)}, {"domain", odyssey::text(domain)}, {"takesDown", names}}));
    }
  }
  return found;
}
