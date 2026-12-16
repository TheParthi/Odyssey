// A hold counts only until its minute has come.
#include <map>
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

struct Hold {
  std::string who;
  long long until;
};

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long keep = integer(at(input, "keep"));
  std::map<std::string, Hold> holds;  // seat -> who holds it, and until when
  std::set<std::string> sold;         // seats that are paid

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    long long minute = integer(at(request, "minute"));
    std::string who = str(at(request, "who"));
    std::string seat = str(at(request, "seat"));
    bool counts = holds.count(seat) && minute < holds[seat].until;
    if (action == "hold") {
      if (sold.count(seat) || counts) {
        answers.push_back(text("taken"));
      } else {
        holds[seat] = {who, minute + keep};
        answers.push_back(text("held"));
      }
    } else if (counts && holds[seat].who == who) {
      sold.insert(seat);
      holds.erase(seat);
      answers.push_back(text("sold"));
    } else {
      answers.push_back(text("too late"));
    }
  }
  return list(answers);
}
