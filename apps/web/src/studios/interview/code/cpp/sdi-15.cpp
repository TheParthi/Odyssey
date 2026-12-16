// Looks at every free driver and keeps the nearest.
#include <cstdlib>
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

struct Place {
  long long x;
  long long y;
};

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::map<std::string, Place> placeOf;  // driver -> where they are, in the order of the alphabet
  std::set<std::string> busy;            // drivers on a trip

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    std::string who = str(at(request, "who"));
    long long x = integer(at(request, "x"));
    long long y = integer(at(request, "y"));
    if (action != "ride") {
      placeOf[who] = {x, y};
      if (action == "done") busy.erase(who);
      answers.push_back(text("noted"));
      continue;
    }
    std::string best = "nobody";
    long long shortest = -1;
    for (const auto& entry : placeOf) {
      if (busy.count(entry.first)) continue;
      long long way = std::llabs(entry.second.x - x) + std::llabs(entry.second.y - y);
      if (shortest == -1 || way < shortest) {
        best = entry.first;
        shortest = way;
      }
    }
    if (best != "nobody") busy.insert(best);
    answers.push_back(text(best));
  }
  return list(answers);
}
