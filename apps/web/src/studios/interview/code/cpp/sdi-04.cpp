// Counts the plays, then puts the songs in order.
#include <algorithm>
#include <map>
#include <string>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long top = integer(at(input, "top"));
  std::map<std::string, long long> plays;  // song -> number of plays

  for (const Value& request : items(at(input, "requests"))) {
    std::string song = str(at(request, "song"));
    plays[song] += 1;
    std::vector<std::string> songs;
    for (const auto& entry : plays) songs.push_back(entry.first);
    std::sort(songs.begin(), songs.end(), [&](const std::string& a, const std::string& b) {
      if (plays[a] != plays[b]) return plays[a] > plays[b];
      return a < b;
    });
    std::vector<Value> chart;
    for (const std::string& name : songs) {
      if (static_cast<long long>(chart.size()) < top) chart.push_back(text(name));
    }
    answers.push_back(list(chart));
  }
  return list(answers);
}
