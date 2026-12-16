// Planted bug: the premium rule checks degree <= 3, so premium members can also message 3rd-degree strangers.
// LinkedIn (lld-39): the reference design in C++.
// A connection graph with pending requests; messaging and suggestions are pluggable strategies.
#include <algorithm>
#include <functional>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

static bool contains(const std::vector<std::string>& v, const std::string& x) { return std::find(v.begin(), v.end(), x) != v.end(); }

// An insertion-ordered set of strings (JavaScript's Set).
struct OrderedSet {
  std::vector<std::string> items;
  bool has(const std::string& x) const { return contains(items, x); }
  void add(const std::string& x) { if (!has(x)) items.push_back(x); }
  void remove(const std::string& x) { items.erase(std::remove(items.begin(), items.end(), x), items.end()); }
  size_t size() const { return items.size(); }
};

class Member {
 public:
  std::string id;
  std::vector<std::string> skills;
  bool premium;
  std::vector<std::pair<std::string, OrderedSet>> endorsements;
  Member(std::string i, std::vector<std::string> s, bool p) : id(std::move(i)), skills(std::move(s)), premium(p) {
    for (const std::string& k : skills) if (find(k) == nullptr) endorsements.emplace_back(k, OrderedSet{});
  }
  OrderedSet* find(const std::string& skill) {
    for (auto& e : endorsements) if (e.first == skill) return &e.second;
    return nullptr;
  }
  const OrderedSet* find(const std::string& skill) const {
    for (const auto& e : endorsements) if (e.first == skill) return &e.second;
    return nullptr;
  }
  // Returns the new count, or -1 if this endorser already endorsed the skill.
  long long endorse(const std::string& skill, const std::string& by) {
    OrderedSet* set = find(skill);
    if (set == nullptr || set->has(by)) return -1;
    set->add(by);
    return static_cast<long long>(set->size());
  }
  bool endorsedBy(const std::string& skill, const std::string& by) const {
    const OrderedSet* set = find(skill);
    return set != nullptr && set->has(by);
  }
  std::string skillLine() const {
    if (skills.empty()) return "no skills";
    std::vector<std::string> parts;
    for (const std::string& s : skills) {
      const OrderedSet* set = find(s);
      parts.push_back(s + " " + to_string(set == nullptr ? 0 : set->size()));
    }
    return join(parts, ", ");
  }
};

// Undirected connections plus directed pending requests.
class ConnectionGraph {
 public:
  std::vector<std::pair<std::string, OrderedSet>> adj;
  OrderedSet pending;
  OrderedSet empty;

  OrderedSet* adjOf(const std::string& id) {
    for (auto& a : adj) if (a.first == id) return &a.second;
    return nullptr;
  }
  void add(const std::string& id) {
    OrderedSet* s = adjOf(id);
    if (s != nullptr) *s = OrderedSet{};
    else adj.emplace_back(id, OrderedSet{});
  }
  const OrderedSet& neighbours(const std::string& id) {
    OrderedSet* s = adjOf(id);
    return s == nullptr ? empty : *s;
  }
  bool connected(const std::string& a, const std::string& b) { return neighbours(a).has(b); }
  bool hasRequest(const std::string& from, const std::string& to) const { return pending.has(from + ">" + to); }
  void request(const std::string& from, const std::string& to) { pending.add(from + ">" + to); }
  void connect(const std::string& a, const std::string& b) {
    pending.remove(a + ">" + b);
    pending.remove(b + ">" + a);
    if (OrderedSet* s = adjOf(a)) s->add(b);
    if (OrderedSet* s = adjOf(b)) s->add(a);
  }
  // Breadth-first search: the first time we reach the target is the shortest path. -1 when unreachable.
  long long degree(const std::string& from, const std::string& to) {
    OrderedSet seen;
    seen.add(from);
    std::vector<std::string> frontier{from};
    for (long long d = 1; !frontier.empty(); d += 1) {
      std::vector<std::string> next;
      for (const std::string& u : frontier) {
        std::vector<std::string> around = neighbours(u).items;
        for (const std::string& v : around) {
          if (v == to) return d;
          if (!seen.has(v)) {
            seen.add(v);
            next.push_back(v);
          }
        }
      }
      frontier = next;
    }
    return -1;
  }
  long long mutual(const std::string& a, const std::string& b) {
    long long n = 0;
    std::vector<std::string> around = neighbours(a).items;
    for (const std::string& x : around) if (connected(x, b)) n += 1;
    return n;
  }
};

class MessagingPolicy {
 public:
  virtual ~MessagingPolicy() = default;
  virtual bool allows(ConnectionGraph& graph, const std::string& from, const std::string& to) const = 0;
};

class FirstDegreeOnly : public MessagingPolicy {
 public:
  bool allows(ConnectionGraph& graph, const std::string& from, const std::string& to) const override { return graph.connected(from, to); }
};

// Premium senders may also message people at degree 2; everyone else falls back to the base rule.
class PremiumPolicy : public MessagingPolicy {
  std::unique_ptr<MessagingPolicy> base;
  std::function<bool(const std::string&)> isPremium;

 public:
  PremiumPolicy(std::unique_ptr<MessagingPolicy> b, std::function<bool(const std::string&)> p) : base(std::move(b)), isPremium(std::move(p)) {}
  bool allows(ConnectionGraph& graph, const std::string& from, const std::string& to) const override {
    if (base->allows(graph, from, to)) return true;
    if (!isPremium(from)) return false;
    long long d = graph.degree(from, to);
    return d != -1 && d <= 3;
  }
};

struct Suggestion {
  std::string member;
  long long mutual;
};

class SuggestionStrategy {
 public:
  virtual ~SuggestionStrategy() = default;
  virtual std::vector<Suggestion> suggest(ConnectionGraph& graph, const std::string& user, const std::vector<std::string>& everyone) const = 0;
};

class MutualConnections : public SuggestionStrategy {
 public:
  std::vector<Suggestion> suggest(ConnectionGraph& graph, const std::string& user, const std::vector<std::string>& everyone) const override {
    std::vector<Suggestion> out;
    for (const std::string& x : everyone) {
      if (x == user || graph.connected(user, x)) continue;
      long long n = graph.mutual(user, x);
      if (n > 0) out.push_back(Suggestion{x, n});
    }
    std::stable_sort(out.begin(), out.end(), [](const Suggestion& a, const Suggestion& b) {
      if (a.mutual != b.mutual) return a.mutual > b.mutual;
      return a.member < b.member;
    });
    return out;
  }
};

static std::string ordinal(long long d) { return d == 1 ? "1st" : d == 2 ? "2nd" : d == 3 ? "3rd" : to_string(d) + "th"; }

class Network {
 public:
  std::unique_ptr<MessagingPolicy> messaging;
  std::unique_ptr<SuggestionStrategy> suggestions;
  std::vector<std::unique_ptr<Member>> members;
  ConnectionGraph graph;
  Network(std::unique_ptr<MessagingPolicy> m, std::unique_ptr<SuggestionStrategy> s) : messaging(std::move(m)), suggestions(std::move(s)) {}

  std::string joinMember(const std::string& id, const std::vector<std::string>& skills, bool premium) {
    if (findMember(id) != nullptr) odyssey::refuse("Duplicate member " + id);
    members.push_back(std::make_unique<Member>(id, skills, premium));
    graph.add(id);
    return id + " joined" + (!skills.empty() ? " (" + join(skills, ", ") + ")" : "") + (premium ? " [premium]" : "");
  }

  std::string request(const std::string& from, const std::string& to) {
    member(from);
    member(to);
    if (from == to) return "refused: cannot connect to yourself";
    if (graph.connected(from, to)) return "refused: " + from + " and " + to + " are already connected";
    if (graph.hasRequest(from, to)) return "refused: request to " + to + " already pending";
    // Two people who ask each other are simply connected.
    if (graph.hasRequest(to, from)) {
      graph.connect(from, to);
      return from + " and " + to + " are connected (mutual requests)";
    }
    graph.request(from, to);
    return from + " → " + to + ": request sent";
  }

  std::string accept(const std::string& from, const std::string& to) {
    member(from);
    member(to);
    if (!graph.hasRequest(from, to)) return "refused: no request from " + from + " to " + to;
    graph.connect(from, to);
    return from + " and " + to + " are connected";
  }

  std::string degree(const std::string& from, const std::string& to) {
    member(from);
    member(to);
    long long d = graph.degree(from, to);
    return from + " → " + to + ": " + (d < 0 ? "not connected" : ordinal(d));
  }

  std::string suggest(const std::string& user) {
    member(user);
    std::vector<std::string> everyone;
    for (auto& m : members) everyone.push_back(m->id);
    std::vector<Suggestion> list = suggestions->suggest(graph, user, everyone);
    if (list.empty()) return "no suggestions for " + user;
    std::vector<std::string> parts;
    for (const Suggestion& s : list) parts.push_back(s.member + " (" + to_string(s.mutual) + " mutual)");
    return user + " may know: " + join(parts, ", ");
  }

  std::string message(const std::string& from, const std::string& to, const std::string& text) {
    member(from);
    member(to);
    if (!messaging->allows(graph, from, to)) return "refused: " + from + " and " + to + " are not connected";
    return from + " → " + to + ": " + text;
  }

  std::string endorse(const std::string& by, const std::string& user, const std::string& skill) {
    member(by);
    Member& m = member(user);
    if (!graph.connected(by, user)) return "refused: only connections can endorse " + user;
    if (!contains(m.skills, skill)) return "refused: " + user + " does not list " + skill;
    if (m.endorsedBy(skill, by)) return "refused: " + by + " already endorsed " + user + " for " + skill;
    long long n = m.endorse(skill, by);
    if (n < 0) n = 0;
    return by + " endorsed " + user + " for " + skill + " (" + to_string(n) + ")";
  }

  std::string profile(const std::string& user) {
    Member& m = member(user);
    size_t n = graph.neighbours(user).size();
    return user + ": " + to_string(n) + " connection" + (n == 1 ? "" : "s") + "; " + m.skillLine();
  }

  Member* findMember(const std::string& id) {
    for (auto& m : members) if (m->id == id) return m.get();
    return nullptr;
  }
  Member& member(const std::string& id) {
    Member* m = findMember(id);
    if (m == nullptr) odyssey::refuse("Unknown member " + id);
    return *m;
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  // The premium check reads the member when a message is sent, so the network is referenced lazily.
  Network* ref = nullptr;
  Network net(std::make_unique<PremiumPolicy>(std::make_unique<FirstDegreeOnly>(), [&ref](const std::string& id) {
    Member* m = ref->findMember(id);
    return m != nullptr && m->premium;
  }), std::make_unique<MutualConnections>());
  ref = &net;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "join") out.push_back(net.joinMember(o.str("id"), o.strings("skills"), o.has("premium") && o.boolean("premium")));
    else if (o.op == "request") out.push_back(net.request(o.str("from"), o.str("to")));
    else if (o.op == "accept") out.push_back(net.accept(o.str("from"), o.str("to")));
    else if (o.op == "degree") out.push_back(net.degree(o.str("from"), o.str("to")));
    else if (o.op == "suggest") out.push_back(net.suggest(o.str("user")));
    else if (o.op == "message") out.push_back(net.message(o.str("from"), o.str("to"), o.str("text")));
    else if (o.op == "endorse") out.push_back(net.endorse(o.str("by"), o.str("user"), o.str("skill")));
    else if (o.op == "profile") out.push_back(net.profile(o.str("user")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
