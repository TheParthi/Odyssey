// Goes down at once, and up one size at a time.
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::vector<std::string> names;  // the sizes, the smallest first
  std::vector<long long> needed;   // the speed each one needs
  for (const Value& entry : items(at(input, "sizes"))) {
    names.push_back(str(at(entry, "name")));
    needed.push_back(integer(at(entry, "needs")));
  }
  std::size_t now = 0;  // the place of the size we are at

  for (const Value& request : items(at(input, "requests"))) {
    long long speed = integer(at(request, "speed"));
    std::size_t fits = 0;
    while (fits + 1 < names.size() && needed[fits + 1] <= speed) fits++;
    if (fits < now) now = fits;
    else if (fits > now) now++;
    answers.push_back(text(names[now]));
  }
  return list(answers);
}
