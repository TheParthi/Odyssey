// Planted bug: the AllOf filter accepts a message when any one attribute matches, not all of them.
// Pub Sub System (lld-42): the reference design in C++.
// Each subscription has its own queue; one message in flight; three failed attempts dead-letter it.
#include <algorithm>
#include <deque>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

const long long MAX_ATTEMPTS = 3;

// An attribute value, tagged by its JSON kind so "1" and 1 stay different (as with JS ===).
struct AttrValue {
  bool present = false;
  odyssey::Value::Kind kind = odyssey::Value::Null;
  string text;
  bool operator==(const AttrValue& o) const { return present && o.present && kind == o.kind && text == o.text; }
};

AttrValue toAttr(const odyssey::Value* v) {
  AttrValue a;
  if (v == nullptr) return a;
  a.present = true;
  a.kind = v->kind;
  if (v->kind == odyssey::Value::Str) a.text = v->s;
  else if (v->kind == odyssey::Value::Int) a.text = to_string(v->i);
  else if (v->kind == odyssey::Value::Bool) a.text = v->b ? "true" : "false";
  else if (v->kind == odyssey::Value::Real) a.text = to_string(v->d);
  return a;
}

class Message {
 public:
  string id, topic, body;
  std::vector<std::pair<string, AttrValue>> attrs;
  AttrValue attr(const string& key) const {
    for (const auto& a : attrs)
      if (a.first == key) return a.second;
    return AttrValue{};
  }
};

class MessageFilter {
 public:
  virtual ~MessageFilter() = default;
  virtual bool matches(const Message& m) const = 0;
  virtual string describe() const = 0;
};

class AcceptAll : public MessageFilter {
 public:
  bool matches(const Message&) const override { return true; }
  string describe() const override { return "all messages"; }
};

class AttributeFilter : public MessageFilter {
 public:
  AttributeFilter(string k, AttrValue v) : key(std::move(k)), value(std::move(v)) {}
  bool matches(const Message& m) const override { return m.attr(key) == value; }
  string describe() const override { return "only " + condition(); }
  // The key=value this filter checks.
  string condition() const { return key + "=" + value.text; }

 private:
  string key;
  AttrValue value;
};

// Composite: a message passes only when every part matches.
class AllOf : public MessageFilter {
 public:
  explicit AllOf(std::vector<std::unique_ptr<AttributeFilter>> p) : parts(std::move(p)) {}
  bool matches(const Message& m) const override {
    for (const auto& p : parts)
      if (p->matches(m)) return true;
    return false;
  }
  string describe() const override {
    string b = "only ";
    for (size_t i = 0; i < parts.size(); i++) {
      if (i > 0) b += " and ";
      b += parts[i]->condition();
    }
    return b;
  }

 private:
  std::vector<std::unique_ptr<AttributeFilter>> parts;
};

class DeadLetterQueue {
 public:
  void add(const string& sub, const Message* msg) { items.emplace_back(sub, msg); }
  string list() const {
    if (items.empty()) return "dead letters: none";
    string b = "dead letters: ";
    for (size_t i = 0; i < items.size(); i++) {
      if (i > 0) b += ", ";
      b += items[i].first + "/" + items[i].second->id + " \"" + items[i].second->body + "\"";
    }
    return b;
  }

 private:
  std::vector<std::pair<string, const Message*>> items;
};

class Subscription {
 public:
  string name, topic;
  std::unique_ptr<MessageFilter> filter;
  Subscription(string n, string t, std::unique_ptr<MessageFilter> f) : name(std::move(n)), topic(std::move(t)), filter(std::move(f)) {}

  bool offer(const Message* m) {
    if (!filter->matches(*m)) return false;
    queue.push_back(m);
    return true;
  }
  string pull() {
    if (inFlight != nullptr) return "refused: " + name + " must ack or nack " + inFlight->id + " first";
    if (queue.empty()) return name + ": nothing to pull";
    const Message* m = queue.front();
    queue.pop_front();
    long long n = attempts[m->id] + 1;
    attempts[m->id] = n;
    inFlight = m;
    return name + " ← " + m->id + " \"" + m->body + "\" (attempt " + to_string(n) + ")";
  }
  string ack() {
    const Message* m = inFlight;
    if (m == nullptr) return "refused: " + name + " has nothing in flight";
    inFlight = nullptr;
    acked += 1;
    return name + " acked " + m->id;
  }
  string nack(DeadLetterQueue& dlq) {
    const Message* m = inFlight;
    if (m == nullptr) return "refused: " + name + " has nothing in flight";
    inFlight = nullptr;
    long long n = attempts[m->id];
    if (n >= MAX_ATTEMPTS) {
      dlq.add(name, m);
      dead += 1;
      return name + " nacked " + m->id + "; dead-lettered after " + to_string(n) + " attempts";
    }
    // Back to the head, not the tail, so this subscription still sees messages in publish order.
    queue.push_front(m);
    return name + " nacked " + m->id + "; redeliver (attempt " + to_string(n) + " of " + to_string(MAX_ATTEMPTS) + ")";
  }
  long long undelivered() const { return static_cast<long long>(queue.size()) + (inFlight == nullptr ? 0 : 1); }
  string stats() const {
    return name + ": " + to_string(queue.size()) + " queued, " + (inFlight == nullptr ? "0" : "1") + " in flight, " + to_string(acked) + " acked, " + to_string(dead) + " dead-lettered";
  }

 private:
  std::deque<const Message*> queue;
  const Message* inFlight = nullptr;
  std::map<string, long long> attempts;
  long long acked = 0;
  long long dead = 0;
};

class Topic {
 public:
  string name;
  std::vector<Subscription*> subscribers;
  explicit Topic(string n) : name(std::move(n)) {}
  std::vector<string> append(std::unique_ptr<Message> m) {
    log.push_back(std::move(m));
    const Message* msg = log.back().get();
    std::vector<string> to;
    for (Subscription* s : subscribers)
      if (s->offer(msg)) to.push_back(s->name);
    return to;
  }
  const std::vector<std::unique_ptr<Message>>& retained() const { return log; }

 private:
  std::vector<std::unique_ptr<Message>> log;
};

class Broker {
 public:
  string createTopic(const string& name) {
    if (topics.count(name)) return "refused: topic " + name + " exists";
    topics[name] = std::make_unique<Topic>(name);
    return "topic " + name + " created";
  }
  // filter is nullptr for "all messages"; filters, when not nullptr, must all match.
  string subscribe(const string& name, const string& topicName, const odyssey::Op* filter, const std::vector<odyssey::Op>* filters, bool fromStart) {
    Topic& t = topic(topicName);
    if (subs.count(name)) return "refused: subscription " + name + " exists";
    std::unique_ptr<MessageFilter> f;
    if (filters != nullptr) {
      if (filters->empty()) odyssey::refuse("A filter list needs at least one filter");
      std::vector<std::unique_ptr<AttributeFilter>> parts;
      for (const odyssey::Op& x : *filters) parts.push_back(std::make_unique<AttributeFilter>(x.str("key"), toAttr(x.raw("value"))));
      f = std::make_unique<AllOf>(std::move(parts));
    } else if (filter == nullptr) f = std::make_unique<AcceptAll>();
    else f = std::make_unique<AttributeFilter>(filter->str("key"), toAttr(filter->raw("value")));
    owned.push_back(std::make_unique<Subscription>(name, topicName, std::move(f)));
    Subscription* s = owned.back().get();
    long long replayed = 0;
    if (fromStart)
      for (const auto& m : t.retained())
        if (s->offer(m.get())) replayed += 1;
    t.subscribers.push_back(s);
    subs[name] = s;
    return name + " subscribed to " + topicName + " (" + s->filter->describe() + ")" + (fromStart ? "; replayed " + to_string(replayed) : "");
  }
  string publish(const string& topicName, const string& body, const odyssey::Value* attrs) {
    Topic& t = topic(topicName);
    seq += 1;
    auto m = std::make_unique<Message>();
    m->id = "m" + to_string(seq);
    m->topic = topicName;
    m->body = body;
    if (attrs != nullptr && attrs->kind == odyssey::Value::Object)
      for (const auto& f : attrs->fields) m->attrs.emplace_back(f.first, toAttr(f.second.kind == odyssey::Value::Null ? nullptr : &f.second));
    std::vector<string> to = t.append(std::move(m));
    string list;
    for (size_t i = 0; i < to.size(); i++) list += (i > 0 ? ", " : "") + to[i];
    return "m" + to_string(seq) + " on " + topicName + " → " + (to.empty() ? string("no subscribers") : list);
  }
  string unsubscribe(const string& name) {
    Subscription& s = sub(name);
    Topic& t = topic(s.topic);
    t.subscribers.erase(std::find(t.subscribers.begin(), t.subscribers.end(), &s));
    subs.erase(name);
    return name + " unsubscribed (" + to_string(s.undelivered()) + " undelivered dropped)";
  }
  Subscription& sub(const string& name) {
    auto it = subs.find(name);
    if (it == subs.end()) odyssey::refuse("Unknown subscription " + name);
    return *it->second;
  }
  DeadLetterQueue& deadLetters() { return dlq; }
  Topic& topic(const string& name) {
    auto it = topics.find(name);
    if (it == topics.end()) odyssey::refuse("Unknown topic " + name);
    return *it->second;
  }

 private:
  std::map<string, std::unique_ptr<Topic>> topics;
  std::map<string, Subscription*> subs;
  std::vector<std::unique_ptr<Subscription>> owned;
  DeadLetterQueue dlq;
  long long seq = 0;
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  Broker b;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "topic") out.push_back(b.createTopic(o.str("name")));
    else if (o.op == "subscribe") {
      bool fromStart = o.has("fromStart") && o.boolean("fromStart");
      std::vector<odyssey::Op> filters;
      if (o.has("filters")) filters = o.objs("filters");
      const std::vector<odyssey::Op>* list = o.has("filters") ? &filters : nullptr;
      if (o.has("filter")) {
        odyssey::Op f = o.obj("filter");
        out.push_back(b.subscribe(o.str("sub"), o.str("topic"), &f, list, fromStart));
      } else out.push_back(b.subscribe(o.str("sub"), o.str("topic"), nullptr, list, fromStart));
    } else if (o.op == "publish") out.push_back(b.publish(o.str("topic"), o.str("body"), o.raw("attrs")));
    else if (o.op == "pull") out.push_back(b.sub(o.str("sub")).pull());
    else if (o.op == "ack") out.push_back(b.sub(o.str("sub")).ack());
    else if (o.op == "nack") out.push_back(b.sub(o.str("sub")).nack(b.deadLetters()));
    else if (o.op == "unsubscribe") out.push_back(b.unsubscribe(o.str("sub")));
    else if (o.op == "stats") out.push_back(b.sub(o.str("sub")).stats());
    else if (o.op == "dlq") out.push_back(b.deadLetters().list());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
