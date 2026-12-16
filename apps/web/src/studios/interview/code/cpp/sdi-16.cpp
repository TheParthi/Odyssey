// Always goes on from the place that is quickest to reach.
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

struct Road {
  std::string to;
  long long minutes;
};

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::map<std::string, std::vector<Road>> from;  // place -> the roads that leave it
  for (const Value& road : items(at(input, "roads"))) {
    std::string a = str(at(road, "a"));
    std::string b = str(at(road, "b"));
    long long minutes = integer(at(road, "minutes"));
    from[a].push_back({b, minutes});
    from[b].push_back({a, minutes});
  }

  for (const Value& request : items(at(input, "requests"))) {
    std::string start = str(at(request, "start"));
    std::string finish = str(at(request, "finish"));
    std::map<std::string, long long> time;  // the best time known for each place
    time[start] = 0;
    std::set<std::string> finished;
    long long answer = -1;
    while (answer == -1) {
      bool found = false;
      std::string place;
      for (const auto& entry : time) {
        if (!finished.count(entry.first) && (!found || entry.second < time[place])) {
          place = entry.first;
          found = true;
        }
      }
      if (!found) break;
      if (place == finish) answer = time[place];
      finished.insert(place);
      for (const Road& road : from[place]) {
        long long arrive = time[place] + road.minutes;
        if (!time.count(road.to) || arrive < time[road.to]) time[road.to] = arrive;
      }
    }
    answers.push_back(integer_value(answer));
  }
  return list(answers);
}
