// Works out the new tokens only when a customer asks.
#include <algorithm>
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long most = integer(at(input, "most"));
  long long every = integer(at(input, "every"));
  std::map<std::string, long long> tokens;  // customer -> tokens left
  std::map<std::string, long long> looked;  // customer -> the second we last looked

  for (const Value& request : items(at(input, "requests"))) {
    std::string who = str(at(request, "who"));
    long long second = integer(at(request, "second"));
    long long left = most;
    if (tokens.count(who)) {
      long long given = second / every - looked[who] / every;
      left = std::min(most, tokens[who] + given);
    }
    bool allowed = left > 0;
    if (allowed) left = left - 1;
    tokens[who] = left;
    looked[who] = second;
    answers.push_back(boolean_value(allowed));
  }
  return list(answers);
}
