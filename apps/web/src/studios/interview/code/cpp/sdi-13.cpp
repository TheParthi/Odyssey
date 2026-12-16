// Cuts a file into blocks and sends only those never sent before.
#include <set>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::size_t size = integer(at(input, "size"));
  std::set<std::string> sent;  // every block that was ever sent

  for (const Value& request : items(at(input, "requests"))) {
    std::string content = str(at(request, "content"));
    std::vector<Value> send;
    for (std::size_t from = 0; from < content.size(); from += size) {
      std::string block = content.substr(from, size);
      if (!sent.count(block)) {
        sent.insert(block);
        send.push_back(text(block));
      }
    }
    answers.push_back(list(send));
  }
  return list(answers);
}
