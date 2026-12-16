// Delivers at once, or keeps the message until the phone is back.
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::set<std::string> online;                       // people whose phone is on
  std::map<std::string, std::vector<Value>> waiting;  // person -> messages kept for them

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    std::string who = str(at(request, "who"));
    std::string to = str(at(request, "to"));
    std::string words = str(at(request, "words"));
    std::vector<Value> arrived;
    if (action == "on") {
      online.insert(who);
      arrived = waiting[who];
      waiting.erase(who);
    } else if (action == "off") {
      online.erase(who);
    } else {
      Value message = text(who + ": " + words);
      if (online.count(to)) arrived.push_back(message);
      else waiting[to].push_back(message);
    }
    answers.push_back(list(arrived));
  }
  return list(answers);
}
