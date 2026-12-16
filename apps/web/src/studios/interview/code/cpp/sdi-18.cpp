// The closest box that has the film and a free place.
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::map<long long, std::string> nearest;              // how far -> box, the closest first
  std::map<std::string, std::set<std::string>> filmsIn;  // box -> its films
  std::map<std::string, long long> freePlaces;           // box -> places left
  for (const Value& box : items(at(input, "boxes"))) {
    std::string name = str(at(box, "name"));
    nearest[integer(at(box, "far"))] = name;
    for (const Value& film : items(at(box, "films"))) filmsIn[name].insert(str(film));
    freePlaces[name] = integer(at(box, "room"));
  }
  std::map<std::string, std::string> watching;  // person -> the box they watch from

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    std::string who = str(at(request, "who"));
    std::string film = str(at(request, "film"));
    std::string from = "main store";
    if (action == "play") {
      for (const auto& entry : nearest) {
        if (filmsIn[entry.second].count(film) && freePlaces[entry.second] > 0) {
          from = entry.second;
          break;
        }
      }
      if (freePlaces.count(from)) freePlaces[from] -= 1;
      watching[who] = from;
    } else {
      from = watching[who];
      watching.erase(who);
      if (freePlaces.count(from)) freePlaces[from] += 1;
    }
    answers.push_back(text(from));
  }
  return list(answers);
}
