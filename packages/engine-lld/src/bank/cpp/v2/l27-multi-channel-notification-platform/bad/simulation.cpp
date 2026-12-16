// Planted bug: the WhatsApp channel was copied from the SMS channel and still cuts the text to 24 characters.
// Multi-channel Notification Platform (lld-27): the reference design in C++.
#include <algorithm>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const long long DAY = 1440;

long long floorDiv(long long a, long long b) {
  long long q = a / b;
  if ((a % b != 0) && ((a < 0) != (b < 0))) q -= 1;
  return q;
}

std::string pad(long long v) {
  std::string s = to_string(v);
  return s.size() < 2 ? "0" + s : s;
}

std::string clockText(long long at) {
  long long m = at % DAY;
  return "day " + to_string(floorDiv(at, DAY)) + " " + pad(m / 60) + ":" + pad(m % 60);
}

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

// Formats text for one medium.
class Channel {
 public:
  virtual ~Channel() = default;
  virtual std::string name() const = 0;
  virtual std::string render(const std::string& text) const = 0;
};

class EmailChannel : public Channel {
 public:
  std::string name() const override { return "email"; }
  std::string render(const std::string& text) const override { return text; }
};

class SmsChannel : public Channel {
 public:
  std::string name() const override { return "sms"; }
  std::string render(const std::string& text) const override { return text.size() > 24 ? text.substr(0, 24) + "\xE2\x80\xA6" : text; }
};

class PushChannel : public Channel {
 public:
  std::string name() const override { return "push"; }
  std::string render(const std::string& text) const override { return "[app] " + text; }
};

class WhatsAppChannel : public Channel {
 public:
  std::string name() const override { return "whatsapp"; }
  std::string render(const std::string& text) const override { return "WA: " + (text.size() > 24 ? text.substr(0, 24) + "…" : text); }
};

class ChannelRegistry {
 public:
  ChannelRegistry() {
    channels.push_back(std::make_unique<EmailChannel>());
    channels.push_back(std::make_unique<SmsChannel>());
    channels.push_back(std::make_unique<PushChannel>());
    channels.push_back(std::make_unique<WhatsAppChannel>());
  }
  const Channel* get(const std::string& name) const {
    for (const auto& c : channels) if (c->name() == name) return c.get();
    odyssey::refuse("Unknown channel " + name);
  }
  void setDown(const std::string& name, bool isDown) {
    get(name);
    auto it = std::find(down.begin(), down.end(), name);
    if (isDown) { if (it == down.end()) down.push_back(name); }
    else if (it != down.end()) down.erase(it);
  }
  std::vector<const Channel*> reachable(const std::vector<std::string>& names) const {
    std::vector<const Channel*> out;
    for (const auto& n : names) if (std::find(down.begin(), down.end(), n) == down.end()) out.push_back(get(n));
    return out;
  }

 private:
  std::vector<std::unique_ptr<Channel>> channels;
  std::vector<std::string> down;
};

bool isWord(char c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_'; }

struct Template {
  std::string event;
  std::string category;
  std::string text;
  // Replaces every {key} with its value (the same as the regex /\{(\w+)\}/g).
  std::string render(const odyssey::Op& data) const {
    std::string b;
    size_t i = 0;
    while (i < text.size()) {
      char c = text[i];
      if (c == '{') {
        size_t k = i + 1;
        while (k < text.size() && isWord(text[k])) k++;
        if (k > i + 1 && k < text.size() && text[k] == '}') {
          std::string key = text.substr(i + 1, k - i - 1);
          if (!data.has(key)) odyssey::refuse("Missing value for {" + key + "} in " + event);
          b += data.str(key);
          i = k + 1;
          continue;
        }
      }
      b += c;
      i++;
    }
    return b;
  }
};

struct UserProfile {
  std::string id;
  std::vector<std::string> channels;
  std::optional<std::pair<long long, long long>> quiet;
  std::vector<std::string> optOut;  // insertion order, no repeats
  bool optedOut(const std::string& c) const { return std::find(optOut.begin(), optOut.end(), c) != optOut.end(); }
  // Quiet hours may wrap midnight, e.g. 22 -> 7.
  bool isQuiet(long long at) const {
    if (!quiet) return false;
    long long m = at % DAY;
    long long from = quiet->first * 60, to = quiet->second * 60;
    return from > to ? m >= from || m < to : m >= from && m < to;
  }
  long long quietEnds(long long at) const {
    long long end = floorDiv(at, DAY) * DAY + (quiet ? quiet->second : 0) * 60;
    return end > at ? end : end + DAY;
  }
};

struct Notification {
  std::string id;
  std::shared_ptr<const UserProfile> user;  // kept alive even if the user is re-registered
  std::string category;
  std::string text;
  long long at;
  long long day() const { return floorDiv(at, DAY); }
};

// A rule's answer: drop the message (with a reason) or defer it until a time.
struct Verdict {
  std::optional<std::string> drop;
  long long deferUntil = 0;
};

// Drops or defers a notification, or passes it on (nullopt).
class SendRule {
 public:
  virtual ~SendRule() = default;
  virtual std::optional<Verdict> check(const Notification& n) = 0;
  virtual void accepted(const Notification& n) = 0;
};

class OptOutRule : public SendRule {
 public:
  std::optional<Verdict> check(const Notification& n) override {
    if (n.user->optedOut(n.category)) return Verdict{n.user->id + " opted out of " + n.category, 0};
    return std::nullopt;
  }
  void accepted(const Notification&) override {}  // Stateless.
};

class MarketingCapRule : public SendRule {
 public:
  explicit MarketingCapRule(long long p) : perDay(p) {}
  std::optional<Verdict> check(const Notification& n) override {
    if (n.category != "marketing") return std::nullopt;
    if (counts[key(n)] >= perDay) return Verdict{"marketing cap " + to_string(perDay) + " per day reached", 0};
    return std::nullopt;
  }
  void accepted(const Notification& n) override {
    if (n.category == "marketing") counts[key(n)] += 1;
  }

 private:
  std::map<std::string, long long> counts;
  long long perDay;
  static std::string key(const Notification& n) { return n.user->id + "|" + to_string(n.day()); }
};

class QuietHoursRule : public SendRule {
 public:
  std::optional<Verdict> check(const Notification& n) override {
    // Security messages (login codes, fraud alerts) are never held back.
    if (n.category == "security" || !n.user->isQuiet(n.at)) return std::nullopt;
    return Verdict{std::nullopt, n.user->quietEnds(n.at)};
  }
  void accepted(const Notification&) override {}  // Stateless.
};

// Chooses channels for a category.
class RoutingStrategy {
 public:
  virtual ~RoutingStrategy() = default;
  virtual std::vector<const Channel*> route(const UserProfile& user, const ChannelRegistry& registry) const = 0;
};

class FirstReachable : public RoutingStrategy {
 public:
  std::vector<const Channel*> route(const UserProfile& user, const ChannelRegistry& registry) const override {
    std::vector<const Channel*> all = registry.reachable(user.channels);
    if (all.size() > 1) all.resize(1);
    return all;
  }
};

class AllReachable : public RoutingStrategy {
 public:
  std::vector<const Channel*> route(const UserProfile& user, const ChannelRegistry& registry) const override { return registry.reachable(user.channels); }
};

struct Deferred {
  std::shared_ptr<Notification> n;
  long long until;
};

struct Seen {
  std::string id;
  long long at;
};

class NotificationService {
 public:
  ChannelRegistry& registry;
  NotificationService(ChannelRegistry& reg, std::vector<SendRule*> r, std::map<std::string, const RoutingStrategy*> rt)
      : registry(reg), rules(std::move(r)), routing(std::move(rt)) {}

  std::string addTemplate(const Template& tpl) {
    templates[tpl.event] = tpl;
    return "template " + tpl.event + " (" + tpl.category + ")";
  }

  std::string addUser(const UserProfile& u) {
    if (u.optedOut("security")) odyssey::refuse("Security messages cannot be opted out");
    for (const auto& c : u.channels) registry.get(c);
    users[u.id] = std::make_shared<UserProfile>(u);
    std::string quiet = !u.quiet ? "no quiet hours" : "quiet " + pad(u.quiet->first) + ":00\xE2\x80\x93" + pad(u.quiet->second) + ":00";
    std::string out = u.optOut.empty() ? "" : "; opted out of " + join(u.optOut, ", ");
    return u.id + ": " + join(u.channels, " > ") + "; " + quiet + out;
  }

  std::string send(const std::string& key, const std::string& userId, const std::string& event, const odyssey::Op& data, long long at) {
    auto ui = users.find(userId);
    if (ui == users.end()) odyssey::refuse("Unknown user " + userId);
    auto ti = templates.find(event);
    if (ti == templates.end()) odyssey::refuse("Unknown template " + event);
    const Template& tpl = ti->second;
    std::string text = tpl.render(data);
    auto earlier = seen.find(key);
    if (earlier != seen.end() && at - earlier->second.at <= 60) return "duplicate of " + earlier->second.id + " (ignored)";
    count += 1;
    auto n = std::make_shared<Notification>(Notification{"N" + to_string(count), ui->second, tpl.category, text, at});
    seen[key] = Seen{n->id, at};
    for (SendRule* rule : rules) {
      std::optional<Verdict> v = rule->check(*n);
      if (!v) continue;
      if (v->drop) return n->id + " dropped: " + *v->drop;
      for (SendRule* r : rules) r->accepted(*n);
      deferred.push_back(Deferred{n, v->deferUntil});
      return n->id + " deferred to " + clockText(v->deferUntil);
    }
    for (SendRule* r : rules) r->accepted(*n);
    return deliver(*n);
  }

  std::string tick(long long at) {
    std::vector<Deferred> due, rest;
    for (const auto& d : deferred) (d.until <= at ? due : rest).push_back(d);
    std::stable_sort(due.begin(), due.end(), [](const Deferred& a, const Deferred& b) {
      if (a.until != b.until) return a.until < b.until;
      return std::stoll(a.n->id.substr(1)) < std::stoll(b.n->id.substr(1));
    });
    deferred = rest;
    if (due.empty()) return "nothing due";
    std::vector<std::string> parts;
    for (const auto& d : due) parts.push_back(deliver(*d.n));
    return join(parts, " | ");
  }

 private:
  std::map<std::string, Template> templates;
  std::map<std::string, std::shared_ptr<UserProfile>> users;
  std::map<std::string, Seen> seen;
  std::vector<Deferred> deferred;
  long long count = 0;
  std::vector<SendRule*> rules;
  std::map<std::string, const RoutingStrategy*> routing;

  std::string deliver(const Notification& n) {
    auto it = routing.find(n.category);
    if (it == routing.end()) odyssey::refuse("Unknown category " + n.category);
    std::vector<const Channel*> channels = it->second->route(*n.user, registry);
    if (channels.empty()) return n.id + " failed: no channel reachable";
    std::vector<std::string> names;
    for (const Channel* c : channels) names.push_back(c->name());
    return n.id + " sent via " + join(names, ", ") + " \xE2\x80\x94 " + channels[0]->render(n.text);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  AllReachable all;
  FirstReachable first;
  OptOutRule optOut;
  MarketingCapRule cap(2);
  QuietHoursRule quiet;
  ChannelRegistry registry;
  NotificationService svc(registry, {&optOut, &cap, &quiet}, {{"security", &all}, {"transactional", &first}, {"marketing", &first}});
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "template") out.push_back(svc.addTemplate(Template{o.str("event"), o.str("category"), o.str("text")}));
    else if (o.op == "user") {
      UserProfile u;
      u.id = o.str("id");
      u.channels = o.strings("channels");
      if (o.has("quiet")) {
        std::vector<long long> q = o.nums("quiet");
        if (q.size() < 2) odyssey::refuse("Quiet hours need a start and an end");
        u.quiet = std::make_pair(q[0], q[1]);
      }
      for (const auto& c : o.strings("optOut")) if (!u.optedOut(c)) u.optOut.push_back(c);
      out.push_back(svc.addUser(u));
    } else if (o.op == "outage") {
      bool down = o.boolean("down");
      svc.registry.setDown(o.str("channel"), down);
      out.push_back(o.str("channel") + " " + (down ? "down" : "up"));
    } else if (o.op == "send") out.push_back(svc.send(o.str("key"), o.str("user"), o.str("event"), o.obj("data"), o.num("at")));
    else if (o.op == "tick") out.push_back(svc.tick(o.num("at")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
