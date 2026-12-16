// Planted bug: the EV decorator takes the first hour off every car, not only electric ones.
// Parking Ticket (lld-02), v2: requirement change "Electric cars get the first hour free."
// A decorator around the fee policy subtracts the first hour for EV tickets; HourlyFee is untouched.
// Times are minutes since opening. Every started hour is charged, with a minimum of one hour.
#include <algorithm>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Ticket {
  bool closed = false;
  std::string id;
  std::string plate;
  std::string type;
  long long inAt;
  bool ev = false;
};

class FeePolicy {
 public:
  virtual ~FeePolicy() = default;
  virtual long long fee(const Ticket& ticket, long long outAt) = 0;
  virtual long long lostFee() = 0;
};

// Every started hour is charged, with a minimum of one hour.
class HourlyFee : public FeePolicy {
 public:
  long long fee(const Ticket& ticket, long long outAt) override {
    long long minutes = outAt - ticket.inAt;
    long long hours = std::max(1LL, (minutes + 59) / 60);
    return hours * perHour(ticket.type);
  }
  long long lostFee() override { return 200; }

 public:
  static long long perHour(const std::string& type) {
    if (type == "car") return 20;
    if (type == "bike") return 10;
    if (type == "truck") return 50;
    odyssey::refuse("Unknown vehicle type " + type);
  }
};

// Electric cars get the first hour free: a decorator around another fee policy.
class EvFirstHourFree : public FeePolicy {
 public:
  explicit EvFirstHourFree(std::unique_ptr<HourlyFee> inner) : inner(std::move(inner)) {}
  long long fee(const Ticket& ticket, long long outAt) override {
    long long full = inner->fee(ticket, outAt);
    if (ticket.type != "car") return full;
    return std::max(0LL, full - HourlyFee::perHour(ticket.type));
  }
  long long lostFee() override { return inner->lostFee(); }

 private:
  std::unique_ptr<HourlyFee> inner;
};

class SpaceCounter {
 public:
  SpaceCounter(long long car, long long bike, long long truck) {
    free["car"] = car;
    free["bike"] = bike;
    free["truck"] = truck;
  }
  bool take(const std::string& type) {
    long long& n = count(type);
    if (n == 0) return false;
    n -= 1;
    return true;
  }
  void release(const std::string& type) { count(type) += 1; }

 private:
  std::map<std::string, long long> free;
  long long& count(const std::string& type) {
    auto it = free.find(type);
    if (it == free.end()) odyssey::refuse("Unknown vehicle type " + type);
    return it->second;
  }
};

class TicketOffice {
 public:
  TicketOffice(SpaceCounter spaces, std::unique_ptr<FeePolicy> pricing) : spaces(std::move(spaces)), pricing(std::move(pricing)) {}

  std::string enter(const std::string& plate, const std::string& type, long long at, bool ev) {
    if (ev && type != "car") odyssey::refuse("Only cars can be electric, not a " + type);
    if (!spaces.take(type)) return "refused: no " + type + " space";
    Ticket ticket{false, "T" + std::to_string(next++), plate, type, at, ev};
    tickets.push_back(ticket);
    return "ticket " + ticket.id + " for " + plate + " (" + type + ")";
  }

  std::string exit(const std::string& id, long long at) {
    Ticket* ticket = find(id);
    if (ticket == nullptr) odyssey::refuse("Unknown ticket " + id);
    if (ticket->closed) odyssey::refuse("Ticket " + id + " already closed");
    if (at < ticket->inAt) odyssey::refuse("Exit time is before entry for " + id);
    return close(*ticket, pricing->fee(*ticket, at));
  }

  std::string lost(const std::string& plate) {
    Ticket* ticket = nullptr;
    for (Ticket& x : tickets)
      if (x.plate == plate && !x.closed) { ticket = &x; break; }
    if (ticket == nullptr) odyssey::refuse("No open ticket for " + plate);
    return "lost ticket for " + plate + ": " + close(*ticket, pricing->lostFee());
  }

 private:
  std::vector<Ticket> tickets;  // in issue order, like the JS Map
  long long next = 1;
  SpaceCounter spaces;
  std::unique_ptr<FeePolicy> pricing;

  Ticket* find(const std::string& id) {
    for (Ticket& t : tickets)
      if (t.id == id) return &t;
    return nullptr;
  }

  std::string close(Ticket& ticket, long long amount) {
    ticket.closed = true;
    spaces.release(ticket.type);
    return ticket.id + " paid " + std::to_string(amount);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<TicketOffice> office;
  auto need = [&]() -> TicketOffice& {
    if (!office) odyssey::refuse("The car park is not open yet");
    return *office;
  };
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "open") {
      office = std::make_unique<TicketOffice>(SpaceCounter(o.num("car"), o.num("bike"), o.num("truck")), std::make_unique<EvFirstHourFree>(std::make_unique<HourlyFee>()));
      out.push_back("open");
    } else if (o.op == "enter") out.push_back(need().enter(o.str("plate"), o.str("type"), o.num("at"), o.has("ev") && o.boolean("ev")));
    else if (o.op == "exit") out.push_back(need().exit(o.str("ticket"), o.num("at")));
    else if (o.op == "lost") out.push_back(need().lost(o.str("plate")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
