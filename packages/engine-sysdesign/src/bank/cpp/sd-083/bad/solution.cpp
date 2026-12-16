// Planted bug: the majority side is led by its lowest id instead of its highest.
// sd-083 Majority side after a partition: connected components, the side with a strict majority, its highest id leads.
#include <algorithm>
#include <deque>
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<long long> nodes;
  for (const Value& x : odyssey::items(odyssey::at(input, "nodes"))) nodes.push_back(odyssey::integer(x));
  std::sort(nodes.begin(), nodes.end());
  if (std::set<long long>(nodes.begin(), nodes.end()).size() != nodes.size()) odyssey::refuse("Node ids must be unique");
  std::map<long long, std::vector<long long>> adj;
  for (long long n : nodes) adj[n];
  for (const Value& link : odyssey::items(odyssey::at(input, "links"))) {
    long long a = odyssey::integer(odyssey::items(link).at(0));
    long long b = odyssey::integer(odyssey::items(link).at(1));
    if (!adj.count(a) || !adj.count(b)) odyssey::refuse("Link " + std::to_string(a) + "–" + std::to_string(b) + " names an unknown node");
    adj[a].push_back(b);
    adj[b].push_back(a);
  }
  std::set<long long> seen;
  Value components = odyssey::list();
  std::vector<long long> majority;
  bool found = false;
  for (long long s : nodes) {
    if (seen.count(s)) continue;
    std::vector<long long> comp;
    std::deque<long long> queue{s};
    seen.insert(s);
    while (!queue.empty()) {
      long long x = queue.front();
      queue.pop_front();
      comp.push_back(x);
      for (long long y : adj[x]) if (seen.insert(y).second) queue.push_back(y);
    }
    std::sort(comp.begin(), comp.end());
    Value c = odyssey::list();
    for (long long x : comp) c.items.push_back(odyssey::integer_value(x));
    components.items.push_back(c);
    if (!found && comp.size() * 2 > nodes.size()) { found = true; majority = comp; }
  }
  Value maj = odyssey::null_value();
  Value leader = odyssey::null_value();
  if (found) {
    maj = odyssey::list();
    for (long long x : majority) maj.items.push_back(odyssey::integer_value(x));
    leader = odyssey::integer_value(majority.front());
  }
  return odyssey::obj({{"components", components}, {"majority", maj}, {"leader", leader}});
}
