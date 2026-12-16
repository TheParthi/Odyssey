// Puts a new post on the home page of every follower at once.
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long show = integer(at(input, "show"));
  std::map<std::string, std::vector<std::string>> fansOf;  // person -> the people who follow them
  std::map<std::string, std::vector<Value>> home;          // person -> the lines on their home page
  for (const Value& pair : items(at(input, "follows"))) {
    std::string fan = str(at(pair, "fan"));
    std::string star = str(at(pair, "star"));
    fansOf[star].push_back(fan);
  }

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    std::string who = str(at(request, "who"));
    std::string words = str(at(request, "words"));
    if (action == "post") {
      std::vector<Value> got;
      for (const std::string& fan : fansOf[who]) {
        std::vector<Value>& page = home[fan];
        page.insert(page.begin(), text(who + ": " + words));
        if (static_cast<long long>(page.size()) > show) page.pop_back();
        got.push_back(text(fan));
      }
      answers.push_back(list(got));
    } else {
      answers.push_back(list(home[who]));
    }
  }
  return list(answers);
}
