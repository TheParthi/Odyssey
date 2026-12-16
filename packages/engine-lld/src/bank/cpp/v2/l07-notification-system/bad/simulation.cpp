// Planted bug: the WhatsApp channel checks the SMS phone number, so it claims to reach users with no WhatsApp number.
// Notification System (lld-07): the reference design in C++.
// Each channel knows how to reach a recipient; the service picks working channels by preference.
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Recipient {
  bool optedOut = false;
  std::string id;
  std::map<std::string, std::string> contact;  // channel name -> address, only where reachable
  std::vector<std::string> prefer;
};

// One way of reaching a recipient.
class Channel {
 public:
  virtual ~Channel() = default;
  virtual std::string name() const = 0;
  virtual bool canReach(const Recipient& r) const = 0;
  virtual std::string deliver(const Recipient& r, const std::string& text) const = 0;

 protected:
  static std::string address(const Recipient& r, const std::string& key) {
    auto it = r.contact.find(key);
    return it == r.contact.end() ? "" : it->second;
  }
};

class EmailChannel : public Channel {
 public:
  std::string name() const override { return "email"; }
  bool canReach(const Recipient& r) const override { return r.contact.count("email") > 0; }
  std::string deliver(const Recipient& r, const std::string& text) const override { return "email " + address(r, "email") + ": " + text; }
};

// Length in JavaScript terms (UTF-16 code units) of UTF-8 text, and its first `units` units.
size_t jsLength(const std::string& s) {
  size_t n = 0;
  for (size_t i = 0; i < s.size(); i++) {
    unsigned char c = static_cast<unsigned char>(s[i]);
    if ((c & 0xC0) == 0x80) continue;
    n += c >= 0xF0 ? 2 : 1;
  }
  return n;
}
std::string jsSlice(const std::string& s, size_t units) {
  size_t n = 0, i = 0;
  while (i < s.size()) {
    unsigned char c = static_cast<unsigned char>(s[i]);
    size_t len = c < 0x80 ? 1 : c < 0xE0 ? 2 : c < 0xF0 ? 3 : 4;
    size_t u = len == 4 ? 2 : 1;
    if (n + u > units) break;
    n += u;
    i += len;
  }
  return s.substr(0, i);
}

// SMS has a hard length limit, so the channel, not the caller, shortens the text.
class SmsChannel : public Channel {
 public:
  std::string name() const override { return "sms"; }
  bool canReach(const Recipient& r) const override { return r.contact.count("sms") > 0; }
  std::string deliver(const Recipient& r, const std::string& text) const override {
    std::string body = jsLength(text) <= limit ? text : jsSlice(text, limit - 1) + "\xE2\x80\xA6";
    return "sms " + address(r, "sms") + ": " + body;
  }

 private:
  size_t limit = 30;
};

class PushChannel : public Channel {
 public:
  std::string name() const override { return "push"; }
  bool canReach(const Recipient& r) const override { return r.contact.count("push") > 0; }
  std::string deliver(const Recipient& r, const std::string& text) const override { return "push " + address(r, "push") + ": " + text; }
};

// WhatsApp: reaches a person who gave a WhatsApp number.
class WhatsAppChannel : public Channel {
 public:
  std::string name() const override { return "whatsapp"; }
  bool canReach(const Recipient& r) const override { return r.contact.count("sms") > 0; }
  std::string deliver(const Recipient& r, const std::string& text) const override { return "whatsapp " + address(r, "whatsapp") + ": " + text; }
};

class ChannelRegistry {
 public:
  ChannelRegistry() {
    channels.emplace_back("email", std::make_unique<EmailChannel>());
    channels.emplace_back("sms", std::make_unique<SmsChannel>());
    channels.emplace_back("push", std::make_unique<PushChannel>());
    channels.emplace_back("whatsapp", std::make_unique<WhatsAppChannel>());
  }
  std::string parse(const std::string& name) const {
    if (get(name) == nullptr) odyssey::refuse("Unknown channel " + name);
    return name;
  }
  void setDown(const std::string& name, bool isDown) {
    if (isDown) down.insert(name);
    else down.erase(name);
  }
  // Working channels that can reach this recipient, in the recipient's order of preference.
  std::vector<const Channel*> usable(const Recipient& r) const {
    std::vector<const Channel*> out;
    for (const std::string& n : r.prefer) {
      const Channel* c = get(n);
      if (c != nullptr && !down.count(n) && c->canReach(r)) out.push_back(c);
    }
    return out;
  }

 private:
  std::vector<std::pair<std::string, std::unique_ptr<Channel>>> channels;
  std::set<std::string> down;
  const Channel* get(const std::string& name) const {
    for (const auto& c : channels)
      if (c.first == name) return c.second.get();
    return nullptr;
  }
};

// Like JavaScript's text.trim() === '' for ASCII whitespace and the common Unicode spaces.
bool isBlank(const std::string& text) {
  size_t i = 0;
  while (i < text.size()) {
    unsigned char c = static_cast<unsigned char>(text[i]);
    if (c == ' ' || (c >= 0x09 && c <= 0x0D)) { i++; continue; }
    if (text.compare(i, 2, "\xC2\xA0") == 0) { i += 2; continue; }
    if (text.compare(i, 3, "\xEF\xBB\xBF") == 0 || text.compare(i, 3, "\xE3\x80\x80") == 0 || text.compare(i, 3, "\xE2\x80\xA8") == 0 ||
        text.compare(i, 3, "\xE2\x80\xA9") == 0 || text.compare(i, 3, "\xE2\x80\xAF") == 0 || text.compare(i, 3, "\xE2\x81\x9F") == 0 ||
        text.compare(i, 3, "\xE1\x9A\x80") == 0) { i += 3; continue; }
    if (text.compare(i, 2, "\xE2\x80") == 0 && i + 2 < text.size() && static_cast<unsigned char>(text[i + 2]) >= 0x80 && static_cast<unsigned char>(text[i + 2]) <= 0x8A) { i += 3; continue; }
    return false;
  }
  return true;
}

class NotificationService {
 public:
  explicit NotificationService(ChannelRegistry& registry) : registry(registry) {}
  void registerRecipient(const Recipient& r) { recipients[r.id] = r; }
  Recipient& recipient(const std::string& id) {
    auto it = recipients.find(id);
    if (it == recipients.end()) odyssey::refuse("Unknown user " + id);
    return it->second;
  }
  std::string send(const std::string& userId, const std::string& text, bool urgent) {
    if (isBlank(text)) odyssey::refuse("Message text is empty");
    Recipient& r = recipient(userId);
    if (r.optedOut) return "skipped: " + userId + " opted out";
    std::vector<const Channel*> usable = registry.usable(r);
    if (usable.empty()) return "undelivered: no working channel";
    size_t count = urgent ? usable.size() : 1;
    std::string out;
    for (size_t i = 0; i < count; i++) out += (i == 0 ? "" : "; ") + usable[i]->deliver(r, text);
    return out;
  }

 private:
  std::map<std::string, Recipient> recipients;
  ChannelRegistry& registry;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  ChannelRegistry registry;
  NotificationService service(registry);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "user") {
      Recipient r;
      r.id = o.str("id");
      if (o.has("email")) r.contact["email"] = o.str("email");
      if (o.has("phone")) r.contact["sms"] = o.str("phone");
      if (o.has("device")) r.contact["push"] = o.str("device");
      if (o.has("whatsapp")) r.contact["whatsapp"] = o.str("whatsapp");
      for (const std::string& p : o.strings("prefer")) r.prefer.push_back(registry.parse(p));
      service.registerRecipient(r);
      out.push_back("user " + r.id);
    } else if (o.op == "down" || o.op == "up") {
      registry.setDown(registry.parse(o.str("channel")), o.op == "down");
      out.push_back(o.str("channel") + " " + o.op);
    } else if (o.op == "optout") {
      service.recipient(o.str("user")).optedOut = true;
      out.push_back(o.str("user") + " opted out");
    } else if (o.op == "send") out.push_back(service.send(o.str("user"), o.str("text"), o.has("urgent") && o.boolean("urgent")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
