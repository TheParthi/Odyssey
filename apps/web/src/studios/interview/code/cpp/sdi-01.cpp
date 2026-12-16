// Turns a number into letters, then finds the long address again.
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::string letters = str(at(input, "letters"));
  long long next = integer(at(input, "first"));
  std::map<std::string, std::string> addressOf;  // code -> long address
  std::map<std::string, std::string> codeOf;     // long address -> code

  for (const Value& request : items(at(input, "requests"))) {
    std::string action = str(at(request, "action"));
    std::string value = str(at(request, "value"));
    if (action == "open") {
      answers.push_back(text(addressOf.count(value) ? addressOf[value] : "not found"));
    } else if (codeOf.count(value)) {
      answers.push_back(text(codeOf[value]));
    } else {
      long long left = next;
      std::string code;
      do {
        code = letters[left % 62] + code;
        left = left / 62;
      } while (left > 0);
      next = next + 1;
      addressOf[code] = value;
      codeOf[value] = code;
      answers.push_back(text(code));
    }
  }
  return list(answers);
}
