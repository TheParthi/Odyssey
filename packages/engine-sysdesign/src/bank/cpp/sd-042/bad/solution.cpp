// Planted bug: # requires at least one more level, so 'sensors/#' does not match 'sensors' itself.
// sd-042 MQTT topic wildcards: + matches one level, # matches the rest (including the parent).
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<std::string> split(const std::string& s) {
  std::vector<std::string> out;
  size_t start = 0;
  while (true) {
    size_t at = s.find('/', start);
    out.push_back(s.substr(start, at == std::string::npos ? std::string::npos : at - start));
    if (at == std::string::npos) return out;
    start = at + 1;
  }
}

static std::vector<std::string> validate(const std::string& filter) {
  auto levels = split(filter);
  for (size_t i = 0; i < levels.size(); i++) {
    const std::string& l = levels[i];
    if (l.find('#') != std::string::npos && (l != "#" || i != levels.size() - 1)) odyssey::refuse("Invalid filter " + filter + ": # must be a whole, final level");
    if (l.find('+') != std::string::npos && l != "+") odyssey::refuse("Invalid filter " + filter + ": + must be a whole level");
  }
  return levels;
}

static bool matches(const std::vector<std::string>& filter, const std::vector<std::string>& topic) {
  for (size_t i = 0; i < filter.size(); i++) {
    if (i >= topic.size()) return false;
    if (filter[i] == "#") return true;
    if (filter[i] != "+" && filter[i] != topic[i]) return false;
  }
  return filter.size() == topic.size();
}

Value solve(const Value& input) {
  const std::string& text = odyssey::str(odyssey::at(input, "topic"));
  if (text.empty() || text.find_first_of("+#") != std::string::npos) odyssey::refuse("A published topic must be non-empty and contain no wildcards");
  auto topic = split(text);
  std::set<std::string> out;
  for (const Value& s : odyssey::items(odyssey::at(input, "subscriptions")))
    if (matches(validate(odyssey::str(odyssey::at(s, "filter"))), topic)) out.insert(odyssey::str(odyssey::at(s, "client")));
  Value list = odyssey::list();
  for (const auto& c : out) list.items.push_back(odyssey::text(c));
  return list;
}
