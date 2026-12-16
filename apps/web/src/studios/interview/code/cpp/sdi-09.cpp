// Writes the best words under every beginning before anyone asks.
#include <algorithm>
#include <map>
#include <string>
#include <utility>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long show = integer(at(input, "show"));
  std::vector<std::pair<long long, std::string>> ordered;  // minus the times, and the word
  for (const Value& entry : items(at(input, "words"))) {
    ordered.push_back({-integer(at(entry, "times")), str(at(entry, "word"))});
  }
  // The smallest number comes first, so the most searched word does.
  std::sort(ordered.begin(), ordered.end());
  std::map<std::string, std::vector<Value>> best;  // beginning -> its best words
  for (const auto& entry : ordered) {
    const std::string& word = entry.second;
    for (std::size_t end = 1; end <= word.size(); end++) {
      std::vector<Value>& found = best[word.substr(0, end)];
      if (static_cast<long long>(found.size()) < show) found.push_back(text(word));
    }
  }

  for (const Value& request : items(at(input, "requests"))) {
    std::string typed = str(at(request, "typed"));
    if (best.count(typed)) answers.push_back(list(best[typed]));
    else answers.push_back(list());
  }
  return list(answers);
}
