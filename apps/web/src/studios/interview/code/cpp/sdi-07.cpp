// Keeps each text with the minute it runs out.
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::map<std::string, std::string> texts;  // code -> text
  std::map<std::string, long long> ends;     // code -> the minute it runs out, or -1 for never

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    long long minute = integer(at(request, "minute"));
    std::string value = str(at(request, "value"));
    long long keep = integer(at(request, "keep"));
    if (action == "save") {
      std::string code = "p" + std::to_string(texts.size() + 1);
      texts[code] = value;
      ends[code] = keep == 0 ? -1 : minute + keep;
      answers.push_back(text(code));
    } else if (texts.count(value) && (ends[value] == -1 || minute < ends[value])) {
      answers.push_back(text(texts[value]));
    } else {
      answers.push_back(text("gone"));
    }
  }
  return list(answers);
}
