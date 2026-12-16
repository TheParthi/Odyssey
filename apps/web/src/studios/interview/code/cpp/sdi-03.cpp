// Moves a person's place past the letters they had not seen yet.
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  std::string page = str(at(input, "start"));
  std::vector<long long> spots;    // where each change really went in
  std::vector<long long> lengths;  // how many letters it added

  for (const Value& request : items(at(input, "requests"))) {
    long long seen = integer(at(request, "seen"));
    long long spot = integer(at(request, "place"));
    std::string add = str(at(request, "add"));
    for (std::size_t i = seen; i < spots.size(); i++) {
      if (spots[i] <= spot) spot += lengths[i];
    }
    page = page.substr(0, spot) + add + page.substr(spot);
    spots.push_back(spot);
    lengths.push_back(static_cast<long long>(add.size()));
    answers.push_back(text(page));
  }
  return list(answers);
}
