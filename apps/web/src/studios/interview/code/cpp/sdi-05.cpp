// Looks only in the person's map square and the eight around it.
#include <algorithm>
#include <map>
#include <string>
#include <utility>
#include <vector>
#include "odyssey.hpp"
using namespace odyssey;

struct Place {
  std::string name;
  long long x;
  long long y;
};

Value solve(const Value& input) {
  std::vector<Value> answers;
  long long square = integer(at(input, "square"));
  std::map<std::pair<long long, long long>, std::vector<Place>> inSquare;  // square -> its places
  for (const Value& place : items(at(input, "places"))) {
    std::string name = str(at(place, "name"));
    long long x = integer(at(place, "x"));
    long long y = integer(at(place, "y"));
    inSquare[{x / square, y / square}].push_back({name, x, y});
  }

  for (const Value& request : items(at(input, "requests"))) {
    long long x = integer(at(request, "x"));
    long long y = integer(at(request, "y"));
    long long far = integer(at(request, "far"));
    std::vector<std::pair<long long, std::string>> near;  // distance and name
    for (long long c = x / square - 1; c <= x / square + 1; c++) {
      for (long long r = y / square - 1; r <= y / square + 1; r++) {
        auto found = inSquare.find({c, r});
        if (found == inSquare.end()) continue;
        for (const Place& place : found->second) {
          long long way = (place.x - x) * (place.x - x) + (place.y - y) * (place.y - y);
          if (way <= far * far) near.push_back({way, place.name});
        }
      }
    }
    std::sort(near.begin(), near.end());
    std::vector<Value> names;
    for (const auto& entry : near) names.push_back(text(entry.second));
    answers.push_back(list(names));
  }
  return list(answers);
}
