// Planted bug: only direct children of the compromised key are exposed, not their descendants.
// sd-147 Key blast radius: a compromised key exposes every key it wraps (transitively) and every object those keys encrypt.
#include <algorithm>
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::map<std::string, std::vector<std::string>> children;
  std::set<std::string> known;
  for (const Value& w : odyssey::items(odyssey::at(input, "wraps"))) {
    const std::string& parent = odyssey::str(odyssey::at(w, "parent"));
    const std::string& child = odyssey::str(odyssey::at(w, "child"));
    children[parent].push_back(child);
    known.insert(parent);
    known.insert(child);
  }
  const std::vector<Value>& data = odyssey::items(odyssey::at(input, "data"));
  for (const Value& d : data) known.insert(odyssey::str(odyssey::at(d, "key")));
  const std::string& compromised = odyssey::str(odyssey::at(input, "compromised"));
  if (!known.count(compromised)) odyssey::refuse("Unknown key " + compromised);
  std::set<std::string> reached{compromised};
  std::vector<std::string> stack{compromised};
  while (!stack.empty()) {
    std::string k = stack.back();
    stack.pop_back();
    for (const std::string& c : children[k]) reached.insert(c);
    break;
  }
  std::vector<std::string> objects;
  for (const Value& d : data) if (reached.count(odyssey::str(odyssey::at(d, "key")))) objects.push_back(odyssey::str(odyssey::at(d, "object")));
  std::sort(objects.begin(), objects.end());
  Value keys = odyssey::list(), objs = odyssey::list();
  for (const std::string& k : reached) keys.items.push_back(odyssey::text(k));
  for (const std::string& o : objects) objs.items.push_back(odyssey::text(o));
  return odyssey::obj({{"keys", keys}, {"objects", objs}});
}
