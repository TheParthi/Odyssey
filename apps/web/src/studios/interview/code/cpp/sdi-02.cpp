// Every failed try costs one wait, and the waits grow.
#include <algorithm>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long firstWait = integer(at(input, "firstWait"));
  long long longestWait = integer(at(input, "longestWait"));
  long long tries = integer(at(input, "tries"));

  for (const Value& request : items(at(input, "requests"))) {
    long long time = integer(at(request, "second"));
    long long fails = integer(at(request, "fails"));
    if (fails >= tries) {
      answers.push_back(integer_value(-1));
      continue;
    }
    long long wait = firstWait;
    for (long long failed = 1; failed <= fails; failed++) {
      time += wait;
      wait = std::min(wait * 2, longestWait);
    }
    answers.push_back(integer_value(time));
  }
  return list(answers);
}
