// Rings once for each busy time that lasts too long.
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long above = integer(at(input, "above"));
  long long minutes = integer(at(input, "minutes"));
  std::map<std::string, long long> since;  // computer -> when its busy time began
  std::set<std::string> told;              // computers Ana already knows about

  for (const Value& request : items(at(input, "requests"))) {
    std::string computer = str(at(request, "computer"));
    long long minute = integer(at(request, "minute"));
    long long busy = integer(at(request, "busy"));
    if (busy <= above) {
      since.erase(computer);
      told.erase(computer);
      answers.push_back(text("fine"));
      continue;
    }
    if (!since.count(computer)) since[computer] = minute;
    long long lasted = minute - since[computer];
    if (lasted < minutes) {
      answers.push_back(text("watch"));
    } else if (told.count(computer)) {
      answers.push_back(text("told"));
    } else {
      told.insert(computer);
      answers.push_back(text("alarm"));
    }
  }
  return list(answers);
}
