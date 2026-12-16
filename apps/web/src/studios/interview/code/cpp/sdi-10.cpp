// Writes a comment, then everything under it, then the next one.
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

void write(const std::string& parent, int level, std::vector<Value>& page, std::map<std::string, std::string>& wordsOf, std::map<std::string, std::vector<std::string>>& repliesTo) {
  for (const std::string& reply : repliesTo[parent]) {
    page.push_back(text(std::string(level, '-') + wordsOf[reply]));
    write(reply, level + 1, page, wordsOf, repliesTo);
  }
}

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::map<std::string, std::string> wordsOf;                 // comment -> what it says
  std::map<std::string, std::vector<std::string>> repliesTo;  // comment -> its direct replies

  for (const Value& request : items(at(input, "requests"))) {
    std::string name = str(at(request, "name"));
    std::string under = str(at(request, "under"));
    std::string words = str(at(request, "words"));
    wordsOf[name] = words;
    repliesTo[under].push_back(name);
    std::vector<Value> page;
    write("", 0, page, wordsOf, repliesTo);
    answers.push_back(list(page));
  }
  return list(answers);
}
